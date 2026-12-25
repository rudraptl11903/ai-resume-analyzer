import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';

interface CircularScoreChartProps {
  score: number;
  label?: string;
  size?: number;
  accentColor?: string;
  secondaryColor?: string;
}

export const CircularScoreChart: React.FC<CircularScoreChartProps> = ({
  score,
  label = 'Match Score',
  size = 156,
  accentColor = '#16A34A',
  secondaryColor,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const data = [
    { name: 'Filled', value: clamped },
    { name: 'Remaining', value: 100 - clamped },
  ];

  const trackColor = secondaryColor || 'rgba(148, 163, 184, 0.22)';

  return (
    <div
      className="relative shrink-0 flex items-center justify-center"
      style={{ width: size, height: size }}
      aria-label={`${label}: ${clamped}%`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            cx="50%"
            cy="50%"
            startAngle={90}
            endAngle={-270}
            innerRadius="74%"
            outerRadius="92%"
            stroke="none"
            cornerRadius={clamped > 0 && clamped < 100 ? 8 : 0}
            isAnimationActive={true}
            animationDuration={500}
          >
            <Cell fill={accentColor} />
            <Cell fill={trackColor} />
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-white tabular-nums leading-none">
          {clamped}%
        </span>
        <span className="mt-1.5 text-xs font-medium text-neutral-500 dark:text-neutral-400">
          {label}
        </span>
      </div>
    </div>
  );
};
