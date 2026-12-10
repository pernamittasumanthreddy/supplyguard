import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { RiskBadge } from '../components/RiskBadge';
import { ErrorState, LoadingState } from '../components/StatusViews';
import { useAuth } from '../context/AuthContext';
import { apiClient, extractErrorMessage } from '../services/api';
import type { ContributingFactor, RiskLevel } from '../types';

interface RiskAlertItem {
  id: number;
  title: string;
  severity: string;
  alert_type: string;
  supplier_name: string | null;
  po_number: string | null;
  probability: number;
  message: string;
  is_resolved: boolean;
  created_at: string;
}

interface RiskMatrixResponse {
  thresholds: { low_max: number; medium_max: number; description: string };
  distribution: {
    high_risk_suppliers: number;
    medium_risk_suppliers: number;
    low_risk_suppliers: number;
    at_risk_orders: number;
    at_risk_order_value: number;
    inventory_at_risk_items: number;
    inventory_exposure_value: number;
  };
  matrix_items: Array<{
    id: number;
    supplier_code: string;
    company_name: string;
    country: string;
    material_category: string;
    reliability_score: number;
    disruption_probability: number;
    risk_category: RiskLevel;
    on_time_delivery_rate: number;
    avg_delay_days: number;
    lead_time_variation: number;
    is_anomaly: boolean;
    anomaly_score: number;
    active_order_count: number;
    active_order_value: number;
    contributing_factors: ContributingFactor[];
    related_orders: Array<{
      id: number;
      po_number: string;
      product_name: string;
      order_value: number;
      status: string;
      disruption_probability: number;
      predicted_delay_days: number;
    }>;
    recommendations: Array<{
      id: number;
      title: string;
      recommended_action: string;
      risk_level: RiskLevel;
      reason: string;
    }>;
  }>;
}

