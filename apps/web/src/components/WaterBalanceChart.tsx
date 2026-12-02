"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DailyIrrigationRow } from "@/lib/hydrology";

interface Props {
  schedule: DailyIrrigationRow[];
}

export default function WaterBalanceChart({ schedule }: Props) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={schedule} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
          <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
          <YAxis yAxisId="left" stroke="#94a3b8" fontSize={11} />
          <YAxis yAxisId="right" orientation="right" stroke="#38bdf8" fontSize={11} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0a1612",
              borderColor: "rgba(16,185,129,0.4)",
              borderRadius: "10px",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "11px" }} />
          <Bar yAxisId="left" dataKey="etcMm" name="ETc Bug‘lanish (mm)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
          <Bar yAxisId="left" dataKey="precipMm" name="Yog‘ingarchilik (mm)" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="grossM3Ha"
            name="Sug‘orish normasi (m³/ga)"
            stroke="#10b981"
            strokeWidth={3}
            dot={{ r: 3.5 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
