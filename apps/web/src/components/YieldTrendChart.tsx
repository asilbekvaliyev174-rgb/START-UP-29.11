"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const DATA = [
  { week: "Hafta 1", ndvi: 0.34, profitUsd: 42100 },
  { week: "Hafta 2", ndvi: 0.41, profitUsd: 46800 },
  { week: "Hafta 3", ndvi: 0.49, profitUsd: 51900 },
  { week: "Hafta 4", ndvi: 0.56, profitUsd: 56400 },
  { week: "Hafta 5", ndvi: 0.62, profitUsd: 60796 },
];

export default function YieldTrendChart() {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={DATA} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="agroProfitFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
          <XAxis dataKey="week" tick={{ fontSize: 11, fill: "#94a0b2" }} axisLine={false} tickLine={false} />
          <YAxis
            tick={{ fontSize: 11, fill: "#94a0b2" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#111418",
              border: "1px solid #232830",
              borderRadius: 10,
              fontSize: 12,
              color: "#f3f5f7",
            }}
          />
          <Area
            type="monotone"
            dataKey="profitUsd"
            name="Sof foyda (USD)"
            stroke="#10b981"
            strokeWidth={2}
            fill="url(#agroProfitFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