export const RiskAnalysisPage: React.FC = () => {
  const { canWrite } = useAuth();
  const [data, setData] = useState<RiskMatrixResponse | null>(null);
  const [alerts, setAlerts] = useState<RiskAlertItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMatrix = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [res, alertsRes] = await Promise.all([
        apiClient.get<RiskMatrixResponse>('/analytics/risk-matrix/'),
        apiClient.get<{ results: RiskAlertItem[] }>('/predictions/alerts/?is_resolved=false'),
      ]);
      setData(res.data);
      setAlerts(alertsRes.data.results || []);
      if (res.data.matrix_items.length > 0) {
        setSelectedId((prev) => prev || res.data.matrix_items[0].id);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load Risk Intelligence Center.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const handleResolveAlert = async (alertId: number) => {
    await apiClient.post(`/predictions/alerts/${alertId}/resolve/`);
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
  };

  useEffect(() => {
    void loadMatrix();
  }, [loadMatrix]);

  if (loading) return <LoadingState dark label="Computing supplier risk matrix..." />;
  if (error || !data) return <ErrorState dark message={error} onRetry={loadMatrix} />;

  const { distribution, thresholds, matrix_items } = data;
  const selectedSupplier = matrix_items.find((m) => m.id === selectedId) || matrix_items[0];

  const scatterData = matrix_items.map((item) => ({
    id: item.id,
    name: item.company_name,
    reliability: item.reliability_score,
    disruptionPct: Math.round(item.disruption_probability * 1000) / 10,
    exposure: Math.max(100, item.active_order_value || 5000),
    risk: item.risk_category,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#26342E] pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E6A34A]">
            RISK INTELLIGENCE CENTER
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
            Supplier Risk Matrix & Explainable Attribution
          </h1>
        </div>
        <div className="border border-[#26342E] bg-[#19241F] px-4 py-2 text-[11px] text-[#89967A]">
          Thresholds: <span className="font-mono text-[#F3F2EC]">{thresholds.description}</span>
        </div>
      </div>

      {/* Distribution Summary Strip */}
      <div className="grid grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#26342E] border border-[#26342E] bg-[#19241F] lg:grid-cols-6 tabular-nums">
        <div className="p-5">
          <span className="text-[10px] uppercase tracking-wider text-[#8A928C]">High-Risk Suppliers</span>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#D65C54]">{distribution.high_risk_suppliers}</p>
        </div>
        <div className="p-5">
          <span className="text-[10px] uppercase tracking-wider text-[#8A928C]">Medium-Risk Suppliers</span>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#E6A34A]">{distribution.medium_risk_suppliers}</p>
        </div>
        <div className="p-5">
          <span className="text-[10px] uppercase tracking-wider text-[#8A928C]">Low-Risk Suppliers</span>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#89967A]">{distribution.low_risk_suppliers}</p>
        </div>
        <div className="p-5">
          <span className="text-[10px] uppercase tracking-wider text-[#8A928C]">At-Risk Orders</span>
          <p className="mt-2 font-display text-3xl font-extrabold">{distribution.at_risk_orders}</p>
        </div>
        <div className="p-5">
          <span className="text-[10px] uppercase tracking-wider text-[#8A928C]">Order Exposure</span>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#E6A34A]">
            ${Math.round(distribution.at_risk_order_value).toLocaleString()}
          </p>
        </div>
        <div className="p-5">
          <span className="text-[10px] uppercase tracking-wider text-[#8A928C]">Inventory Exposure</span>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#D65C54]">
            ${Math.round(distribution.inventory_exposure_value).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Scatter Risk Matrix + Drill-Down Panel */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <div className="border border-[#26342E] bg-[#19241F] p-6">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#89967A]">
              Supplier Risk Matrix (Reliability vs. Disruption Probability)
            </h2>
            <p className="mt-1 text-xs text-[#8A928C]">Click any supplier below to inspect model feature attributions and exposure.</p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 16, bottom: 10, left: 0 }}>
                  <CartesianGrid stroke="#26342E" />
                  <XAxis type="number" dataKey="reliability" name="Reliability" domain={[30, 100]} tick={{ fontSize: 11, fill: '#8A928C' }} />
                  <YAxis type="number" dataKey="disruptionPct" name="Disruption %" domain={[0, 100]} tick={{ fontSize: 11, fill: '#8A928C' }} />
                  <ZAxis type="number" dataKey="exposure" range={[80, 420]} />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    contentStyle={{ backgroundColor: '#101916', borderColor: '#26342E', fontSize: 12 }}
                  />
                  <Scatter
                    data={scatterData}
                    onClick={(node) => {
                      if (node?.id) setSelectedId(Number(node.id));
                    }}
                  >
                    {scatterData.map((entry) => (
                      <Cell
                        key={entry.id}
                        fill={
                          entry.risk === 'high' ? '#D65C54' : entry.risk === 'medium' ? '#E6A34A' : '#89967A'
                        }
                        cursor="pointer"
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border border-[#26342E] bg-[#19241F] overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#26342E] text-[10px] uppercase tracking-[0.14em] text-[#8A928C]">
                  <th className="px-5 py-3">Supplier</th>
                  <th className="px-4 py-3">Reliability</th>
                  <th className="px-4 py-3">Disruption Prob</th>
                  <th className="px-4 py-3">Active Exposure</th>
                  <th className="px-5 py-3">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26342E]/70">
                {matrix_items.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`cursor-pointer transition-colors ${
                      selectedSupplier?.id === item.id ? 'bg-[#101916]' : 'hover:bg-[#101916]/50'
                    }`}
                  >
                    <td className="px-5 py-3 font-semibold">{item.company_name}</td>
                    <td className="px-4 py-3">{item.reliability_score.toFixed(1)}</td>
                    <td className="px-4 py-3 font-bold">{(item.disruption_probability * 100).toFixed(1)}%</td>
                    <td className="px-4 py-3">${item.active_order_value.toLocaleString()}</td>
                    <td className="px-5 py-3"><RiskBadge level={item.risk_category} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Drill-Down Inspector */}
        {selectedSupplier && (
          <div className="lg:col-span-5 border border-[#26342E] bg-[#19241F] p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-[#26342E] pb-4">
              <div>
                <span className="font-mono text-xs text-[#89967A]">{selectedSupplier.supplier_code}</span>
                <h2 className="mt-1 font-display text-2xl font-bold">{selectedSupplier.company_name}</h2>
                <p className="text-xs text-[#8A928C]">{selectedSupplier.country} · {selectedSupplier.material_category}</p>
              </div>
              <RiskBadge level={selectedSupplier.risk_category} />
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
              <div className="border border-[#26342E] bg-[#101916] p-3">
                <span className="text-[10px] uppercase text-[#8A928C]">Disruption Prob</span>
                <p className="mt-1 font-display text-xl font-bold text-[#D65C54]">
                  {(selectedSupplier.disruption_probability * 100).toFixed(1)}%
                </p>
              </div>
              <div className="border border-[#26342E] bg-[#101916] p-3">
                <span className="text-[10px] uppercase text-[#8A928C]">On-Time Rate</span>
                <p className="mt-1 font-display text-xl font-bold">
                  {(selectedSupplier.on_time_delivery_rate * 100).toFixed(0)}%
                </p>
              </div>
              <div className="border border-[#26342E] bg-[#101916] p-3">
                <span className="text-[10px] uppercase text-[#8A928C]">Avg Delay</span>
                <p className="mt-1 font-display text-xl font-bold text-[#E6A34A]">
                  +{selectedSupplier.avg_delay_days.toFixed(1)}d
                </p>
              </div>
            </div>

            {/* Why the ML Model Produced This Risk Assessment */}
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#E6A34A]">
                Why the Model Flagged This Risk
              </h3>
              <div className="mt-3 space-y-2.5">
                {selectedSupplier.contributing_factors.map((f) => (
                  <div key={f.feature} className="border border-[#26342E] bg-[#101916] p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#F3F2EC]">{f.label}</span>
                      <span
                        className={`text-[10px] font-bold uppercase ${
                          f.direction === 'risk_increasing' ? 'text-[#D65C54]' : 'text-[#89967A]'
                        }`}
                      >
                        {f.direction.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="mt-1 flex justify-between text-[11px] text-[#8A928C] tabular-nums">
                      <span>Observed: {f.value} (Baseline: {f.baseline_mean})</span>
                      <span>Weight: {(f.weight * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Related Purchase Orders */}
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#89967A]">
                Related Active Purchase Orders ({selectedSupplier.related_orders.length})
              </h3>
              <div className="mt-2 space-y-2 text-xs">
                {selectedSupplier.related_orders.length === 0 ? (
                  <p className="text-[#8A928C]">No active open purchase orders.</p>
                ) : (
                  selectedSupplier.related_orders.map((po) => (
                    <div key={po.id} className="flex items-center justify-between border border-[#26342E] bg-[#101916] px-3 py-2 tabular-nums">
                      <div>
                        <span className="font-mono font-semibold">{po.po_number}</span>
                        <span className="ml-2 text-[#8A928C]">{po.product_name}</span>
                      </div>
                      <span className="font-semibold text-[#E6A34A]">
                        {(po.disruption_probability * 100).toFixed(0)}% · +{po.predicted_delay_days.toFixed(1)}d
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Recommended Actions */}
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#89967A]">
                Recommended Mitigation Actions
              </h3>
              <div className="mt-2 space-y-2 text-xs">
                {selectedSupplier.recommendations.length === 0 ? (
                  <p className="text-[#8A928C]">No pending risk interventions required.</p>
                ) : (
                  selectedSupplier.recommendations.map((rec) => (
                    <div key={rec.id} className="border border-[#E6A34A]/40 bg-[#101916] p-3">
                      <p className="font-semibold text-[#F3F2EC]">{rec.title}</p>
                      <p className="mt-1 text-[#8A928C]">{rec.recommended_action}</p>
                    </div>
                  ))
                )}
              </div>
              <Link
                to={`/app/suppliers/${selectedSupplier.id}`}
                className="mt-4 inline-block text-xs font-semibold uppercase tracking-wider text-[#E6A34A] hover:underline"
              >
                Open Full Supplier Profile →
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Active Risk Alerts Panel */}
      <div className="border border-[#26342E] bg-[#19241F] p-6">
        <div className="flex items-center justify-between border-b border-[#26342E] pb-3">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#D65C54]">
            Active Risk Alerts ({alerts.length})
          </h2>
        </div>
        {alerts.length === 0 ? (
          <p className="mt-4 text-xs text-[#8A928C]">All critical and high-risk alerts are resolved.</p>
        ) : (
          <div className="mt-4 divide-y divide-[#26342E]">
            {alerts.map((alert) => (
              <div key={alert.id} className="flex flex-wrap items-center justify-between gap-4 py-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <RiskBadge level={alert.severity} />
                    <span className="font-semibold text-[#F3F2EC]">{alert.title}</span>
                  </div>
                  <p className="mt-1 text-[#8A928C]">{alert.message}</p>
                </div>
                {canWrite && (
                  <button
                    type="button"
                    onClick={() => handleResolveAlert(alert.id)}
                    className="border border-[#26342E] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#89967A] hover:border-[#89967A]"
                  >
                    Resolve Alert
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
