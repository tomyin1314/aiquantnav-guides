# Python Portfolio Optimization & Financial LLM Agents (2026 Reference)

> Companion guide to **[AIQuantNav (aiquantnav.com)](https://aiquantnav.com/en/guides/ai-quant-projects)** — daily-updated open-source AI & quantitative finance directory.

## Portfolio Optimization Libraries: PyPortfolioOpt vs. Riskfolio-Lib vs. skfolio

| Library | Core Focus | Best Fit | Maintenance & Ecosystem |
| :--- | :--- | :--- | :--- |
| **skfolio** | Scikit-learn compatible portfolio optimization (`fit`/`predict`, cross-validation, walk-forward CV) | Modern Python ML workflows, hierarchical risk parity (HRP), nested clusters, proper out-of-sample CV | Very active, tight scikit-learn ergonomics |
| **Riskfolio-Lib** | Broad institutional risk measures (CVaR, CDaR, EVaR, Black-Litterman, factor risk parity, constraints) | Complex risk-budgeting & convex optimization with rich plotting | Active, mathematically comprehensive |
| **PyPortfolioOpt** | Clean, approachable classical optimization (Mean-Variance, Efficient Frontier, Black-Litterman, HRP) | Teaching, quick prototypes, straightforward weight allocation | Widely cited classic API |

## Open-Source Financial LLM Agents & MCP Tooling

Before trusting any LLM trading signal in a backtest, remember **temporal lookahead leakage**: pretrained foundation models already contain historical news and market outcomes from before their knowledge cutoff. Use LLM agents primarily for **research synthesis, filings/news structuring, anomaly checklists, and morning briefings** rather than unverified historical signal replay.

Key open-source projects tracked daily on [AIQuantNav](https://aiquantnav.com/en/guides/ai-quant-projects):
- **Multi-Agent Research**: `TradingAgents`, `TradingAgents-CN`, `FinRobot`, `RD-Agent`
- **Financial LLMs & Sentiment**: `FinGPT`, `FinBERT`
- **ML Alpha Pipelines**: `Microsoft Qlib`, `FinRL`
- **MCP Servers & Validation**: `SEC EDGAR MCP`, `thuztra-checks` (backtest overfitting checks via MCP), `Alpaca MCP`

Related hands-on tutorials on AIQuantNav:
- [Deploy Quant Agents with Docker](https://aiquantnav.com/en/guides/agent-docker-deploy)
- [Connect Market Data to LLMs Safely](https://aiquantnav.com/en/guides/agent-data-llm)
- [Automated Quant Morning Briefings](https://aiquantnav.com/en/guides/agent-morning-brief)
