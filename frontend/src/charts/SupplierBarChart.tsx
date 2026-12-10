import React from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface Row {
  supplier_code: string;
  reliability_score: number;
  disruption_pct: number;
}

export const SupplierBarChart: React.FC<{ data: Row[] }> = ({ data }) => (
  <ResponsiveContainer width="100%" height="100%">
    <BarChart data={data}>
      <CartesianGrid stroke="#26342E" />
      <XAxis dataKey="supplier_code" tick={{ fontSize: 11, fill: '#8A928C' }} />
      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#8A928C' }} />
      <Tooltip contentStyle={{ backgroundColor: '#101916', borderColor: '#26342E', fontSize: 12 }} />
      <Legend />
      <Bar dataKey="reliability_score" name="Reliability Score" fill="#244A3B" />
      <Bar dataKey="disruption_pct" name="Disruption %" fill="#D65C54" />
    </BarChart>
  </ResponsiveContainer>
);
