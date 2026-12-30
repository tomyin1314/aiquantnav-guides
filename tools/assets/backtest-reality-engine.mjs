/**
 * AIQuantNav — Quant Backtest Reality-Check & Execution-Drag Engine
 * Isomorphic pure-JS ES module (browser + Node.js >= 20, zero external dependencies).
 * Models microstructure transaction costs, minimum-commission traps, limit-up/down
 * adverse selection, market-impact slippage, perp funding drag, and survivorship/PIT haircuts.
 */

export const MARKET_REGIMES = Object.freeze({
  CN_ASHARE: "CN_ASHARE",
  US_EQUITY: "US_EQUITY",
  CRYPTO_PERP: "CRYPTO_PERP",
});

export const VERDICT_CODES = Object.freeze({
  SURVIVES_LIVE: "SURVIVES_LIVE",
  MARGINAL_REDUCE_TURNOVER: "MARGINAL_REDUCE_TURNOVER",
  PAPER_ILLUSION: "PAPER_ILLUSION",
});

export const VERDICT_LABELS = Object.freeze({
  SURVIVES_LIVE: {
    en: "SURVIVES LIVE TRADING",
    zh: "具备实盘存活空间 · SURVIVES LIVE TRADING",
  },
  MARGINAL_REDUCE_TURNOVER: {
    en: "MARGINAL — REDUCE TURNOVER",
    zh: "边缘脆弱 — 亟需降换手 · MARGINAL",
  },
  PAPER_ILLUSION: {
    en: "PAPER ILLUSION — NET NEGATIVE",
    zh: "纸面幻觉 — 实盘净亏损 · PAPER ILLUSION",
  },
});

export const STRATEGY_PRESETS = Object.freeze({
  cn_microcap_weekly: {
    id: "cn_microcap_weekly",
    nameEn: "A-Share Micro-Cap Weekly Rebalance (¥100k Retail, No ¥5 Exemption, 25x Turnover)",
    nameZh: "A股小微盘周频轮动（10万散户账户 · 不免五 · 年单边换手 25倍）",
    noteEn:
      "Exposes how the ¥5 minimum order commission + stamp duty + limit-up/down adverse selection + shell survivorship bias turns a 38% paper CAGR into a net loss.",
    noteZh:
      "直观揭示「不免五」最低5元佣金陷阱 + 印花税 + 涨跌停买不进/卖不出 + 小微盘退市幸存者偏差如何将 38% 纸面年化吞噬为实盘净亏损。",
    inputs: {
      regime: "CN_ASHARE",
      currencySymbol: "¥",
      paperCagrPct: 38.0,
      annualVolatilityPct: 28.0,
      paperMaxDrawdownPct: 22.0,
      annualOneWayTurnoverMultiple: 25.0,
      backtestYears: 5,
      riskFreeRatePct: 1.8,
      portfolioCapital: 100000,
      numPositions: 30,
      rebalancesPerYear: 50,
      avgTurnoverPerRebalance: 0.5,
      survivorshipBiasBpsPerYear: 380,
      lookAheadLeakageBpsPerYear: 120,
      commissionBps: 1.5,
      minCommissionRmb: 5.0,
      minFiveExempt: false,
      stampDutyBps: 5.0,
      transferFeeBps: 0.1,
      halfSpreadBps: 12.0,
      boardLimitPct: 10,
      limitUpSignalPct: 3.0,
      limitDownSignalPct: 2.5,
    },
  },
  cn_csi500_multifactor: {
    id: "cn_csi500_multifactor",
    nameEn: "A-Share CSI 500 Medium-Frequency Multi-Factor (¥2M Account, 8x Turnover)",
    nameZh: "A股中证500中频多因子增强（200万账户 · 年单边换手 8倍）",
    noteEn:
      "Institutional-sized orders clear the ¥33,333 breakeven notional threshold easily; moderate 8x annual turnover retains >75% of gross paper alpha.",
    noteZh:
      "单笔调仓金额跨过免五临界线且换手控制在单边8倍，扣除印花税、冲击成本与动态成分股偏差后仍保留 75% 以上有效超额。",
    inputs: {
      regime: "CN_ASHARE",
      currencySymbol: "¥",
      paperCagrPct: 21.5,
      annualVolatilityPct: 19.0,
      paperMaxDrawdownPct: 16.5,
      annualOneWayTurnoverMultiple: 8.0,
      backtestYears: 5,
      riskFreeRatePct: 1.8,
      portfolioCapital: 2000000,
      numPositions: 40,
      rebalancesPerYear: 20,
      avgTurnoverPerRebalance: 0.4,
      survivorshipBiasBpsPerYear: 90,
      lookAheadLeakageBpsPerYear: 40,
      commissionBps: 1.5,
      minCommissionRmb: 5.0,
      minFiveExempt: true,
      stampDutyBps: 5.0,
      transferFeeBps: 0.1,
      halfSpreadBps: 6.0,
      boardLimitPct: 10,
      limitUpSignalPct: 1.0,
      limitDownSignalPct: 0.8,
    },
  },
  us_smallcap_meanrev: {
    id: "us_smallcap_meanrev",
    nameEn: "US Small-Cap Daily Mean-Reversion ($50k Account, Spread + ADV Impact)",
    nameZh: "美股小盘股日频均值回归（$50k 账户 · 买卖价差 + ADV 冲击 + 融券成本）",
    noteEn:
      "Models SEC/FINRA regulatory fees, per-share minimum ticket drag, wide small-cap bid-ask spreads, square-root ADV market impact, and short-borrow fees.",
    noteZh:
      "计入 SEC/FINRA 监管规费、按股最低佣金、美股小盘股宽价差、订单占日均成交额（ADV）平方根冲击及多空融券费率损耗。",
    inputs: {
      regime: "US_EQUITY",
      currencySymbol: "$",
      paperCagrPct: 29.0,
      annualVolatilityPct: 22.0,
      paperMaxDrawdownPct: 18.0,
      annualOneWayTurnoverMultiple: 30.0,
      backtestYears: 5,
      riskFreeRatePct: 4.2,
      portfolioCapital: 50000,
      numPositions: 10,
      rebalancesPerYear: 252,
      avgTurnoverPerRebalance: 0.4,
      survivorshipBiasBpsPerYear: 220,
      lookAheadLeakageBpsPerYear: 80,
      commissionBps: 0.0,
      commissionPerShareUsd: 0.005,
      minOrderCommissionUsd: 1.0,
      avgSharePriceUsd: 18.0,
      secFeeBps: 0.28,
      finraTafPerShareUsd: 0.000166,
      halfSpreadBps: 9.5,
      stockAdvUsd: 350000,
      impactCoeff: 0.4,
      linearImpactCoeff: 0.05,
      shortGrossExposureRatio: 0.3,
      shortBorrowFeeAnnualBps: 280,
    },
  },
  crypto_perp_4h_momentum: {
    id: "crypto_perp_4h_momentum",
    nameEn: "Crypto Perp 4H Momentum (10x Monthly / 120x Annual Turnover + Funding Drag)",
    nameZh: "加密永续合约 4H 动量策略（月单边10倍/年120倍换手 + 资金费率损耗）",
    noteEn:
      "80% taker execution across 120x annual turnover plus 8-hour perpetual funding settlements (1,095x/yr) erodes over four-fifths of headline backtest CAGR.",
    noteZh:
      "年化120倍单边换手下的 Taker 吃单手续费、突破滑点与每年 1,095 次永续资金费率结算，吞噬逾八成回测账面收益。",
    inputs: {
      regime: "CRYPTO_PERP",
      currencySymbol: "$",
      paperCagrPct: 68.0,
      annualVolatilityPct: 48.0,
      paperMaxDrawdownPct: 32.0,
      annualOneWayTurnoverMultiple: 120.0,
      backtestYears: 3,
      riskFreeRatePct: 4.5,
      portfolioCapital: 100000,
      numPositions: 6,
      rebalancesPerYear: 365,
      avgTurnoverPerRebalance: 0.33,
      survivorshipBiasBpsPerYear: 250,
      lookAheadLeakageBpsPerYear: 100,
      makerFeeBps: 2.0,
      takerFeeBps: 5.0,
      takerFillRatio: 0.8,
      fundingRatePer8hBps: 1.1,
      netLongBiasExposure: 0.75,
      halfSpreadBps: 2.5,
      volatilitySlippageBps: 4.5,
    },
  },
});

