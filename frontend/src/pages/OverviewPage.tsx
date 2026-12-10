import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, RefreshCw } from 'lucide-react';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { RiskBadge } from '../components/RiskBadge';
import { ErrorState, LoadingState } from '../components/StatusViews';
import { apiClient, extractErrorMessage } from '../services/api';
import type { RiskLevel } from '../types';

interface OverviewPayload {
  summary: {
    active_suppliers: number;
    orders_in_progress: number;
    shipments_at_risk: number;
    delayed_shipments: number;
    high_risk_suppliers: number;
    inventory_shortage_warnings: number;
    supply_chain_health_score: number;
    open_recommendations: number;
    unresolved_alerts: number;
  };
  disruption_watch: Array<{
    id: number;
    po_number: string;
    supplier_id: number;
    supplier_name: string;
    product_name: string;
    order_value: number;
    expected_delivery: string;
    status: string;
    shipping_method: string;
    disruption_probability: number;
    risk_category: RiskLevel;
    predicted_delay_days: number;
  }>;
  supplier_performance: Array<{
    id: number;
    supplier_code: string;
    company_name: string;
    country: string;
    material_category: string;
    reliability_score: number;
    on_time_delivery_rate: number;
    disruption_probability: number;
    risk_category: RiskLevel;
    performance_trend: string;
    is_anomaly: boolean;
  }>;
  delivery_forecast: Array<{
    id: number;
    shipment_code: string;
    po_number: string;
    supplier_name: string;
    origin: string;
    destination: string;
    transport_mode: string;
    expected_arrival: string;
    predicted_arrival: string;
    delay_days_estimated: number;
    shipment_status: string;
    progress_percent: number;
  }>;
  inventory_alerts: Array<{
    id: number;
    sku: string;
    material_name: string;
    supplier_name: string;
    available_quantity: number;
    reorder_level: number;
    days_of_supply: number;
    shortage_risk_level: RiskLevel;
    projected_stockout_date: string;
    recommended_reorder_qty: number;
  }>;
  recent_operations: Array<{
    id: number;
    action: string;
    entity_type: string;
    entity_id: string;
    username: string;
    created_at: string;
  }>;
}

