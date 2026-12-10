import React from 'react';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = ['#89967A', '#E6A34A', '#D65C54'];

export const ShortagePieChart: React.FC<{ data: Array<{ name: string; value: number }> }> = ({ data }) => (
  <ResponsiveContainer width="100%" height="100%">
    <PieChart>
      <Pie data={data} dataKey="value" nameKey="name" innerRadius={42} outerRadius={72}>
        {data.map((entry, idx) => (
          <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
        ))}
      </Pie>
      <Tooltip contentStyle={{ backgroundColor: '#101916', borderColor: '#26342E', fontSize: 12 }} />
      <Legend />
    </PieChart>
  </ResponsiveContainer>
);
