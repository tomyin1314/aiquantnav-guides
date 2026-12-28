#!/usr/bin/env python3
"""Live cross-source volume unit diagnostic for AKShare A-share daily endpoints.

Companion tool to AIQuantNav's historical AKShare 1.20.24 offline replay:
- EN: https://aiquantnav.com/en/guides/akshare-tx-volume-replay
- ZH: https://aiquantnav.com/guides/akshare-tx-volume-replay

What it checks (without modifying your database):
1. Prints your installed Python, pandas, akshare, and yfinance versions.
2. Fetches unadjusted daily bars for 4 A-share tickers spanning Shenzhen main board
   (sz000651), ChiNext (sz300533), Shanghai main board (sh600519), and STAR Market
   (sh688981) across AKShare Sina, AKShare Tencent, AKShare EastMoney, and yfinance.
3. Compares reported volume against Sina/yfinance exact share counts (ratio ~0.01
   indicates 100-share lots; ratio ~1.00 indicates shares) and checks whether
   Tencent mislabels volume under `amount` (as observed in older AKShare builds).
4. Runs the auxiliary implied-VWAP check (`amount / volume` vs `[low, high]`).
   NOTE: This check is diagnostic only and must NEVER be turned into a blind
   multiply-by-100 database repair rule.
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import os
import socket
import sys
import time
from pathlib import Path

import akshare as ak
import pandas as pd
import yfinance as yf

socket.setdefaulttimeout(15)

SAMPLES = [
    {"code": "000651", "prefix": "sz000651", "yf": "000651.SZ", "board": "SZ Main (sz000)"},
    {"code": "300533", "prefix": "sz300533", "yf": "300533.SZ", "board": "ChiNext (sz300)"},
    {"code": "600519", "prefix": "sh600519", "yf": "600519.SS", "board": "SH Main (sh600)"},
    {"code": "688981", "prefix": "sh688981", "yf": "688981.SS", "board": "STAR Market (sh688)"},
]


def _scalar(val):
    if hasattr(val, "iloc"):
        return val.iloc[0]
    return val


def fetch_sina(prefix: str, start: str, end: str) -> tuple[pd.DataFrame | None, str]:
    try:
        df = ak.stock_zh_a_daily(symbol=prefix, start_date=start, end_date=end, adjust="")
        if df is None or df.empty:
            return None, "empty"
        df = df.copy()
        df["date"] = pd.to_datetime(df["date"]).dt.strftime("%Y-%m-%d")
        return df, "ok"
    except Exception as exc:
        return None, f"{type(exc).__name__}: {str(exc)[:140]}"


def fetch_tx(prefix: str, start: str, end: str) -> tuple[pd.DataFrame | None, str]:
    try:
        df = ak.stock_zh_a_hist_tx(symbol=prefix, start_date=start, end_date=end, adjust="")
        if df is None or df.empty:
            return None, "empty"
        df = df.copy()
        df["date"] = pd.to_datetime(df["date"]).dt.strftime("%Y-%m-%d")
        return df, "ok"
    except Exception as exc:
        return None, f"{type(exc).__name__}: {str(exc)[:140]}"


def fetch_em(code: str, start: str, end: str) -> tuple[pd.DataFrame | None, str]:
    try:
        df = ak.stock_zh_a_hist(symbol=code, period="daily", start_date=start, end_date=end, adjust="")
        if df is None or df.empty:
            return None, "empty"
        df = df.copy()
        df["date"] = pd.to_datetime(df["日期"]).dt.strftime("%Y-%m-%d")
        return df, "ok"
    except Exception as exc:
        return None, f"{type(exc).__name__}: {str(exc)[:140]}"


def fetch_yf(yf_sym: str, start_iso: str, end_iso_exclusive: str) -> tuple[pd.DataFrame | None, str]:
    try:
        df = yf.download(
            yf_sym,
            start=start_iso,
            end=end_iso_exclusive,
            auto_adjust=False,
            progress=False,
            timeout=15,
        )
        if df is None or df.empty:
            return None, "empty"
        rows = []
        for idx, row in df.iterrows():
            rows.append(
                {
                    "date": pd.Timestamp(idx).strftime("%Y-%m-%d"),
                    "open": float(_scalar(row["Open"])),
                    "high": float(_scalar(row["High"])),
                    "low": float(_scalar(row["Low"])),
                    "close": float(_scalar(row["Close"])),
                    "volume": float(_scalar(row["Volume"])),
                }
            )
        return pd.DataFrame(rows), "ok"
    except Exception as exc:
        return None, f"{type(exc).__name__}: {str(exc)[:140]}"


def implied_vwap_in_range(df: pd.DataFrame, vol_col: str, amt_col: str, low_col: str, high_col: str, mult: float) -> str:
    hits = 0
    total = 0
    for _, r in df.iterrows():
        v = float(r[vol_col]) * mult
        a = float(r[amt_col])
        lo = float(r[low_col])
        hi = float(r[high_col])
        if v <= 0 or a <= 0:
            continue
        total += 1
        implied = a / v
        if lo * 0.999 <= implied <= hi * 1.001:
            hits += 1
    return f"{hits}/{total}"


def main() -> int:
    parser = argparse.ArgumentParser(description="Cross-source AKShare A-share volume unit diagnostic")
    parser.add_argument("--start", default="2026-10-15", help="Start date YYYY-MM-DD (inclusive)")
    parser.add_argument("--end", default="2026-11-03", help="End date YYYY-MM-DD (inclusive)")
    parser.add_argument("--out-csv", default="", help="Optional path to write CSV summary")
    parser.add_argument("--out-json", default="", help="Optional path to write JSON report")
    args = parser.parse_args()

    start_compact = args.start.replace("-", "")
    end_compact = args.end.replace("-", "")
    end_excl = (dt.date.fromisoformat(args.end) + dt.timedelta(days=1)).isoformat()

    env = {
        "run_utc": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "python": sys.version.split()[0],
        "pandas": pd.__version__,
        "akshare": getattr(ak, "__version__", "unknown"),
        "yfinance": getattr(yf, "__version__", "unknown"),
        "window": f"{args.start}..{args.end}",
        "proxy_configured": bool(os.environ.get("HTTPS_PROXY") or os.environ.get("HTTP_PROXY")),
    }
    print("ENV:", json.dumps(env, ensure_ascii=False), flush=True)

    records = []
    for sample in SAMPLES:
        code = sample["code"]
        prefix = sample["prefix"]
        yf_sym = sample["yf"]
        board = sample["board"]

        sina_df, sina_err = fetch_sina(prefix, start_compact, end_compact)
        time.sleep(0.5)
        tx_df, tx_err = fetch_tx(prefix, start_compact, end_compact)
        time.sleep(0.5)
        em_df, em_err = fetch_em(code, start_compact, end_compact)
        time.sleep(0.5)
        yf_df, yf_err = fetch_yf(yf_sym, args.start, end_excl)
        time.sleep(0.5)

        ref_date = None
        sina_vol = None
        sina_amt = None
        sina_close = None
        sina_vwap_1x = "n/a"
        if sina_df is not None:
            last_s = sina_df.iloc[-1]
            ref_date = str(last_s["date"])
            sina_vol = float(last_s["volume"])
            sina_amt = float(last_s["amount"])
            sina_close = float(last_s["close"])
            sina_vwap_1x = implied_vwap_in_range(sina_df, "volume", "amount", "low", "high", 1.0)

        yf_vol = None
        yf_close = None
        if yf_df is not None and ref_date:
            sub = yf_df[yf_df["date"] == ref_date]
            if not sub.empty:
                yf_vol = float(sub.iloc[-1]["volume"])
                yf_close = float(sub.iloc[-1]["close"])

        tx_cols = list(tx_df.columns) if tx_df is not None else []
        tx_vol_col = "volume" if "volume" in tx_cols else ("amount" if "amount" in tx_cols else "")
        tx_val = None
        tx_ratio_vs_sina = None
        if tx_df is not None and ref_date and tx_vol_col:
            sub = tx_df[tx_df["date"] == ref_date]
            if not sub.empty:
                tx_val = float(sub.iloc[-1][tx_vol_col])
                if sina_vol and sina_vol > 0:
                    tx_ratio_vs_sina = round(tx_val / sina_vol, 6)

        em_vol = None
        em_ratio_vs_sina = None
        em_vwap_100x = "n/a"
        if em_df is not None and ref_date:
            sub = em_df[em_df["date"] == ref_date]
            if not sub.empty:
                em_vol = float(sub.iloc[-1]["成交量"])
                if sina_vol and sina_vol > 0:
                    em_ratio_vs_sina = round(em_vol / sina_vol, 6)
            em_vwap_100x = implied_vwap_in_range(em_df, "成交量", "成交额", "最低", "最高", 100.0)

        yf_ratio_vs_sina = round(yf_vol / sina_vol, 6) if (yf_vol and sina_vol) else None

        rec = {
            "symbol": prefix,
            "board": board,
            "ref_date": ref_date or "",
            "sina_status": sina_err,
            "sina_rows": len(sina_df) if sina_df is not None else 0,
            "sina_close": sina_close,
            "sina_vol_shares": sina_vol,
            "sina_vwap_1x_in_range": sina_vwap_1x,
            "tx_status": tx_err,
            "tx_cols": "|".join(tx_cols),
            "tx_vol_col": tx_vol_col,
            "tx_val": tx_val,
            "tx_ratio_vs_sina": tx_ratio_vs_sina,
            "em_status": em_err,
            "em_vol": em_vol,
            "em_ratio_vs_sina": em_ratio_vs_sina,
            "em_vwap_100x_in_range": em_vwap_100x,
            "yf_status": yf_err,
            "yf_close": yf_close,
            "yf_vol_shares": yf_vol,
            "yf_ratio_vs_sina": yf_ratio_vs_sina,
        }
        records.append(rec)
        print(
            f"{prefix} ({board}) @ {ref_date}: "
            f"Sina={sina_vol} (1x_vwap={sina_vwap_1x}) | "
            f"TX[{tx_vol_col}]={tx_val} (ratio={tx_ratio_vs_sina}, status={tx_err}) | "
            f"EM={em_vol} (ratio={em_ratio_vs_sina}, status={em_err[:30]}) | "
            f"YF={yf_vol} (ratio={yf_ratio_vs_sina})",
            flush=True,
        )

    if args.out_csv:
        out_p = Path(args.out_csv)
        out_p.parent.mkdir(parents=True, exist_ok=True)
        with out_p.open("w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=list(records[0].keys()))
            writer.writeheader()
            writer.writerows(records)
        print(f"Wrote CSV: {out_p}", flush=True)

    if args.out_json:
        out_j = Path(args.out_json)
        out_j.parent.mkdir(parents=True, exist_ok=True)
        out_j.write_text(json.dumps({"env": env, "records": records}, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Wrote JSON: {out_j}", flush=True)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
