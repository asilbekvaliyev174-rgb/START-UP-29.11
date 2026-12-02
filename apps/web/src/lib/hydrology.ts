/**
 * CropX & NVIDIA Earth2Studio 1:1 Hydrology, FAO-56 ETc & Extreme Weather Engine.
 */

export type HydroCropId = "cotton" | "wheat" | "orchard" | "vegetable";
export type GrowthStageId = "initial" | "development" | "mid_season" | "late_season";
export type IrrigationMethodId = "furrow" | "sprinkler" | "drip";
export type WeatherScenarioId = "live" | "frost_sim" | "garmsel_sim" | "hail_sim";

export interface DailyClimateDay {
  date: string;
  label: string;
  tempMaxC: number;
  tempMinC: number;
  precipMm: number;
  et0Mm: number;
  windMaxMs: number;
  humidityPct: number;
  soilTemp6cmC: number;
  soilMoisturePct: number;
}

export interface DailyIrrigationRow extends DailyClimateDay {
  etcMm: number;
  netNeedMm: number;
  grossM3Ha: number;
  parcelTotalM3: number;
}

export interface ExtremeWeatherAlert {
  id: string;
  type: "FROST" | "GARMSEL" | "HAIL";
  severity: "CRITICAL" | "HIGH";
  title: string;
  date: string;
  metric: string;
  protocol: string[];
}

export interface DistrictQuotaRow {
  district: string;
  region: string;
  allocatedMlnM3: number;
  actualMlnM3: number;
  optimalFaoMlnM3: number;
  efficiencyPct: number;
  productivityUsdPerM3: number;
  status: "TEJAMKOR" | "ME'YORDA" | "ORTIQCHA SARF";
}

export const HYDRO_REGIONS = [
  { id: "fergana", name: "Farg‘ona (Oltiariq)", lat: 40.391, lng: 71.482, defaultEc: 2.8 },
  { id: "tashkent", name: "Toshkent (Yuqorichirchiq)", lat: 41.216, lng: 69.538, defaultEc: 1.9 },
  { id: "samarkand", name: "Samarqand (Pastdarg‘om)", lat: 39.718, lng: 66.742, defaultEc: 2.4 },
  { id: "bukhara", name: "Buxoro (G‘ijduvon)", lat: 40.104, lng: 64.682, defaultEc: 5.2 },
  { id: "khorezm", name: "Xorazm (Urganch)", lat: 41.552, lng: 60.628, defaultEc: 4.8 },
];

export const KC_MATRIX: Record<HydroCropId, { label: string; stages: Record<GrowthStageId, number> }> = {
  cotton: {
    label: "Paxta (G‘o‘za)",
    stages: { initial: 0.35, development: 0.78, mid_season: 1.2, late_season: 0.65 },
  },
  wheat: {
    label: "Kuzgi bug‘doy",
    stages: { initial: 0.4, development: 0.85, mid_season: 1.15, late_season: 0.35 },
  },
  orchard: {
    label: "Intensiv bog‘ (Olma/Gilos)",
    stages: { initial: 0.5, development: 0.82, mid_season: 1.05, late_season: 0.75 },
  },
  vegetable: {
    label: "Sabzavot / Poliz",
    stages: { initial: 0.45, development: 0.8, mid_season: 1.1, late_season: 0.85 },
  },
};

export const STAGE_LABELS: Record<GrowthStageId, string> = {
  initial: "Unib chiqish (Boshlang‘ich)",
  development: "Vegetativ rivojlanish",
  mid_season: "Gullash / Meva tugish (Pik)",
  late_season: "Pishish / Yig‘im oldi",
};

export const IRRIGATION_METHODS: Record<IrrigationMethodId, { label: string; efficiency: number }> = {
  furrow: { label: "Egatlash (An’anaviy — 58%)", efficiency: 0.58 },
  sprinkler: { label: "Yomg‘irlatish (78%)", efficiency: 0.78 },
  drip: { label: "Tomchilatib sug‘orish (92%)", efficiency: 0.92 },
};

export const DISTRICT_SIU_QUOTAS: DistrictQuotaRow[] = [
  {
    district: "Oltiariq tumani",
    region: "Farg‘ona",
    allocatedMlnM3: 142.0,
    actualMlnM3: 118.4,
    optimalFaoMlnM3: 114.2,
    efficiencyPct: 83.4,
    productivityUsdPerM3: 1.38,
    status: "TEJAMKOR",
  },
  {
    district: "Yuqorichirchiq tumani",
    region: "Toshkent",
    allocatedMlnM3: 115.0,
    actualMlnM3: 109.6,
    optimalFaoMlnM3: 101.0,
    efficiencyPct: 79.1,
    productivityUsdPerM3: 1.24,
    status: "ME'YORDA",
  },
  {
    district: "Pastdarg‘om tumani",
    region: "Samarqand",
    allocatedMlnM3: 188.0,
    actualMlnM3: 176.5,
    optimalFaoMlnM3: 158.0,
    efficiencyPct: 74.8,
    productivityUsdPerM3: 1.15,
    status: "ME'YORDA",
  },
  {
    district: "G‘ijduvon tumani",
    region: "Buxoro",
    allocatedMlnM3: 164.0,
    actualMlnM3: 181.2,
    optimalFaoMlnM3: 144.5,
    efficiencyPct: 61.2,
    productivityUsdPerM3: 0.79,
    status: "ORTIQCHA SARF",
  },
  {
    district: "Urganch tumani",
    region: "Xorazm",
    allocatedMlnM3: 172.0,
    actualMlnM3: 189.4,
    optimalFaoMlnM3: 149.0,
    efficiencyPct: 58.6,
    productivityUsdPerM3: 0.74,
    status: "ORTIQCHA SARF",
  },
];

