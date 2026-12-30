---
title: "Forward-Adjusted (qfq) vs. Back-Adjusted (hfq) Price Traps: How Dynamic Dividend Re-Anchoring & Negative Forward Prices Corrupt Quant Backtests"
description: "Why static full-history forward-adjusted (qfq) OHLCV series inject future dividend look-ahead into moving averages, create negative prices on high-yield equities, and break China A-share 10%/20% price-limit checks—with an offline pandas cumulative adj_factor pipeline."
date: 2026-12-29
lang: en
canonical_url: "https://tomyin1314.github.io/aiquantnav-guides/articles/en/01-price-adjustment-factor-traps-qfq-vs-hfq.html"
peer_url: "https://tomyin1314.github.io/aiquantnav-guides/articles/zh/01-price-adjustment-factor-traps-qfq-vs-hfq.html"
tags:
  - quantitative-finance
  - backtesting
  - corporate-actions
  - china-a-shares
  - python
  - pandas
---

# Forward-Adjusted (`qfq`) vs. Back-Adjusted (`hfq`) Price Traps: How Dynamic Dividend Re-Anchoring & Negative Forward Prices Corrupt Quant Backtests

> **Language / 语言切换**: **English** · [中文版指南](../zh/01-price-adjustment-factor-traps-qfq-vs-hfq.md)  
> **Companion Interactive Tool**: Test how limit-up/limit-down adverse selection and look-ahead leakage erode your strategy Sharpe in the **[AIQuantNav Quant Backtest Reality-Check Calculator](https://tomyin1314.github.io/aiquantnav-guides/tools/quant-backtest-slippage-survivorship-calculator.html)** ([relative link](../../tools/quant-backtest-slippage-survivorship-calculator.html)).

Almost every quantitative developer building a first daily-bar backtest in Python passes `adjust="qfq"` (forward-adjusted / 前复权) to a data downloader, writes the resulting OHLCV dataframe into a local SQLite or Parquet file, and runs five years of moving-average, Bollinger Band, or cross-sectional momentum signals over that single static table.

On a candlestick chart inside a retail trading terminal, forward adjustment (`qfq`) looks intuitive: today's adjusted close equals today's real exchange print, and historical bars are shifted downward or scaled smoothly across past cash dividends, bonus shares, and stock splits. Inside a multi-year quantitative backtest, however, **a static full-history `qfq` table pulled on a future date silently corrupts three foundational invariants of systematic simulation**:

1. **Dynamic Re-Anchoring Look-Ahead Bias**: Every future cash dividend changes the relative ratio or additive offset of historical open/high/low/close bars depending on the vendor's adjustment convention, causing technical indicators computed on a 2026 `qfq` pull for a 2021 trade date to differ from the indicators that existed on that trade date in 2021.
2. **Negative and Sub-Zero Forward Prices**: Under the additive cash-dividend subtraction convention still exposed by several legacy retail quote endpoints, long-listed high-dividend blue chips (such as China A-share appliance, banking, or coal leaders listed since the 1990s) accumulate total historical cash dividends exceeding their early unadjusted share price—driving historical `qfq` prices below `0.00`, blowing up `np.log(close / close.shift(1))`, inverting percentage stop-losses, and flipping return signs.
3. **Corrupted Exchange Tick Rounding & Limit-Up / Limit-Down Detection**: Exchange matching engines in Shanghai, Shenzhen, and Beijing enforce `10%`, `20%`, or `5%` (`ST`) daily price limits on **unadjusted** yesterday close (`pre_close`) rounded to the nearest `¥0.01` tick (`Decimal` half-up). Checking whether `close / close.shift(1) - 1 >= 0.099` on adjusted prices produces both false-positive limit locks on ex-dividend mornings and missed limit-up blocks that overstate simulated fills.

This engineering guide walks through the exact corporate-action math, demonstrates all three failure modes with concrete numerical tables, and provides a self-contained, offline Python (`pandas` / `numpy`) diagnostic and repair template. (For raw volume unit verification on vendor feeds, see our separate [AKShare Volume Discrepancy Troubleshooting Record](https://aiquantnav.com/en/guides/akshare-tx-volume-replay) on [AIQuantNav](https://aiquantnav.com/en).)

---

## 1. Two Incompatible Definitions of "Forward Adjustment" (`qfq`)

Before writing a single line of backtest code, you must inspect whether your data vendor computes adjustment factors using **additive cash subtraction** (common in retail charting terminals) or **multiplicative total-return reinvestment** (standard in institutional factor engines such as CRSP, Tushare `adj_factor`, and Microsoft Qlib).

Suppose a stock trades over three key corporate-action milestones:
- **Year 2016 (`t_0`)**: Stock trades at an unadjusted close of `¥12.00`.
- **Year 2020 (`t_1`)**: Stock closes at `¥20.00` cum-dividend and pays a special cash dividend of `¥5.00` per share (`ex_pre_close = ¥15.00`).
- **Year 2024 (`t_2`)**: Stock closes at `¥25.00` cum-dividend and pays an extraordinary cash dividend of `¥10.00` per share (`ex_pre_close = ¥15.00`).
- **Year 2026 (`T`)**: Stock trades at `¥18.00` with no further corporate actions.

Watch what happens to the **Year 2016 (`t_0`)** historical price under the two `qfq` conventions when queried at the end of 2026 (`T`):

| Valuation Date & Method | Formula Applied Backwards to `t_0` (`¥12.00`) | Computed `2016` Price | `2016 → 2020` Cum-Div Return | Fatal Backtest Side Effect |
| :--- | :--- | ---: | ---: | :--- |
| **Unadjusted Raw (`raw`)** | $P_{t_0}^{\text{raw}}$ | `¥12.00` | `+66.67%` (`12 → 20`) | Artificial `-25%` & `-40%` crash gaps on ex-dividend mornings |
| **Additive `qfq` (pulled in 2021)** | $12.00 - 5.00$ | `¥7.00` | `+185.71%` (`7 → 15+5?` No: `7 → 15 = +114.29%`) | Distorts pre-2020 percentage return magnitude (`8/7` vs `8/12`) |
| **Additive `qfq` (pulled in 2026)** | $12.00 - 5.00 - 10.00$ | **`-¥3.00`** | **Undefined / Sign Flip!** | Negative price breaks log returns, ATR ratios, and position sizing (`shares = cash / price < 0`!) |
| **Multiplicative `qfq` (pulled in 2026)** | $12.00 \times \frac{15}{20} \times \frac{15}{25}$ | `¥5.40` | `+66.67%` (`5.40 → 9.00`) | Preserves exact relative returns, **but absolute price level shifts every time a new dividend occurs** |
| **Cumulative `hfq` (`t_0 = 1.0000`)** | $12.00 \times 1.0000$ (`2026` becomes `18 × (20/15) × (25/15) = ¥40.00`) | `¥12.00` | `+66.67%` (`12.00 → 20.00`) | **Append-only & time-invariant**, but cannot be compared against nominal `¥1.00` face-value delisting rules |

Look closely at row 3 and row 4 in the table above:

1. **Additive `qfq` alters historical percentage returns using future dividends!** Between 2016 and the cum-dividend close in 2020, an investor who bought at `¥12.00` and sold before the 2020 ex-date at `¥20.00` earned **exactly `+66.67%`** (`¥8.00 / ¥12.00`). Yet in an additive `qfq` series pulled in 2021, the 2016 price is rewritten to `¥7.00` and the 2020 cum-dividend bar is rewritten to `¥15.00`, turning a `+66.67%` gain into **`+114.29%`**! Worse, because future high-dividend winners had larger subsequent cash payouts subtracted from their 2016 denominator, **additive `qfq` systematically inflates historical momentum and volatility on stocks that later became profitable cash cows**—a textbook look-ahead bias!
2. **Even multiplicative `qfq` breaks incremental database caches and nominal price filters!** Suppose your daily cron pipeline appends one new `qfq` bar every evening into SQLite without re-downloading full history. On the evening before an ex-dividend date, yesterday's stored `qfq` close is `¥25.00`. On the ex-dividend day, the stock opens flat in economic terms at `¥15.00` (`qfq = ¥15.00`). Because you did not retroactively rescale every pre-ex-date row by `15 / 25 = 0.60`, your incremental SQLite table suddenly records a fake `-40.0%` crash! Conversely, if you re-download full `qfq` history every night, any strategy containing a nominal price filter (such as *"exclude penny stocks below $5.00"* or China A-share *"avoid face-value delisting risk below ¥1.50"*) evaluates historical 2018 bars at `¥5.40` instead of their actual `¥12.00` exchange trade price.

---

## 2. Why Dynamic Window `qfq` vs. Raw `adj_factor` Matters for Technical Indicators

Can you simply run all technical indicators on back-adjusted (`hfq`) prices? Let us verify which operations are scale-invariant under multiplicative adjustment and which ones silently break:

- **Scale-Invariant on Multiplicative `hfq` (Safe, PROVIDED no splits/dividends occur *inside* a mixed raw/adjusted formula)**:
  - Pure price-ratio indicators: `SMA(20) / SMA(60)`, RSI, MACD percentage oscillator (`(EMA12 - EMA26) / EMA26`), Bollinger `%B`, and `N`-day log returns `ln(hfq_t / hfq_{t-N})`.
  - Why? Multiplying every price in window `[t-N, t]` by a constant anchor scalar $A_T$ cancels out in any homogeneous degree-zero ratio, **except** across an ex-date inside `[t-N, t]`—where `hfq` *correctly* bridges the corporate action so the moving average does not suffer a fake ex-dividend drop.
- **NOT Invariant on `hfq` or Static Full-History `qfq` (Dangerous Traps)**:
  1. **Nominal Price & Share-Lot Sizing**: In China A-shares, buy orders must be integer multiples of `100` shares (`1 lot`), and the **`¥5` minimum commission per order** depends on **unadjusted order notional** (`100 * raw_price * lots`). If a stock listed in 1998 has an unadjusted price of `¥22.00` (`1 lot = ¥2,200`) while its back-adjusted `hfq` price is `¥1,840.00` (`1 lot = ¥184,000`), sizing lots or commission floors off `hfq` misstates your order size by **83x** and completely hides the `¥5` minimum-commission trap!
  2. **VWAP & Turnover Sanity Checks**: Mixing `hfq` close with raw `amount / volume` (which is always in unadjusted exchange currency) produces garbage ratios.
  3. **Tick-Rounded Price Limits (`涨跌停价`)**: In China A-shares, the exchange computes today's upper and lower price bands from yesterday's **unadjusted** settlement/close price (`pre_close`), rounded to two decimal places (`¥0.01`):
     $$P_{\text{limit\_up}} = \text{round\_half\_up}\left(P_{\text{pre\_close}}^{\text{raw}} \times (1 + L),\; 2\right)$$
     where $L = 0.10$ for Main Board, $0.20$ for ChiNext (`300xxx`) and STAR (`688xxx`), $0.30$ for BSE (`8xxxxx`), and $0.05$ for `ST / *ST` shares. On a `¥3.33` stock with a `10%` limit, `3.33 * 1.10 = 3.663` rounds to `¥3.66`, which is an effective daily return cap of **`+9.9099%`**, NOT `+10.00%`! A naive filter checking `ret >= 0.0995` misses the limit-up lock completely and executes an impossible simulated buy on a one-word limit-up board (`一字涨停`).

---

## 3. Production Schema: Store Raw OHLCV + Cumulative `adj_factor`

Institutional data pipelines (including Qlib binary stores and clean SQLite/Parquet research warehouses) **never store `qfq` as primary truth**. Instead, store **unadjusted exchange bars** alongside a monotonically updated **cumulative adjustment factor (`adj_factor`)**:

1. **Raw columns**: `trade_date`, `open_raw`, `high_raw`, `low_raw`, `close_raw`, `pre_close_raw`, `volume_shares`, `amount_ccy`, `is_st`.
2. **Adjustment column**: `adj_factor`, defined recursively from listing day ($F_0 = 1.0$) via the official exchange ex-right reference price (`pre_close_raw` on morning $t$, which already reflects yesterday's dividends, splits, and rights issues):
   $$F_t = F_{t-1} \times \frac{P_{t-1}^{\text{close\_raw}}}{P_t^{\text{pre\_close\_raw}}}$$
3. **As-of Point-in-Time Dynamic `qfq` at Decision Bar $\tau$**: Whenever a researcher or signal engine seated at historical date $\tau$ needs prices anchored to $\tau$'s real market level without peeking into post-$\tau$ dividends ($t > \tau$), rebase on the fly using only $F_\tau$:
   $$P_{t \mid \tau}^{\text{qfq}} = P_t^{\text{raw}} \times \frac{F_t}{F_\tau} \quad (\forall t \le \tau)$$

Notice three remarkable properties of this architecture:
- **Zero evening backfill rewrites**: Appending today's bar requires reading yesterday's `close_raw` and today's `pre_close_raw` to append a single float $F_t$. Historical rows never mutate.
- **Strictly positive prices**: Because $P_{t-1}^{\text{close\_raw}} > 0$ and $P_t^{\text{pre\_close\_raw}} > 0$, $F_t$ is strictly positive forever—eliminating negative `qfq` prices by construction.
- **Exact microstructure execution**: Signal ratios run on `close_raw * adj_factor`, while order lot sizing (`100` shares), `¥5` minimum commission checks, and tick-exact limit-up/limit-down filters run simultaneously on `close_raw` and `pre_close_raw`!

---

## 4. Runnable Offline Python Audit Script: Catching Negative `qfq`, Look-Ahead Drift & Limit-Tick Errors

Save and run the standalone script below (`python audit_adj_factor.py`). It requires only `pandas` and `numpy` (plus Python's built-in `decimal` module for exact exchange half-up rounding), makes **zero network calls**, reproduces all three `qfq`/`hfq` traps deterministically, and demonstrates the clean dual-column pipeline:

```python
"""Offline audit of qfq/hfq corporate-action traps and exact A-share limit-tick checks."""
from decimal import Decimal, ROUND_HALF_UP
import numpy as np
import pandas as pd


def round_tick_rmb(price: float) -> float:
    """China A-share exchange tick rounding: half-up to ¥0.01."""
    return float(Decimal(str(price)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def compute_limit_prices(pre_close_raw: float, board_limit: float = 0.10) -> tuple[float, float]:
    """Exact upper and lower exchange price limits from unadjusted pre_close."""
    up = round_tick_rmb(pre_close_raw * (1.0 + board_limit))
    down = round_tick_rmb(pre_close_raw * (1.0 - board_limit))
    return up, down


def build_synthetic_dividend_history() -> pd.DataFrame:
    """Constructs a 6-bar synthetic high-dividend & low-priced stock ledger."""
    rows = [
        # date, close_raw, cash_div_per_share, split_ratio (1.0 = no split), is_st
        ("2018-06-15", 4.20, 0.00, 1.0, False),
        ("2018-06-18", 3.33, 0.00, 1.0, False),
        ("2018-06-19", 3.66, 0.00, 1.0, False),  # Exact +10% limit-up from 3.33! (3.663 -> 3.66)
        ("2021-05-20", 14.00, 2.50, 1.0, False), # Ex-dividend ¥2.50 on morning of 2021-05-20
        ("2024-05-20", 18.00, 3.00, 1.0, False), # Ex-dividend ¥3.00 on morning of 2024-05-20
        ("2026-12-29", 16.50, 0.00, 1.0, False),
    ]
    df = pd.DataFrame(
        rows,
        columns=["trade_date", "close_raw", "cash_div", "split_ratio", "is_st"],
    )

    # Derive official exchange pre_close_raw from prior close & corporate action on ex-date
    pre_closes = [df.loc[0, "close_raw"]]
    for i in range(1, len(df)):
        prev_c = df.loc[i - 1, "close_raw"]
        ex_ref = round_tick_rmb((prev_c - df.loc[i, "cash_div"]) / df.loc[i, "split_ratio"])
        pre_closes.append(ex_ref)
    df["pre_close_raw"] = pre_closes

    # 1. Broken Additive qfq (legacy terminal subtraction anchored at 2026-12-29)
    future_cum_div = df["cash_div"].iloc[::-1].cumsum().iloc[::-1].shift(-1, fill_value=0.0)
    df["qfq_additive_2026"] = df["close_raw"] - future_cum_div

    # 2. Institutional Multiplicative Cumulative adj_factor (append-only, F_0 = 1.0)
    factors = [1.0]
    for i in range(1, len(df)):
        ratio = df.loc[i - 1, "close_raw"] / df.loc[i, "pre_close_raw"]
        factors.append(factors[-1] * ratio)
    df["adj_factor"] = factors
    df["hfq_close"] = df["close_raw"] * df["adj_factor"]

    # Point-in-time qfq anchored at bar index 2 (2018-06-19) vs full-history 2026 anchor
    df["qfq_pit_2018"] = df["hfq_close"] / df.loc[2, "adj_factor"]
    df["qfq_static_2026"] = df["hfq_close"] / df.loc[len(df) - 1, "adj_factor"]

    # 3. Exact limit-up detection vs naive 9.95% return threshold
    limits = [compute_limit_prices(pc, 0.05 if st else 0.10) for pc, st in zip(df["pre_close_raw"], df["is_st"])]
    df["limit_up_raw"] = [lu for lu, _ in limits]
    df["hit_limit_up_exact"] = np.isclose(df["close_raw"], df["limit_up_raw"], atol=1e-6)
    df["naive_ret_pct"] = (df["hfq_close"].pct_change() * 100.0).round(4)
    df["hit_limit_up_naive_995"] = df["naive_ret_pct"] >= 9.95
    return df


if __name__ == "__main__":
    audit_df = build_synthetic_dividend_history()
    print("=== Corporate Action & Limit-Up Audit ===")
    cols = [
        "trade_date",
        "pre_close_raw",
        "close_raw",
        "qfq_additive_2026",
        "qfq_static_2026",
        "naive_ret_pct",
        "hit_limit_up_naive_995",
        "hit_limit_up_exact",
    ]
    print(audit_df[cols].to_string(index=False))

    neg_count = int((audit_df["qfq_additive_2026"] <= 0).sum())
    missed_limits = int((audit_df["hit_limit_up_exact"] & ~audit_df["hit_limit_up_naive_995"]).sum())
    print(f"\n[DIAGNOSTIC] Negative/zero additive qfq bars detected: {neg_count}")
    print(f"[DIAGNOSTIC] Real limit-up bars missed by naive >=9.95% return check: {missed_limits}")
```

Look at what this deterministic offline audit proves on the `2018-06-18` (`¥3.33`) to `2018-06-19` (`¥3.66`) bar:
- Because future 2021 (`¥2.50`) and 2024 (`¥3.00`) dividends total `¥5.50`, the additive `qfq` series pulled in 2026 rewrites the `2018-06-18` close from `¥3.33` to **`-¥2.17`**—breaking log returns and turning a positive `+9.91%` limit-up rally into a nonsensical negative-denominator ratio!
- Even on clean multiplicative `hfq` prices, `3.66 / 3.33 - 1 = +9.9099%`. Any backtest that checks `pct_change() >= 0.0995` fails to recognize that `¥3.66` is a hard `10%` exchange limit-up lock (`round_half_up(3.33 * 1.10, 2) == 3.66`) where live buy orders sit unfilled in the limit queue!

---

## 5. Quantifying the Execution Haircut & Engineering Checklist

How much Paper CAGR do unmodeled limit-up blocks, dynamic `qfq` leakage, and wrong lot/commission sizing actually cost?
- In our **[Quant Backtest Reality-Check & Execution-Drag Calculator](https://tomyin1314.github.io/aiquantnav-guides/tools/quant-backtest-slippage-survivorship-calculator.html)**, blocking just **3.0% of buy signals at limit-up** and trapping **2.5% of sell exits at limit-down** on a `25x` annual-turnover A-share micro-cap portfolio imposes **543.8 bps (`5.44%/year`)** of pure adverse-selection drag—before adding `120 bps/year` of `qfq`/PIT look-ahead leakage or the `¥5` minimum order commission!

### Five-Point Production Checklist Before Running Any Equity Backtest

1. **Never persist `qfq` in your database**: Store unadjusted `OHLCV` + `pre_close_raw` + `adj_factor` (see our [Market Data APIs Comparison](https://aiquantnav.com/en/guides/data-sources-compare) for vendor-specific adjustment endpoints across AKShare, Tushare Pro, OpenBB, and EODHD).
2. **Assert strict positivity**: Add a pre-backtest gate `assert (df["close_raw"] > 0).all() and (df["adj_factor"] > 0).all()` to catch corrupted upstream feeds immediately.
3. **Evaluate signals on multiplicative adjusted series, execute orders on unadjusted prices**: Compute continuous returns and moving averages on `close_raw * (adj_factor / adj_factor_asof_t)`, then pass `close_raw` (or next-bar `open_raw`) to your execution simulator for `100`-share board-lot rounding and `¥5` minimum fee calculation.
4. **Check tradability against tick-rounded `pre_close_raw`**: Reconstruct exact `5%` (`ST`), `10%` (Main Board), and `20%` (ChiNext/STAR) price limits using `Decimal("0.01")` `ROUND_HALF_UP`, and block simulated buy fills when `high_raw == low_raw == limit_up_raw` (one-word limit lock).
5. **Cross-verify with an event-driven engine and offline paper ledger**: Once a vectorized factor screen passes our [Backtest Reality-Check Calculator](../../tools/quant-backtest-slippage-survivorship-calculator.html), replay fills inside an actively maintained event-driven engine from [AIQuantNav's 9-Framework Benchmark](https://aiquantnav.com/en/guides/backtest-frameworks-compare) and log forward signals in an [Offline SQLite Paper-Trading Ledger](https://aiquantnav.com/en/guides/paper-trading).

---

*Disclosure (AI-assisted): This quantitative data-engineering guide was prepared with AI-assisted drafting and verified against deterministic offline Python (`pandas` / `numpy`) simulation scripts by the [AIQuantNav](https://aiquantnav.com/en) team. All numerical examples use synthetic corporate-action ledgers strictly for software debugging and educational research, and do not constitute financial or investment advice.*
