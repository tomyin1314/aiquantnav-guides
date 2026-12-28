# Market Data APIs for Quantitative Backtesting: Global & China A-Share Comparison (2026)

> Companion guide to **[AIQuantNav Data Sources Comparison (EN)](https://aiquantnav.com/en/guides/data-sources-compare)** · **[2026 Live Market Data Benchmark (EN)](https://aiquantnav.com/en/guides/free-market-data-benchmark)** · **[中文实测误差报告](https://aiquantnav.com/guides/free-market-data-benchmark)**

## Quick Comparison Matrix

| Provider / Library | Coverage | Auth & Cost | Strengths | Key Caveats |
| :--- | :--- | :--- | :--- | :--- |
| **AKShare** | China A-shares, HK, US, futures, ETFs, macro | Free, no token | Fastest zero-cost start for China datasets | Upstream endpoints differ on volume units (`lots` vs `shares`), adjustment math (`qfq` additive vs multiplicative), and proxy reliability (see [AKShare TX Volume Audit](https://aiquantnav.com/en/guides/akshare-tx-volume-replay) / [中文版](https://aiquantnav.com/guides/akshare-tx-volume-replay)) |
| **Tushare Pro** | China A-shares, financials, fund holdings | Token + points tier | Stable schema, rich financial statements & adjustment factors | Rate limits & point thresholds for full historical pull ([Tushare vs AKShare](https://aiquantnav.com/en/guides/tushare-vs-akshare)) |
| **yfinance** | Global stocks, ETFs, FX | Free (unofficial) | Zero-setup prototyping; closely matches EODHD on active US closes | Unofficial scraper; delisted tickers return 0 rows (`ATVI`, `SIVB`, `600086.SS`); SSE `.SS` tickers had stale `volume=0` bars on `2024-07-05` and suspended dates |
| **OpenBB** | Multi-vendor aggregation layer | Open-source SDK + provider API keys | Consistent Python data model across FMP, Polygon, FRED, SEC, etc. | Still requires underlying provider keys for institutional-grade feeds |
| **EODHD** | 60+ global exchanges | Commercial API key (`demo` token for 6 US tickers) | Clean splits/dividends & fundamentals at indie-friendly pricing | Commercial plan needed for full historical bulk pulls ([EODHD Guide](https://aiquantnav.com/en/guides/eodhd-data)) |

## Reproducible Live Benchmark Summary (Run 2026-12-28)

Script: [`scripts/market_data_benchmark.py`](../scripts/market_data_benchmark.py) · Raw outputs: [`data/benchmark-summary-2026-12-28.json`](../data/benchmark-summary-2026-12-28.json), [`data/benchmark-us-2026-12-28.csv`](../data/benchmark-us-2026-12-28.csv), [`data/benchmark-cn-2026-12-28.csv`](../data/benchmark-cn-2026-12-28.csv), [`data/benchmark-delisted-2026-12-28.csv`](../data/benchmark-delisted-2026-12-28.csv).

Environment: Python `3.14.0`, `pandas 2.3.3`, `yfinance 1.7.0`, `akshare 1.17.95`, `requests 2.32.5`, window `2024-01-01..2026-12-25` (with local HTTP proxy configured).

1. **US Equities & ETF (`yfinance` vs `EODHD demo`, 749 trading days across `AAPL`, `MSFT`, `AMZN`, `TSLA`, `MCD`, `VTI`)**:
   - **Trading calendar**: `749/749` exact match on all 6 tickers (`0` missing dates).
   - **Prices & 3-year total return**: max adjusted close diff `0.004–0.283 bps`; 3-year total return agrees to **`0.0000pp`** on all 5 equities and **`0.0005pp`** on `VTI`.
   - **Volume**: `AAPL` & `MCD` matched `100%` exactly, while `MSFT`, `AMZN`, `TSLA`, and `VTI` diverged slightly on most days (median `0.0001%–0.0008%`, max single-day gap **`8.60%`** on `VTI` and **`2.93%`** on `AMZN`).
2. **China A-Shares (`AKShare Sina` vs `AKShare Tencent` vs `yfinance .SS/.SZ`, 6 tickers across 4 boards)**:
   - **Additive vs multiplicative `qfq` distortion**: On dividend-paying A-shares, `AKShare Tencent qfq` inflated 3-year cumulative returns by **`+16.37pp`** on `sz000651` (`+66.93%` vs `yfinance +50.56%` / `Sina qfq +50.32%`), **`+12.03pp`** on `sz000001`, **`+11.47pp`** on `sh601318`, and **`+9.53pp`** on `sz300750`. On zero-dividend `sh688981` (SMIC), all 4 adjusted series matched identically at **`+118.0891%`**.
   - **STAR Market vs Main Board volume units**: In `akshare 1.17.95`, `stock_zh_a_hist_tx` reports `sz000651`, `sz300533`, `sh600519` at `0.01x` Sina shares (100-share lots, mislabeled under `amount`), while `sh688981` (STAR Market) is already `1.0x` shares—proving why blind `volume * 100` corrupts STAR Market data. See [`scripts/akshare_volume_audit.py`](../scripts/akshare_volume_audit.py).
   - **`yfinance` SSE `.SS` zero-volume bars**: All three `.SS` stocks (`600519.SS`, `601318.SS`, `688981.SS`) had a stale `volume=0` bar on `2024-07-05` (e.g., `600519.SS` reported `1485.74` vs real `1453.00`, a `+32.74 RMB` error), plus `6` synthetic `volume=0` flat bars for SMIC's `2025-09-01..09-08` halt.
3. **Survivorship Bias (Delisted Tickers)**:
   - `yfinance` returned `0 rows` for all 4 delisted probes (`ATVI`, `SIVB`, `600086.SS`, `000018.SZ`); `AKShare Sina` raised `JSONDecodeError` (`0 rows`) on both delisted A-shares; only `AKShare Tencent` returned pre-delisting bars (`sh600086`: `265` rows, `sz000018`: `229` rows).
4. **Connectivity Footnotes (Observed Under Test Environment)**:
   - `AKShare EastMoney` (`push2his.eastmoney.com`) failed `6/6` with `ProxyError` under the default local proxy; `BaoStock` TCP login timed out at `10s`; `Stooq` legacy `/q/d/l/` CSV URL returned `HTTP 404`.

## Local Caching Best Practice

Never hit live public endpoints inside a backtest loop. Sync raw OHLCV + adjustment factors into a local SQLite or Parquet store once per trading day, validate missing dates/zero volumes/units, and run all backtests offline against your pinned snapshot.

- Full live benchmark report (EN): [https://aiquantnav.com/en/guides/free-market-data-benchmark](https://aiquantnav.com/en/guides/free-market-data-benchmark)
- Full live benchmark report (中文): [https://aiquantnav.com/guides/free-market-data-benchmark](https://aiquantnav.com/guides/free-market-data-benchmark)
- English local sync guide: [https://aiquantnav.com/en/guides/local-python-sqlite](https://aiquantnav.com/en/guides/local-python-sqlite)
- China A-share daily local sync guide: [https://aiquantnav.com/guides/astock-local-sync](https://aiquantnav.com/guides/astock-local-sync)
