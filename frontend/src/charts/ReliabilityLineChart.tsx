import React from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface Point {
  period: string;
  avg_reliability_score: number;
  avg_on_time_rate: number;
}

export const ReliabilityLineChart: React.FC<{ data: Point[] }> = ({ data }) => (
  <ResponsiveContainer width="100%" height="100%">
    <LineChart data={data}>
      <CartesianGrid stroke="#26342E" />
      <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#8A928C' }} />
      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#8A928C' }} />
      <Tooltip contentStyle={{ backgroundColor: '#101916', borderColor: '#26342E', fontSize: 12 }} />
      <Legend />
      <Line type="monotone" dataKey="avg_reliability_score" name="Reliability" stroke="#89967A" strokeWidth={2.5} />
      <Line type="monotone" dataKey="avg_on_time_rate" name="On-Time %" stroke="#E6A34A" strokeWidth={2} />
    </LineChart>
  </ResponsiveContainer>
);
