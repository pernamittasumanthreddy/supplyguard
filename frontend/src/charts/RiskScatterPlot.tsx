import React from 'react';
import { CartesianGrid, Cell, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts';

interface ScatterNode {
  id: number;
  name: string;
  reliability: number;
  disruptionPct: number;
  exposure: number;
  risk: string;
}

export const RiskScatterPlot: React.FC<{ data: ScatterNode[]; onSelect: (id: number) => void }> = ({
  data,
  onSelect,
}) => (
  <ResponsiveContainer width="100%" height="100%">
    <ScatterChart margin={{ top: 10, right: 16, bottom: 10, left: 0 }}>
      <CartesianGrid stroke="#26342E" />
      <XAxis type="number" dataKey="reliability" name="Reliability" domain={[30, 100]} tick={{ fontSize: 11, fill: '#8A928C' }} />
      <YAxis type="number" dataKey="disruptionPct" name="Disruption %" domain={[0, 100]} tick={{ fontSize: 11, fill: '#8A928C' }} />
      <ZAxis type="number" dataKey="exposure" range={[80, 420]} />
      <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ backgroundColor: '#101916', borderColor: '#26342E', fontSize: 12 }} />
      <Scatter data={data} onClick={(node) => node?.id && onSelect(Number(node.id))}>
        {data.map((entry) => (
          <Cell
            key={entry.id}
            fill={entry.risk === 'high' ? '#D65C54' : entry.risk === 'medium' ? '#E6A34A' : '#89967A'}
            cursor="pointer"
          />
        ))}
      </Scatter>
    </ScatterChart>
  </ResponsiveContainer>
);
