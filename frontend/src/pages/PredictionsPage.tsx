import React, { useCallback, useEffect, useState } from 'react';
import { Cpu, Play } from 'lucide-react';
import { RiskBadge } from '../components/RiskBadge';
import { ErrorState, LoadingState } from '../components/StatusViews';
import { apiClient, extractErrorMessage } from '../services/api';
import type { PredictionResult, Supplier } from '../types';

interface ModelManifest {
  version: string;
  trained_at: string;
  data_source: string;
  split_policy: string;
  record_counts: { total: number; train: number; calibration: number; test: number };
  risk_thresholds: { low_max: number; medium_max: number; description: string };
  disruption_classification: {
    selected_algorithm: string;
    candidates: Record<
      string,
      {
        test_metrics: {
          accuracy: number;
          precision: number;
          recall: number;
          f1_score: number;
          roc_auc: number;
          confusion_matrix: { tn: number; fp: number; fn: number; tp: number };
        };
      }
    >;
  };
  delay_regression: {
    selected_algorithm: string;
    candidates: Record<
      string,
      {
        test_metrics: { mae: number; rmse: number; r2: number };
      }
    >;
    calibrated_interval: { coverage_target: number; lower_residual_offset: number; upper_residual_offset: number };
  };
}

export const PredictionsPage: React.FC = () => {
  const [manifest, setManifest] = useState<ModelManifest | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [simForm, setSimForm] = useState({
    supplier_id: '',
    order_quantity: 1200,
    order_value: 85000,
    transport_mode: 'sea',
    priority_level: 'high',
    distance_km: 12500,
    planned_lead_time_days: 22,
    seasonal_demand_index: 1.25,
    inventory_availability_ratio: 0.75,
    order_month: 11,
    expected_delivery: new Date(Date.now() + 22 * 86400000).toISOString().slice(0, 10),
  });
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);

  const loadMetadata = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [modRes, supRes] = await Promise.all([
        apiClient.get<{ active_manifest: ModelManifest }>('/predictions/models/'),
        apiClient.get<{ results: Supplier[] }>('/suppliers/?page_size=100'),
      ]);
      setManifest(modRes.data.active_manifest);
      setSuppliers(supRes.data.results);
      if (supRes.data.results.length > 0) {
        setSimForm((prev) => ({ ...prev, supplier_id: String(supRes.data.results[0].id) }));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load ML prediction engine metadata.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMetadata();
  }, [loadMetadata]);

  const handleRunPrediction = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    setError('');
    try {
      const payload = {
        ...simForm,
        supplier_id: simForm.supplier_id ? Number(simForm.supplier_id) : undefined,
      };
      const res = await apiClient.post<PredictionResult>('/predictions/simulate/', payload);
      setResult(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Prediction simulation failed.'));
    } finally {
      setRunning(false);
    }
  };

  if (loading) return <LoadingState dark label="Loading trained Joblib ML models..." />;
  if (error && !manifest) return <ErrorState dark message={error} onRetry={loadMetadata} />;

  const clsAlgo = manifest?.disruption_classification.selected_algorithm || '';
  const clsMetrics = manifest?.disruption_classification.candidates[clsAlgo]?.test_metrics;
  const regAlgo = manifest?.delay_regression.selected_algorithm || '';
  const regMetrics = manifest?.delay_regression.candidates[regAlgo]?.test_metrics;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#26342E] pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E6A34A]">
            LOCAL MACHINE LEARNING INFERENCE ENGINE
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
            Disruption & Delay Scenario Simulator
          </h1>
        </div>
        {manifest && (
          <div className="border border-[#26342E] bg-[#19241F] px-4 py-2 text-xs text-[#89967A] tabular-nums">
            Active Bundle: <strong className="text-[#F3F2EC]">{manifest.version}</strong> · Dataset:{' '}
            <span className="font-mono">{manifest.data_source}</span>
          </div>
        )}
      </div>

      {/* Simulator Split Screen */}
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleRunPrediction}
          className="lg:col-span-6 border border-[#26342E] bg-[#19241F] p-6 space-y-4 text-xs"
        >
          <div className="flex items-center gap-2 border-b border-[#26342E] pb-3">
            <Cpu className="h-4 w-4 text-[#E6A34A]" />
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em]">
              Procurement Scenario Parameters
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="font-semibold uppercase text-[#8A928C]">Select Supplier</label>
              <select
                value={simForm.supplier_id}
                onChange={(e) => setSimForm({ ...simForm, supplier_id: e.target.value })}
                className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.supplier_code} — {s.company_name} (Reliability {s.reliability_score.toFixed(1)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Transport Mode</label>
              <select
                value={simForm.transport_mode}
                onChange={(e) => setSimForm({ ...simForm, transport_mode: e.target.value })}
                className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
              >
                <option value="sea">Ocean Freight</option>
                <option value="air">Air Cargo</option>
                <option value="road">Road Freight</option>
                <option value="rail">Rail Freight</option>
              </select>
            </div>

            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Priority Level</label>
              <select
                value={simForm.priority_level}
                onChange={(e) => setSimForm({ ...simForm, priority_level: e.target.value })}
                className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Order Quantity</label>
              <input
                type="number"
                min={1}
                value={simForm.order_quantity}
                onChange={(e) => setSimForm({ ...simForm, order_quantity: Number(e.target.value) })}
                className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
              />
            </div>

            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Order Value (USD)</label>
              <input
                type="number"
                min={1}
                value={simForm.order_value}
                onChange={(e) => setSimForm({ ...simForm, order_value: Number(e.target.value) })}
                className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
              />
            </div>

            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Route Distance (km)</label>
              <input
                type="number"
                min={1}
                value={simForm.distance_km}
                onChange={(e) => setSimForm({ ...simForm, distance_km: Number(e.target.value) })}
                className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
              />
            </div>

            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Planned Lead Time (Days)</label>
              <input
                type="number"
                min={1}
                value={simForm.planned_lead_time_days}
                onChange={(e) => setSimForm({ ...simForm, planned_lead_time_days: Number(e.target.value) })}
                className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
              />
            </div>

            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Seasonal Demand Index</label>
              <input
                type="number"
                step="0.05"
                min={0.5}
                max={2.0}
                value={simForm.seasonal_demand_index}
                onChange={(e) => setSimForm({ ...simForm, seasonal_demand_index: Number(e.target.value) })}
                className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
              />
            </div>

            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Inventory Buffer Ratio</label>
              <input
                type="number"
                step="0.05"
                min={0.1}
                max={4.0}
                value={simForm.inventory_availability_ratio}
                onChange={(e) => setSimForm({ ...simForm, inventory_availability_ratio: Number(e.target.value) })}
                className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={running}
            className="flex w-full items-center justify-center gap-2 bg-[#E6A34A] py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#101916] hover:bg-[#ebb161] disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {running ? 'Running Local ML Pipeline...' : 'Execute Predictive Forecast'}
          </button>
        </form>

        {/* Prediction Output */}
        <div className="lg:col-span-6 border border-[#26342E] bg-[#19241F] p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#89967A] border-b border-[#26342E] pb-3">
            Inference Output & Contributing Drivers
          </h2>

          {!result ? (
            <div className="flex h-72 flex-col items-center justify-center text-center text-xs text-[#8A928C]">
              <Cpu className="h-8 w-8 text-[#244A3B]" />
              <p className="mt-3 max-w-sm">
                Configure procurement parameters and execute the forecast to evaluate disruption risk, calibrated arrival intervals, and Isolation Forest anomalies.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              <div className="grid grid-cols-3 gap-3 tabular-nums">
                <div className="border border-[#26342E] bg-[#101916] p-4">
                  <span className="text-[10px] uppercase text-[#8A928C]">Disruption Prob</span>
                  <p className="mt-1 font-display text-3xl font-extrabold text-[#D65C54]">
                    {(result.disruption_probability * 100).toFixed(1)}%
                  </p>
                  <div className="mt-2"><RiskBadge level={result.risk_category} /></div>
                </div>
                <div className="border border-[#26342E] bg-[#101916] p-4">
                  <span className="text-[10px] uppercase text-[#8A928C]">Expected Delay</span>
                  <p className="mt-1 font-display text-3xl font-extrabold text-[#E6A34A]">
                    +{result.expected_delay_days.toFixed(1)}d
                  </p>
                  <p className="mt-2 text-[11px] text-[#8A928C]">
                    {Math.round(result.confidence_interval.coverage * 100)}% CI: [{result.confidence_interval.lower_days}d, {result.confidence_interval.upper_days}d]
                  </p>
                </div>
                <div className="border border-[#26342E] bg-[#101916] p-4">
                  <span className="text-[10px] uppercase text-[#8A928C]">Predicted Arrival</span>
                  <p className="mt-1 font-display text-lg font-bold text-[#F3F2EC]">
                    {result.predicted_arrival_date || 'N/A'}
                  </p>
                  <p className="mt-2 text-[11px] text-[#89967A]">Model {result.model_version}</p>
                </div>
              </div>

              {result.anomaly_assessment && (
                <div className="border border-[#26342E] bg-[#101916] p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase tracking-wider text-[#E6A34A]">
                      Isolation Forest Anomaly Check
                    </span>
                    <span className="font-mono text-[#89967A]">
                      Score: {result.anomaly_assessment.anomaly_score.toFixed(4)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[#8A928C]">{result.anomaly_assessment.interpretation}</p>
                </div>
              )}

              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8A928C]">
                  Top Contributing Model Drivers
                </h3>
                <div className="mt-2.5 space-y-2">
                  {result.contributing_factors.map((f) => (
                    <div key={f.feature} className="flex items-center justify-between border border-[#26342E] bg-[#101916] px-3.5 py-2.5 text-xs tabular-nums">
                      <div>
                        <span className="font-semibold text-[#F3F2EC]">{f.label}</span>
                        <span className="ml-2 text-[11px] text-[#8A928C]">val {f.value} vs {f.baseline_mean}</span>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase ${
                          f.direction === 'risk_increasing' ? 'text-[#D65C54]' : 'text-[#89967A]'
                        }`}
                      >
                        {f.direction.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Measured Model Validation Benchmarks (Never Fabricated) */}
      {manifest && clsMetrics && regMetrics && (
        <div className="border border-[#26342E] bg-[#19241F] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#26342E] pb-4">
            <div>
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em]">
                Held-Out Chronological Test Set Evaluation
              </h2>
              <p className="mt-1 text-xs text-[#8A928C]">
                Measured directly on {manifest.record_counts.test} time-ordered test records ({manifest.split_policy}).
              </p>
            </div>
            <span className="font-mono text-xs text-[#89967A]">
              Classifier: {clsAlgo} · Regressor: {regAlgo}
            </span>
          </div>

          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
              <div className="border border-[#26342E] bg-[#101916] p-3.5">
                <span className="text-[10px] uppercase text-[#8A928C]">ROC-AUC</span>
                <p className="mt-1 font-display text-2xl font-bold text-[#E6A34A]">{clsMetrics.roc_auc}</p>
              </div>
              <div className="border border-[#26342E] bg-[#101916] p-3.5">
                <span className="text-[10px] uppercase text-[#8A928C]">Precision</span>
                <p className="mt-1 font-display text-2xl font-bold">{clsMetrics.precision}</p>
              </div>
              <div className="border border-[#26342E] bg-[#101916] p-3.5">
                <span className="text-[10px] uppercase text-[#8A928C]">F1-Score</span>
                <p className="mt-1 font-display text-2xl font-bold">{clsMetrics.f1_score}</p>
              </div>
              <div className="border border-[#26342E] bg-[#101916] p-3.5">
                <span className="text-[10px] uppercase text-[#8A928C]">Accuracy</span>
                <p className="mt-1 font-display text-2xl font-bold">{clsMetrics.accuracy}</p>
              </div>
              <div className="border border-[#26342E] bg-[#101916] p-3.5">
                <span className="text-[10px] uppercase text-[#8A928C]">Recall</span>
                <p className="mt-1 font-display text-2xl font-bold">{clsMetrics.recall}</p>
              </div>
              <div className="border border-[#26342E] bg-[#101916] p-3.5">
                <span className="text-[10px] uppercase text-[#8A928C]">TN / TP</span>
                <p className="mt-1 font-display text-lg font-bold">
                  {clsMetrics.confusion_matrix.tn} / {clsMetrics.confusion_matrix.tp}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
              <div className="border border-[#26342E] bg-[#101916] p-3.5">
                <span className="text-[10px] uppercase text-[#8A928C]">Delay MAE</span>
                <p className="mt-1 font-display text-2xl font-bold text-[#E6A34A]">{regMetrics.mae}d</p>
              </div>
              <div className="border border-[#26342E] bg-[#101916] p-3.5">
                <span className="text-[10px] uppercase text-[#8A928C]">Delay RMSE</span>
                <p className="mt-1 font-display text-2xl font-bold">{regMetrics.rmse}d</p>
              </div>
              <div className="border border-[#26342E] bg-[#101916] p-3.5">
                <span className="text-[10px] uppercase text-[#8A928C]">R² Score</span>
                <p className="mt-1 font-display text-2xl font-bold text-[#89967A]">{regMetrics.r2}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
