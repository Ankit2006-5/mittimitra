"use client";

import React from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface ChartPoint {
  date: string;
  value: number;
  forecast?: number | null;
}

export function NutrientTrendChart({
  data,
  lowMax,
  mediumMax,
  maxY,
  strokeColor,
  unit,
}: {
  data: ChartPoint[];
  lowMax: number;
  mediumMax: number;
  maxY: number;
  strokeColor: string;
  unit: string;
}) {
  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 10, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
          <ReferenceArea y1={0} y2={lowMax} fill="#ef4444" fillOpacity={0.14} />
          <ReferenceArea y1={lowMax} y2={mediumMax} fill="#eab308" fillOpacity={0.14} />
          <ReferenceArea y1={mediumMax} y2={maxY} fill="#22c55e" fillOpacity={0.12} />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} minTickGap={16} />
          <YAxis domain={[0, maxY]} tick={{ fontSize: 12 }} />
          <Tooltip
            formatter={(v: number) => [`${v} ${unit}`, ""]}
            contentStyle={{ borderRadius: 12, fontWeight: 700 }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={strokeColor}
            strokeWidth={3}
            dot={false}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="forecast"
            stroke="#6366f1"
            strokeWidth={3}
            strokeDasharray="6 4"
            dot={{ r: 3 }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