export const OverviewPage: React.FC = () => {
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get<OverviewPayload>('/analytics/overview/');
      setData(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load control center overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  if (loading) return <LoadingState dark label="Synchronizing live supply chain telemetry..." />;
  if (error || !data) return <ErrorState dark message={error} onRetry={loadOverview} />;

  const { summary } = data;
  const healthColor =
    summary.supply_chain_health_score >= 75
      ? 'text-[#89967A]'
      : summary.supply_chain_health_score >= 55
      ? 'text-[#E6A34A]'
      : 'text-[#D65C54]';

  return (
    <div className="space-y-8">
      {/* Control Room Header + Health Index */}
      <div className="grid gap-6 border border-[#26342E] bg-[#19241F] p-6 lg:grid-cols-12 lg:p-8">
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#89967A]">
              OPERATIONS CONTROL CENTER
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Network Disruption & Readiness Index
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#8A928C]">
              Live operational telemetry computed from PostgreSQL procurement orders, shipment events, inventory coverage, and calibrated ML risk forecasts.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/app/predictions"
              className="inline-flex items-center gap-2 bg-[#E6A34A] px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#101916]"
            >
              Run ML Forecast <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={loadOverview}
              className="inline-flex items-center gap-2 border border-[#26342E] bg-[#101916] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#F3F2EC] hover:border-[#89967A]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Telemetry
            </button>
          </div>
        </div>

        {/* A. Supply Chain Health Score */}
        <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[#26342E] pt-6 lg:pt-0 lg:pl-8 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8A928C]">
              A / SUPPLY CHAIN HEALTH SCORE
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#89967A]">
              LIVE DB + ML
            </span>
          </div>
          <div className="my-4 flex items-baseline gap-3">
            <AnimatedCounter
              value={summary.supply_chain_health_score}
              decimals={1}
              className={`font-display text-6xl font-extrabold tracking-tight ${healthColor}`}
            />
            <span className="text-lg font-semibold text-[#8A928C]">/ 100</span>
          </div>
          <div className="h-2 w-full bg-[#101916]">
            <div
              className="h-full bg-[#E6A34A] transition-all duration-700"
              style={{ width: `${Math.min(100, summary.supply_chain_health_score)}%` }}
            />
          </div>
          <p className="mt-3 text-xs text-[#8A928C]">
            {summary.open_recommendations} open recommendations · {summary.unresolved_alerts} unresolved risk alerts
          </p>
        </div>
      </div>

      {/* Horizontal KPI Operational Strip */}
      <div className="grid grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#26342E] border border-[#26342E] bg-[#19241F] lg:grid-cols-6">
        {[
          { label: 'Active Suppliers', val: summary.active_suppliers, tone: 'text-[#F3F2EC]', link: '/app/suppliers' },
          { label: 'Orders in Progress', val: summary.orders_in_progress, tone: 'text-[#F3F2EC]', link: '/app/orders' },
          { label: 'Shipments at Risk', val: summary.shipments_at_risk, tone: 'text-[#E6A34A]', link: '/app/shipments' },
          { label: 'Delayed Shipments', val: summary.delayed_shipments, tone: 'text-[#D65C54]', link: '/app/shipments' },
          { label: 'High-Risk Suppliers', val: summary.high_risk_suppliers, tone: 'text-[#D65C54]', link: '/app/risk' },
          { label: 'Shortage Warnings', val: summary.inventory_shortage_warnings, tone: 'text-[#E6A34A]', link: '/app/inventory' },
        ].map((item) => (
          <Link key={item.label} to={item.link} className="p-5 transition-colors hover:bg-[#101916]/60">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A928C]">{item.label}</p>
            <p className={`mt-2 font-display text-3xl font-extrabold tabular-nums ${item.tone}`}>
              <AnimatedCounter value={item.val} />
            </p>
          </Link>
        ))}
      </div>

      {/* B. Disruption Watch + C. Supplier Performance */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 border border-[#26342E] bg-[#19241F]">
          <div className="flex items-center justify-between border-b border-[#26342E] px-6 py-4">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em]">
              B / Disruption Watch — Highest-Risk Active Orders
            </h2>
            <Link to="/app/orders" className="text-xs font-semibold text-[#E6A34A] hover:underline">
              View All Orders
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#26342E] text-[10px] uppercase tracking-[0.14em] text-[#8A928C]">
                  <th className="px-6 py-3">PO Number</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Disruption Prob</th>
                  <th className="px-4 py-3">Est. Delay</th>
                  <th className="px-6 py-3">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26342E]/70 tabular-nums">
                {data.disruption_watch.map((po) => (
                  <tr key={po.id} className="hover:bg-[#101916]/40">
                    <td className="px-6 py-3.5 font-mono font-semibold text-[#F3F2EC]">{po.po_number}</td>
                    <td className="px-4 py-3.5">
                      <Link to={`/app/suppliers/${po.supplier_id}`} className="hover:text-[#E6A34A]">
                        {po.supplier_name}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 uppercase text-[#8A928C]">{po.shipping_method}</td>
                    <td className="px-4 py-3.5 font-bold">{(po.disruption_probability * 100).toFixed(1)}%</td>
                    <td className="px-4 py-3.5 text-[#E6A34A]">+{po.predicted_delay_days.toFixed(1)}d</td>
                    <td className="px-6 py-3.5">
                      <RiskBadge level={po.risk_category} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 border border-[#26342E] bg-[#19241F]">
          <div className="flex items-center justify-between border-b border-[#26342E] px-6 py-4">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em]">
              C / Supplier Reliability Rankings
            </h2>
            <Link to="/app/suppliers" className="text-xs font-semibold text-[#E6A34A] hover:underline">
              Directory
            </Link>
          </div>
          <div className="divide-y divide-[#26342E]/70">
            {data.supplier_performance.map((sup) => (
              <Link
                key={sup.id}
                to={`/app/suppliers/${sup.id}`}
                className="flex items-center justify-between px-6 py-3.5 transition-colors hover:bg-[#101916]/50"
              >
                <div className="min-w-0 pr-3">
                  <p className="truncate text-xs font-semibold text-[#F3F2EC]">{sup.company_name}</p>
                  <p className="mt-0.5 text-[11px] text-[#8A928C]">
                    {sup.material_category} · On-Time {(sup.on_time_delivery_rate * 100).toFixed(0)}%
                    {sup.is_anomaly && <span className="ml-2 text-[#E6A34A]">· Anomaly Flag</span>}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0 tabular-nums">
                  <span className="font-display text-sm font-bold">{sup.reliability_score.toFixed(1)}</span>
                  <RiskBadge level={sup.risk_category} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* D. Delivery Forecast + E. Inventory Alerts + F. Recent Operations */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 border border-[#26342E] bg-[#19241F]">
          <div className="flex items-center justify-between border-b border-[#26342E] px-6 py-4">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em]">
              D / Delivery Forecast
            </h2>
            <Link to="/app/shipments" className="text-xs font-semibold text-[#E6A34A] hover:underline">
              Monitor
            </Link>
          </div>
          <div className="divide-y divide-[#26342E]/70">
            {data.delivery_forecast.map((sh) => (
              <div key={sh.id} className="px-6 py-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-[#89967A]">{sh.shipment_code}</span>
                  <span className="font-semibold text-[#E6A34A] tabular-nums">
                    +{sh.delay_days_estimated.toFixed(1)}d est.
                  </span>
                </div>
                <p className="mt-1 font-medium text-[#F3F2EC]">
                  {sh.origin} → {sh.destination}
                </p>
                <div className="mt-1 flex items-center justify-between text-[11px] text-[#8A928C] tabular-nums">
                  <span>Scheduled: {sh.expected_arrival}</span>
                  <span>Forecast: {sh.predicted_arrival}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 border border-[#26342E] bg-[#19241F]">
          <div className="flex items-center justify-between border-b border-[#26342E] px-6 py-4">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em]">
              E / Inventory Alerts
            </h2>
            <Link to="/app/inventory" className="text-xs font-semibold text-[#E6A34A] hover:underline">
              Manage
            </Link>
          </div>
          <div className="divide-y divide-[#26342E]/70">
            {data.inventory_alerts.map((inv) => (
              <div key={inv.id} className="px-6 py-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#F3F2EC]">{inv.material_name}</span>
                  <RiskBadge level={inv.shortage_risk_level} />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#8A928C] tabular-nums">
                  <span>{inv.days_of_supply}d supply left</span>
                  <span>Reorder: +{inv.recommended_reorder_qty}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 border border-[#26342E] bg-[#19241F]">
          <div className="border-b border-[#26342E] px-6 py-4">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em]">
              F / Recent Operations
            </h2>
          </div>
          <div className="divide-y divide-[#26342E]/70">
            {data.recent_operations.slice(0, 7).map((op) => (
              <div key={op.id} className="px-6 py-3 text-xs">
                <p className="font-semibold text-[#F3F2EC]">
                  {op.action.toUpperCase()} · {op.entity_type}
                </p>
                <p className="mt-0.5 text-[11px] text-[#8A928C]">
                  by {op.username} · {new Date(op.created_at).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
