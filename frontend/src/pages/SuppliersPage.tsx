import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowLeftRight, Edit2, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Modal } from '../components/Modal';
import { RiskBadge } from '../components/RiskBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusViews';
import { useAuth } from '../context/AuthContext';
import type { WorkspaceOutletContext } from '../layouts/ControlCenterLayout';
import { apiClient, extractErrorMessage } from '../services/api';
import type { Supplier } from '../types';

const EMPTY_SUPPLIER_FORM = {
  supplier_code: '',
  company_name: '',
  location: '',
  country: '',
  region: 'Europe',
  material_category: 'Steel & Alloys',
  contact_name: '',
  contact_email: '',
  contact_phone: '',
  average_lead_time_days: 14,
  on_time_delivery_rate: 0.88,
  fulfillment_rate: 0.95,
  avg_delay_days: 1.5,
  lead_time_variation: 1.8,
  cancellation_rate: 0.02,
  historical_disruptions_count: 1,
  notes: '',
};

export const SuppliersPage: React.FC = () => {
  const { canWrite } = useAuth();
  const outlet = useOutletContext<WorkspaceOutletContext>();

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(outlet?.globalSearch || '');
  const [riskFilter, setRiskFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [ordering, setOrdering] = useState('-disruption_probability');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [formData, setFormData] = useState(EMPTY_SUPPLIER_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [compareIds, setCompareIds] = useState<number[]>([]);

  useEffect(() => {
    if (outlet?.globalSearch !== undefined && outlet.globalSearch !== search) {
      setSearch(outlet.globalSearch);
    }
  }, [outlet?.globalSearch]);

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string | number> = { page, ordering };
      if (search.trim()) params.search = search.trim();
      if (riskFilter) params.risk_category = riskFilter;
      if (categoryFilter) params.material_category = categoryFilter;

      const res = await apiClient.get<{ count: number; results: Supplier[] }>('/suppliers/', { params });
      setSuppliers(res.data.results);
      setCount(res.data.count);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load suppliers.'));
    } finally {
      setLoading(false);
    }
  }, [page, ordering, search, riskFilter, categoryFilter]);

  useEffect(() => {
    void fetchSuppliers();
  }, [fetchSuppliers]);

  const openCreateModal = () => {
    setEditingSupplier(null);
    setFormData(EMPTY_SUPPLIER_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (s: Supplier) => {
    setEditingSupplier(s);
    setFormData({
      supplier_code: s.supplier_code,
      company_name: s.company_name,
      location: s.location,
      country: s.country,
      region: s.region,
      material_category: s.material_category,
      contact_name: s.contact_name,
      contact_email: s.contact_email,
      contact_phone: s.contact_phone,
      average_lead_time_days: s.average_lead_time_days,
      on_time_delivery_rate: s.on_time_delivery_rate,
      fulfillment_rate: s.fulfillment_rate,
      avg_delay_days: s.avg_delay_days,
      lead_time_variation: s.lead_time_variation,
      cancellation_rate: s.cancellation_rate,
      historical_disruptions_count: s.historical_disruptions_count,
      notes: s.notes,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editingSupplier) {
        await apiClient.patch(`/suppliers/${editingSupplier.id}/`, formData);
      } else {
        await apiClient.post('/suppliers/', formData);
      }
      setFormOpen(false);
      await fetchSuppliers();
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Could not save supplier.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/suppliers/${deleteTarget.id}/`);
      setDeleteTarget(null);
      await fetchSuppliers();
    } catch (err) {
      setError(extractErrorMessage(err, 'Cannot delete supplier with active purchase orders.'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const toggleCompare = (id: number) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : prev.length < 2 ? [...prev, id] : [prev[1], id]
    );
  };

  const compared = suppliers.filter((s) => compareIds.includes(s.id));

  return (
    <div className="space-y-6 text-[#252B27]">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DCDAD0] pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#244A3B]">
            SUPPLIER INTELLIGENCE DIRECTORY
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
            Global Supplier Network & Reliability Profiles
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {canWrite && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 bg-[#244A3B] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-[#1b382c]"
            >
              <Plus className="h-4 w-4" /> Add Supplier
            </button>
          )}
        </div>
      </div>

      {/* Filters & Sorting Bar */}
      <div className="grid gap-3 border border-[#DCDAD0] bg-white p-4 sm:grid-cols-12">
        <div className="relative sm:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A928C]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Filter by company, ID, location..."
            className="w-full border border-[#DCDAD0] bg-[#F3F2EC] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#244A3B]"
          />
        </div>
        <select
          aria-label="Filter by risk category"
          value={riskFilter}
          onChange={(e) => {
            setPage(1);
            setRiskFilter(e.target.value);
          }}
          className="sm:col-span-3 border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 text-xs outline-none"
        >
          <option value="">All Risk Tiers</option>
          <option value="high">High Risk</option>
          <option value="medium">Medium Risk</option>
          <option value="low">Low Risk</option>
        </select>
        <select
          aria-label="Filter by material category"
          value={categoryFilter}
          onChange={(e) => {
            setPage(1);
            setCategoryFilter(e.target.value);
          }}
          className="sm:col-span-3 border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 text-xs outline-none"
        >
          <option value="">All Categories</option>
          <option value="Semiconductors">Semiconductors</option>
          <option value="Steel & Alloys">Steel & Alloys</option>
          <option value="Polymers">Polymers</option>
          <option value="Precision Parts">Precision Parts</option>
          <option value="Packaging">Packaging</option>
          <option value="Electronics">Electronics</option>
        </select>
        <select
          aria-label="Sort suppliers"
          value={ordering}
          onChange={(e) => setOrdering(e.target.value)}
          className="sm:col-span-2 border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 text-xs outline-none"
        >
          <option value="-disruption_probability">Highest Risk</option>
          <option value="-reliability_score">Best Reliability</option>
          <option value="reliability_score">Lowest Reliability</option>
          <option value="company_name">Name (A-Z)</option>
        </select>
      </div>

      {/* Side-by-side comparison bar if 2 suppliers selected */}
      {compared.length === 2 && (
        <div className="border border-[#244A3B] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#DCDAD0] pb-3">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-[#244A3B]" />
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.12em]">
                Side-by-Side Supplier Comparison
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs font-semibold text-[#8A928C] hover:text-[#252B27]"
            >
              Clear Selection
            </button>
          </div>
          <div className="mt-4 grid gap-6 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#DCDAD0]">
            {compared.map((sup) => (
              <div key={sup.id} className="pt-3 md:pt-0 md:pl-6 first:pl-0">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-mono text-xs text-[#8A928C]">{sup.supplier_code}</p>
                    <h3 className="font-display text-lg font-bold">{sup.company_name}</h3>
                  </div>
                  <RiskBadge level={sup.risk_category} />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 text-xs tabular-nums">
                  <div className="bg-[#F3F2EC] p-3">
                    <span className="text-[10px] uppercase text-[#8A928C]">Reliability</span>
                    <p className="mt-1 font-display text-lg font-bold">{sup.reliability_score.toFixed(1)}</p>
                  </div>
                  <div className="bg-[#F3F2EC] p-3">
                    <span className="text-[10px] uppercase text-[#8A928C]">On-Time</span>
                    <p className="mt-1 font-display text-lg font-bold">{(sup.on_time_delivery_rate * 100).toFixed(1)}%</p>
                  </div>
                  <div className="bg-[#F3F2EC] p-3">
                    <span className="text-[10px] uppercase text-[#8A928C]">Disruption</span>
                    <p className="mt-1 font-display text-lg font-bold text-[#D65C54]">
                      {(sup.disruption_probability * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Supplier Directory Table */}
      {loading ? (
        <LoadingState label="Loading supplier directory..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchSuppliers} />
      ) : suppliers.length === 0 ? (
        <EmptyState
          title="No Suppliers Match Criteria"
          description="Adjust your search or risk filters, or add a new supplier profile."
        />
      ) : (
        <div className="border border-[#DCDAD0] bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#DCDAD0] bg-[#F3F2EC]/70 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A928C]">
                <th className="px-4 py-3.5">Compare</th>
                <th className="px-4 py-3.5">Supplier ID</th>
                <th className="px-4 py-3.5">Company Name</th>
                <th className="px-4 py-3.5">Location</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Lead Time</th>
                <th className="px-4 py-3.5">On-Time</th>
                <th className="px-4 py-3.5">Reliability</th>
                <th className="px-4 py-3.5">Disruption Prob</th>
                <th className="px-4 py-3.5">Risk</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCDAD0] tabular-nums">
              {suppliers.map((s) => (
                <tr key={s.id} className="hover:bg-[#F3F2EC]/50">
                  <td className="px-4 py-3.5">
                    <input
                      type="checkbox"
                      aria-label={`Compare ${s.company_name}`}
                      checked={compareIds.includes(s.id)}
                      onChange={() => toggleCompare(s.id)}
                      className="h-3.5 w-3.5 accent-[#244A3B]"
                    />
                  </td>
                  <td className="px-4 py-3.5 font-mono font-semibold text-[#244A3B]">{s.supplier_code}</td>
                  <td className="px-4 py-3.5 font-semibold">
                    <Link to={`/app/suppliers/${s.id}`} className="hover:text-[#244A3B] hover:underline">
                      {s.company_name}
                    </Link>
                    {s.is_anomaly && (
                      <span className="ml-2 border border-[#E6A34A]/60 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#E6A34A]">
                        Anomaly
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-[#8A928C]">{s.location}</td>
                  <td className="px-4 py-3.5">{s.material_category}</td>
                  <td className="px-4 py-3.5">{s.average_lead_time_days}d</td>
                  <td className="px-4 py-3.5">{(s.on_time_delivery_rate * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3.5 font-bold">{s.reliability_score.toFixed(1)}</td>
                  <td className="px-4 py-3.5 font-semibold">{(s.disruption_probability * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3.5">
                    <RiskBadge level={s.risk_category} />
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        to={`/app/suppliers/${s.id}`}
                        title="View Intelligence Profile"
                        className="p-1 text-[#244A3B] hover:bg-[#F3F2EC]"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      {canWrite && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(s)}
                            title="Edit Supplier"
                            className="p-1 text-[#252B27] hover:bg-[#F3F2EC]"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(s)}
                            title="Delete Supplier"
                            className="p-1 text-[#D65C54] hover:bg-[#D65C54]/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="flex items-center justify-between border-t border-[#DCDAD0] px-4 py-3 text-xs text-[#8A928C]">
            <span>Showing {suppliers.length} of {count} suppliers</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="border border-[#DCDAD0] px-3 py-1 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page * 20 >= count}
                onClick={() => setPage((p) => p + 1)}
                className="border border-[#DCDAD0] px-3 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Supplier Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingSupplier ? `Edit Supplier · ${editingSupplier.supplier_code}` : 'Register New Supplier'}
        subtitle="Reliability score and ML disruption probability recalculate automatically on save."
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          {formError && (
            <div className="border border-[#D65C54]/50 bg-[#D65C54]/10 p-3 text-[#D65C54]">{formError}</div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="font-semibold uppercase tracking-wider text-[#8A928C]">Supplier ID</label>
              <input
                type="text"
                required
                disabled={Boolean(editingSupplier)}
                value={formData.supplier_code}
                onChange={(e) => setFormData({ ...formData, supplier_code: e.target.value })}
                placeholder="SUP-209"
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none focus:border-[#244A3B]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase tracking-wider text-[#8A928C]">Company Name</label>
              <input
                type="text"
                required
                value={formData.company_name}
                onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none focus:border-[#244A3B]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase tracking-wider text-[#8A928C]">Location</label>
              <input
                type="text"
                required
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none focus:border-[#244A3B]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase tracking-wider text-[#8A928C]">Country</label>
              <input
                type="text"
                required
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none focus:border-[#244A3B]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase tracking-wider text-[#8A928C]">Material Category</label>
              <input
                type="text"
                required
                value={formData.material_category}
                onChange={(e) => setFormData({ ...formData, material_category: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none focus:border-[#244A3B]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase tracking-wider text-[#8A928C]">Avg Lead Time (Days)</label>
              <input
                type="number"
                min={1}
                required
                value={formData.average_lead_time_days}
                onChange={(e) => setFormData({ ...formData, average_lead_time_days: Number(e.target.value) })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none focus:border-[#244A3B]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase tracking-wider text-[#8A928C]">On-Time Rate (0 - 1)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={1}
                required
                value={formData.on_time_delivery_rate}
                onChange={(e) => setFormData({ ...formData, on_time_delivery_rate: Number(e.target.value) })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none focus:border-[#244A3B]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase tracking-wider text-[#8A928C]">Fulfillment Rate (0 - 1)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={1}
                required
                value={formData.fulfillment_rate}
                onChange={(e) => setFormData({ ...formData, fulfillment_rate: Number(e.target.value) })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none focus:border-[#244A3B]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase tracking-wider text-[#8A928C]">Avg Delay (Days)</label>
              <input
                type="number"
                step="0.1"
                min={0}
                value={formData.avg_delay_days}
                onChange={(e) => setFormData({ ...formData, avg_delay_days: Number(e.target.value) })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none focus:border-[#244A3B]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase tracking-wider text-[#8A928C]">Lead-Time Variation (Days)</label>
              <input
                type="number"
                step="0.1"
                min={0}
                value={formData.lead_time_variation}
                onChange={(e) => setFormData({ ...formData, lead_time_variation: Number(e.target.value) })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none focus:border-[#244A3B]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase tracking-wider text-[#8A928C]">Contact Name</label>
              <input
                type="text"
                value={formData.contact_name}
                onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none focus:border-[#244A3B]"
              />
            </div>
            <div>
              <label className="font-semibold uppercase tracking-wider text-[#8A928C]">Contact Email</label>
              <input
                type="email"
                value={formData.contact_email}
                onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none focus:border-[#244A3B]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-[#DCDAD0] pt-4">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="border border-[#DCDAD0] px-4 py-2 font-semibold uppercase tracking-wider"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-[#244A3B] px-5 py-2 font-bold uppercase tracking-wider text-white disabled:opacity-50"
            >
              {saving ? 'Scoring & Saving...' : 'Save Supplier'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        busy={deleting}
        title="Delete Supplier Profile"
        message={`Remove ${deleteTarget?.company_name} (${deleteTarget?.supplier_code}) from the active directory?`}
        confirmLabel="Delete Supplier"
      />
    </div>
  );
};
