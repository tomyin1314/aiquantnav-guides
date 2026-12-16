# Python Backtesting & Algorithmic Trading Frameworks (2026 Buyer & Maintainer Guide)

> Companion guide to **[AIQuantNav (aiquantnav.com)](https://aiquantnav.com/en/guides/backtest-frameworks-compare)** — tracking 700+ open-source quant repositories daily for GitHub commit health, star momentum, and licensing.

## Recommended Selection Order (Data → Backtest → Paper Trading → AI Agents)

1. **Validate your market data first** (corporate actions, survivorship bias, split/dividend adjustments, and volume scaling). See [Data Sources Compared](https://aiquantnav.com/en/guides/data-sources-compare) and our offline [AKShare Volume Replay Audit](https://aiquantnav.com/en/guides/akshare-tx-volume-replay).
2. **Choose a backtesting architecture matched to your frequency and asset class**:
   - **Vectorized research (`VectorBT`)**: Best when scanning thousands of indicator/parameter combinations quickly on clean OHLCV arrays. Watch out for lookahead bias when shifting signals.
   - **Event-driven production (`NautilusTrader`, `Lean`, `vn.py`)**: Best when realistic order books, slippage, multi-asset margin, and live-execution code parity matter.
   - **ML / Cross-sectional alpha (`Microsoft Qlib`)**: Best when managing factor datasets, rolling train/validation/test splits, LightGBM/PyTorch models, and portfolio top-k rebalance simulations.
   - **Minimal learning (`backtesting.py`)**: Cleanest syntax for testing your very first rule-based strategy in under 50 lines of Python.
3. **Run overfitting diagnostics before believing any Sharpe ratio**: Check Probabilistic Sharpe Ratio (PSR), Deflated Sharpe Ratio (DSR), and CSCV/PBO out-of-sample decay.
4. **Verify fills on a local paper-trading ledger** before connecting broker keys: see [Offline SQLite Paper-Trading Ledger Guide](https://aiquantnav.com/en/guides/paper-trading).

## Why Maintenance Health Matters in 2026

Static blog posts still recommend libraries whose last upstream release was years ago (`Backtrader`, original `Zipline` rather than maintained forks like `zipline-reloaded`). On [AIQuantNav](https://aiquantnav.com/en/), every repository displays:
- **Latest commit timestamp & archived status** pulled daily from GitHub
- **7-day & historical star velocity**
- **License classification** (MIT / Apache-2.0 / GPL / AGPL) so commercial and research teams avoid accidental license conflicts.

Browse all tracked backtesting frameworks: [https://aiquantnav.com/en/guides/backtest-frameworks-compare](https://aiquantnav.com/en/guides/backtest-frameworks-compare)