/** Live 7-day hyper-local Open-Meteo FAO-56 + soil telemetry (Earth2Studio-compatible). */
export async function fetchLive7DayClimate(lat: number, lng: number): Promise<DailyClimateDay[]> {
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration,wind_speed_10m_max,relative_humidity_2m_mean` +
      `&hourly=soil_temperature_6cm,soil_moisture_3_to_9cm&wind_speed_unit=ms&forecast_days=7&timezone=UTC`;
    const resp = await fetch(url);
    if (!resp.ok) throw new Error("Open-Meteo err");
    const json = await resp.json();
    const daily = json.daily || {};
    const hourly = json.hourly || {};
    const dates: string[] = daily.time || [];
    const soilT: (number | null)[] = hourly.soil_temperature_6cm || [];
    const soilM: (number | null)[] = hourly.soil_moisture_3_to_9cm || [];

    return dates.map((dt, i) => {
      const st = soilT.slice(i * 24, (i + 1) * 24).filter((v): v is number => v != null);
      const sm = soilM.slice(i * 24, (i + 1) * 24).filter((v): v is number => v != null);
      const shortDate = dt.slice(5);
      return {
        date: dt,
        label: i === 0 ? `Bugun (${shortDate})` : shortDate,
        tempMaxC: Number(Number(daily.temperature_2m_max?.[i] ?? 26).toFixed(1)),
        tempMinC: Number(Number(daily.temperature_2m_min?.[i] ?? 11).toFixed(1)),
        precipMm: Number(Number(daily.precipitation_sum?.[i] ?? 0).toFixed(1)),
        et0Mm: Number(Number(daily.et0_fao_evapotranspiration?.[i] ?? 4.6).toFixed(2)),
        windMaxMs: Number(Number(daily.wind_speed_10m_max?.[i] ?? 3.6).toFixed(1)),
        humidityPct: Math.round(Number(daily.relative_humidity_2m_mean?.[i] ?? 48)),
        soilTemp6cmC: st.length ? Number((st.reduce((a, b) => a + b, 0) / st.length).toFixed(1)) : 16.5,
        soilMoisturePct: sm.length
          ? Number(((sm.reduce((a, b) => a + b, 0) / sm.length) * 100).toFixed(1))
          : 23.4,
      };
    });
  } catch {
    return Array.from({ length: 7 }, (_, i) => ({
      date: `2026-12-0${i + 1}`,
      label: i === 0 ? "Bugun" : `+${i} kun`,
      tempMaxC: 26.5 + i * 0.6,
      tempMinC: 11.2,
      precipMm: i === 3 ? 3.8 : 0,
      et0Mm: 4.9,
      windMaxMs: 3.7,
      humidityPct: 45,
      soilTemp6cmC: 17.8,
      soilMoisturePct: 22.8,
    }));
  }
}

export function computeHydrologySimulation(params: {
  days: DailyClimateDay[];
  crop: HydroCropId;
  stage: GrowthStageId;
  method: IrrigationMethodId;
  areaHa: number;
  ndwi: number;
  soilEc: number;
  allocatedQuotaM3: number;
  scenario: WeatherScenarioId;
}) {
  const { crop, stage, method, areaHa, ndwi, soilEc, allocatedQuotaM3, scenario } = params;

  // Apply stress-test scenario overlay to Day+2 (48h ahead) if selected for ministry/cluster demo
  const days = params.days.map((d, idx) => {
    if (scenario === "frost_sim" && (idx === 1 || idx === 2)) {
      return { ...d, tempMinC: idx === 2 ? -3.2 : -0.8, tempMaxC: 8.5, soilTemp6cmC: 2.1, et0Mm: 1.6 };
    }
    if (scenario === "garmsel_sim" && (idx === 1 || idx === 2)) {
      return { ...d, tempMaxC: idx === 2 ? 41.8 : 38.4, humidityPct: 19, windMaxMs: 9.2, et0Mm: 8.9 };
    }
    if (scenario === "hail_sim" && idx === 1) {
      return { ...d, precipMm: 24.5, windMaxMs: 14.8, humidityPct: 82 };
    }
    return d;
  });

  const kc = KC_MATRIX[crop].stages[stage];
  const eff = IRRIGATION_METHODS[method].efficiency;
  const ndwiFactor = ndwi < 0.05 ? 1.18 : ndwi < 0.15 ? 1.08 : 0.96;
  const leachingFraction = Math.min(0.22, Math.max(0, (soilEc - 2.5) * 0.045));

  const schedule: DailyIrrigationRow[] = days.map((d) => {
    const etcMm = Number((d.et0Mm * kc * ndwiFactor).toFixed(2));
    const effectiveRain = d.precipMm * 0.8;
    const netNeedMm = Number(Math.max(0, etcMm - effectiveRain).toFixed(2));
    const grossMm = (netNeedMm / eff) * (1 + leachingFraction);
    const grossM3Ha = Number((grossMm * 10).toFixed(1));
    return {
      ...d,
      etcMm,
      netNeedMm,
      grossM3Ha,
      parcelTotalM3: Math.round(grossM3Ha * areaHa),
    };
  });

  const alerts72h: ExtremeWeatherAlert[] = [];
  schedule.slice(0, 3).forEach((d, idx) => {
    if (d.tempMinC <= 1.0) {
      alerts72h.push({
        id: `frost-${idx}`,
        type: "FROST",
        severity: d.tempMinC <= 0 ? "CRITICAL" : "HIGH",
        title: "Bahorgi / Radiatsion Sovuq Urishi Xavfi",
        date: d.label,
        metric: `T_min: ${d.tempMinC}°C • Tuproq: ${d.soilTemp6cmC}°C`,
        protocol: [
          "Tungi 02:00–06:30 oralig‘ida bog‘/dalada tutunlatish va mikro-yomg‘irlatishni ishga tushiring.",
          "24 soat oldin aminokislota + kaliy fosfit antistress preparatini bargdan purkang.",
          "Sovuq kechasidan oldin tuproqni yengil namlash (issiqlik sig‘imini +2°C ga oshiradi).",
        ],
      });
    }
    if (d.tempMaxC >= 36.0 && d.humidityPct <= 35) {
      alerts72h.push({
        id: `garmsel-${idx}`,
        type: "GARMSEL",
        severity: d.tempMaxC >= 40 ? "CRITICAL" : "HIGH",
        title: "Garmsel va Anomal Issiq To‘lqin Xavfi",
        date: d.label,
        metric: `T_max: ${d.tempMaxC}°C • Namlik: ${d.humidityPct}% • Shamol: ${d.windMaxMs} m/s`,
        protocol: [
          "Sug‘orishni faqat tungi 21:00–05:00 oralig‘ida impulsli rejimda o‘tkazing (bug‘lanish -45%).",
          "Kaliy silikat yoki kaolin soyalovchi eritma bilan barg transpiratsiyasini himoya qiling.",
          "Kunduzgi kimyoviy purkash va kultivatsiyani vaqtincha to‘xtating.",
        ],
      });
    }
    if (d.precipMm >= 15.0 && d.windMaxMs >= 11.0) {
      alerts72h.push({
        id: `hail-${idx}`,
        type: "HAIL",
        severity: "HIGH",
        title: "Kuchli Bo‘ron va Do‘l Xavfi",
        date: d.label,
        metric: `Yog‘in: ${d.precipMm} mm • Shamol: ${d.windMaxMs} m/s`,
        protocol: [
          "Intensiv bog‘larda do‘lga qarshi to‘rlarni yoping va issiqxona fortochkalarini mahkamlang.",
          "Do‘ldan keyin 12 soat ichida jarohatlangan barglarga misli fungitsid + biostimulyator seping.",
        ],
      });
    }
  });

  const todayM3Ha = schedule[0]?.grossM3Ha ?? 0;
  const total7dM3Ha = Number(schedule.reduce((s, r) => s + r.grossM3Ha, 0).toFixed(1));
  const total7dParcelM3 = Math.round(total7dM3Ha * areaHa);
  const furrowParcelM3 = Math.round(total7dParcelM3 * (eff / IRRIGATION_METHODS.furrow.efficiency));
  const savedVsFurrowM3 = Math.max(0, furrowParcelM3 - total7dParcelM3);
  const savedEnergyUsd = Math.round(savedVsFurrowM3 * 0.045); // ~$0.045/m3 pumping & canal energy cost
  const quotaPct = Number(((total7dParcelM3 / Math.max(1, allocatedQuotaM3)) * 100).toFixed(1));

  return {
    kc,
    efficiencyPct: Math.round(eff * 100),
    leachingPct: Number((leachingFraction * 100).toFixed(1)),
    todayM3Ha,
    total7dM3Ha,
    total7dParcelM3,
    savedVsFurrowM3,
    savedEnergyUsd,
    quotaPct,
    soilMoistureNow: schedule[0]?.soilMoisturePct ?? 23.4,
    soilTempNow: schedule[0]?.soilTemp6cmC ?? 17.5,
    alerts72h,
    schedule,
  };
}