function num(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value, decimals = 4) {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * China A-Share transaction cost & microstructure model.
 * Explicitly models the ¥5 minimum order commission trap (免五 vs 不免五),
 * sell-side stamp duty (5 bps vs historical 10 bps), CSI ChinaClear transfer fee (0.1 bps both sides),
 * and limit-up unbuyable / limit-down unsellable adverse-selection drag.
 */
export function calculateCnAShareDrag(raw = {}) {
  const portfolioCapital = Math.max(1000, num(raw.portfolioCapital, 100000));
  const numPositions = Math.max(1, Math.round(num(raw.numPositions, 25)));
  const avgTurnoverPerRebalance = clamp(num(raw.avgTurnoverPerRebalance, 0.5), 0.01, 1.0);
  const annualTurnover = Math.max(0, num(raw.annualOneWayTurnoverMultiple, 12));

  const commissionBps = Math.max(0, num(raw.commissionBps, 1.5));
  const minCommissionRmb = Math.max(0, num(raw.minCommissionRmb, 5.0));
  const minFiveExempt = Boolean(raw.minFiveExempt);
  const stampDutyBps = Math.max(0, num(raw.stampDutyBps, 5.0));
  const transferFeeBps = Math.max(0, num(raw.transferFeeBps, 0.1));
  const halfSpreadBps = Math.max(0, num(raw.halfSpreadBps, 10.0));

  const boardLimitPct = Math.max(0, num(raw.boardLimitPct, 10.0));
  const limitUpSignalPct = clamp(num(raw.limitUpSignalPct, 0), 0, 100);
  const limitDownSignalPct = clamp(num(raw.limitDownSignalPct, 0), 0, 100);

  const positionNotional = portfolioCapital / numPositions;
  const orderNotional = positionNotional * avgTurnoverPerRebalance;
  const breakevenOrderNotionalRmb =
    commissionBps > 0 && !minFiveExempt && minCommissionRmb > 0
      ? minCommissionRmb / (commissionBps / 10000)
      : 0;

  const proportionalOrderFeeRmb = orderNotional * (commissionBps / 10000);
  const actualOrderFeeRmb =
    !minFiveExempt && minCommissionRmb > 0 && commissionBps >= 0
      ? Math.max(proportionalOrderFeeRmb, minCommissionRmb)
      : proportionalOrderFeeRmb;

  // Special case: if commissionBps === 0 and minCommissionRmb === 0 (zero-cost test), fee is 0.
  const effectiveCommissionBpsPerSide =
    orderNotional > 0 ? (actualOrderFeeRmb / orderNotional) * 10000 : commissionBps;
  const minFeePenaltyBpsPerSide = Math.max(0, effectiveCommissionBpsPerSide - commissionBps);

  // Limit-up missed continuation alpha (0.35 * boardLimit) & limit-down overnight gap cascade (0.45 * boardLimit)
  const limitUpDragBpsPerTurn = (limitUpSignalPct / 100) * (boardLimitPct * 0.35) * 100;
  const limitDownDragBpsPerTurn = (limitDownSignalPct / 100) * (boardLimitPct * 0.45) * 100;
  const limitAdverseBpsPerRoundTrip = limitUpDragBpsPerTurn + limitDownDragBpsPerTurn;

  // Annualized bps (1x one-way turnover = 100% buy + 100% sell)
  const baseCommissionAnnualBps = 2 * annualTurnover * commissionBps;
  const minFeePenaltyAnnualBps = 2 * annualTurnover * minFeePenaltyBpsPerSide;
  const stampDutyAnnualBps = annualTurnover * stampDutyBps; // sell-side only
  const transferFeeAnnualBps = 2 * annualTurnover * transferFeeBps; // both sides
  const taxAndRegAnnualBps = stampDutyAnnualBps + transferFeeAnnualBps;
  const spreadAndImpactAnnualBps = 2 * annualTurnover * halfSpreadBps;
  const microstructureAndCarryAnnualBps = annualTurnover * limitAdverseBpsPerRoundTrip;

  const directRoundTripCostBps =
    2 * effectiveCommissionBpsPerSide +
    stampDutyBps +
    2 * transferFeeBps +
    2 * halfSpreadBps +
    limitAdverseBpsPerRoundTrip;

  return {
    orderNotional: roundTo(orderNotional, 2),
    positionNotional: roundTo(positionNotional, 2),
    breakevenOrderNotional: roundTo(breakevenOrderNotionalRmb, 2),
    proportionalOrderFee: roundTo(proportionalOrderFeeRmb, 4),
    actualOrderFee: roundTo(actualOrderFeeRmb, 4),
    effectiveCommissionBpsPerSide: roundTo(effectiveCommissionBpsPerSide, 4),
    minFeePenaltyBpsPerSide: roundTo(minFeePenaltyBpsPerSide, 4),
    limitAdverseBpsPerRoundTrip: roundTo(limitAdverseBpsPerRoundTrip, 4),
    baseCommissionAnnualBps: roundTo(baseCommissionAnnualBps, 4),
    minFeePenaltyAnnualBps: roundTo(minFeePenaltyAnnualBps, 4),
    taxAndRegAnnualBps: roundTo(taxAndRegAnnualBps, 4),
    stampDutyAnnualBps: roundTo(stampDutyAnnualBps, 4),
    transferFeeAnnualBps: roundTo(transferFeeAnnualBps, 4),
    spreadAndImpactAnnualBps: roundTo(spreadAndImpactAnnualBps, 4),
    microstructureAndCarryAnnualBps: roundTo(microstructureAndCarryAnnualBps, 4),
    directRoundTripCostBps: roundTo(directRoundTripCostBps, 4),
  };
}

/**
 * US Equities transaction cost & microstructure model.
 * Models SEC Section 31 + FINRA TAF regulatory sell fees, per-share/bps commission + min ticket,
 * half bid-ask spread + Almgren-Chriss square-root/linear ADV market impact, and short-borrow drag.
 */
export function calculateUsEquityDrag(raw = {}) {
  const portfolioCapital = Math.max(1000, num(raw.portfolioCapital, 50000));
  const numPositions = Math.max(1, Math.round(num(raw.numPositions, 10)));
  const avgTurnoverPerRebalance = clamp(num(raw.avgTurnoverPerRebalance, 0.4), 0.01, 1.0);
  const annualTurnover = Math.max(0, num(raw.annualOneWayTurnoverMultiple, 15));
  const annualVolPct = Math.max(0, num(raw.annualVolatilityPct, 20));

  const commissionBps = Math.max(0, num(raw.commissionBps, 0));
  const commissionPerShareUsd = Math.max(0, num(raw.commissionPerShareUsd, 0.005));
  const minOrderCommissionUsd = Math.max(0, num(raw.minOrderCommissionUsd, 1.0));
  const avgSharePriceUsd = Math.max(0.5, num(raw.avgSharePriceUsd, 25.0));

  const secFeeBps = Math.max(0, num(raw.secFeeBps, 0.28));
  const finraTafPerShareUsd = Math.max(0, num(raw.finraTafPerShareUsd, 0.000166));
  const halfSpreadBps = Math.max(0, num(raw.halfSpreadBps, 5.0));

  const stockAdvUsd = Math.max(1000, num(raw.stockAdvUsd, 1000000));
  const impactCoeff = Math.max(0, num(raw.impactCoeff, 0.35));
  const linearImpactCoeff = Math.max(0, num(raw.linearImpactCoeff, 0.05));

  const shortGrossExposureRatio = Math.max(0, num(raw.shortGrossExposureRatio, 0));
  const shortBorrowFeeAnnualBps = Math.max(0, num(raw.shortBorrowFeeAnnualBps, 0));

  const positionNotional = portfolioCapital / numPositions;
  const orderNotional = positionNotional * avgTurnoverPerRebalance;
  const orderShares = orderNotional / avgSharePriceUsd;

  const proportionalFeeUsd =
    orderShares * commissionPerShareUsd + orderNotional * (commissionBps / 10000);
  const actualOrderFeeUsd =
    proportionalFeeUsd > 0 || minOrderCommissionUsd > 0
      ? Math.max(proportionalFeeUsd, minOrderCommissionUsd)
      : 0;

  const baseCommissionBpsPerSide =
    orderNotional > 0 ? (proportionalFeeUsd / orderNotional) * 10000 : commissionBps;
  const effectiveCommissionBpsPerSide =
    orderNotional > 0 ? (actualOrderFeeUsd / orderNotional) * 10000 : commissionBps;
  const minFeePenaltyBpsPerSide = Math.max(
    0,
    effectiveCommissionBpsPerSide - baseCommissionBpsPerSide
  );

  // FINRA TAF sell-side fee capped at $8.30 per trade
  const finraTafUsd = Math.min(orderShares * finraTafPerShareUsd, 8.3);
  const finraTafBpsSellSide = orderNotional > 0 ? (finraTafUsd / orderNotional) * 10000 : 0;

  // Participation rate vs ADV (% of ADV)
  const participationRatio =
    raw.orderPctOfAdvOverride !== undefined
      ? Math.max(0, num(raw.orderPctOfAdvOverride, 0)) / 100
      : orderNotional / stockAdvUsd;
  const dailyVolBps = (annualVolPct / Math.sqrt(252)) * 100;
  const marketImpactBpsPerSide =
    impactCoeff * dailyVolBps * Math.sqrt(participationRatio) +
    linearImpactCoeff * participationRatio * 10000;

  const baseCommissionAnnualBps = 2 * annualTurnover * baseCommissionBpsPerSide;
  const minFeePenaltyAnnualBps = 2 * annualTurnover * minFeePenaltyBpsPerSide;
  const taxAndRegAnnualBps = annualTurnover * (secFeeBps + finraTafBpsSellSide); // sell-side only
  const spreadAndImpactAnnualBps =
    2 * annualTurnover * (halfSpreadBps + marketImpactBpsPerSide);
  const microstructureAndCarryAnnualBps = shortGrossExposureRatio * shortBorrowFeeAnnualBps;

  const directRoundTripCostBps =
    2 * effectiveCommissionBpsPerSide +
    secFeeBps +
    finraTafBpsSellSide +
    2 * (halfSpreadBps + marketImpactBpsPerSide);

  return {
    orderNotional: roundTo(orderNotional, 2),
    positionNotional: roundTo(positionNotional, 2),
    orderShares: roundTo(orderShares, 2),
    orderPctOfAdv: roundTo(participationRatio * 100, 4),
    breakevenOrderNotional: roundTo(
      baseCommissionBpsPerSide > 0 && minOrderCommissionUsd > 0
        ? minOrderCommissionUsd / (baseCommissionBpsPerSide / 10000)
        : 0,
      2
    ),
    proportionalOrderFee: roundTo(proportionalFeeUsd, 4),
    actualOrderFee: roundTo(actualOrderFeeUsd, 4),
    effectiveCommissionBpsPerSide: roundTo(effectiveCommissionBpsPerSide, 4),
    minFeePenaltyBpsPerSide: roundTo(minFeePenaltyBpsPerSide, 4),
    marketImpactBpsPerSide: roundTo(marketImpactBpsPerSide, 4),
    finraTafBpsSellSide: roundTo(finraTafBpsSellSide, 4),
    baseCommissionAnnualBps: roundTo(baseCommissionAnnualBps, 4),
    minFeePenaltyAnnualBps: roundTo(minFeePenaltyAnnualBps, 4),
    taxAndRegAnnualBps: roundTo(taxAndRegAnnualBps, 4),
    spreadAndImpactAnnualBps: roundTo(spreadAndImpactAnnualBps, 4),
    microstructureAndCarryAnnualBps: roundTo(microstructureAndCarryAnnualBps, 4),
    directRoundTripCostBps: roundTo(directRoundTripCostBps, 4),
  };
}

/**
 * Crypto Perpetuals / Spot transaction cost & funding-rate carry model.
 * Models blended Maker/Taker fee tiers, 8-hour perpetual funding settlements (1,095x/year),
 * top-of-book half-spread, and volatility book-sweep slippage.
 */
export function calculateCryptoPerpDrag(raw = {}) {
  const portfolioCapital = Math.max(500, num(raw.portfolioCapital, 100000));
  const numPositions = Math.max(1, Math.round(num(raw.numPositions, 6)));
  const avgTurnoverPerRebalance = clamp(num(raw.avgTurnoverPerRebalance, 0.33), 0.01, 1.0);
  const annualTurnover = Math.max(0, num(raw.annualOneWayTurnoverMultiple, 60));

  const makerFeeBps = num(raw.makerFeeBps, 2.0); // allow negative maker rebates if specified
  const takerFeeBps = Math.max(0, num(raw.takerFeeBps, 5.0));
  const takerFillRatio = clamp(num(raw.takerFillRatio, 0.8), 0, 1);

  const fundingRatePer8hBps = num(raw.fundingRatePer8hBps, 1.0);
  const netLongBiasExposure = Math.max(0, num(raw.netLongBiasExposure, 0.75));

  const halfSpreadBps = Math.max(0, num(raw.halfSpreadBps, 2.5));
  const volatilitySlippageBps = Math.max(0, num(raw.volatilitySlippageBps, 4.5));

  const positionNotional = portfolioCapital / numPositions;
  const orderNotional = positionNotional * avgTurnoverPerRebalance;

  const blendedFeeBpsPerSide =
    (1 - takerFillRatio) * makerFeeBps + takerFillRatio * takerFeeBps;
  const effectiveCommissionBpsPerSide = Math.max(0, blendedFeeBpsPerSide);

  const baseCommissionAnnualBps = 2 * annualTurnover * effectiveCommissionBpsPerSide;
  const minFeePenaltyAnnualBps = 0;
  const taxAndRegAnnualBps = 0;
  const spreadAndImpactAnnualBps =
    2 * annualTurnover * (halfSpreadBps + volatilitySlippageBps);
  // 3 funding settlements per day * 365 days = 1,095 settlements per year
  const microstructureAndCarryAnnualBps = Math.max(
    0,
    fundingRatePer8hBps * 3 * 365 * netLongBiasExposure
  );

  const directRoundTripCostBps =
    2 * effectiveCommissionBpsPerSide + 2 * (halfSpreadBps + volatilitySlippageBps);

  return {
    orderNotional: roundTo(orderNotional, 2),
    positionNotional: roundTo(positionNotional, 2),
    breakevenOrderNotional: 0,
    proportionalOrderFee: roundTo(orderNotional * (effectiveCommissionBpsPerSide / 10000), 4),
    actualOrderFee: roundTo(orderNotional * (effectiveCommissionBpsPerSide / 10000), 4),
    effectiveCommissionBpsPerSide: roundTo(effectiveCommissionBpsPerSide, 4),
    minFeePenaltyBpsPerSide: 0,
    fundingSettlementsPerYear: 1095,
    baseCommissionAnnualBps: roundTo(baseCommissionAnnualBps, 4),
    minFeePenaltyAnnualBps: 0,
    taxAndRegAnnualBps: 0,
    spreadAndImpactAnnualBps: roundTo(spreadAndImpactAnnualBps, 4),
    microstructureAndCarryAnnualBps: roundTo(microstructureAndCarryAnnualBps, 4),
    directRoundTripCostBps: roundTo(directRoundTripCostBps, 4),
  };
}

/**
 * Evaluates full backtest reality haircut across any supported market regime.
 */
export function evaluateBacktestReality(rawInput = {}) {
  const regime = MARKET_REGIMES[rawInput.regime] || MARKET_REGIMES.CN_ASHARE;
  const defaultRf = regime === "CN_ASHARE" ? 1.8 : regime === "US_EQUITY" ? 4.2 : 4.5;
  const currencySymbol =
    rawInput.currencySymbol || (regime === "CN_ASHARE" ? "¥" : "$");

  const paperCagrPct = clamp(num(rawInput.paperCagrPct, 25.0), -95.0, 500.0);
  const annualVolatilityPct = Math.max(0.5, num(rawInput.annualVolatilityPct, 20.0));
  const paperMaxDrawdownPct = clamp(num(rawInput.paperMaxDrawdownPct, 20.0), 0.0, 99.5);
  const annualOneWayTurnoverMultiple = Math.max(
    0,
    num(rawInput.annualOneWayTurnoverMultiple, 12.0)
  );
  const backtestYears = clamp(num(rawInput.backtestYears, 5), 0.5, 30);
  const riskFreeRatePct = num(rawInput.riskFreeRatePct, defaultRf);
  const portfolioCapital = Math.max(500, num(rawInput.portfolioCapital, 100000));
  const numPositions = Math.max(1, Math.round(num(rawInput.numPositions, 20)));
  const rebalancesPerYear = Math.max(1, Math.round(num(rawInput.rebalancesPerYear, 50)));
  const avgTurnoverPerRebalance = clamp(num(rawInput.avgTurnoverPerRebalance, 0.5), 0.01, 1.0);

  const survivorshipBiasAnnualBps = Math.max(0, num(rawInput.survivorshipBiasBpsPerYear, 0));
  const lookAheadLeakageAnnualBps = Math.max(0, num(rawInput.lookAheadLeakageBpsPerYear, 0));
  const dataBiasHaircutAnnualBps = survivorshipBiasAnnualBps + lookAheadLeakageAnnualBps;

  const normalized = {
    ...rawInput,
    regime,
    currencySymbol,
    paperCagrPct,
    annualVolatilityPct,
    paperMaxDrawdownPct,
    annualOneWayTurnoverMultiple,
    backtestYears,
    riskFreeRatePct,
    portfolioCapital,
    numPositions,
    rebalancesPerYear,
    avgTurnoverPerRebalance,
    survivorshipBiasBpsPerYear: survivorshipBiasAnnualBps,
    lookAheadLeakageBpsPerYear: lookAheadLeakageAnnualBps,
  };

  let regimeBreakdown;
  if (regime === MARKET_REGIMES.US_EQUITY) {
    regimeBreakdown = calculateUsEquityDrag(normalized);
  } else if (regime === MARKET_REGIMES.CRYPTO_PERP) {
    regimeBreakdown = calculateCryptoPerpDrag(normalized);
  } else {
    regimeBreakdown = calculateCnAShareDrag(normalized);
  }

  const totalExecutionDragAnnualBps =
    regimeBreakdown.baseCommissionAnnualBps +
    regimeBreakdown.minFeePenaltyAnnualBps +
    regimeBreakdown.taxAndRegAnnualBps +
    regimeBreakdown.spreadAndImpactAnnualBps +
    regimeBreakdown.microstructureAndCarryAnnualBps;

  const totalAnnualDragBps = roundTo(
    totalExecutionDragAnnualBps + dataBiasHaircutAnnualBps,
    4
  );
  const totalAnnualDragPct = roundTo(totalAnnualDragBps / 100, 4);

  // Exact zero-cost identity guard + discrete rebalance-step compounding
  let netCagrPct;
  if (totalAnnualDragBps === 0) {
    netCagrPct = paperCagrPct;
  } else {
    const grossFactor = 1 + paperCagrPct / 100;
    const stepGross = Math.pow(grossFactor, 1 / rebalancesPerYear);
    const stepDrag = totalAnnualDragBps / 10000 / rebalancesPerYear;
    const stepNet = Math.max(0.01, stepGross - stepDrag);
    netCagrPct = roundTo((Math.pow(stepNet, rebalancesPerYear) - 1) * 100, 4);
  }

  const arithmeticNetCagrPct = roundTo(paperCagrPct - totalAnnualDragPct, 4);
  const cagrHaircutPct = roundTo(paperCagrPct - netCagrPct, 4);
  const alphaRetentionPct =
    paperCagrPct > 0 ? roundTo(Math.max(0, (netCagrPct / paperCagrPct) * 100), 2) : 0;

  // Terminal wealth over N years (reference 100,000 unit + actual portfolio capital)
  const rawPaperMultiplier = Math.pow(1 + paperCagrPct / 100, backtestYears);
  const rawNetMultiplier = Math.pow(1 + netCagrPct / 100, backtestYears);
  const paperWealthMultiplier = roundTo(rawPaperMultiplier, 4);
  const netWealthMultiplier = roundTo(rawNetMultiplier, 4);
  const referenceUnit = 100000;
  const reference100kPaper = roundTo(referenceUnit * rawPaperMultiplier, 2);
  const reference100kNet = roundTo(referenceUnit * rawNetMultiplier, 2);
  const paperTerminalCapital = roundTo(portfolioCapital * rawPaperMultiplier, 2);
  const netTerminalCapital = roundTo(portfolioCapital * rawNetMultiplier, 2);
  const erodedWealthCapital = roundTo(paperTerminalCapital - netTerminalCapital, 2);

  // Sharpe ratios
  const paperSharpe = roundTo(
    (paperCagrPct - riskFreeRatePct) / annualVolatilityPct,
    4
  );
  const netSharpe = roundTo(
    (netCagrPct - riskFreeRatePct) / annualVolatilityPct,
    4
  );

  // Adjusted Max Drawdown: zero-cost identity when totalAnnualDragBps === 0 and paperCagrPct >= 0
  let adjustedMaxDrawdownPct;
  if (totalAnnualDragBps === 0 && paperCagrPct >= 0) {
    adjustedMaxDrawdownPct = paperMaxDrawdownPct;
  } else {
    const dd0 = paperMaxDrawdownPct / 100;
    const estDdDurationYears = Math.min(
      backtestYears,
      Math.max(0.5, 1.5 * (paperMaxDrawdownPct / annualVolatilityPct))
    );
    const episodeDd =
      1 - (1 - dd0) * Math.exp((-totalAnnualDragBps / 10000) * estDdDurationYears);
    const secularDd =
      netCagrPct < 0 ? 1 - Math.pow(1 + netCagrPct / 100, backtestYears) : 0;
    adjustedMaxDrawdownPct = roundTo(
      Math.min(0.999, Math.max(dd0, episodeDd, secularDd)) * 100,
      2
    );
  }

  // Breakeven gross alpha per round-trip trade (1x one-way turnover = 1 full portfolio round-trip)
  const breakevenRoundTripBps =
    annualOneWayTurnoverMultiple > 0
      ? roundTo(totalAnnualDragBps / annualOneWayTurnoverMultiple, 2)
      : 0;

  // Strategy Verdict classification
  const retentionRatio = paperCagrPct > 0 ? netCagrPct / paperCagrPct : 0;
  let verdictCode;
  if (netCagrPct <= 0) {
    verdictCode = VERDICT_CODES.PAPER_ILLUSION;
  } else if (
    netCagrPct > riskFreeRatePct &&
    netSharpe >= 0.5 &&
    retentionRatio >= 0.4
  ) {
    verdictCode = VERDICT_CODES.SURVIVES_LIVE;
  } else {
    verdictCode = VERDICT_CODES.MARGINAL_REDUCE_TURNOVER;
  }

  // Build yearly equity curve series (0..ceil(backtestYears)) for SVG plotting & CSV export
  const steps = Math.max(1, Math.round(backtestYears * 4)); // quarterly resolution for smooth curve
  const equitySeries = [];
  for (let i = 0; i <= steps; i += 1) {
    const yearPoint = roundTo((i / steps) * backtestYears, 2);
    const paperVal = roundTo(
      referenceUnit * Math.pow(1 + paperCagrPct / 100, yearPoint),
      2
    );
    const netVal = roundTo(
      referenceUnit * Math.pow(1 + netCagrPct / 100, yearPoint),
      2
    );
    equitySeries.push({
      year: yearPoint,
      paperEquity100k: paperVal,
      netEquity100k: netVal,
    });
  }

  const costBreakdown = {
    baseCommissionAnnualBps: regimeBreakdown.baseCommissionAnnualBps,
    minFeePenaltyAnnualBps: regimeBreakdown.minFeePenaltyAnnualBps,
    taxAndRegAnnualBps: regimeBreakdown.taxAndRegAnnualBps,
    spreadAndImpactAnnualBps: regimeBreakdown.spreadAndImpactAnnualBps,
    microstructureAndCarryAnnualBps: regimeBreakdown.microstructureAndCarryAnnualBps,
    survivorshipBiasAnnualBps: roundTo(survivorshipBiasAnnualBps, 4),
    lookAheadLeakageAnnualBps: roundTo(lookAheadLeakageAnnualBps, 4),
    dataBiasHaircutAnnualBps: roundTo(dataBiasHaircutAnnualBps, 4),
    totalExecutionDragAnnualBps: roundTo(totalExecutionDragAnnualBps, 4),
    totalAnnualDragBps,
    totalAnnualDragPct,
  };

  return {
    regime,
    currencySymbol,
    inputs: normalized,
    microstructure: regimeBreakdown,
    costBreakdown,
    metrics: {
      paperCagrPct,
      netCagrPct,
      arithmeticNetCagrPct,
      cagrHaircutPct,
      alphaRetentionPct,
      paperSharpe,
      netSharpe,
      paperMaxDrawdownPct,
      adjustedMaxDrawdownPct,
      paperWealthMultiplier,
      netWealthMultiplier,
      reference100kPaper,
      reference100kNet,
      paperTerminalCapital,
      netTerminalCapital,
      erodedWealthCapital,
      directRoundTripCostBps: regimeBreakdown.directRoundTripCostBps,
      breakevenRoundTripBps,
    },
    verdictCode,
    verdictLabelEn: VERDICT_LABELS[verdictCode].en,
    verdictLabelZh: VERDICT_LABELS[verdictCode].zh,
    equitySeries,
  };
}

/**
 * Generates a pure inline SVG comparing the Paper Equity Curve vs Realistic Net Equity Curve
 * normalized to 100,000 initial capital, with zero external scripts or network calls.
 */
export function buildEquityCurveSvg(result, options = {}) {
  const lang = options.lang === "zh" ? "zh" : "en";
  const width = 760;
  const height = 310;
  const padLeft = 74;
  const padRight = 24;
  const padTop = 28;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const series = result.equitySeries || [];
  if (series.length < 2) {
    return `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Empty chart"></svg>`;
  }

  const allVals = series.flatMap((pt) => [pt.paperEquity100k, pt.netEquity100k, 100000]);
  const minVal = Math.min(...allVals) * 0.94;
  const maxVal = Math.max(...allVals) * 1.05;
  const valSpan = Math.max(1000, maxVal - minVal);
  const maxYear = Math.max(0.5, series[series.length - 1].year);

  const xOf = (yr) => roundTo(padLeft + (yr / maxYear) * plotW, 2);
  const yOf = (val) => roundTo(padTop + plotH - ((val - minVal) / valSpan) * plotH, 2);

  const paperPoints = series.map((pt) => `${xOf(pt.year)},${yOf(pt.paperEquity100k)}`).join(" ");
  const netPoints = series.map((pt) => `${xOf(pt.year)},${yOf(pt.netEquity100k)}`).join(" ");

  const areaPoints = [
    ...series.map((pt) => `${xOf(pt.year)},${yOf(pt.paperEquity100k)}`),
    ...[...series].reverse().map((pt) => `${xOf(pt.year)},${yOf(pt.netEquity100k)}`),
  ].join(" ");

  const sym = result.currencySymbol || "¥";
  const formatAxisVal = (v) => {
    if (v >= 1000000) return `${sym}${(v / 1000000).toFixed(2)}M`;
    if (v >= 1000) return `${sym}${(v / 1000).toFixed(0)}k`;
    return `${sym}${v.toFixed(0)}`;
  };

  let gridSvg = "";
  for (let i = 0; i <= 4; i += 1) {
    const ratio = i / 4;
    const val = minVal + ratio * valSpan;
    const y = yOf(val);
    gridSvg += `<line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" class="svg-grid-line" />`;
    gridSvg += `<text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" class="svg-axis-label">${formatAxisVal(val)}</text>`;
  }

  const base100kY = yOf(100000);
  const baselineSvg = `<line x1="${padLeft}" y1="${base100kY}" x2="${width - padRight}" y2="${base100kY}" class="svg-baseline" stroke-dasharray="4 4" />`;

  const yearTicks = Math.min(10, Math.max(2, Math.round(maxYear)));
  let xTicksSvg = "";
  for (let k = 0; k <= yearTicks; k += 1) {
    const yr = (k / yearTicks) * maxYear;
    const x = xOf(yr);
    const label = lang === "zh" ? `第${yr.toFixed(yr % 1 === 0 ? 0 : 1)}年` : `Y${yr.toFixed(yr % 1 === 0 ? 0 : 1)}`;
    xTicksSvg += `<text x="${x}" y="${height - 14}" text-anchor="middle" class="svg-axis-label">${label}</text>`;
  }

  const last = series[series.length - 1];
  const netStrokeClass =
    result.verdictCode === VERDICT_CODES.SURVIVES_LIVE
      ? "svg-line-net-good"
      : result.verdictCode === VERDICT_CODES.MARGINAL_REDUCE_TURNOVER
      ? "svg-line-net-warn"
      : "svg-line-net-bad";

  const titleText =
    lang === "zh"
      ? `纸面回测净值 vs 扣除真实成本与偏差后净值（基准 ${sym}100,000）`
      : `Paper Backtest vs Realistic Net Equity Curve (${sym}100,000 Base)`;
  const paperLabel = lang === "zh" ? "纸面回测净值" : "Paper Backtest";
  const netLabel = lang === "zh" ? "真实扣费去偏净值" : "Realistic Net";

  return `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${titleText}" class="equity-svg">
  <title>${titleText}</title>
  ${gridSvg}
  ${baselineSvg}
  <polygon points="${areaPoints}" class="svg-erosion-fill" />
  <polyline fill="none" points="${paperPoints}" class="svg-line-paper" stroke-width="2.4" stroke-dasharray="6 4" />
  <polyline fill="none" points="${netPoints}" class="${netStrokeClass}" stroke-width="3" />
  <circle cx="${xOf(last.year)}" cy="${yOf(last.paperEquity100k)}" r="4.5" class="svg-dot-paper" />
  <circle cx="${xOf(last.year)}" cy="${yOf(last.netEquity100k)}" r="5" class="svg-dot-net ${netStrokeClass}" />
  ${xTicksSvg}
  <g transform="translate(${padLeft + 10}, ${padTop + 6})">
    <line x1="0" y1="6" x2="20" y2="6" class="svg-line-paper" stroke-width="2.4" stroke-dasharray="5 3" />
    <text x="26" y="10" class="svg-legend-text">${paperLabel}: ${formatAxisVal(last.paperEquity100k)} (${result.metrics.paperCagrPct.toFixed(2)}%)</text>
    <line x1="255" y1="6" x2="275" y2="6" class="${netStrokeClass}" stroke-width="3" />
    <text x="281" y="10" class="svg-legend-text">${netLabel}: ${formatAxisVal(last.netEquity100k)} (${result.metrics.netCagrPct.toFixed(2)}%)</text>
  </g>
</svg>`;
}

function csvEscape(val) {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Exports a clean RFC-4180 CSV audit report of all assumptions, drag buckets, and yearly equity curves.
 */
export function exportAuditCsv(result) {
  const rows = [
    ["section", "metric", "value", "unit"],
    ["summary", "market_regime", result.regime, "code"],
    ["summary", "verdict_code", result.verdictCode, "badge"],
    ["summary", "verdict_label_en", result.verdictLabelEn, "text"],
    ["summary", "paper_cagr_pct", result.metrics.paperCagrPct.toFixed(2), "pct_per_year"],
    ["summary", "realistic_net_cagr_pct", result.metrics.netCagrPct.toFixed(2), "pct_per_year"],
    ["summary", "total_annual_drag_bps", result.costBreakdown.totalAnnualDragBps.toFixed(2), "bps_per_year"],
    ["summary", "paper_sharpe", result.metrics.paperSharpe.toFixed(2), "ratio"],
    ["summary", "net_sharpe", result.metrics.netSharpe.toFixed(2), "ratio"],
    ["summary", "paper_max_drawdown_pct", result.metrics.paperMaxDrawdownPct.toFixed(2), "pct"],
    ["summary", "adjusted_max_drawdown_pct", result.metrics.adjustedMaxDrawdownPct.toFixed(2), "pct"],
    ["summary", "direct_round_trip_cost_bps", result.metrics.directRoundTripCostBps.toFixed(2), "bps"],
    ["summary", "breakeven_gross_alpha_per_round_trip_bps", result.metrics.breakevenRoundTripBps.toFixed(2), "bps"],
    ["summary", "terminal_100k_paper", result.metrics.reference100kPaper.toFixed(2), result.currencySymbol],
    ["summary", "terminal_100k_net", result.metrics.reference100kNet.toFixed(2), result.currencySymbol],
    ["cost_breakdown", "base_commission_annual_bps", result.costBreakdown.baseCommissionAnnualBps.toFixed(2), "bps_per_year"],
    ["cost_breakdown", "min_fee_penalty_annual_bps", result.costBreakdown.minFeePenaltyAnnualBps.toFixed(2), "bps_per_year"],
    ["cost_breakdown", "tax_and_regulatory_annual_bps", result.costBreakdown.taxAndRegAnnualBps.toFixed(2), "bps_per_year"],
    ["cost_breakdown", "spread_and_impact_annual_bps", result.costBreakdown.spreadAndImpactAnnualBps.toFixed(2), "bps_per_year"],
    ["cost_breakdown", "microstructure_and_carry_annual_bps", result.costBreakdown.microstructureAndCarryAnnualBps.toFixed(2), "bps_per_year"],
    ["cost_breakdown", "survivorship_bias_annual_bps", result.costBreakdown.survivorshipBiasAnnualBps.toFixed(2), "bps_per_year"],
    ["cost_breakdown", "lookahead_leakage_annual_bps", result.costBreakdown.lookAheadLeakageAnnualBps.toFixed(2), "bps_per_year"],
    ["microstructure", "single_order_notional", result.microstructure.orderNotional.toFixed(2), result.currencySymbol],
    ["microstructure", "effective_commission_bps_per_side", result.microstructure.effectiveCommissionBpsPerSide.toFixed(2), "bps"],
  ];

  for (const pt of result.equitySeries) {
    if (Number.isInteger(pt.year) || pt.year === result.inputs.backtestYears) {
      rows.push([
        "equity_curve_100k",
        `year_${pt.year}`,
        `${pt.paperEquity100k.toFixed(2)} vs ${pt.netEquity100k.toFixed(2)}`,
        result.currencySymbol,
      ]);
    }
  }

  return rows.map((r) => r.map(csvEscape).join(",")).join("\n") + "\n";
}

/**
 * Exports a Markdown backtest reality-check audit report in EN or ZH.
 */
export function exportAuditMarkdown(result, lang = "en") {
  const sym = result.currencySymbol;
  const m = result.metrics;
  const c = result.costBreakdown;

  if (lang === "zh") {
    return `# 量化回测真实性审计报告 (AIQuantNav Backtest Reality Audit)

- **市场制度**: \`${result.regime}\`
- **审计结论**: **${result.verdictLabelZh}**
- **回测周期**: ${result.inputs.backtestYears} 年 | **单边年化换手**: ${result.inputs.annualOneWayTurnoverMultiple}x | **账户本金**: ${sym}${result.inputs.portfolioCapital.toLocaleString("en-US")}（${result.inputs.numPositions} 只持仓）

## 核心绩效去偏对比

| 指标 | 纸面回测 (Paper) | 真实扣费去偏后 (Realistic Net) | 损耗 / 变化 |
| :--- | ---: | ---: | ---: |
| **年化收益率 (CAGR)** | ${m.paperCagrPct.toFixed(2)}% | **${m.netCagrPct.toFixed(2)}%** | -${m.cagrHaircutPct.toFixed(2)}% |
| **夏普比率 (Sharpe, Rf=${result.inputs.riskFreeRatePct}%)** | ${m.paperSharpe.toFixed(2)} | **${m.netSharpe.toFixed(2)}** | ${(m.netSharpe - m.paperSharpe).toFixed(2)} |
| **估计最大回撤 (Max Drawdown)** | ${m.paperMaxDrawdownPct.toFixed(2)}% | **${m.adjustedMaxDrawdownPct.toFixed(2)}%** | +${(m.adjustedMaxDrawdownPct - m.paperMaxDrawdownPct).toFixed(2)}% |
| **${sym}100,000 期末净值** | ${sym}${m.reference100kPaper.toLocaleString("en-US")} | **${sym}${m.reference100kNet.toLocaleString("en-US")}** | 磨损 ${sym}${(m.reference100kPaper - m.reference100kNet).toLocaleString("en-US")} |

## 年化成本与偏差拆解（合计 ${c.totalAnnualDragBps.toFixed(1)} bps / 年 = ${c.totalAnnualDragPct.toFixed(2)}% / 年）

- **比例基础佣金**: ${c.baseCommissionAnnualBps.toFixed(1)} bps/年（单笔调仓金额 ${sym}${result.microstructure.orderNotional.toFixed(0)}，实际单边费率 ${result.microstructure.effectiveCommissionBpsPerSide.toFixed(2)} bps）
- **最低佣金惩罚（不免五 / 最低消费陷阱）**: ${c.minFeePenaltyAnnualBps.toFixed(1)} bps/年
- **印花税与过户/监管规费**: ${c.taxAndRegAnnualBps.toFixed(1)} bps/年
- **买卖价差与市场冲击滑点**: ${c.spreadAndImpactAnnualBps.toFixed(1)} bps/年
- **涨跌停受限 / 永续资金费率 / 融券成本**: ${c.microstructureAndCarryAnnualBps.toFixed(1)} bps/年
- **幸存者偏差与未来函数扣减**: ${c.dataBiasHaircutAnnualBps.toFixed(1)} bps/年（幸存者 ${c.survivorshipBiasAnnualBps.toFixed(0)} bps + 未来函数 ${c.lookAheadLeakageAnnualBps.toFixed(0)} bps）
- **单次完整换仓盈亏平衡毛超额门槛**: **${m.breakevenRoundTripBps.toFixed(1)} bps**（直接交易摩擦 ${m.directRoundTripCostBps.toFixed(1)} bps）

> 由 [AI 量化导航 (AIQuantNav)](https://aiquantnav.com/) 开源量化工具与回测去偏审计器生成。仅供量化软件工程研究参考，不构成任何投资建议。
`;
  }

  return `# Quant Backtest Reality-Check Audit Report (AIQuantNav)

- **Market Regime**: \`${result.regime}\`
- **Strategy Verdict**: **${result.verdictLabelEn}**
- **Horizon**: ${result.inputs.backtestYears} Years | **Annual One-Way Turnover**: ${result.inputs.annualOneWayTurnoverMultiple}x | **Capital**: ${sym}${result.inputs.portfolioCapital.toLocaleString("en-US")} (${result.inputs.numPositions} holdings)

## Paper vs. Realistic Net Metrics

| Metric | Paper Backtest | Realistic Net | Haircut / Delta |
| :--- | ---: | ---: | ---: |
| **Annualized Return (CAGR)** | ${m.paperCagrPct.toFixed(2)}% | **${m.netCagrPct.toFixed(2)}%** | -${m.cagrHaircutPct.toFixed(2)}% |
| **Sharpe Ratio (Rf=${result.inputs.riskFreeRatePct}%)** | ${m.paperSharpe.toFixed(2)} | **${m.netSharpe.toFixed(2)}** | ${(m.netSharpe - m.paperSharpe).toFixed(2)} |
| **Estimated Max Drawdown** | ${m.paperMaxDrawdownPct.toFixed(2)}% | **${m.adjustedMaxDrawdownPct.toFixed(2)}%** | +${(m.adjustedMaxDrawdownPct - m.paperMaxDrawdownPct).toFixed(2)}% |
| **${sym}100,000 Terminal Wealth** | ${sym}${m.reference100kPaper.toLocaleString("en-US")} | **${sym}${m.reference100kNet.toLocaleString("en-US")}** | -${sym}${(m.reference100kPaper - m.reference100kNet).toLocaleString("en-US")} |

## Annualized Execution & Bias Drag Breakdown (Total: ${c.totalAnnualDragBps.toFixed(1)} bps/yr = ${c.totalAnnualDragPct.toFixed(2)}%/yr)

- **Base Proportional Commission**: ${c.baseCommissionAnnualBps.toFixed(1)} bps/yr (Order size: ${sym}${result.microstructure.orderNotional.toFixed(0)}; effective rate: ${result.microstructure.effectiveCommissionBpsPerSide.toFixed(2)} bps/side)
- **Minimum-Order Fee Penalty**: ${c.minFeePenaltyAnnualBps.toFixed(1)} bps/yr
- **Stamp Duty & Regulatory Taxes**: ${c.taxAndRegAnnualBps.toFixed(1)} bps/yr
- **Bid-Ask Spread & Market-Impact Slippage**: ${c.spreadAndImpactAnnualBps.toFixed(1)} bps/yr
- **Limit-Hit / Funding-Rate / Short-Borrow Drag**: ${c.microstructureAndCarryAnnualBps.toFixed(1)} bps/yr
- **Survivorship & Look-Ahead Haircut**: ${c.dataBiasHaircutAnnualBps.toFixed(1)} bps/yr (Survivorship: ${c.survivorshipBiasAnnualBps.toFixed(0)} bps + Look-ahead: ${c.lookAheadLeakageAnnualBps.toFixed(0)} bps)
- **Breakeven Gross Alpha per Round-Trip Trade**: **${m.breakevenRoundTripBps.toFixed(1)} bps** (Direct execution friction: ${m.directRoundTripCostBps.toFixed(1)} bps)

> Generated offline via [AIQuantNav (aiquantnav.com)](https://aiquantnav.com/en) — daily-updated directory of 700+ open-source quant trading, market data, and backtesting tools. For software engineering research only; not investment advice.
`;
}
