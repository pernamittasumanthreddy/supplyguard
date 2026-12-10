import React, { useCallback, useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ErrorState, LoadingState } from '../components/StatusViews';
import { apiClient, extractErrorMessage, getStoredTokens } from '../services/api';
import type { Supplier } from '../types';

interface TrendsResponse {
  supplier_reliability_trends: Array<{
    period: string;
    avg_reliability_score: number;
    avg_on_time_rate: number;
    avg_delay_days: number;
    avg_disruption_probability: number;
  }>;
  monthly_disruption_and_procurement: Array<{
    period: string;
    order_count: number;
    total_value: number;
    avg_disruption_pct: number;
    avg_predicted_delay: number;
  }>;
  transportation_performance: Array<{
    mode: string;
    shipment_count: number;
    delayed_count: number;
    on_track_pct: number;
    avg_delay_days: number;
  }>;
  supplier_comparison: Array<{
    id: number;
    name: string;
    supplier_code: string;
    reliability_score: number;
    on_time_pct: number;
    disruption_pct: number;
    avg_delay_days: number;
  }>;
  inventory_shortage_breakdown: Array<{ name: string; value: number }>;
  procurement_status_breakdown: Array<{ status: string; count: number; total_value: number }>;
}

const PIE_COLORS = ['#89967A', '#E6A34A', '#D65C54'];

export const ReportsPage: React.FC = () => {
  const [data, setData] = useState<TrendsResponse | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supplierFilter, setSupplierFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {};
      if (supplierFilter) params.supplier_id = supplierFilter;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const [trendsRes, supRes] = await Promise.all([
        apiClient.get<TrendsResponse>('/analytics/trends/', { params }),
        apiClient.get<{ results: Supplier[] }>('/suppliers/?page_size=100'),
      ]);
      setData(trendsRes.data);
      setSuppliers(supRes.data.results);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load analytics & reports.'));
    } finally {
      setLoading(false);
    }
  }, [supplierFilter, startDate, endDate]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const handleDownloadCSV = async (dataset: 'suppliers' | 'orders' | 'inventory') => {
    const tokens = getStoredTokens();
    const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
    const resp = await fetch(`${base}/reports/export/${dataset}/`, {
      headers: { Authorization: `Bearer ${tokens?.access || ''}` },
    });
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `supplyguard_${dataset}_report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <LoadingState dark label="Aggregating analytical datasets..." />;
  if (error || !data) return <ErrorState dark message={error} onRetry={loadAnalytics} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#26342E] pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#89967A]">
            EXECUTIVE ANALYTICS & REPORTING
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
            Historical Trends & Operational Reports
          </h1>
        </div>
        <div className="flex flex-wrap gap-2 no-print">
          <button
            type="button"
            onClick={() => handleDownloadCSV('suppliers')}
            className="inline-flex items-center gap-1.5 border border-[#26342E] bg-[#19241F] px-3 py-2 text-xs font-semibold hover:border-[#E6A34A]"
          >
            <Download className="h-3.5 w-3.5 text-[#E6A34A]" /> Suppliers CSV
          </button>
          <button
            type="button"
            onClick={() => handleDownloadCSV('orders')}
            className="inline-flex items-center gap-1.5 border border-[#26342E] bg-[#19241F] px-3 py-2 text-xs font-semibold hover:border-[#E6A34A]"
          >
            <Download className="h-3.5 w-3.5 text-[#E6A34A]" /> Orders CSV
          </button>
          <button
            type="button"
            onClick={() => handleDownloadCSV('inventory')}
            className="inline-flex items-center gap-1.5 border border-[#26342E] bg-[#19241F] px-3 py-2 text-xs font-semibold hover:border-[#E6A34A]"
          >
            <Download className="h-3.5 w-3.5 text-[#E6A34A]" /> Inventory CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 bg-[#E6A34A] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#101916]"
          >
            <Printer className="h-3.5 w-3.5" /> Print Report
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 border border-[#26342E] bg-[#19241F] p-4 sm:grid-cols-3 no-print text-xs">
        <div>
          <label className="block text-[10px] uppercase tracking-wider text-[#8A928C]">Supplier Filter</label>
          <select
            value={supplierFilter}
            onChange={(e) => setSupplierFilter(e.target.value)}
            className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
          >
            <option value="">All Suppliers</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>{s.company_name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] uppercase tracking-wider text-[#8A928C]">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase tracking-wider text-[#8A928C]">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
          />
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Line Chart: Supplier Reliability & On-Time Trends */}
        <div className="border border-[#26342E] bg-[#19241F] p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#89967A]">
            Supplier Reliability & On-Time Trends
          </h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.supplier_reliability_trends}>
                <CartesianGrid stroke="#26342E" />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#8A928C' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#8A928C' }} />
                <Tooltip contentStyle={{ backgroundColor: '#101916', borderColor: '#26342E', fontSize: 12 }} />
                <Legend />
                <Line type="monotone" dataKey="avg_reliability_score" name="Reliability" stroke="#89967A" strokeWidth={2.5} />
                <Line type="monotone" dataKey="avg_on_time_rate" name="On-Time %" stroke="#E6A34A" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Area Chart: Delivery Delay & Disruption Trends */}
        <div className="border border-[#26342E] bg-[#19241F] p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#89967A]">
            Disruption Probability & Delay Trends
          </h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.supplier_reliability_trends}>
                <CartesianGrid stroke="#26342E" />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#8A928C' }} />
                <YAxis tick={{ fontSize: 11, fill: '#8A928C' }} />
                <Tooltip contentStyle={{ backgroundColor: '#101916', borderColor: '#26342E', fontSize: 12 }} />
                <Legend />
                <Area type="monotone" dataKey="avg_disruption_probability" name="Disruption %" stroke="#D65C54" fill="#D65C54" fillOpacity={0.25} />
                <Area type="monotone" dataKey="avg_delay_days" name="Avg Delay (d)" stroke="#E6A34A" fill="#E6A34A" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart: Supplier Performance Comparison */}
        <div className="border border-[#26342E] bg-[#19241F] p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#89967A]">
            Supplier Performance Comparison
          </h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.supplier_comparison}>
                <CartesianGrid stroke="#26342E" />
                <XAxis dataKey="supplier_code" tick={{ fontSize: 11, fill: '#8A928C' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#8A928C' }} />
                <Tooltip contentStyle={{ backgroundColor: '#101916', borderColor: '#26342E', fontSize: 12 }} />
                <Legend />
                <Bar dataKey="reliability_score" name="Reliability Score" fill="#244A3B" />
                <Bar dataKey="disruption_pct" name="Disruption %" fill="#D65C54" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie + Bar: Inventory Shortage & Transportation Mode Performance */}
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="border border-[#26342E] bg-[#19241F] p-6">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#89967A]">
              Inventory Shortage Exposure
            </h2>
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.inventory_shortage_breakdown} dataKey="value" nameKey="name" innerRadius={42} outerRadius={72}>
                    {data.inventory_shortage_breakdown.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#101916', borderColor: '#26342E', fontSize: 12 }} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border border-[#26342E] bg-[#19241F] p-6">
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#89967A]">
              Transport Mode Reliability
            </h2>
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.transportation_performance}>
                  <CartesianGrid stroke="#26342E" />
                  <XAxis dataKey="mode" tick={{ fontSize: 11, fill: '#8A928C' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#8A928C' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#101916', borderColor: '#26342E', fontSize: 12 }} />
                  <Bar dataKey="on_track_pct" name="On-Track %" fill="#E6A34A" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
