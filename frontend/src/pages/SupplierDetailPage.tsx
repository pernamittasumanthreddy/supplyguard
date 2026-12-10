import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Cpu, Mail, MapPin, Phone, RefreshCw, ShieldAlert } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RiskBadge } from '../components/RiskBadge';
import { ErrorState, LoadingState } from '../components/StatusViews';
import { useAuth } from '../context/AuthContext';
import { apiClient, extractErrorMessage } from '../services/api';
import type { SupplierDetail } from '../types';

export const SupplierDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { canWrite } = useAuth();
  const [supplier, setSupplier] = useState<SupplierDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [evaluating, setEvaluating] = useState(false);

  const loadSupplier = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get<SupplierDetail>(`/suppliers/${id}/`);
      setSupplier(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load supplier intelligence profile.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadSupplier();
  }, [loadSupplier]);

  const handleEvaluate = async () => {
    if (!supplier) return;
    setEvaluating(true);
    try {
      const res = await apiClient.post<SupplierDetail>(`/suppliers/${supplier.id}/evaluate/`);
      setSupplier(res.data);
    } finally {
      setEvaluating(false);
    }
  };

  if (loading) return <LoadingState label="Loading supplier intelligence profile..." />;
  if (error || !supplier) return <ErrorState message={error} onRetry={loadSupplier} />;

  const chartData = supplier.performance_history.map((h) => ({
    date: h.recorded_date.slice(0, 7),
    reliability: h.reliability_score,
    onTimePct: Math.round(h.on_time_rate * 100),
    avgDelay: h.avg_delay_days,
  }));

  return (
    <div className="space-y-6 text-[#252B27]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/app/suppliers"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#244A3B] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Supplier Directory
        </Link>
        {canWrite && (
          <button
            type="button"
            onClick={handleEvaluate}
            disabled={evaluating}
            className="inline-flex items-center gap-2 bg-[#244A3B] px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${evaluating ? 'animate-spin' : ''}`} />
            Re-run ML Evaluation
          </button>
        )}
      </div>

      {/* Editorial Split-Screen Profile */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT: Supplier Information & Contact Details */}
        <div className="lg:col-span-4 space-y-6">
          <div className="border border-[#DCDAD0] bg-white p-6">
            <div className="flex items-start justify-between">
              <span className="font-mono text-xs font-bold text-[#244A3B]">{supplier.supplier_code}</span>
              <RiskBadge level={supplier.risk_category} />
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight">{supplier.company_name}</h1>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-[#8A928C]">
              {supplier.material_category}
            </p>

            <div className="mt-6 space-y-3 border-t border-[#DCDAD0] pt-5 text-xs">
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-[#244A3B]" />
                <span>{supplier.location}, {supplier.country}</span>
              </div>
              {supplier.contact_name && (
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-[#8A928C]">Primary Contact:</span>
                  <span>{supplier.contact_name}</span>
                </div>
              )}
              {supplier.contact_email && (
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-[#244A3B]" />
                  <span>{supplier.contact_email}</span>
                </div>
              )}
              {supplier.contact_phone && (
                <div className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-[#244A3B]" />
                  <span>{supplier.contact_phone}</span>
                </div>
              )}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#DCDAD0] pt-5 tabular-nums">
              <div className="bg-[#F3F2EC] p-3">
                <span className="text-[10px] font-semibold uppercase text-[#8A928C]">Lead Time</span>
                <p className="mt-1 font-display text-xl font-bold">{supplier.average_lead_time_days}d</p>
              </div>
              <div className="bg-[#F3F2EC] p-3">
                <span className="text-[10px] font-semibold uppercase text-[#8A928C]">Lead Variation</span>
                <p className="mt-1 font-display text-xl font-bold">±{supplier.lead_time_variation.toFixed(1)}d</p>
              </div>
              <div className="bg-[#F3F2EC] p-3">
                <span className="text-[10px] font-semibold uppercase text-[#8A928C]">Past Disruptions</span>
                <p className="mt-1 font-display text-xl font-bold">{supplier.historical_disruptions_count}</p>
              </div>
              <div className="bg-[#F3F2EC] p-3">
                <span className="text-[10px] font-semibold uppercase text-[#8A928C]">Risk Trend</span>
                <p className="mt-1 font-display text-sm font-bold uppercase text-[#244A3B]">
                  {supplier.performance_trend}
                </p>
              </div>
            </div>
          </div>

          {/* Model-Generated Anomaly & Risk Indicator */}
          <div className="border border-[#DCDAD0] bg-[#101916] p-6 text-[#F3F2EC]">
            <div className="flex items-center gap-2 text-[#E6A34A]">
              <Cpu className="h-4 w-4" />
              <span className="text-[11px] font-bold uppercase tracking-[0.16em]">
                Isolation Forest Anomaly Check
              </span>
            </div>
            <p className="mt-3 text-sm font-semibold">
              {supplier.anomaly_assessment.is_anomaly ? 'Unusual Pattern Flagged' : 'Normal Behavioral Range'}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#8A928C]">
              {supplier.anomaly_assessment.interpretation}
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-[#26342E] pt-3 text-xs tabular-nums">
              <span className="text-[#8A928C]">Decision Score</span>
              <span className="font-mono font-bold text-[#E6A34A]">
                {supplier.anomaly_assessment.anomaly_score.toFixed(4)}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT: Performance Intelligence, History Chart, Timeline & Recent Orders */}
        <div className="lg:col-span-8 space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#DCDAD0] border border-[#DCDAD0] bg-white sm:grid-cols-4 tabular-nums">
            <div className="p-5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A928C]">Reliability Score</span>
              <p className="mt-2 font-display text-3xl font-extrabold">{supplier.reliability_score.toFixed(1)}</p>
            </div>
            <div className="p-5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A928C]">Disruption Prob</span>
              <p className="mt-2 font-display text-3xl font-extrabold text-[#D65C54]">
                {(supplier.disruption_probability * 100).toFixed(1)}%
              </p>
            </div>
            <div className="p-5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A928C]">On-Time Rate</span>
              <p className="mt-2 font-display text-3xl font-extrabold text-[#244A3B]">
                {(supplier.on_time_delivery_rate * 100).toFixed(1)}%
              </p>
            </div>
            <div className="p-5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A928C]">Avg Delay</span>
              <p className="mt-2 font-display text-3xl font-extrabold text-[#E6A34A]">
                +{supplier.avg_delay_days.toFixed(1)}d
              </p>
            </div>
          </div>

          {/* Reliability & Delivery Performance Chart */}
          <div className="border border-[#DCDAD0] bg-white p-6">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#244A3B]">
              Reliability & On-Time Delivery History
            </h2>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8E6DC" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#8A928C' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#8A928C' }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="reliability" name="Reliability Score" stroke="#244A3B" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="onTimePct" name="On-Time %" stroke="#E6A34A" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Supplier Performance Timeline */}
          <div className="border border-[#DCDAD0] bg-white p-6">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#244A3B]">
              Supplier Performance Timeline
            </h2>
            <div className="mt-5 space-y-4 border-l-2 border-[#DCDAD0] pl-5">
              {supplier.performance_history.slice().reverse().map((snap) => (
                <div key={snap.id} className="relative flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="absolute -left-[25px] h-2.5 w-2.5 rounded-full bg-[#244A3B]" />
                  <div>
                    <span className="font-mono font-semibold text-[#252B27]">{snap.recorded_date}</span>
                    <span className="ml-3 text-[#8A928C]">
                      {snap.orders_completed} orders · {snap.disruptions_count} disruptions
                    </span>
                  </div>
                  <div className="flex items-center gap-4 tabular-nums">
                    <span>Reliability: <strong>{snap.reliability_score.toFixed(1)}</strong></span>
                    <span>Avg Delay: <strong>+{snap.avg_delay_days.toFixed(1)}d</strong></span>
                    <RiskBadge level={snap.risk_category} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Orders */}
          <div className="border border-[#DCDAD0] bg-white overflow-x-auto">
            <div className="border-b border-[#DCDAD0] px-6 py-4">
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#244A3B]">
                Recent Purchase Orders
              </h2>
            </div>
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#DCDAD0] bg-[#F3F2EC]/60 text-[10px] uppercase tracking-wider text-[#8A928C]">
                  <th className="px-6 py-3">PO Number</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Value</th>
                  <th className="px-4 py-3">Expected</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCDAD0]">
                {supplier.recent_orders.map((po) => (
                  <tr key={po.id}>
                    <td className="px-6 py-3 font-mono font-semibold">{po.po_number}</td>
                    <td className="px-4 py-3">{po.product_name}</td>
                    <td className="px-4 py-3">${po.order_value.toLocaleString()}</td>
                    <td className="px-4 py-3">{po.expected_delivery}</td>
                    <td className="px-4 py-3 uppercase">{po.status}</td>
                    <td className="px-6 py-3"><RiskBadge level={po.risk_category} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
