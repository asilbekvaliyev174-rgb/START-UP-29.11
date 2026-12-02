"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HistoricalPoint } from "@/lib/geoAnalytics";

interface Props {
  data: HistoricalPoint[];
  indexLabel: string;
}

export default function HistoricalNdviChart({ data, indexLabel }: Props) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
          <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
          <YAxis domain={[0, 1]} stroke="#94a3b8" fontSize={11} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0a1612",
              borderColor: "rgba(16,185,129,0.4)",
              borderRadius: "10px",
              fontSize: "12px",
            }}
            formatter={(val) => [`${val} ${indexLabel}`, ""]}
          />
          <Legend wrapperStyle={{ fontSize: "11px" }} />
          <Line type="monotone" dataKey="y2023" name="2023" stroke="#64748b" strokeWidth={1.5} dot={false} strokeDasharray="4 4" />
          <Line type="monotone" dataKey="y2024" name="2024" stroke="#38bdf8" strokeWidth={1.8} dot={false} />
          <Line type="monotone" dataKey="y2025" name="2025" stroke="#f59e0b" strokeWidth={2} dot={{ r: 2.5 }} />
          <Line type="monotone" dataKey="y2026" name="2026 (Joriy)" stroke="#10b981" strokeWidth={3} dot={{ r: 3.5 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
