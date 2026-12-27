# Bilingual Directory of Open-Source AI Finance Agents, Quant LLM Frameworks & MCP Tools (2026)

> Curated and refreshed alongside **[AIQuantNav (aiquantnav.com)](https://aiquantnav.com/en/guides/ai-quant-projects)** ([中文版 AI 量化项目榜单](https://aiquantnav.com/guides/ai-quant-projects)), which tracks daily GitHub commit freshness, star growth, and licenses across **700+ open-source quant & AI finance projects** in both English and Chinese.

*Disclaimer: Open-source LLM trading agents and financial MCP servers are research and developer tools. Always evaluate lookahead bias, data leakage, transaction costs, and paper-trading execution before risking real capital.*

---

## 1. Multi-Agent Research & Trading Frameworks (EN + 中文生态)

| Project | Primary Role | China A-Share / Bilingual Support | License & Engineering Notes | AIQuantNav Reference |
| :--- | :--- | :--- | :--- | :--- |
| **[TradingAgents](https://github.com/TauricResearch/TradingAgents)** | Multi-agent firm simulation (analysts, bull/bear researchers, trader, risk manager) | English core; strong community forks for China markets | Great reference architecture for structured LLM debate pipelines | [TradingAgents 3-Way Comparison](https://aiquantnav.com/en/compare/tradingagents-vs-tradingagents-cn-vs-vibe-trading) |
| **[TradingAgents-CN](https://github.com/hsliuping/TradingAgents-CN)** | Chinese-localized multi-agent equity analysis adapted for A-shares / HK / US + domestic LLM providers | **Native 中文 + A-share data sources** | Popular starting point for Chinese retail & quant learners via Docker | [Docker Deployment Guide](https://aiquantnav.com/en/guides/agent-docker-deploy) |
| **[Vibe-Trading](https://github.com/HKUDS/Vibe-Trading)** | End-to-end research report, backtest & paper-portfolio agent workflow | English / bilingual docs | MIT; isolate research/paper mode before enabling any live routing | [TradingAgents vs Vibe-Trading](https://aiquantnav.com/en/compare/tradingagents-vs-tradingagents-cn-vs-vibe-trading) |
| **[Microsoft Qlib](https://github.com/microsoft/qlib)** | Industrial ML/AI quantitative investment platform (alpha factors, rolling splits, portfolio top-k) | Global + strong China A-share community examples | MIT; best bridge between classical ML alpha and LLM/RD-Agent workflows | [Qlib Quickstart](https://aiquantnav.com/en/guides/qlib-start) |
| **[Microsoft RD-Agent](https://github.com/microsoft/RD-Agent)** | Automated R&D loop that proposes, implements, and validates quant factors & models | English docs, widely used with Qlib in CN quant teams | MIT; integrates directly with Qlib backtest loops | [AI Quant Projects Guide](https://aiquantnav.com/en/guides/ai-quant-projects) |
| **[FinRobot](https://github.com/AI4Finance-Foundation/FinRobot)** | Multi-layer financial AI agent platform (equity research, earnings analysis, tool calling) | English + bilingual AI4Finance community | Apache-2.0; modular financial agent toolkit | [AI Quant Projects Guide](https://aiquantnav.com/en/guides/ai-quant-projects) |
| **[FinGPT](https://github.com/AI4Finance-Foundation/FinGPT)** | Open-source financial LLM fine-tuning recipes, sentiment models & data pipelines | Global + CN financial benchmarks | MIT; useful when self-hosting domain-tuned financial models | [AI Quant Projects Guide](https://aiquantnav.com/en/guides/ai-quant-projects) |

---

## 2. Market Data, Portfolio & MCP Infrastructure for Finance Agents

LLM agents are only as trustworthy as their deterministic data and risk tools:

- **Unified Data & China A-Share Feeds**: Pair `OpenBB` (global multi-vendor SDK) with `AKShare` (free China A-share/HK/futures/macro) or `Tushare Pro` (structured A-share financial statements). See [Market Data APIs Compared](https://aiquantnav.com/en/guides/data-sources-compare) and [Tushare vs AKShare](https://aiquantnav.com/guides/tushare-vs-akshare).
- **Portfolio Construction**: Compare `PyPortfolioOpt`, `Riskfolio-Lib`, and `skfolio` inside [AIQuantNav's 3-way Portfolio Library Comparison](https://aiquantnav.com/en/compare/pyportfolioopt-vs-riskfolio-lib-vs-skfolio).
- **Backtest Overfitting & Statistical Guards**: Validate agent-generated signals with Purged K-Fold / CPCV / Deflated Sharpe Ratio using [purgedcv](https://aiquantnav.com/tool/purgedcv) before paper trading.
- **Offline Paper-Trading Ledger**: Log simulated agent orders locally before touching broker APIs — see [AIQuantNav Offline SQLite Paper-Trading Guide](https://aiquantnav.com/en/guides/paper-trading).

---

## 3. Recommended Safe Rollout Order for AI Finance Agents

1. **Data sanity first**: Verify split/dividend adjustments and survivorship bias before feeding prices to an LLM.
2. **Deterministic backtest & overfitting checks**: Never trust an LLM's in-context memory of historical returns (training-cutoff leakage).
3. **Read-only MCP / local paper ledger**: Run agents in research and paper-portfolio mode first.
4. **Live maintenance check**: Before cloning a GitHub finance agent, check its live commit age, issue backlog, and license on **[AIQuantNav (aiquantnav.com/en)](https://aiquantnav.com/en)** or **[AI 量化导航中文站 (aiquantnav.com)](https://aiquantnav.com/)**.
