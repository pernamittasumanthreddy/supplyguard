import React from 'react';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface Point {
  period: string;
  avg_disruption_probability: number;
  avg_delay_days: number;
}

export const DelayAreaChart: React.FC<{ data: Point[] }> = ({ data }) => (
  <ResponsiveContainer width="100%" height="100%">
    <AreaChart data={data}>
      <CartesianGrid stroke="#26342E" />
      <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#8A928C' }} />
      <YAxis tick={{ fontSize: 11, fill: '#8A928C' }} />
      <Tooltip contentStyle={{ backgroundColor: '#101916', borderColor: '#26342E', fontSize: 12 }} />
      <Legend />
      <Area type="monotone" dataKey="avg_disruption_probability" name="Disruption %" stroke="#D65C54" fill="#D65C54" fillOpacity={0.25} />
      <Area type="monotone" dataKey="avg_delay_days" name="Avg Delay (d)" stroke="#E6A34A" fill="#E6A34A" fillOpacity={0.2} />
    </AreaChart>
  </ResponsiveContainer>
);
