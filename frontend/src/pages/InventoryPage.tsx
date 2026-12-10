import React, { useCallback, useEffect, useState } from 'react';
import { Boxes, Plus, Search, SlidersHorizontal, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Modal } from '../components/Modal';
import { RiskBadge } from '../components/RiskBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusViews';
import { useAuth } from '../context/AuthContext';
import { apiClient, extractErrorMessage } from '../services/api';
import type { InventoryItem, Product, Supplier } from '../types';

export const InventoryPage: React.FC = () => {
  const { canWrite } = useAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);

  const [newForm, setNewForm] = useState({
    material_id: '',
    sku: '',
    material_name: '',
    product: '',
    supplier: '',
    current_quantity: 250,
    reserved_quantity: 20,
    reorder_level: 120,
    minimum_stock: 60,
    average_daily_demand: 12,
    lead_time_days: 14,
    unit_of_measure: 'units',
    warehouse_location: 'Savannah Central Hub',
  });

  const [adjustForm, setAdjustForm] = useState({
    transaction_type: 'inbound',
    quantity_change: 50,
    reference_code: '',
    notes: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {};
      if (search.trim()) params.search = search.trim();
      const [invRes, supRes, prodRes] = await Promise.all([
        apiClient.get<{ results: InventoryItem[] }>('/inventory/', { params }),
        apiClient.get<{ results: Supplier[] }>('/suppliers/?page_size=100'),
        apiClient.get<{ results: Product[] }>('/procurement/products/?page_size=100'),
      ]);
      setItems(invRes.data.results);
      setSuppliers(supRes.data.results);
      setProducts(prodRes.data.results);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load inventory intelligence.'));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/inventory/', {
      ...newForm,
      supplier: Number(newForm.supplier),
      product: newForm.product ? Number(newForm.product) : null,
    });
    setAddOpen(false);
    await loadData();
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustItem) return;
    await apiClient.post(`/inventory/${adjustItem.id}/adjust/`, adjustForm);
    setAdjustItem(null);
    await loadData();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await apiClient.delete(`/inventory/${deleteTarget.id}/`);
    setDeleteTarget(null);
    await loadData();
  };

  const visibleItems = riskFilter
    ? items.filter((i) => i.intelligence.shortage_risk_level === riskFilter)
    : items;

  return (
    <div className="space-y-6 text-[#252B27]">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DCDAD0] pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#244A3B]">
            INVENTORY INTELLIGENCE
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
            Stockout Forecasting & Incoming Supply Coverage
          </h1>
        </div>
        {canWrite && (
          <button
            type="button"
            onClick={() => {
              setNewForm((prev) => ({
                ...prev,
                material_id: `MAT-${Math.floor(100 + Math.random() * 900)}`,
                supplier: suppliers[0] ? String(suppliers[0].id) : '',
                product: products[0] ? String(products[0].id) : '',
              }));
              setAddOpen(true);
            }}
            className="inline-flex items-center gap-2 bg-[#244A3B] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white"
          >
            <Plus className="h-4 w-4" /> Add Material
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="grid gap-3 border border-[#DCDAD0] bg-white p-4 sm:grid-cols-12">
        <div className="relative sm:col-span-8">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A928C]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU, material ID, name, or supplier..."
            className="w-full border border-[#DCDAD0] bg-[#F3F2EC] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#244A3B]"
          />
        </div>
        <select
          aria-label="Filter shortage risk"
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="sm:col-span-4 border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 text-xs outline-none"
        >
          <option value="">All Shortage Risk Levels</option>
          <option value="high">High Shortage Risk</option>
          <option value="medium">Medium Shortage Risk</option>
          <option value="low">Low Shortage Risk</option>
        </select>
      </div>

      {loading ? (
        <LoadingState label="Evaluating stockout exposure..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : visibleItems.length === 0 ? (
        <EmptyState title="No Materials Found" description="Add materials or adjust filters." />
      ) : (
        <div className="border border-[#DCDAD0] bg-white overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead>
              <tr className="border-b border-[#DCDAD0] bg-[#F3F2EC]/70 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A928C]">
                <th className="px-4 py-3.5">SKU / ID</th>
                <th className="px-4 py-3.5">Material</th>
                <th className="px-4 py-3.5">Supplier</th>
                <th className="px-4 py-3.5">Available / Current</th>
                <th className="px-4 py-3.5">Incoming (PO)</th>
                <th className="px-4 py-3.5">Days Supply</th>
                <th className="px-4 py-3.5">Reorder Qty</th>
                <th className="px-4 py-3.5">Shortage Risk</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCDAD0]">
              {visibleItems.map((inv) => (
                <tr key={inv.id} className="hover:bg-[#F3F2EC]/50">
                  <td className="px-4 py-3.5 font-mono font-bold text-[#244A3B]">
                    {inv.sku}
                    <span className="block text-[10px] font-normal text-[#8A928C]">{inv.material_id}</span>
                  </td>
                  <td className="px-4 py-3.5 font-semibold">
                    {inv.material_name}
                    <span className="block text-[10px] font-normal text-[#8A928C]">{inv.warehouse_location}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    {inv.supplier_name}
                    <span className="block text-[10px] text-[#8A928C]">
                      Dep. Risk: {inv.intelligence.supplier_dependency_risk.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <strong>{inv.intelligence.available_quantity}</strong> / {inv.current_quantity} {inv.unit_of_measure}
                    <span className="block text-[10px] text-[#8A928C]">Reorder @ {inv.reorder_level}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    +{inv.intelligence.incoming_quantity}
                    {inv.intelligence.incoming_at_risk_quantity > 0 && (
                      <span className="block text-[10px] font-semibold text-[#D65C54]">
                        {inv.intelligence.incoming_at_risk_quantity} at risk
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-bold">
                    {inv.intelligence.days_of_supply}d
                    <span className="block text-[10px] font-normal text-[#8A928C]">
                      Stockout: {inv.intelligence.projected_stockout_date}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-[#244A3B]">
                    {inv.intelligence.recommended_reorder_qty > 0
                      ? `+${inv.intelligence.recommended_reorder_qty}`
                      : 'Sufficient'}
                  </td>
                  <td className="px-4 py-3.5">
                    <RiskBadge level={inv.intelligence.shortage_risk_level} />
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {canWrite && (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setAdjustItem(inv);
                            setAdjustForm({ transaction_type: 'inbound', quantity_change: 50, reference_code: '', notes: '' });
                          }}
                          title="Adjust Stock"
                          className="p-1 text-[#244A3B] hover:bg-[#F3F2EC]"
                        >
                          <SlidersHorizontal className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(inv)}
                          title="Remove Material"
                          className="p-1 text-[#D65C54] hover:bg-[#D65C54]/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      <Modal
        open={Boolean(adjustItem)}
        onClose={() => setAdjustItem(null)}
        title={`Adjust Stock · ${adjustItem?.sku || ''}`}
        subtitle={adjustItem?.material_name}
      >
        <form onSubmit={handleAdjust} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold uppercase text-[#8A928C]">Movement Type</label>
            <select
              value={adjustForm.transaction_type}
              onChange={(e) => setAdjustForm({ ...adjustForm, transaction_type: e.target.value })}
              className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2"
            >
              <option value="inbound">Inbound Receipt (+)</option>
              <option value="outbound">Outbound Consumption (-)</option>
              <option value="reservation">Reserve Stock</option>
              <option value="adjustment">Manual Audit Adjustment</option>
            </select>
          </div>
          <div>
            <label className="font-semibold uppercase text-[#8A928C]">Quantity Change</label>
            <input
              type="number"
              required
              value={adjustForm.quantity_change}
              onChange={(e) => setAdjustForm({ ...adjustForm, quantity_change: Number(e.target.value) })}
              className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2"
            />
          </div>
          <div>
            <label className="font-semibold uppercase text-[#8A928C]">Reference Code</label>
            <input
              type="text"
              value={adjustForm.reference_code}
              onChange={(e) => setAdjustForm({ ...adjustForm, reference_code: e.target.value })}
              placeholder="GRN-2026-08"
              className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-[#DCDAD0] pt-4">
            <button type="button" onClick={() => setAdjustItem(null)} className="border border-[#DCDAD0] px-4 py-2 uppercase">
              Cancel
            </button>
            <button type="submit" className="bg-[#244A3B] px-5 py-2 font-bold uppercase text-white">
              Apply Movement
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Material Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Inventory Material">
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Material ID</label>
              <input
                type="text"
                required
                value={newForm.material_id}
                onChange={(e) => setNewForm({ ...newForm, material_id: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">SKU</label>
              <input
                type="text"
                required
                value={newForm.sku}
                onChange={(e) => setNewForm({ ...newForm, sku: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Material Name</label>
              <input
                type="text"
                required
                value={newForm.material_name}
                onChange={(e) => setNewForm({ ...newForm, material_name: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Supplier</label>
              <select
                required
                value={newForm.supplier}
                onChange={(e) => setNewForm({ ...newForm, supplier: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.company_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Current Quantity</label>
              <input
                type="number"
                required
                value={newForm.current_quantity}
                onChange={(e) => setNewForm({ ...newForm, current_quantity: Number(e.target.value) })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Reorder Level</label>
              <input
                type="number"
                required
                value={newForm.reorder_level}
                onChange={(e) => setNewForm({ ...newForm, reorder_level: Number(e.target.value) })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Avg Daily Demand</label>
              <input
                type="number"
                step="0.1"
                required
                value={newForm.average_daily_demand}
                onChange={(e) => setNewForm({ ...newForm, average_daily_demand: Number(e.target.value) })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Lead Time (Days)</label>
              <input
                type="number"
                required
                value={newForm.lead_time_days}
                onChange={(e) => setNewForm({ ...newForm, lead_time_days: Number(e.target.value) })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-[#DCDAD0] pt-4">
            <button type="button" onClick={() => setAddOpen(false)} className="border border-[#DCDAD0] px-4 py-2 uppercase">
              Cancel
            </button>
            <button type="submit" className="bg-[#244A3B] px-5 py-2 font-bold uppercase text-white">
              Add Material
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove Inventory Material"
        message={`Remove ${deleteTarget?.material_name} (${deleteTarget?.sku}) from inventory monitoring?`}
        confirmLabel="Remove Material"
      />
    </div>
  );
};
