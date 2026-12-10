"use client";

import { PieChart, Pie, Cell } from "recharts";

/** 달성율 도넛: 가운데 "달성율 N%" */
export default function RateDonut({ value, size = 120, color = "#1f6fe5" }: { value: number; size?: number; color?: string }) {
  const v = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  const data = [{ v }, { v: 100 - v }];
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`달성율 ${v}%`}>
      <PieChart width={size} height={size}>
        <Pie data={data} dataKey="v" innerRadius={size * 0.36} outerRadius={size * 0.48} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
          <Cell fill={color} />
          <Cell fill="#e8ebf0" />
        </Pie>
      </PieChart>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
        <span className="text-[11px] text-gray-500">달성율</span>
        <span data-testid="rate" className="text-[18px] font-extrabold tabular-nums">
          {v}%
        </span>
      </div>
    </div>
  );
}
