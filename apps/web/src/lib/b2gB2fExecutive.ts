/**
 * Enterprise B2G (Ministry & Regional Audit) and B2F (Bank Credit Score 0-100 & Parametric Insurance) Library.
 */

export interface RegionalAuditRow {
  region: string;
  plannedHa: number;
  factHa: number;
  discrepancyPct: number;
  waterDeficitPct: number;
  outbreakRisk: number;
  subsidyBlnUzs: number;
  subsidyVerifiedPct: number;
  ndviGrowthPct: number;
  riskTier: "YASHIL" | "SARIQ" | "QIZIL";
}

export interface FoodBalanceItem {
  crop: string;
  forecastTons: number;
  nationalNeedTons: number;
  balancePct: number;
  signal: string;
  status: "SURPLUS" | "BALANCED" | "DEFICIT";
}

export type InsurancePerilId = "drought" | "frost" | "outbreak";

export const REGIONAL_AUDITS: RegionalAuditRow[] = [
  {
    region: "Farg‘ona viloyati",
    plannedHa: 248000,
    factHa: 244100,
    discrepancyPct: -1.6,
    waterDeficitPct: 11.4,
    outbreakRisk: 42,
    subsidyBlnUzs: 148.5,
    subsidyVerifiedPct: 94.2,
    ndviGrowthPct: 16.8,
    riskTier: "YASHIL",
  },
  {
    region: "Toshkent viloyati",
    plannedHa: 215000,
    factHa: 209800,
    discrepancyPct: -2.4,
    waterDeficitPct: 14.2,
    outbreakRisk: 68,
    subsidyBlnUzs: 132.0,
    subsidyVerifiedPct: 91.0,
    ndviGrowthPct: 14.1,
    riskTier: "SARIQ",
  },
  {
    region: "Samarqand viloyati",
    plannedHa: 312000,
    factHa: 302400,
    discrepancyPct: -3.1,
    waterDeficitPct: 17.8,
    outbreakRisk: 51,
    subsidyBlnUzs: 164.0,
    subsidyVerifiedPct: 88.6,
    ndviGrowthPct: 12.9,
    riskTier: "SARIQ",
  },
  {
    region: "Buxoro viloyati",
    plannedHa: 196000,
    factHa: 182900,
    discrepancyPct: -6.7,
    waterDeficitPct: 29.5,
    outbreakRisk: 79,
    subsidyBlnUzs: 121.0,
    subsidyVerifiedPct: 76.4,
    ndviGrowthPct: 7.2,
    riskTier: "QIZIL",
  },
  {
    region: "Qashqadaryo viloyati",
    plannedHa: 384000,
    factHa: 362100,
    discrepancyPct: -5.7,
    waterDeficitPct: 26.8,
    outbreakRisk: 74,
    subsidyBlnUzs: 175.0,
    subsidyVerifiedPct: 79.8,
    ndviGrowthPct: 8.6,
    riskTier: "QIZIL",
  },
  {
    region: "Xorazm viloyati",
    plannedHa: 178000,
    factHa: 164800,
    discrepancyPct: -7.4,
    waterDeficitPct: 33.1,
    outbreakRisk: 82,
    subsidyBlnUzs: 109.5,
    subsidyVerifiedPct: 73.5,
    ndviGrowthPct: 6.4,
    riskTier: "QIZIL",
  },
];

export const NATIONAL_FOOD_BALANCE: FoodBalanceItem[] = [
  {
    crop: "Bug‘doy (G‘alla)",
    forecastTons: 7450000,
    nationalNeedTons: 6900000,
    balancePct: 108.0,
    signal: "BARQAROR (+550 ming t zaxira)",
    status: "BALANCED",
  },
  {
    crop: "Meva-sabzavot va Uzum",
    forecastTons: 14800000,
    nationalNeedTons: 11200000,
    balancePct: 132.1,
    signal: "EKSPORT SALOHIYATI (+3.6 mln t)",
    status: "SURPLUS",
  },
  {
    crop: "Kartoshka",
    forecastTons: 3420000,
    nationalNeedTons: 3680000,
    balancePct: 92.9,
    signal: "DEFITSIT XAVFI (-260 ming t • 60 kunlik ogohlantirish)",
    status: "DEFICIT",
  },
  {
    crop: "Piyoz",
    forecastTons: 1540000,
    nationalNeedTons: 1210000,
    balancePct: 127.3,
    signal: "EKSPORT SURPLUS (+330 ming t)",
    status: "SURPLUS",
  },
];

export function computeAgriCreditScore(params: {
  ndviStabilityPct: number;
  waterSecurityPct: number;
  disciplinePct: number;
  expectedHarvestUsd: number;
  requestedLoanUsd: number;
}) {
  const coverage = params.expectedHarvestUsd / Math.max(1, params.requestedLoanUsd);
  const dscrScore = Math.min(100, Math.max(20, (coverage / 2.5) * 100));
  const score = Number(
    (
      0.35 * params.ndviStabilityPct +
      0.25 * params.waterSecurityPct +
      0.2 * params.disciplinePct +
      0.2 * dscrScore
    ).toFixed(1)
  );

  let grade = "BB / YUQORI XAVF";
  let ratePct = 25.0;
  let nplPct = 16.2;
  if (score >= 85) {
    grade = "AAA";
    ratePct = 14.0;
    nplPct = 1.4;
  } else if (score >= 75) {
    grade = "AA";
    ratePct = 16.0;
    nplPct = 2.8;
  } else if (score >= 65) {
    grade = "A";
    ratePct = 18.5;
    nplPct = 4.9;
  } else if (score >= 55) {
    grade = "BBB";
    ratePct = 21.0;
    nplPct = 8.5;
  }

  const maxLimitUsd = Math.round(
    params.expectedHarvestUsd * (score >= 75 ? 0.55 : score >= 60 ? 0.42 : 0.25)
  );
  const approved = score >= 60 && params.requestedLoanUsd <= maxLimitUsd;

  return {
    score,
    grade,
    ratePct,
    nplPct,
    coverage: Number(coverage.toFixed(2)),
    maxLimitUsd,
    approved,
    decision:
      score >= 75 && approved
        ? "TASDIQLANDI (IMTIYOZLI STAVKA)"
        : approved
          ? "TASDIQLANDI (STANDART)"
          : "QO‘SHIMCHA GAROV YOKI LIMIT KAMAYTIRISH KERAK",
  };
}

export function computeParametricClaim(params: {
  peril: InsurancePerilId;
  insuredSumUsd: number;
  indexDropPct: number;
  deductiblePct: number;
}) {
  const triggerMet = params.indexDropPct > params.deductiblePct;
  const payablePct = Number(Math.max(0, Math.min(100, params.indexDropPct - params.deductiblePct)).toFixed(1));
  const payoutUsd = triggerMet ? Math.round(params.insuredSumUsd * (payablePct / 100)) : 0;
  const code = Math.abs(
    Math.round(params.insuredSumUsd * 0.13 + params.indexDropPct * 997 + params.deductiblePct * 31)
  )
    .toString(16)
    .toUpperCase()
    .padStart(6, "0");

  return {
    triggerMet,
    payablePct,
    payoutUsd,
    sla: triggerMet ? "24 soat (Joyiga bormasdan avtomatik to‘lov)" : "Trigger chegarasidan past",
    proofHash: `S2-VERIFIED-${params.peril.toUpperCase()}-${code}`,
  };
}
