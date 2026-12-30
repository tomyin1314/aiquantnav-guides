---
title: "前复权（qfq）与后复权（hfq）的隐蔽回测陷阱：动态除权锚点漂移、负价格断崖与真实涨跌停复原指南"
description: "深度拆解静态全历史前复权（qfq）日线表如何向均线与波动率因子注入未来分红信息、在高股息老股上产生负价格断崖，以及如何用不复权昨收（pre_close）与累计复权因子（adj_factor）精准复原 A股 10%/20%/5% 涨跌停价。"
date: 2026-12-29
lang: zh
canonical_url: "https://tomyin1314.github.io/aiquantnav-guides/articles/zh/01-price-adjustment-factor-traps-qfq-vs-hfq.html"
peer_url: "https://tomyin1314.github.io/aiquantnav-guides/articles/en/01-price-adjustment-factor-traps-qfq-vs-hfq.html"
tags:
  - 量化回测
  - 前复权与后复权
  - 未来函数
  - A股涨跌停
  - Python
  - pandas
---

# 前复权（`qfq`）与后复权（`hfq`）的隐蔽回测陷阱：动态除权锚点漂移、负价格断崖与真实涨跌停复原指南

> **语言切换 / Language**: **中文版** · [English Guide](../en/01-price-adjustment-factor-traps-qfq-vs-hfq.md)  
> **配套交互式工具**：打开 **[AIQuantNav 量化回测真实性检验与交易磨损计算器](https://tomyin1314.github.io/aiquantnav-guides/tools/quant-backtest-slippage-survivorship-calculator.html?lang=zh)**（[相对路径入口](../../tools/quant-backtest-slippage-survivorship-calculator.html?lang=zh)），一键测算涨跌停买不进/卖不出、动态前复权泄露与「不免五」佣金对策略年化收益的真实扣减。

几乎每一位用 Python 搭建第一套日线回测系统的量化开发者，都会在拉取历史行情时顺手传入 `adjust="qfq"`（前复权），把返回的全历史开高低收（OHLCV）一次性写入本地 SQLite 或 Parquet 文件，然后在同一张静态前复权表上跑五到十年的均线突破、布林带、ATR 止损或截面动量回测。

在券商看盘软件里，前复权（`qfq`）非常符合直觉：今天的收盘价就是交易所盘口真实成交价，历史 K 线则根据历次现金分红、送转股与配股平滑下移，消除了除权除息日的跳空缺口。然而在**跨年度量化策略回测**中，把未来某一时刻一次性拉取的全历史静态前复权序列直接喂给信号与撮合引擎，会同时触发**三大隐蔽却致命的数据工程缺陷**：

1. **动态除权锚点漂移与未来分红泄露（Look-Ahead Bias）**：前复权以「取数当日」为最新价格锚点向历史倒推。只要标的公司在回测决策日之后发生过现金分红，在加减法复权口径下，历史价格分母被扣除了未来才发生的分红额，导致 2026 年重跑 2019 年某天的涨跌幅、均线乖离率与波动率，和 2019 年当天真实看到的数据不一致！
2. **高股息长寿股的「零价格 / 负价格断崖」**：部分免费行情接口或传统终端采用「算术扣减现金分红」的前复权算法。对于上市二十余年、累计分红总额超过早期原始股价的家电、银行、煤炭与白酒龙头，倒推回十年前的前复权价格会直接跌破 `0.00` 变成**负数**！一旦价格出现负数或趋近于零，对数收益率 `np.log(close / close.shift(1))` 直接产出 `NaN`，百分比止损方向反转，按金额折算股数 `cash / price` 甚至会算出负数仓位。
3. **交易所 `0.01` 元最小报价单位（Tick）与真实涨跌停价失真**：沪深北交易所撮合主机计算每日 `10%`（主板）、`20%`（创业板/科创板）、`30%`（北交所）及 `5%`（`ST / *ST`）涨跌停板价格时，严格基于**不复权昨日收盘价（或除权参考价 `pre_close`）四舍五入至分（`¥0.01`）**。在复权价格上用 `pct_change() >= 0.0995` 粗略判断涨停，既会漏掉低价股真实的封板（导致回测在一字涨停板上虚假买入成交），又会在除权日误判流动性状态。

本文将从除权数学公式出发，结合真实量级的数值对照表与零网络依赖的本地 Python（`pandas` / `numpy`）排障脚本，彻底厘清工业级量化数据库的存储与回测复原规范。（关于行情接口成交量单位手/股换算的源码级核查，请参阅 [AI 量化导航](https://aiquantnav.com/) 主站独立的 [AKShare 成交量差异排障记录](https://aiquantnav.com/guides/akshare-tx-volume-replay)，本文聚焦价格复权与涨跌停微观结构，二者互为补充。）

---

## 一、两种截然不同的「前复权」算法：算术扣减法 vs 等比红利再投资法

在检查你的本地行情表之前，必须先明确上游接口究竟使用**算术现金扣减法**（常见于传统看盘终端），还是**等比红利再投资乘数法**（机构因子库、CRSP、Tushare `adj_factor` 与 Microsoft Qlib 标准口径）。

假设某只高分红股票经历了如下四个关键时间节点：
- **2016 年（$t_0$）**：原始不复权收盘价为 `¥12.00`。
- **2020 年（$t_1$）**：股权登记日不复权收盘价涨至 `¥20.00`，次日每 10 股派发现金红利 50 元（即每股分红 `¥5.00`，除息参考价 `pre_close = ¥15.00`）。
- **2024 年（$t_2$）**：股权登记日不复权收盘价涨至 `¥25.00`，次日每股特别分红 `¥10.00`（除息参考价 `pre_close = ¥15.00`）。
- **2026 年底（$T$）**：当前不复权收盘价为 `¥18.00`，期间无其他送配股。

现在对比在 **2026 年底拉取历史数据** 时，不同复权方式对 **2016 年（$t_0$）价格** 以及 **2016→2020 除息前真实区间收益率** 的改写结果：

| 数据口径与取数时点 | 倒推至 2016 年（$t_0$）的计算公式 | 2016 年记录价格 | 2016→2020 登记日区间涨幅 | 对量化回测的致命副作用 |
| :--- | :--- | ---: | ---: | :--- |
| **原始不复权（`raw`）** | $P_{t_0}^{\text{raw}}$ | `¥12.00` | `+66.67%`（`12 → 20`） | 每次除息日早盘产生 `-25%` 与 `-40%` 虚假暴跌缺口 |
| **算术前复权（2021 年取数）** | $12.00 - 5.00$ | `¥7.00` | **`+114.29%`**（`7 → 15`） | 历史分母被缩小，虚增 2020 年之前的真实涨跌幅与波动率 |
| **算术前复权（2026 年取数）** | $12.00 - 5.00 - 10.00$ | **`-¥3.00`** | **分母为负，符号翻转！** | 负价格导致 `log` 报错、止损反转、仓位股数计算崩溃 |
| **等比前复权（2026 年取数）** | $12.00 \times \frac{15}{20} \times \frac{15}{25}$ | `¥5.40` | `+66.67%`（`5.40 → 9.00`） | 相对收益率正确，但**每次新分红都会改写全部历史绝对价格** |
| **累计后复权（`hfq`, $F_0=1$）** | $12.00 \times 1.0000$（2026 年变为 `¥40.00`） | `¥12.00` | `+66.67%`（`12.00 → 20.00`） | **历史永不篡改、支持增量追加**，但不能直接用于面值与整手金额判断 |

请重点审视上表中的第 2、3、4 行：

1. **算术前复权把「未来高分红」偷渡进了历史收益率！** 在 2016 年以 `¥12.00` 买入并在 2020 年分红前以 `¥20.00` 卖出的投资者，真实盈利严格等于 `+66.67%`。但在算术前复权序列中，由于未来（2020 年与 2024 年）累计派息 `¥15.00` 被直接从 2016 年股价中减去，2016 年价格先是在 2021 年变成了 `¥7.00`（涨幅虚增至 `+114.29%`），到 2026 年更是变成了 **`-¥3.00`**！更隐蔽的是：**未来经营越成功、分红越慷慨的大牛股，其十年前的算术前复权分母被扣减得越小，历史动量因子与夏普比率被人为放大得越夸张**——这是极易被忽视的跨期未来函数！
2. **即便采用等比前复权，也会破坏每日增量落库与绝对股价过滤条件！** 许多个人量化系统每天收盘后运行定时任务，只把当日最新一行 `qfq` K 线 `INSERT` 进本地 SQLite。一旦某只持仓股今天除权除息，昨天库里存的旧 `qfq` 收盘价是 `¥25.00`，今天新写入的除息后 `qfq` 收盘价是 `¥15.00`——如果不把该股过去十年的全部历史行同步乘以 `0.60` 重刷一遍，增量表里就会凭空出现一根 `-40%` 的假跌停大阴线！反过来，如果你每晚全量重刷 `qfq`，任何依赖名义股价的规则（例如「剔除股价低于 2 元的面值退市高危股」或计算 A 股 100 股整手委托金额）都会把 2016 年原本 `¥12.00` 的正常股票误判成低价股。

---

## 二、为什么连后复权（`hfq`）也不能直接拿来算仓位、佣金与涨跌停？

既然等比后复权（`hfq`）既不篡改历史行、又保持相对收益率不变，能否在回测中只存一张 `hfq` 表走天下？答案同样是**否定**的——以下三类实盘微观结构规则严格绑定在**当日真实不复权成交价（`raw`）**上：

1. **100 股整手约束与「不免五」5 元最低佣金陷阱**：A 股买入申报必须为 `100` 股（1 手）的整数倍，且券商佣金按**不复权真实成交金额**计收。许多上世纪 90 年代上市的老牌蓝筹股，今日真实盘口股价仅为 `¥22.00`（买 1 手仅需 `¥2,200` 元，在不免五账户下实际承担 `¥5 / ¥2,200 = 22.7 bps` 的高额单边佣金），但其累计后复权价格高达 `¥1,850.00`！如果回测引擎直接用 `hfq` 价格撮合下单，不仅 10 万元账户连 1 手都买不起，还会彻底掩盖小微盘分散持仓时触发的 **5 元最低佣金倍增损耗**。
2. **成交额除以成交量（VWAP）交叉校验失灵**：行情表中的成交额（`amount`）永远是当日不复权人民币金额，成交量（`volume`）是当日股数（或手数）。若将 `amount / volume` 与复权后的 `high` / `low` 对比，所有除权前后的核验都会报错。
3. **分位四舍五入（`¥0.01` Tick）涨跌停板判定**：沪深交易所规定的每日涨跌停板价格，是以当日**不复权除权参考昨收价（`pre_close_raw`）**为基准，按板块限制比例 $L$（主板 `10%`、创业板/科创板 `20%`、`ST/*ST` `5%`）精确**四舍五入到小数点后两位（`ROUND_HALF_UP`）**：
   $$P_{\text{涨停}} = \text{round\_half\_up}\left(P_{\text{pre\_close}}^{\text{raw}} \times (1 + L),\; 2\right)$$
   举一个极高频的真实反例：某低价股昨日不复权收盘 `¥3.33`，主板 `+10%` 理论值为 `3.33 × 1.10 = 3.663`，四舍五入到分后，**官方涨停价严格为 `¥3.66`**！此时该股全天封死一字涨停的真实涨幅仅为 **`+9.9099%`**。如果回测代码在复权序列上用 `ret >= 0.0995`（`9.95%`）过滤涨停不可买股票，就会漏判这只涨停股，在实盘根本排不进单的一字板上“全额买入成交”！

---

## 三、工业级存储范式：原始不复权行情 + 累计复权因子（`adj_factor`）

成熟量化团队（包括 Qlib 二进制数据底座与机构本地 Parquet 仓库）遵循一条铁律：**数据库底层永远不直接存储静态 `qfq` 价格，而是存储「原始不复权 OHLCV + 官方 `pre_close_raw` + 累计复权因子 `adj_factor`」**。

1. **递推累计复权因子公式**（上市首日令 $F_0 = 1.000000$）：
   $$F_t = F_{t-1} \times \frac{P_{t-1}^{\text{close\_raw}}}{P_t^{\text{pre\_close\_raw}}}$$
   当无除权除息时，$P_t^{\text{pre\_close\_raw}} = P_{t-1}^{\text{close\_raw}}$，因子保持不变；当发生现金分红、送转股或配股时，交易所早盘下发的 `pre_close_raw` 已精准包含官方除权参考价，比值自动捕获当日复权跳变。
2. **回测任意决策截面 $\tau$ 的无未来函数动态前复权（Point-in-Time `qfq`）**：
   当回测推进到历史交易日 $\tau$、需要计算窗口 $[t-N, \tau]$ 的技术指标时，仅用截面当日已知的 $F_\tau$ 实时归一化：
   $$P_{t \mid \tau}^{\text{qfq}} = P_t^{\text{raw}} \times \frac{F_t}{F_\tau} \quad (\forall t \le \tau)$$
   如此一来：第一，每日收盘增量落库只需追加一行，永不修改历史数据；第二，$F_t > 0$ 恒成立，从数学根源上杜绝零价格与负价格；第三，信号层用等比序列算因子，撮合层同时读取同一行的 `close_raw` 与 `pre_close_raw` 校验涨跌停、100 股整手和 5 元最低佣金！

---

## 四、离线可运行 Python 排障脚本：复现负价格断崖与 `¥3.33 → ¥3.66` 涨停漏判

将下方脚本保存为 `audit_qfq_hfq_cn.py` 并在本地直接运行。脚本仅依赖 `pandas`、`numpy` 与标准库 `decimal`（确保严格符合交易所四舍五入规则，避开二进制浮点数银行家舍入误差），**零网络请求**即可完整复现上述三大陷阱并给出标准修复实现：

```python
"""离线复现算术前复权负价格陷阱、动态复权漂移与 A股四舍五入涨跌停精确核验。"""
from decimal import Decimal, ROUND_HALF_UP
import numpy as np
import pandas as pd


def round_rmb_tick(price: float) -> float:
    """严格按交易所规则四舍五入至 0.01 元（避免 Python内置 round 的偶数舍入误差）。"""
    return float(Decimal(str(price)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def calc_ashare_limits(pre_close_raw: float, limit_ratio: float = 0.10) -> tuple[float, float]:
    """根据不复权除权参考昨收价计算当日精确涨停价与跌停价。"""
    limit_up = round_rmb_tick(pre_close_raw * (1.0 + limit_ratio))
    limit_down = round_rmb_tick(pre_close_raw * (1.0 - limit_ratio))
    return limit_up, limit_down


def run_corporate_action_audit() -> pd.DataFrame:
    """构造含低价涨停与多次大额分红的确定性日线样本表。"""
    records = [
        # 交易日, 不复权收盘, 当日除息每股现金分红, 送转拆细比例, 是否ST
        ("2018-06-15", 4.20, 0.00, 1.0, False),
        ("2018-06-18", 3.33, 0.00, 1.0, False),
        ("2018-06-19", 3.66, 0.00, 1.0, False),  # 3.33 * 1.10 = 3.663 -> 真实涨停价 3.66 (+9.9099%)
        ("2021-05-20", 14.00, 2.50, 1.0, False), # 2021年每股派息 2.50 元
        ("2024-05-20", 18.00, 3.00, 1.0, False), # 2024年每股派息 3.00 元
        ("2026-12-29", 16.50, 0.00, 1.0, False),
    ]
    df = pd.DataFrame(
        records,
        columns=["trade_date", "close_raw", "cash_div", "split_ratio", "is_st"],
    )

    # 1. 推导交易所早盘下发的不复权 pre_close_raw
    pre_closes = [df.loc[0, "close_raw"]]
    for i in range(1, len(df)):
        prev_close = df.loc[i - 1, "close_raw"]
        ex_pre = round_rmb_tick((prev_close - df.loc[i, "cash_div"]) / df.loc[i, "split_ratio"])
        pre_closes.append(ex_pre)
    df["pre_close_raw"] = pre_closes

    # 2. 错误口径：2026年底拉取的算术扣减前复权（累计未来现金分红 5.50 元倒扣）
    future_divs = df["cash_div"].iloc[::-1].cumsum().iloc[::-1].shift(-1, fill_value=0.0)
    df["qfq_additive_2026"] = df["close_raw"] - future_divs

    # 3. 工业级口径：追加式等比累计复权因子 adj_factor
    adj_factors = [1.0]
    for i in range(1, len(df)):
        step_factor = df.loc[i - 1, "close_raw"] / df.loc[i, "pre_close_raw"]
        adj_factors.append(adj_factors[-1] * step_factor)
    df["adj_factor"] = adj_factors
    df["hfq_close"] = df["close_raw"] * df["adj_factor"]

    # 对比 2018-06-19 当天实时看到的 PIT 前复权 vs 2026年底静态前复权
    df["qfq_pit_2018"] = df["hfq_close"] / df.loc[2, "adj_factor"]
    df["qfq_static_2026"] = df["hfq_close"] / df.loc[len(df) - 1, "adj_factor"]

    # 4. 对比粗略涨幅阈值 (>=9.95%) 与不复权 Tick 精确涨停判定
    bounds = [
        calc_ashare_limits(pc, 0.05 if st else 0.10)
        for pc, st in zip(df["pre_close_raw"], df["is_st"])
    ]
    df["limit_up_raw"] = [b[0] for b in bounds]
    df["exact_limit_up"] = np.isclose(df["close_raw"], df["limit_up_raw"], atol=1e-6)
    df["hfq_ret_pct"] = (df["hfq_close"].pct_change() * 100.0).round(4)
    df["naive_limit_up_995"] = df["hfq_ret_pct"] >= 9.95
    return df


if __name__ == "__main__":
    res = run_corporate_action_audit()
    show_cols = [
        "trade_date",
        "pre_close_raw",
        "close_raw",
        "qfq_additive_2026",
        "qfq_static_2026",
        "hfq_ret_pct",
        "naive_limit_up_995",
        "exact_limit_up",
    ]
    print("=== A股复权口径与真实涨停价离线审计输出 ===")
    print(res[show_cols].to_string(index=False))

    neg_bars = int((res["qfq_additive_2026"] <= 0).sum())
    missed_lu = int((res["exact_limit_up"] & ~res["naive_limit_up_995"]).sum())
    assert neg_bars >= 3, "应检出算术前复权负价格样本"
    assert missed_lu == 1, "应检出 3.33->3.66 被 >=9.95% 规则漏判的真实涨停"
    print(f"\n[审计结论] 算术前复权非正价格天数: {neg_bars} 天 | 粗略涨幅规则漏判真实涨停: {missed_lu} 次")
```

运行上述脚本可以清晰看到：在 `2018-06-18`（`¥3.33`）至 `2018-06-19`（`¥3.66`）这一组真实低价涨停样本上，2026 年拉取的算术前复权把 `¥3.33` 篡改成了 **`-¥2.17`**；而即便切换为等比复权，`+9.9099%` 的涨幅也会绕过 `>= 9.95%` 的粗糙过滤，唯有基于 `pre_close_raw` 的 `ROUND_HALF_UP` 分位核验才能 100% 锁定涨停封板！

---

## 五、实盘磨损量化与五步上线核查清单

漏算涨跌停限制与复权泄露究竟会虚增多少纸面收益？在 **[AIQuantNav 量化回测真实性检验与交易磨损计算器](https://tomyin1314.github.io/aiquantnav-guides/tools/quant-backtest-slippage-survivorship-calculator.html?lang=zh)** 的预设 1（*A股小微盘周频轮动 · 年单边换手 25倍*）中，哪怕仅有 **3.0% 的买入信号遇到涨停买不进**、**2.5% 的卖出信号遇到跌停卖不出**，每年就会产生 **543.8 bps（5.44%/年）** 的逆向选择亏损；再叠加「不免五」单笔 5 元最低佣金与退市幸存者偏差，高达 `38.0%` 的纸面年化收益在实盘中直接跌至 **`-0.42%/年`**！

在将任何日线策略投入资金前，请逐项核对以下五条数据工程红线：

1. **底层表禁存静态前复权**：SQLite / Parquet 主表必须保存不复权 `open/high/low/close/pre_close` 与累计 `adj_factor`（各数据源字段差异可查阅 AI 量化导航的 [Tushare vs AKShare 对比](https://aiquantnav.com/guides/tushare-vs-akshare) 与 [历史行情数据源横评](https://aiquantnav.com/guides/data-sources-compare)）。
2. **入库强制正数断言**：执行回测前断言 `(close_raw > 0).all()` 与 `(adj_factor > 0).all()`，第一时间拦截上游异常除权源。
3. **信号与撮合双轨分离**：技术指标与截面动量在等比复权序列 `close_raw * (adj_factor / F_tau)` 上计算；委托手数（`100` 股取整）与最低 5 元佣金严格按当日 `close_raw`（或次日 `open_raw`）结算。
4. **用 `Decimal("0.01")` 复原各板块真实涨跌停价**：区分主板 `10%`、双创 `20%`、北交所 `30%` 以及历史当日是否处于 `ST / *ST`（`5%`），拦截一字涨停买入与一字跌停卖出。
5. **用事件驱动框架与离线模拟盘做交叉验证**：通过 [回测成本去偏计算器](../../tools/quant-backtest-slippage-survivorship-calculator.html?lang=zh) 初筛后，前往 **[AI 量化导航（aiquantnav.com）](https://aiquantnav.com/)** 查阅 [九个开源量化回测框架对比](https://aiquantnav.com/guides/backtest-frameworks-compare) 与 [离线 Python + SQLite 模拟盘验证教程](https://aiquantnav.com/guides/paper-trading) 完成实盘前逐笔对账。

---

*声明（AI-assisted Disclosure）：本文由 AI 辅助起草（AI-assisted），所有除权递推公式、分位舍入规则与排障代码均由 [AI 量化导航（aiquantnav.com）](https://aiquantnav.com/) 团队通过本地离线 Python（`pandas` / `numpy`）确定性样本核验。本文仅供量化软件工程与数据质量排障参考，不构成任何投资建议。*
