import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Lightbulb, RefreshCw } from 'lucide-react';
import { RiskBadge } from '../components/RiskBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusViews';
import { useAuth } from '../context/AuthContext';
import { apiClient, extractErrorMessage } from '../services/api';
import type { RecommendationItem } from '../types';

export const RecommendationsPage: React.FC = () => {
  const { canWrite } = useAuth();
  const [items, setItems] = useState<RecommendationItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('open');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadRecommendations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {};
      if (statusFilter) params.status = statusFilter;
      const res = await apiClient.get<{ results: RecommendationItem[] }>('/predictions/recommendations/', { params });
      setItems(res.data.results);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load recommendations.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadRecommendations();
  }, [loadRecommendations]);

  const handleRefreshEngine = async () => {
    setRefreshing(true);
    try {
      await apiClient.post('/predictions/recommendations/refresh/');
      await loadRecommendations();
    } finally {
      setRefreshing(false);
    }
  };

  const handleStatusChange = async (id: number, status: string) => {
    const res = await apiClient.post<RecommendationItem>(`/predictions/recommendations/${id}/status/`, { status });
    setItems((prev) => prev.map((r) => (r.id === id ? res.data : r)));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#26342E] pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E6A34A]">
            PRESCRIPTIVE DECISION SUPPORT
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
            Intelligent Procurement & Stock Recommendations
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <select
            aria-label="Filter recommendation status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-[#26342E] bg-[#19241F] px-3 py-2 text-xs text-[#F3F2EC] outline-none"
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="implemented">Implemented</option>
            <option value="dismissed">Dismissed</option>
          </select>
          {canWrite && (
            <button
              type="button"
              onClick={handleRefreshEngine}
              disabled={refreshing}
              className="inline-flex items-center gap-2 bg-[#E6A34A] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#101916]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Re-evaluate Rules + ML
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingState dark label="Evaluating recommendation rules..." />
      ) : error ? (
        <ErrorState dark message={error} onRetry={loadRecommendations} />
      ) : items.length === 0 ? (
        <EmptyState dark title="No Recommendations in This View" description="All active operational risks have been addressed or filtered." />
      ) : (
        <div className="space-y-4">
          {items.map((rec) => (
            <div key={rec.id} className="border border-[#26342E] bg-[#19241F] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Lightbulb className="mt-1 h-5 w-5 shrink-0 text-[#E6A34A]" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display text-lg font-bold text-[#F3F2EC]">{rec.title}</h2>
                      <RiskBadge level={rec.risk_level} />
                      <span className="border border-[#26342E] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#89967A]">
                        {rec.category.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#8A928C]">{rec.reason}</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono uppercase text-[#8A928C]">
                  {new Date(rec.created_at).toLocaleDateString()} · {rec.status}
                </span>
              </div>

              <div className="mt-4 border-t border-[#26342E] pt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs">
                  <span className="font-bold uppercase tracking-wider text-[#89967A]">Recommended Action: </span>
                  <span className="text-[#F3F2EC]">{rec.recommended_action}</span>
                </div>

                {canWrite && rec.status === 'open' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleStatusChange(rec.id, 'acknowledged')}
                      className="border border-[#26342E] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#F3F2EC] hover:border-[#89967A]"
                    >
                      Acknowledge
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatusChange(rec.id, 'implemented')}
                      className="inline-flex items-center gap-1 bg-[#244A3B] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#2d5b49]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Implement
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatusChange(rec.id, 'dismissed')}
                      className="border border-[#26342E] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8A928C] hover:text-[#D65C54]"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
