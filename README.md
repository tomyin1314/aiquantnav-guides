# AIQuantNav Guides — Open-Source AI & Quantitative Trading Directory (700+ Daily-Tracked Repos)

> **Live searchable bilingual directory (EN / 中文)**: [https://aiquantnav.com/en](https://aiquantnav.com/en) · [中文版 https://aiquantnav.com/](https://aiquantnav.com/)
>
> **100% free, zero login required.** Tracks **700+ open-source quantitative trading, backtesting, market data API, portfolio optimization, and financial LLM agent repositories** daily from GitHub, Hugging Face, and `awesome-quant`—with automated star history, last-commit maintenance status, archived/stale flags, and license audits.

*Disclaimer: All tools, comparisons, and tutorials linked in this repository are strictly for software research and educational reference and do not constitute financial or investment advice.*

---

## Why AIQuantNav? (vs. Static Awesome Lists & Research Hubs)

Most static `awesome-quant` markdown lists accumulate unmaintained or archived Python libraries over time. AIQuantNav complements static lists with automated daily repository telemetry and bilingual practical guides:

| Directory / Resource | Scope | Maintenance & Star Tracking | Bilingual (EN + China A-Share / CN) | Access |
| :--- | :--- | :--- | :--- | :--- |
| **[AIQuantNav](https://aiquantnav.com/en)** | **700+ open-source quant & AI trading repos + 60+ hands-on guides** | **Daily automated GitHub star history, last-commit age & archived detection** | **Yes (full EN + ZH, covers AKShare/Tushare/QMT/PTrade + global)** | **100% free, no signup** |
| Awesome Quant (`wilsonfreitas/awesome-quant`) | Broad static curated list across languages | Manual PR updates | English only | Free on GitHub |
| Papers With Backtest | Academic strategy papers + backtest datasets | Focused on paper reproductions | English only | Web platform |
| OpenBB | Open-source financial data terminal & SDK | Active data platform (tool itself, not a cross-ecosystem directory) | English primary | Open-source + Hub |

👉 Deep dive: [AIQuantNav vs Awesome Quant, Papers With Backtest & OpenBB (EN)](https://aiquantnav.com/en/guides/aiquantnav-vs-quant-directories) · [中文对比](https://aiquantnav.com/guides/aiquantnav-vs-quant-directories) · Markdown guide: [`docs/open-source-quant-directories-2026.md`](docs/open-source-quant-directories-2026.md)

---

## 1. Python Backtesting & Trading Engines (2026 Maintenance Snapshot)

Is Backtrader still maintained in 2026? Many quant learners start with Backtrader, unaware that upstream maintenance stalled years ago. Below is a quick decision map linking to our full benchmark guide:

| Framework | Primary Strength | Core Stack | Best Fit | Deep Dive |
| :--- | :--- | :--- | :--- | :--- |
| **NautilusTrader** | Production-grade event-driven parity (same code for backtest & live) | Rust core + Python API | Serious systematic / crypto & multi-venue execution | [Backtesting Frameworks Compared](https://aiquantnav.com/en/guides/backtest-frameworks-compare) |
| **VectorBT** | Ultra-fast vectorized parameter sweeps & research notebooks | NumPy / Numba / Python | Rapid factor & parameter grid screening | [Backtesting Frameworks Compared](https://aiquantnav.com/en/guides/backtest-frameworks-compare) |
| **Microsoft Qlib** | End-to-end AI / ML factor modeling & quantitative investment pipeline | PyTorch / LightGBM / Python | ML alpha research & cross-sectional factor pipelines | [Qlib Quickstart Guide](https://aiquantnav.com/en/guides/qlib-start) |
| **vn.py** | Mature event-driven framework with deep China futures/A-share gateways | Python + C++ gateways | China domestic futures & CTP / broker workflows | [Backtesting Frameworks Compared](https://aiquantnav.com/en/guides/backtest-frameworks-compare) |
| **backtesting.py** | Minimal, readable event-driven API for learning | Pure Python | First single-asset strategy prototype | [Backtrader & Alternatives](https://aiquantnav.com/en/guides/backtrader-start) |
| **Backtrader** ⚠️ | Classic API & huge legacy tutorial base (upstream inactive) | Pure Python | Reading legacy tutorials; consider NautilusTrader / VectorBT for new projects | [Backtrader Guide](https://aiquantnav.com/en/guides/backtrader-start) |

📄 Detailed markdown reference: [`docs/backtesting-frameworks-2026.md`](docs/backtesting-frameworks-2026.md)

---

## 2. Market Data APIs (Global + China A-Share)

| Data Source | Markets | Cost / Key Requirement | Best Fit | Guide |
| :--- | :--- | :--- | :--- | :--- |
| **AKShare** | China A-shares, HK, US, futures, macro, funds | Free & open-source (no API key) | Fast Python research for China markets (verify unit & adjustment quirks!) | [AKShare Setup](https://aiquantnav.com/en/guides/akshare-data) · [Volume Replay Audit (EN)](https://aiquantnav.com/en/guides/akshare-tx-volume-replay) · [中文排障](https://aiquantnav.com/guides/akshare-tx-volume-replay) |
| **Tushare Pro** | China A-shares, fundamentals, financial statements | Points/tiered API token | Structured A-share financial statements & corporate actions | [Tushare vs AKShare](https://aiquantnav.com/en/guides/tushare-vs-akshare) |
| **yfinance** | Global equities, ETFs, FX | Free unofficial Yahoo wrapper | Quick prototyping & education (check `.SS` zero-volume bars & delisted gaps) | [Data Sources Compared](https://aiquantnav.com/en/guides/data-sources-compare) · [2026 Live API Benchmark](https://aiquantnav.com/en/guides/free-market-data-benchmark) |
| **OpenBB** | Multi-provider unified interface | Open-source SDK + provider keys | Unified Python schema across multiple vendors | [Data Sources Compared](https://aiquantnav.com/en/guides/data-sources-compare) |
| **EODHD** | 60+ global exchanges (EOD, fundamentals, splits) | Freemium / paid API key (`demo` token available) | Affordable commercial-grade global historical data | [EODHD Setup Guide](https://aiquantnav.com/en/guides/eodhd-data) · [2026 Live API Benchmark](https://aiquantnav.com/en/guides/free-market-data-benchmark) |

📄 Detailed markdown reference: [`docs/market-data-apis-china-global.md`](docs/market-data-apis-china-global.md)

---

## Runnable Verification Scripts & Raw Datasets (`scripts/` + `data/`)

All scripts below run with **zero personal API keys** and write reproducible CSV/JSON outputs:

| Script | What It Verifies | Companion Guide (EN / 中文) | Saved Snapshot |
| :--- | :--- | :--- | :--- |
| [`scripts/akshare_volume_audit.py`](scripts/akshare_volume_audit.py) | Cross-checks AKShare Sina / Tencent / EastMoney & `yfinance` daily volume units across 4 A-share boards (`sz000651`, `sz300533`, `sh600519`, `sh688981`) plus auxiliary `amount / volume` range checks | [AKShare Volume Replay (EN)](https://aiquantnav.com/en/guides/akshare-tx-volume-replay) · [中文版](https://aiquantnav.com/guides/akshare-tx-volume-replay) | [`data/akshare-volume-audit-2026-12-28.csv`](data/akshare-volume-audit-2026-12-28.csv) |
| [`scripts/market_data_benchmark.py`](scripts/market_data_benchmark.py) | 3-year (`2024–2026`) live error benchmark: US `yfinance` vs `EODHD demo` (`749` trading days, 6 tickers), China A-share adjusted-return drift (`qfq` vs `hfq` vs `Adj Close`, up to `+16.37pp` distortion), `yfinance` `.SS` zero-volume bars, and delisted survivorship checks (`ATVI`, `SIVB`, `sh600086`, `sz000018`) | [Free Market Data Benchmark (EN)](https://aiquantnav.com/en/guides/free-market-data-benchmark) · [中文实测报告](https://aiquantnav.com/guides/free-market-data-benchmark) | [`data/benchmark-summary-2026-12-28.json`](data/benchmark-summary-2026-12-28.json) |

```bash
pip install akshare yfinance pandas numpy requests
python scripts/akshare_volume_audit.py --out-csv data/akshare-volume-audit-local.csv
python scripts/market_data_benchmark.py --out-dir data/local-run
```

---

## 3. Portfolio Optimization, Overfitting Checks & Financial LLM Agents

- **Portfolio Optimization (`PyPortfolioOpt` vs `Riskfolio-Lib` vs `skfolio`)**: See [`docs/portfolio-optimization-and-llm-agents.md`](docs/portfolio-optimization-and-llm-agents.md) and [Open-Source Quant Tools by Job](https://aiquantnav.com/en/guides/quant-tools-list).
- **Backtest Overfitting & Statistical Validation**: **[purgedcv](https://aiquantnav.com/tool/purgedcv)** (scikit-learn-compatible Purged K-Fold, Embargo, Walk-Forward, CPCV, Deflated & Probabilistic Sharpe Ratio) and specialized microstructure/GPU tools **[Spectre](https://aiquantnav.com/en/tool/spectre)** (PyTorch GPU factor engine), **[PyLOB](https://aiquantnav.com/en/tool/pylob)** (Level 2 limit order book simulator), and **[Orderflow](https://aiquantnav.com/en/tool/orderflow)** (real-time crypto Footprint Candle aggregator).
- **Financial LLM Agents & Research Stacks**: **TradingAgents**, **TradingAgents-CN**, **Vibe-Trading**, **FinGPT**, **FinRobot**, **RD-Agent**, **Qlib** — see [`docs/bilingual-ai-finance-agents-directory-2026.md`](docs/bilingual-ai-finance-agents-directory-2026.md), [TradingAgents vs TradingAgents-CN vs Vibe-Trading](https://aiquantnav.com/en/compare/tradingagents-vs-tradingagents-cn-vs-vibe-trading), [Open-Source AI Quant Projects Ranked by Category](https://aiquantnav.com/en/guides/ai-quant-projects), and [Docker Deployment Guide](https://aiquantnav.com/en/guides/agent-docker-deploy).
- **China Broker Terminals (`QMT` vs `PTrade` vs `JoinQuant` / `RiceQuant`)**: [QMT vs PTrade Guide](https://aiquantnav.com/en/guides/qmt-vs-ptrade) · [6 Platforms Compared](https://aiquantnav.com/en/guides/quant-platforms-compare).

---

## 中文快速导航（AI 量化导航）

- **开源量化工具库首页（700+ 每日自动更新 Star 走势与维护状态）**：[https://aiquantnav.com/](https://aiquantnav.com/)
- **选型总纲**：[AI 量化工具怎么选：先数据、再回测、再模拟盘，最后才是 Agent](https://aiquantnav.com/guides/how-to-choose)
- **回测框架横评**：[九个开源量化回测框架对比](https://aiquantnav.com/guides/backtest-frameworks-compare)
- **行情数据对比与实测**：[免费行情接口实测误差报告（yfinance / AKShare / EODHD）](https://aiquantnav.com/guides/free-market-data-benchmark) · [AKShare 成交量差异排障记录](https://aiquantnav.com/guides/akshare-tx-volume-replay) · [Tushare vs AKShare](https://aiquantnav.com/guides/tushare-vs-akshare) · [数据源横评](https://aiquantnav.com/guides/data-sources-compare)
- **AI 量化项目榜单**：[GitHub 热门 AI 量化开源项目按用途分类](https://aiquantnav.com/guides/ai-quant-projects)
- **券商终端实测**：[QMT 与 PTrade 区别与开通门槛](https://aiquantnav.com/guides/qmt-vs-ptrade)
- **本地零依赖模拟盘账本**：[离线 Python + SQLite 模拟盘验证教程](https://aiquantnav.com/guides/paper-trading)

---

## License

Documentation and comparison tables in this repository are released under the [MIT License](LICENSE).

---

## Interactive Quant Backtest Reality-Check Calculator & Data Debugging Guides

- **Interactive Tool (EN / 中文 Instant Toggle)**: [Quant Backtest Reality-Check & Execution-Drag Calculator (A-Shares / US Equities / Crypto Perps)](https://tomyin1314.github.io/aiquantnav-guides/tools/quant-backtest-slippage-survivorship-calculator.html) · [Tools Hub](https://tomyin1314.github.io/aiquantnav-guides/tools/)
- **Guide 01 (Corporate Actions)**: [Forward-Adjusted (qfq) vs. Back-Adjusted (hfq) Price Traps (EN)](articles/en/01-price-adjustment-factor-traps-qfq-vs-hfq.md) · [前复权与后复权的隐蔽回测陷阱（中文）](articles/zh/01-price-adjustment-factor-traps-qfq-vs-hfq.md)
- **Guide 02 (Fundamental PIT)**: [Point-in-Time (nn_date vs. end_date) Financial Statement Traps (EN)](articles/en/02-point-in-time-financial-statement-lookahead-bias.md) · [财报因子回测中的未来函数与 PIT 双时间戳对齐（中文）](articles/zh/02-point-in-time-financial-statement-lookahead-bias.md)
- **Guide 03 (Survivorship & Halts)**: [Quantifying Survivorship, Delisting & Long-Suspension Bias (EN)](articles/en/03-quantifying-survivorship-delisting-suspension-bias.md) · [小微盘与多因子策略的幸存者偏差量化审计（中文）](articles/zh/03-quantifying-survivorship-delisting-suspension-bias.md)
