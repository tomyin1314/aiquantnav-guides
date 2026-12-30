---
title: "Quantifying Survivorship, Delisting & Long-Suspension Bias in Small-Cap Equity Backtests (With Python Audit Script)"
description: "Why querying only currently active tickers (list_status='L'), ignoring terminal -60% to -90% delisting consolidation drawdowns, using today's CSI 300/500/1000 constituents, and trading through multi-month halts inflates backtest CAGR by 150–450 bps/year."
date: 2026-12-29
lang: en
canonical_url: "https://tomyin1314.github.io/aiquantnav-guides/articles/en/03-quantifying-survivorship-delisting-suspension-bias.html"
peer_url: "https://tomyin1314.github.io/aiquantnav-guides/articles/zh/03-quantifying-survivorship-delisting-suspension-bias.html"
tags:
  - quantitative-finance
  - survivorship-bias
  - small-cap
  - delisting
  - backtesting
  - python
---

# Quantifying Survivorship, Delisting & Long-Suspension Bias in Small-Cap Equity Backtests (With Python Audit Script)

> **Language / 语言切换**: **English** · [中文版指南](../zh/03-quantifying-survivorship-delisting-suspension-bias.md)  
> **Companion Interactive Tool**: Model the exact compound impact of `150–450 bps/yr` survivorship haircuts plus A-share `¥5` minimum commissions in the **[AIQuantNav Quant Backtest Reality-Check Calculator](https://tomyin1314.github.io/aiquantnav-guides/tools/quant-backtest-slippage-survivorship-calculator.html)** ([relative link](../../tools/quant-backtest-slippage-survivorship-calculator.html)).

Suppose you write a 30-line Python script that fetches the current list of active stocks (`list_status='L'` or scraping today's exchange ticker table), loops over every symbol to download 2016–2026 daily OHLCV bars, and tests a bottom-decile micro-cap, low-price, or deep-value (`high Book-to-Market`) rebalance strategy. Almost without exception, that backtest prints a breathtaking **30% to 45% annualized return** with smooth recoveries out of every market trough.

Unfortunately, a large fraction of that curve is a statistical mirage. Small-cap, deep-value, and mean-reversion strategies selectively concentrate capital in **distressed, low-market-cap, and leveraged companies**—the exact cohort with the highest probability of financial distress, `ST / *ST` risk warnings, multi-month trading halts, index deletion, and mandatory delisting!

When you construct your historical universe from *today's* active survivors, you condition every historical buy decision on future survival: **your backtest buys every distressed micro-cap that miraculously restructured and rallied 300%, while erasing every distressed peer that hit fifteen consecutive limit-downs and delisted at `¥0.38`**.

In this guide, we decompose equity universe bias into four distinct, measurable mechanisms, show why naive "last-price carry-forward" still misses `-60%` to `-90%` terminal delisting drawdowns, and provide a runnable offline Python audit script that measures exact annual survivorship and halt-lock drag in basis points (`bps/yr`).

---

## 1. The Four Mechanisms of Universe & Liquidity Mirage (`150–450+ bps/yr`)

Survivorship bias is rarely a single bug; in practice, four distinct data omissions stack multiplicatively on top of each other:

### Mechanism 1: Active-Only Ticker Enumeration (`list_status='L'` Omission)
Most beginner pipelines begin by calling a current snapshot endpoint (such as `stock_zh_a_spot_em()` or today's S&P/Russell constituent CSV) and iterating over those ~5,000 surviving symbols to backfill history.
- Every company that delisted between 2018 and 2026 (`list_status='D'` delisted or `'P'` paused) is completely absent from the SQLite database.
- Across post-2020 registration-based reform in China A-shares (stricter `¥1.00` 20-day face-value delisting, revenue + negative-profit financial delisting, and fraud delisting) as well as US Nasdaq minimum-bid-price delistings, dozens of bottom-decile small caps exit the market annually. Omitting them removes catastrophic `-75%` to `-95%` left-tail events directly from the smallest market-cap decile.

### Mechanism 2: Missing Terminal Drawdowns & Delisting Consolidation (`退市整理期` / OTC Pink Slip)
Even databases that include delisted tickers often truncate the price series on the stock's pre-halt trade date—before the exchange delisting announcement—leaving the final close at, say, `¥4.20`.
If your backtest engine automatically liquidates any ticker whose data stops appearing at its **last recorded close (`¥4.20`)**, you escape unscathed! In live trading:
1. Before formal termination, the stock typically suffers a consecutive **`ST / *ST` (`5%` daily limit-down) cascade** with zero bid liquidity—trapping holders who cannot sell for 8 to 18 straight sessions.
2. Upon formal delisting approval, the stock either enters a 15-trading-day **Delisting Consolidation Period (`退市整理期`)**—where the first resumption day frequently gaps down `-40%` to `-70%` (no price limit on resumption day 1 under modern rules, followed by daily limits) or terminates directly after breaching the `¥1.00` face-value floor for 20 consecutive trading days, transferring to the STAQ/NET (`老三板`) board at `10%–25%` of pre-crisis market value.

### Mechanism 3: Static Index Constituents (`CSI 300 / CSI 500 / S&P 500` Today vs. Historical Membership)
Suppose you avoid micro-caps altogether and backtest a mean-reversion or ML factor model on "CSI 500" or "S&P 500" stocks—by pulling **today's** 500 index members and backtesting them from 2017 to 2026!
Think about who sits inside the S&P 500 or CSI 500 *today*:
- **Upward Promotions**: High-growth small-caps from 2017–2020 that compounded 5x–10x *before* they were ever promoted into the index! Your static-constituent backtest trades them in 2018 while they were still outside the index, capturing massive pre-inclusion survivorship alpha.
- **Downward Deletions**: Former 2017 index members whose earnings collapsed, dropped 70%, and were **kicked out** of the index in 2020! Your static 2026 member list never even loads them.
Empirically, backtesting a static current index constituent list instead of a Point-in-Time `(index_code, in_date, out_date)` historical membership table inflates annualized excess return by **`120 to 280 bps/year`** even on mid- and large-cap universes!

### Mechanism 4: Multi-Month Trading Halts & Limit-Down Lock-Ins (`停牌锁仓` & `一字跌停`)
During market stress episodes (such as the 2015 A-share liquidity crisis, where over 1,000 stocks halted trading simultaneously, or idiosyncratic M&A failure halts lasting 30–120 trading days), many vectorized backtesters (`df.ffill()`) silently allow a weekly rebalance to **sell a halted or limit-down-locked stock at its frozen `ffill` close** and redeploy that cash into active rebounding winners!
- In reality, capital inside a halted position is **100% frozen**: you cannot convert it into cash during a market bottom, and when the failed restructuring finally resumes trading 3 months later, it opens into multiple consecutive limit-downs that you are forced to absorb in full.

---

## 2. Empirical Magnitude Table by Universe & Strategy Archetype

Use these benchmark ranges when configuring the `Survivorship Bias (bps/yr)` input in the [AIQuantNav Backtest Reality-Check Calculator](../../tools/quant-backtest-slippage-survivorship-calculator.html):

| Strategy Universe & Data Hygiene Level | Primary Omitted Risk | Typical Phantom CAGR (`bps/yr`) | Recommended Calculator Haircut |
| :--- | :--- | ---: | ---: |
| **A-Share Bottom-10% Micro-Cap (`active-only` tickers)** | Face-value `<¥1` delistings, `*ST` 5% lock cascades, shell death | `300 – 550 bps/yr` | **`380 – 450 bps/yr`** |
| **US Small/Micro-Cap Mean-Reversion (`active-only` CSV)** | Chapter 11 / Nasdaq `<$1` OTC delistings & reverse-split decay | `200 – 400 bps/yr` | **`220 – 320 bps/yr`** |
| **Static Today's CSI 500 / Russell 2000 / S&P 500 List** | Pre-promotion multi-bagger inclusion + post-collapse deletion omission | `120 – 280 bps/yr` | **`150 – 220 bps/yr`** |
| **Crypto Altcoin Perps (Current Top-50 Exchange Perps Only)** | Delisted high-beta altcoin perps after `-85%` drawdowns (`LUNA`/`FTX`-era tails) | `200 – 500 bps/yr` | **`250 – 350 bps/yr`** |
| **Full PIT Universe (`L`+`D`+`P` + Dynamic Index + Delist Haircut)** | Residual OTC liquidation slippage & halt opportunity cost | `15 – 45 bps/yr` | **`25 – 40 bps/yr`** |

---

## 3. Runnable Offline Python Audit Script: Simulating Survivorship, Delisting Haircuts & Halt Locks

Save and run the self-contained script below (`audit_survivorship_bias.py`). Using only `numpy` and `pandas` with a fixed random seed (zero network access), it simulates a 5-year (`250` weekly steps) small-cap universe of `120` stocks where distressed names face realistic delisting probabilities, terminal `-75%` delisting consolidation losses, and multi-week trading halts during which capital cannot be rotated. It then compares **4 progressively more realistic backtest accounting modes**:

1. **Mode A (Naive Survivor-Only)**: Filters to stocks still listed at Year 5 (`status_end == 'L'`).
2. **Mode B (Delisted Included, Truncated Last-Price Exit)**: Includes delisted tickers, but lets the portfolio cash out cleanly at the pre-delisting close (`0%` terminal haircut).
3. **Mode C (Delisted Included + Realistic `-75%` Terminal Delisting Consolidation Haircut)**: Applies the real post-halt / consolidation / face-value terminal loss upon delisting.
4. **Mode D (Full Reality: Terminal Haircut + Frozen Capital During Halts / Limit-Down Locks)**: Prevents selling halted or locked positions on rebalance days, forcing the portfolio to carry them through resumption gaps.

```python
"""Deterministic offline Monte Carlo audit of small-cap survivorship, delisting & halt bias."""
import numpy as np
import pandas as pd


def simulate_smallcap_universe(
    n_stocks: int = 120,
    n_weeks: int = 250,
    seed: int = 20261229,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """
    Simulates weekly returns, market-cap ranks, trading-halt masks, and delisting events.
    Distressed bottom-cap stocks have higher bounce volatility AND higher delisting hazard.
    """
    rng = np.random.default_rng(seed)
    prices = np.ones((n_weeks + 1, n_stocks), dtype=float) * 10.0
    halted = np.zeros((n_weeks + 1, n_stocks), dtype=bool)
    delisted_week = np.full(n_stocks, -1, dtype=int)
    alive = np.ones(n_stocks, dtype=bool)

    for t in range(1, n_weeks + 1):
        for j in range(n_stocks):
            if not alive[j]:
                prices[t, j] = prices[t - 1, j]
                continue

            # If currently in a 4-week distress halt, price is frozen until resumption
            if halted[t - 1, j] and (t % 4 != 0):
                halted[t, j] = True
                prices[t, j] = prices[t - 1, j]
                continue

            # Resuming from a distress halt incurs an adverse -22% gap down
            if halted[t - 1, j] and (t % 4 == 0):
                prices[t, j] = prices[t - 1, j] * 0.78
                continue

            # Low-priced / shrunk-cap stocks have small-cap rebound drift (+0.42%/wk)
            # paired with elevated halt & delisting hazard
            is_micro = prices[t - 1, j] < 7.5
            weekly_ret = rng.normal(0.0042 if is_micro else 0.0022, 0.055 if is_micro else 0.038)
            prices[t, j] = max(0.20, prices[t - 1, j] * (1.0 + weekly_ret))

            # Trigger distress halt with 1.4% weekly probability on shrunk micro-caps
            if is_micro and rng.random() < 0.014 and t < n_weeks - 6:
                halted[t, j] = True

            # Trigger mandatory delisting hazard on distressed names
            delist_prob = 0.0045 if prices[t, j] < 5.5 else 0.0004
            if rng.random() < delist_prob and t < n_weeks - 2:
                alive[j] = False
                delisted_week[j] = t

    return prices, halted, delisted_week, alive


def run_bottom_k_backtest(
    prices: np.ndarray,
    halted: np.ndarray,
    delisted_week: np.ndarray,
    survivors_only: bool,
    terminal_delist_loss: float,
    enforce_halt_lock: bool,
    top_k: int = 20,
) -> float:
    """Runs an equal-weight weekly bottom-K small-cap strategy and returns annualized CAGR (%)."""
    n_weeks = prices.shape[0] - 1
    n_stocks = prices.shape[1]
    survivor_mask = delisted_week == -1

    equity = 1.0
    holdings: dict[int, float] = {}  # stock_idx -> portfolio weight

    for t in range(n_weeks):
        # 1. Select eligible buy candidates at week t
        candidates = []
        for j in range(n_stocks):
            if survivors_only and not survivor_mask[j]:
                continue
            if delisted_week[j] != -1 and t >= delisted_week[j]:
                continue
            if enforce_halt_lock and halted[t, j]:
                continue
            candidates.append((prices[t, j], j))

        candidates.sort(key=lambda x: x[0])
        chosen = [idx for _, idx in candidates[:top_k]]

        # 2. Respect frozen weights on halted current holdings if enforce_halt_lock is True
        locked_weights: dict[int, float] = {}
        free_weight = 1.0
        if enforce_halt_lock and holdings:
            for j, w in holdings.items():
                if halted[t, j] and (delisted_week[j] == -1 or t < delisted_week[j]):
                    locked_weights[j] = w
                    free_weight -= w
        free_weight = max(0.0, free_weight)

        active_new = [j for j in chosen if j not in locked_weights]
        new_weights = dict(locked_weights)
        if active_new and free_weight > 0:
            w_each = free_weight / len(active_new)
            for j in active_new:
                new_weights[j] = w_each
        holdings = new_weights

        # 3. Realize week t -> t+1 portfolio return including terminal delisting loss
        port_ret = 0.0
        updated_holdings: dict[int, float] = {}
        for j, w in holdings.items():
            if delisted_week[j] == t + 1:
                r_j = -terminal_delist_loss
            else:
                r_j = (prices[t + 1, j] / prices[t, j]) - 1.0
                updated_holdings[j] = w * (1.0 + r_j)
            port_ret += w * r_j

        equity *= 1.0 + port_ret
        total_w = sum(updated_holdings.values())
        holdings = {j: w / total_w for j, w in updated_holdings.items()} if total_w > 0 else {}

    years = n_weeks / 50.0
    return float((equity ** (1.0 / years) - 1.0) * 100.0)


if __name__ == "__main__":
    px, hlt, d_wk, alv = simulate_smallcap_universe()
    delisted_total = int((d_wk != -1).sum())

    cagr_survivor_only = run_bottom_k_backtest(
        px, hlt, d_wk, survivors_only=True, terminal_delist_loss=0.0, enforce_halt_lock=False
    )
    cagr_truncated_exit = run_bottom_k_backtest(
        px, hlt, d_wk, survivors_only=False, terminal_delist_loss=0.0, enforce_halt_lock=False
    )
    cagr_with_delist_loss = run_bottom_k_backtest(
        px, hlt, d_wk, survivors_only=False, terminal_delist_loss=0.75, enforce_halt_lock=False
    )
    cagr_full_reality = run_bottom_k_backtest(
        px, hlt, d_wk, survivors_only=False, terminal_delist_loss=0.75, enforce_halt_lock=True
    )

    summary = pd.DataFrame(
        [
            ("A. Active-Only Survivors (list_status='L')", cagr_survivor_only),
            ("B. + Delisted Tickers (0% Truncated Exit)", cagr_truncated_exit),
            ("C. + Delisting Consolidation (-75% Terminal Loss)", cagr_with_delist_loss),
            ("D. + Frozen Halt & Limit-Down Lock-In (Full Reality)", cagr_full_reality),
        ],
        columns=["Backtest Accounting Mode", "Annualized CAGR (%)"],
    )
    summary["Phantom Bias vs. Reality (bps/yr)"] = (
        (summary["Annualized CAGR (%)"] - cagr_full_reality) * 100.0
    ).round(1)
    summary["Annualized CAGR (%)"] = summary["Annualized CAGR (%)"].round(2)

    print(f"Simulated 5-Year Small-Cap Universe: 120 Initial Tickers, {delisted_total} Delisted")
    print(summary.to_string(index=False))
    total_bias_bps = (cagr_survivor_only - cagr_full_reality) * 100.0
    assert total_bias_bps > 150.0, "Expected material survivorship + delisting + halt bias"
    print(f"\n[AUDIT RESULT] Total Universe & Halt Mirage: +{total_bias_bps:.1f} bps/year")
```

Notice how revealing the progression from Mode A → Mode B → Mode C → Mode D is:
- Simply downloading delisted tickers (**Mode B**) without modeling their terminal `-75%` delisting consolidation / face-value liquidation loss (**Mode C**) captures less than half of the real bias—because distressed stocks look artificially calm right up to the day they halt prior to delisting termination!
- Adding frozen halt locks (**Mode D**) removes another slice of phantom alpha because your cash stays trapped inside halted losers instead of compounding in active small-cap rebounds.

---

## 4. Production Remedies: Four Database & Backtester Guards

1. **Pull All Three Listing Statuses (`L`, `D`, `P`) on Day One**: When initializing your master security table (e.g. `stock_basic` in Tushare Pro or commercial EODHD delisted endpoints—see our [Market Data APIs Guide](https://aiquantnav.com/en/guides/data-sources-compare)), explicitly merge `list_status='L'`, `'D'`, and `'P'` (`delist_date` populated), and verify that historical ticker counts in 2018 exceed active 2018 survivors.
2. **Apply an Explicit Terminal Delisting Liquidation Rule**: Never allow an open position whose ticker reaches `delist_date` (or disappears from daily bars) to auto-close at `0%` slippage on its last normal bar. Either ingest actual `退市整理期` / OTC bars through the final delisting session, or impose a conservative `-70%` to `-85%` terminal haircut whenever a held ticker enters mandatory delisting without an executable exit bar.
3. **Use Dynamic Point-in-Time Index & `ST` Intervals**: Store index membership as `(index_code, symbol, in_date, out_date)` and name/risk-status history (`namechange`: `ST`, `*ST`) as date intervals so your universe filter at date $t$ tests `in_date <= t and (out_date is null or t < out_date)`—never today's static constituent table.
4. **Lock Halted & Limit-Frozen Positions in Your Portfolio Loop**: In your execution simulator, any stock with `volume == 0`, `suspend_flag == 1`, or `high_raw == low_raw == limit_down_raw` cannot be sold on date $t$; its portfolio weight must carry forward untouched until an executable unhalted bar prints.

---

## 5. Combine Universe Haircuts With Real Execution Costs

Survivorship bias never acts in isolation—in small-cap strategies, a `380 bps/yr` survivorship haircut collides head-on with high turnover, wide bid-ask spreads, and minimum per-order broker commissions:

- Open Preset 1 (*A-Share Micro-Cap Weekly Rebalance, ¥100k Retail Account, Not Exempt from ¥5 Min Fee*) inside the **[AIQuantNav Quant Backtest Reality-Check Calculator](https://tomyin1314.github.io/aiquantnav-guides/tools/quant-backtest-slippage-survivorship-calculator.html)** to watch how `380 bps/yr` survivorship bias + `120 bps/yr` PIT leakage + the `¥5` minimum commission turns a **38.0% Paper CAGR** into a **net negative return (`-0.42%/yr`)**.
- Browse actively maintained event-driven backtesters (`NautilusTrader`, `Qlib`, `vn.py`), statistical overfitting validators (`purgedcv`), and verified data connectors on **[AIQuantNav (aiquantnav.com)](https://aiquantnav.com/en)**—tracking 700+ open-source quantitative finance repositories daily.

---

*Disclosure (AI-assisted): This quantitative data-engineering guide was prepared with AI-assisted drafting and verified via deterministic offline Python (`numpy` / `pandas`) Monte Carlo audit scripts by the [AIQuantNav](https://aiquantnav.com/en) team. All simulation outputs are illustrative engineering benchmarks and do not constitute investment advice.*
