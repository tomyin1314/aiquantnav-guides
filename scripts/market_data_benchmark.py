#!/usr/bin/env python3
"""Reproducible free stock market data API benchmark (US + China A-shares).

Compares free/demo endpoints with zero personal API keys required:
- Part A (US Equities & ETF, 2024-01-01..2026-12-25): yfinance vs EODHD official `demo` token
  across 6 demo-enabled tickers (AAPL, MSFT, AMZN, TSLA, MCD, VTI).
- Part B (China A-Shares, 2024-01-01..2026-12-25): AKShare Sina vs AKShare Tencent
  vs AKShare EastMoney vs yfinance (.SS/.SZ) across 6 multi-board tickers
  (000651, 600519, 601318, 300750, 688981, 000001). Measures trading-day alignment,
  unadjusted close agreement, volume units/ratios, and 2-year adjusted-return drift
  (AKShare qfq/hfq vs yfinance Adj Close across dividend dates).
- Part C (Survivorship Bias / Delisted Tickers): Probes 2 delisted US equities
  (ATVI, SIVB) and 2 delisted China A-shares (sh600086, sz000018) over pre-delisting
  historical windows.
- Part D (Connectivity Footnotes): Checks BaoStock TCP login (10s timeout) and Stooq
  legacy CSV endpoint status cleanly without retries or proxy bypasses.

Companion data & guide:
- EN: https://aiquantnav.com/en/guides/free-market-data-benchmark
- ZH: https://aiquantnav.com/guides/free-market-data-benchmark
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import os
import socket
import subprocess
import sys
import time
from pathlib import Path

import akshare as ak
import numpy as np
import pandas as pd
import requests
import yfinance as yf

socket.setdefaulttimeout(15)

US_TICKERS = ["AAPL", "MSFT", "AMZN", "TSLA", "MCD", "VTI"]
CN_TICKERS = [
    {"code": "000651", "prefix": "sz000651", "yf": "000651.SZ", "name": "Gree Electric", "board": "SZ Main (sz000)"},
    {"code": "600519", "prefix": "sh600519", "yf": "600519.SS", "name": "Kweichow Moutai", "board": "SH Main (sh600)"},
    {"code": "601318", "prefix": "sh601318", "yf": "601318.SS", "name": "Ping An Insurance", "board": "SH Main (sh601)"},
    {"code": "300750", "prefix": "sz300750", "yf": "300750.SZ", "name": "CATL", "board": "ChiNext (sz300)"},
    {"code": "688981", "prefix": "sh688981", "yf": "688981.SS", "name": "SMIC", "board": "STAR Market (sh688)"},
    {"code": "000001", "prefix": "sz000001", "yf": "000001.SZ", "name": "Ping An Bank", "board": "SZ Main (sz000)"},
]


def _scalar(val):
    if hasattr(val, "iloc"):
        return val.iloc[0]
    return val


def fetch_yf_df(symbol: str, start: str, end_incl: str, auto_adjust: bool = False) -> tuple[pd.DataFrame | None, float, str]:
    end_excl = (dt.date.fromisoformat(end_incl) + dt.timedelta(days=1)).isoformat()
    t0 = time.perf_counter()
    try:
        df = yf.download(
            symbol,
            start=start,
            end=end_excl,
            auto_adjust=auto_adjust,
            progress=False,
            timeout=15,
        )
        ms = round((time.perf_counter() - t0) * 1000, 1)
        if df is None or df.empty:
            return None, ms, "empty"
        rows = []
        for idx, r in df.iterrows():
            rec = {
                "date": pd.Timestamp(idx).strftime("%Y-%m-%d"),
                "open": float(_scalar(r["Open"])),
                "high": float(_scalar(r["High"])),
                "low": float(_scalar(r["Low"])),
                "close": float(_scalar(r["Close"])),
                "volume": float(_scalar(r["Volume"])),
            }
            if "Adj Close" in df.columns or (isinstance(df.columns, pd.MultiIndex) and "Adj Close" in df.columns.get_level_values(0)):
                rec["adj_close"] = float(_scalar(r["Adj Close"]))
            rows.append(rec)
        return pd.DataFrame(rows).drop_duplicates("date").sort_values("date").reset_index(drop=True), ms, "ok"
    except Exception as exc:
        ms = round((time.perf_counter() - t0) * 1000, 1)
        return None, ms, f"{type(exc).__name__}: {str(exc)[:140]}"


def fetch_eodhd_demo(symbol_us: str, start: str, end_incl: str) -> tuple[pd.DataFrame | None, float, str]:
    t0 = time.perf_counter()
    try:
        r = requests.get(
            f"https://eodhd.com/api/eod/{symbol_us}",
            params={"api_token": "demo", "fmt": "json", "from": start, "to": end_incl},
            timeout=15,
        )
        ms = round((time.perf_counter() - t0) * 1000, 1)
        if r.status_code != 200:
            return None, ms, f"HTTP {r.status_code}: {r.text[:100]}"
        data = r.json()
        if not isinstance(data, list) or not data:
            return None, ms, "empty"
        df = pd.DataFrame(data)
        df = df.rename(columns={"adjusted_close": "adj_close"})
        df["date"] = pd.to_datetime(df["date"]).dt.strftime("%Y-%m-%d")
        for c in ("open", "high", "low", "close", "adj_close", "volume"):
            df[c] = pd.to_numeric(df[c], errors="coerce")
        return df[["date", "open", "high", "low", "close", "adj_close", "volume"]].drop_duplicates("date").sort_values("date").reset_index(drop=True), ms, "ok"
    except Exception as exc:
        ms = round((time.perf_counter() - t0) * 1000, 1)
        return None, ms, f"{type(exc).__name__}: {str(exc)[:140]}"


def fetch_ak_sina(prefix: str, start: str, end_incl: str, adjust: str = "") -> tuple[pd.DataFrame | None, float, str]:
    t0 = time.perf_counter()
    try:
        df = ak.stock_zh_a_daily(
            symbol=prefix,
            start_date=start.replace("-", ""),
            end_date=end_incl.replace("-", ""),
            adjust=adjust,
        )
        ms = round((time.perf_counter() - t0) * 1000, 1)
        if df is None or df.empty:
            return None, ms, "empty"
        df = df.copy()
        df["date"] = pd.to_datetime(df["date"]).dt.strftime("%Y-%m-%d")
        return df.drop_duplicates("date").sort_values("date").reset_index(drop=True), ms, "ok"
    except Exception as exc:
        ms = round((time.perf_counter() - t0) * 1000, 1)
        return None, ms, f"{type(exc).__name__}: {str(exc)[:140]}"


def fetch_ak_tx(prefix: str, start: str, end_incl: str, adjust: str = "") -> tuple[pd.DataFrame | None, float, str]:
    t0 = time.perf_counter()
    try:
        df = ak.stock_zh_a_hist_tx(
            symbol=prefix,
            start_date=start.replace("-", ""),
            end_date=end_incl.replace("-", ""),
            adjust=adjust,
        )
        ms = round((time.perf_counter() - t0) * 1000, 1)
        if df is None or df.empty:
            return None, ms, "empty"
        df = df.copy()
        df["date"] = pd.to_datetime(df["date"]).dt.strftime("%Y-%m-%d")
        return df.drop_duplicates("date").sort_values("date").reset_index(drop=True), ms, "ok"
    except Exception as exc:
        ms = round((time.perf_counter() - t0) * 1000, 1)
        return None, ms, f"{type(exc).__name__}: {str(exc)[:140]}"


def fetch_ak_em(code: str, start: str, end_incl: str, adjust: str = "") -> tuple[pd.DataFrame | None, float, str]:
    t0 = time.perf_counter()
    try:
        df = ak.stock_zh_a_hist(
            symbol=code,
            period="daily",
            start_date=start.replace("-", ""),
            end_date=end_incl.replace("-", ""),
            adjust=adjust,
        )
        ms = round((time.perf_counter() - t0) * 1000, 1)
        if df is None or df.empty:
            return None, ms, "empty"
        df = df.copy()
        df["date"] = pd.to_datetime(df["日期"]).dt.strftime("%Y-%m-%d")
        return df.drop_duplicates("date").sort_values("date").reset_index(drop=True), ms, "ok"
    except Exception as exc:
        ms = round((time.perf_counter() - t0) * 1000, 1)
        return None, ms, f"{type(exc).__name__}: {str(exc)[:140]}"


def total_return_pct(series: pd.Series) -> float | None:
    s = series.dropna()
    if len(s) < 2 or float(s.iloc[0]) == 0:
        return None
    return round((float(s.iloc[-1]) / float(s.iloc[0]) - 1.0) * 100.0, 4)


def run_part_a_us(start: str, end_incl: str) -> list[dict]:
    print("\n=== PART A: US EQUITIES & ETF (yfinance vs EODHD demo) ===", flush=True)
    rows = []
    for sym in US_TICKERS:
        yf_df, yf_ms, yf_st = fetch_yf_df(sym, start, end_incl, auto_adjust=False)
        time.sleep(0.5)
        eod_df, eod_ms, eod_st = fetch_eodhd_demo(f"{sym}.US", start, end_incl)
        time.sleep(0.5)

        rec: dict = {
            "ticker": sym,
            "yf_status": yf_st,
            "yf_ms": yf_ms,
            "yf_rows": len(yf_df) if yf_df is not None else 0,
            "eod_status": eod_st,
            "eod_ms": eod_ms,
            "eod_rows": len(eod_df) if eod_df is not None else 0,
        }
        if yf_df is not None and eod_df is not None:
            merged = pd.merge(yf_df, eod_df, on="date", suffixes=("_yf", "_eod"), how="inner")
            only_yf = sorted(set(yf_df["date"]) - set(eod_df["date"]))
            only_eod = sorted(set(eod_df["date"]) - set(yf_df["date"]))

            close_abs = (merged["close_yf"] - merged["close_eod"]).abs()
            close_bps = (close_abs / merged["close_eod"].replace(0, np.nan)) * 10000.0

            adj_abs = (merged["adj_close_yf"] - merged["adj_close_eod"]).abs()
            adj_bps = (adj_abs / merged["adj_close_eod"].replace(0, np.nan)) * 10000.0

            vol_rel_pct = ((merged["volume_yf"] - merged["volume_eod"]).abs() / merged["volume_eod"].replace(0, np.nan)) * 100.0
            vol_exact_rate = float((merged["volume_yf"] == merged["volume_eod"]).mean() * 100.0)

            ret_yf = total_return_pct(merged["adj_close_yf"])
            ret_eod = total_return_pct(merged["adj_close_eod"])
            ret_diff_pp = round(ret_yf - ret_eod, 4) if (ret_yf is not None and ret_eod is not None) else None

            rec.update(
                {
                    "common_days": len(merged),
                    "only_yf_days": len(only_yf),
                    "only_eod_days": len(only_eod),
                    "close_exact_match_pct": round(float((close_abs <= 0.005).mean() * 100.0), 2),
                    "close_max_abs_diff": round(float(close_abs.max()), 6),
                    "close_max_bps": round(float(close_bps.max()), 3),
                    "adj_max_abs_diff": round(float(adj_abs.max()), 6),
                    "adj_max_bps": round(float(adj_bps.max()), 3),
                    "adj_median_bps": round(float(adj_bps.median()), 3),
                    "yf_adj_return_pct": ret_yf,
                    "eod_adj_return_pct": ret_eod,
                    "adj_return_diff_pp": ret_diff_pp,
                    "vol_exact_match_pct": round(vol_exact_rate, 2),
                    "vol_median_diff_pct": round(float(vol_rel_pct.median()), 4),
                    "vol_p95_diff_pct": round(float(vol_rel_pct.quantile(0.95)), 4),
                    "vol_max_diff_pct": round(float(vol_rel_pct.max()), 4),
                }
            )
        rows.append(rec)
        print(
            f"  {sym}: common={rec.get('common_days')} (only_yf={rec.get('only_yf_days')}, only_eod={rec.get('only_eod_days')}) | "
            f"close_max_bps={rec.get('close_max_bps')} | adj_max_bps={rec.get('adj_max_bps')} | "
            f"ret_yf={rec.get('yf_adj_return_pct')}% vs eod={rec.get('eod_adj_return_pct')}% (diff={rec.get('adj_return_diff_pp')}pp) | "
            f"vol_exact={rec.get('vol_exact_match_pct')}% med={rec.get('vol_median_diff_pct')}% p95={rec.get('vol_p95_diff_pct')}% max={rec.get('vol_max_diff_pct')}%",
            flush=True,
        )
    return rows


def run_part_b_cn(start: str, end_incl: str) -> list[dict]:
    print("\n=== PART B: CHINA A-SHARES (AKShare Sina vs Tencent vs EastMoney vs yfinance) ===", flush=True)
    rows = []
    for item in CN_TICKERS:
        code = item["code"]
        prefix = item["prefix"]
        yf_sym = item["yf"]

        sina_raw, sina_raw_ms, sina_raw_st = fetch_ak_sina(prefix, start, end_incl, adjust="")
        time.sleep(0.5)
        sina_qfq, sina_qfq_ms, sina_qfq_st = fetch_ak_sina(prefix, start, end_incl, adjust="qfq")
        time.sleep(0.5)
        sina_hfq, sina_hfq_ms, sina_hfq_st = fetch_ak_sina(prefix, start, end_incl, adjust="hfq")
        time.sleep(0.5)
        tx_raw, tx_raw_ms, tx_raw_st = fetch_ak_tx(prefix, start, end_incl, adjust="")
        time.sleep(0.5)
        tx_qfq, tx_qfq_ms, tx_qfq_st = fetch_ak_tx(prefix, start, end_incl, adjust="qfq")
        time.sleep(0.5)
        em_raw, em_raw_ms, em_raw_st = fetch_ak_em(code, start, end_incl, adjust="")
        time.sleep(0.5)
        yf_df, yf_ms, yf_st = fetch_yf_df(yf_sym, start, end_incl, auto_adjust=False)
        time.sleep(0.5)

        rec: dict = {
            "code": code,
            "prefix": prefix,
            "yf_symbol": yf_sym,
            "name": item["name"],
            "board": item["board"],
            "sina_raw_status": sina_raw_st,
            "sina_raw_ms": sina_raw_ms,
            "sina_rows": len(sina_raw) if sina_raw is not None else 0,
            "tx_raw_status": tx_raw_st,
            "tx_raw_ms": tx_raw_ms,
            "tx_rows": len(tx_raw) if tx_raw is not None else 0,
            "tx_cols": "|".join(list(tx_raw.columns)) if tx_raw is not None else "",
            "em_raw_status": em_raw_st[:80],
            "em_raw_ms": em_raw_ms,
            "em_rows": len(em_raw) if em_raw is not None else 0,
            "yf_status": yf_st,
            "yf_ms": yf_ms,
            "yf_rows": len(yf_df) if yf_df is not None else 0,
        }

        if sina_raw is not None and yf_df is not None:
            m_sy = pd.merge(
                sina_raw[["date", "close", "volume", "amount"]],
                yf_df[["date", "close", "adj_close", "volume"]],
                on="date",
                suffixes=("_sina", "_yf"),
                how="inner",
            )
            only_sina = sorted(set(sina_raw["date"]) - set(yf_df["date"]))
            only_yf = sorted(set(yf_df["date"]) - set(sina_raw["date"]))
            yf_zero_vol = int((yf_df["volume"] == 0).sum())
            close_diff = (m_sy["close_sina"] - m_sy["close_yf"]).abs()
            vol_ratio_yf_sina = (m_sy["volume_yf"] / m_sy["volume_sina"].replace(0, np.nan)).dropna()
            vol_exact_yf_sina = float((m_sy["volume_yf"] == m_sy["volume_sina"]).mean() * 100.0)

            rec.update(
                {
                    "sina_yf_common_days": len(m_sy),
                    "only_sina_days": len(only_sina),
                    "only_yf_days": len(only_yf),
                    "only_sina_sample": ",".join(only_sina[:5]),
                    "only_yf_sample": ",".join(only_yf[:5]),
                    "yf_zero_vol_days": yf_zero_vol,
                    "sina_vs_yf_close_max_abs": round(float(close_diff.max()), 6) if len(close_diff) else None,
                    "yf_vs_sina_vol_median_ratio": round(float(vol_ratio_yf_sina.median()), 6) if len(vol_ratio_yf_sina) else None,
                    "yf_vs_sina_vol_exact_pct": round(vol_exact_yf_sina, 2),
                }
            )

            # Compare adjusted returns over the common start..end dates across Sina qfq, Sina hfq, TX qfq, and yfinance Adj Close
            adj_df = m_sy[["date", "adj_close"]].rename(columns={"adj_close": "yf_adj"})
            if sina_qfq is not None:
                adj_df = adj_df.merge(sina_qfq[["date", "close"]].rename(columns={"close": "sina_qfq"}), on="date", how="inner")
            if sina_hfq is not None:
                adj_df = adj_df.merge(sina_hfq[["date", "close"]].rename(columns={"close": "sina_hfq"}), on="date", how="inner")
            if tx_qfq is not None:
                adj_df = adj_df.merge(tx_qfq[["date", "close"]].rename(columns={"close": "tx_qfq"}), on="date", how="inner")

            if len(adj_df) >= 2:
                rec["adj_common_first"] = str(adj_df["date"].iloc[0])
                rec["adj_common_last"] = str(adj_df["date"].iloc[-1])
                rec["adj_common_days"] = len(adj_df)
                rec["ret_yf_adj_pct"] = total_return_pct(adj_df["yf_adj"])
                if "sina_qfq" in adj_df:
                    rec["ret_sina_qfq_pct"] = total_return_pct(adj_df["sina_qfq"])
                    rec["sina_qfq_min_price"] = round(float(adj_df["sina_qfq"].min()), 4)
                if "sina_hfq" in adj_df:
                    rec["ret_sina_hfq_pct"] = total_return_pct(adj_df["sina_hfq"])
                if "tx_qfq" in adj_df:
                    rec["ret_tx_qfq_pct"] = total_return_pct(adj_df["tx_qfq"])
                    rec["tx_qfq_min_price"] = round(float(adj_df["tx_qfq"].min()), 4)
                if rec.get("ret_tx_qfq_pct") is not None and rec.get("ret_yf_adj_pct") is not None:
                    rec["ret_diff_txqfq_vs_yfadj_pp"] = round(rec["ret_tx_qfq_pct"] - rec["ret_yf_adj_pct"], 4)
                if rec.get("ret_sina_qfq_pct") is not None and rec.get("ret_yf_adj_pct") is not None:
                    rec["ret_diff_sinaqfq_vs_yfadj_pp"] = round(rec["ret_sina_qfq_pct"] - rec["ret_yf_adj_pct"], 4)

        if sina_raw is not None and tx_raw is not None:
            tx_vcol = "volume" if "volume" in tx_raw.columns else ("amount" if "amount" in tx_raw.columns else None)
            if tx_vcol:
                m_st = pd.merge(
                    sina_raw[["date", "close", "volume"]],
                    tx_raw[["date", "close", tx_vcol]].rename(columns={tx_vcol: "tx_v"}),
                    on="date",
                    suffixes=("_sina", "_tx"),
                    how="inner",
                )
                ratio = (m_st["tx_v"] / m_st["volume"].replace(0, np.nan)).dropna()
                rec["tx_vol_col"] = tx_vcol
                rec["tx_vs_sina_vol_median_ratio"] = round(float(ratio.median()), 6) if len(ratio) else None
                rec["tx_vs_sina_close_max_abs"] = round(float((m_st["close_sina"] - m_st["close_tx"]).abs().max()), 6) if len(m_st) else None
                # Measure odd-lot rounding difference if one multiplies TX lots by 100
                if len(m_st) and rec["tx_vs_sina_vol_median_ratio"] and rec["tx_vs_sina_vol_median_ratio"] < 0.05:
                    odd_lot_diff = (m_st["tx_v"] * 100.0 - m_st["volume"]).abs()
                    rec["tx_x100_vs_sina_max_shares_diff"] = round(float(odd_lot_diff.max()), 2)
                    rec["tx_x100_vs_sina_median_shares_diff"] = round(float(odd_lot_diff.median()), 2)

        rows.append(rec)
        print(
            f"  {prefix} ({item['board']}): rows(Sina={rec['sina_rows']}, TX={rec['tx_rows']}, EM={rec['em_rows']}, YF={rec['yf_rows']}) | "
            f"only_sina={rec.get('only_sina_days')} only_yf={rec.get('only_yf_days')} yf_zero_vol={rec.get('yf_zero_vol_days')} | "
            f"TX_vol_ratio={rec.get('tx_vs_sina_vol_median_ratio')} YF_vol_ratio={rec.get('yf_vs_sina_vol_median_ratio')} | "
            f"ret%(YF_adj={rec.get('ret_yf_adj_pct')}, Sina_qfq={rec.get('ret_sina_qfq_pct')}, Sina_hfq={rec.get('ret_sina_hfq_pct')}, TX_qfq={rec.get('ret_tx_qfq_pct')})",
            flush=True,
        )
    return rows


def run_part_c_delisted() -> list[dict]:
    print("\n=== PART C: DELISTED TICKERS (SURVIVORSHIP BIAS CHECK) ===", flush=True)
    probes = [
        {"market": "US", "ticker": "ATVI", "note": "Activision Blizzard (acquired Oct 2023)", "source": "yfinance", "window": ("2023-01-01", "2023-12-31")},
        {"market": "US", "ticker": "SIVB", "note": "Silicon Valley Bank (delisted Mar 2023)", "source": "yfinance", "window": ("2022-06-01", "2023-06-01")},
        {"market": "CN", "ticker": "sh600086", "yf": "600086.SS", "note": "Oriental Gold Jewelry (delisted Mar 2021)", "source": "multi", "window": ("2020-01-01", "2021-06-01")},
        {"market": "CN", "ticker": "sz000018", "yf": "000018.SZ", "note": "Shencheng A Tui (delisted Jan 2020)", "source": "multi", "window": ("2019-01-01", "2020-03-01")},
    ]
    out = []
    for p in probes:
        s, e = p["window"]
        if p["market"] == "US":
            df, ms, st = fetch_yf_df(p["ticker"], s, e, auto_adjust=False)
            rec = {
                "market": "US",
                "ticker": p["ticker"],
                "note": p["note"],
                "window": f"{s}..{e}",
                "source": "yfinance",
                "status": st,
                "rows": len(df) if df is not None else 0,
                "first_date": str(df["date"].iloc[0]) if df is not None else "",
                "last_date": str(df["date"].iloc[-1]) if df is not None else "",
                "ms": ms,
            }
            out.append(rec)
            print(f"  US {p['ticker']} (yfinance): status={st} rows={rec['rows']} {rec['first_date']}..{rec['last_date']}", flush=True)
            time.sleep(0.5)
        else:
            for src_name, fn in [
                ("akshare_sina", lambda: fetch_ak_sina(p["ticker"], s, e, adjust="")),
                ("akshare_tx", lambda: fetch_ak_tx(p["ticker"], s, e, adjust="")),
                ("yfinance", lambda: fetch_yf_df(p["yf"], s, e, auto_adjust=False)),
            ]:
                df, ms, st = fn()
                rec = {
                    "market": "CN",
                    "ticker": p["ticker"],
                    "note": p["note"],
                    "window": f"{s}..{e}",
                    "source": src_name,
                    "status": st,
                    "rows": len(df) if df is not None else 0,
                    "first_date": str(df["date"].iloc[0]) if df is not None else "",
                    "last_date": str(df["date"].iloc[-1]) if df is not None else "",
                    "ms": ms,
                }
                out.append(rec)
                print(f"  CN {p['ticker']} ({src_name}): status={st} rows={rec['rows']} {rec['first_date']}..{rec['last_date']}", flush=True)
                time.sleep(0.5)
    return out


def run_part_d_footnotes() -> dict:
    print("\n=== PART D: CONNECTIVITY FOOTNOTES (BaoStock / Stooq) ===", flush=True)
    notes = {}
    # BaoStock isolated 10s check
    bs_code = "import baostock as bs; lg = bs.login(); print(lg.error_code, lg.error_msg); bs.logout()"
    t0 = time.perf_counter()
    try:
        res = subprocess.run([sys.executable, "-u", "-c", bs_code], capture_output=True, text=True, timeout=10)
        notes["baostock_login"] = {"status": "ok" if res.returncode == 0 else "err", "ms": round((time.perf_counter() - t0) * 1000, 1), "output": res.stdout.strip()[:120]}
    except subprocess.TimeoutExpired:
        notes["baostock_login"] = {"status": "timeout_10s", "ms": round((time.perf_counter() - t0) * 1000, 1), "output": "TCP login timed out after 10s"}

    # Stooq legacy CSV URL single check
    t0 = time.perf_counter()
    try:
        r = requests.get("https://stooq.com/q/d/l/?s=aapl.us&d1=20261015&d2=20261103&i=d", timeout=12)
        notes["stooq_legacy_csv"] = {"http_status": r.status_code, "ms": round((time.perf_counter() - t0) * 1000, 1), "snippet": r.text.strip()[:120]}
    except Exception as exc:
        notes["stooq_legacy_csv"] = {"error": f"{type(exc).__name__}: {str(exc)[:120]}"}

    print("  FOOTNOTES:", json.dumps(notes, ensure_ascii=False), flush=True)
    return notes


def write_csv(path: Path, rows: list[dict]) -> None:
    if not rows:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    keys = []
    for r in rows:
        for k in r.keys():
            if k not in keys:
                keys.append(k)
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=keys)
        w.writeheader()
        w.writerows(rows)


def main() -> int:
    parser = argparse.ArgumentParser(description="Live free market-data API benchmark (US + China A-shares)")
    parser.add_argument("--start", default="2024-01-01", help="Start date YYYY-MM-DD (inclusive)")
    parser.add_argument("--end", default="2026-12-25", help="End date YYYY-MM-DD (inclusive)")
    parser.add_argument("--out-dir", default="data", help="Directory for output CSV/JSON files")
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    env = {
        "run_utc": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "python": sys.version.split()[0],
        "pandas": pd.__version__,
        "akshare": getattr(ak, "__version__", "unknown"),
        "yfinance": getattr(yf, "__version__", "unknown"),
        "requests": requests.__version__,
        "window": f"{args.start}..{args.end}",
        "proxy_configured": bool(os.environ.get("HTTPS_PROXY") or os.environ.get("HTTP_PROXY")),
    }
    print("ENV:", json.dumps(env, ensure_ascii=False), flush=True)

    us_rows = run_part_a_us(args.start, args.end)
    cn_rows = run_part_b_cn(args.start, args.end)
    delisted_rows = run_part_c_delisted()
    footnotes = run_part_d_footnotes()

    write_csv(out_dir / "benchmark-us-2026-12-28.csv", us_rows)
    write_csv(out_dir / "benchmark-cn-2026-12-28.csv", cn_rows)
    write_csv(out_dir / "benchmark-delisted-2026-12-28.csv", delisted_rows)

    summary = {
        "env": env,
        "us": us_rows,
        "cn": cn_rows,
        "delisted": delisted_rows,
        "footnotes": footnotes,
    }
    (out_dir / "benchmark-summary-2026-12-28.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"\nSaved all benchmark datasets to: {out_dir.resolve()}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
