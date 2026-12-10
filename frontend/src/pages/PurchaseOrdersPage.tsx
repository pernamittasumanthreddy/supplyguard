import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Eye, Plus, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Modal } from '../components/Modal';
import { RiskBadge } from '../components/RiskBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusViews';
import { useAuth } from '../context/AuthContext';
import { apiClient, extractErrorMessage } from '../services/api';
import type { Product, PurchaseOrder, Supplier } from '../types';

export const PurchaseOrdersPage: React.FC = () => {
  const { canWrite } = useAuth();
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [ordering, setOrdering] = useState('-order_date');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<PurchaseOrder | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PurchaseOrder | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    po_number: '',
    supplier: '',
    product: '',
    quantity: 200,
    order_value: '25000.00',
    order_date: new Date().toISOString().slice(0, 10),
    expected_delivery: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    shipping_method: 'sea',
    destination: 'Port of Savannah, USA',
    distance_km: 8500,
    priority: 'normal',
    status: 'draft',
    notes: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = { ordering };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (riskFilter) params.risk_category = riskFilter;

      const [poRes, supRes, prodRes] = await Promise.all([
        apiClient.get<{ results: PurchaseOrder[] }>('/procurement/orders/', { params }),
        apiClient.get<{ results: Supplier[] }>('/suppliers/?page_size=100'),
        apiClient.get<{ results: Product[] }>('/procurement/products/?page_size=100'),
      ]);
      setOrders(poRes.data.results);
      setSuppliers(supRes.data.results);
      setProducts(prodRes.data.results);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load purchase orders.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, riskFilter, ordering]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openEditOrder = (po: PurchaseOrder) => {
    setEditingOrder(po);
    setFormError('');
    setForm({
      po_number: po.po_number,
      supplier: String(po.supplier),
      product: String(po.product),
      quantity: po.quantity,
      order_value: String(po.order_value),
      order_date: po.order_date,
      expected_delivery: po.expected_delivery,
      shipping_method: po.shipping_method,
      destination: po.destination,
      distance_km: po.distance_km,
      priority: po.priority,
      status: po.status,
      notes: po.notes || '',
    });
    setCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        ...form,
        supplier: Number(form.supplier),
        product: Number(form.product),
      };
      if (editingOrder) {
        await apiClient.patch(`/procurement/orders/${editingOrder.id}/`, payload);
      } else {
        await apiClient.post('/procurement/orders/', payload);
      }
      setCreateOpen(false);
      setEditingOrder(null);
      await loadData();
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Failed to save purchase order.'));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusTransition = async (order: PurchaseOrder, nextStatus: string) => {
    try {
      const res = await apiClient.post<PurchaseOrder>(`/procurement/orders/${order.id}/status/`, {
        status: nextStatus,
      });
      setOrders((prev) => prev.map((o) => (o.id === order.id ? res.data : o)));
      if (selectedOrder?.id === order.id) setSelectedOrder(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Status transition rejected.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await apiClient.delete(`/procurement/orders/${deleteTarget.id}/`);
    setDeleteTarget(null);
    await loadData();
  };

  return (
    <div className="space-y-6 text-[#252B27]">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DCDAD0] pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#244A3B]">
            PROCUREMENT OPERATIONS
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
            Purchase Order Lifecycle & Risk Scoring
          </h1>
        </div>
        {canWrite && (
          <button
            type="button"
            onClick={() => {
              setEditingOrder(null);
              setFormError('');
              setForm((prev) => ({
                ...prev,
                po_number: `PO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
                supplier: suppliers[0] ? String(suppliers[0].id) : '',
                product: products[0] ? String(products[0].id) : '',
              }));
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-2 bg-[#244A3B] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white"
          >
            <Plus className="h-4 w-4" /> Create Order
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="grid gap-3 border border-[#DCDAD0] bg-white p-4 sm:grid-cols-12">
        <div className="relative sm:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A928C]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search PO number, supplier, product, destination..."
            className="w-full border border-[#DCDAD0] bg-[#F3F2EC] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#244A3B]"
          />
        </div>
        <select
          aria-label="Filter by order status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="sm:col-span-3 border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 text-xs outline-none"
        >
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delayed">Delayed</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select
          aria-label="Filter by risk"
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="sm:col-span-2 border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 text-xs outline-none"
        >
          <option value="">All Risk Levels</option>
          <option value="high">High Risk</option>
          <option value="medium">Medium Risk</option>
          <option value="low">Low Risk</option>
        </select>
        <select
          aria-label="Sort purchase orders"
          value={ordering}
          onChange={(e) => setOrdering(e.target.value)}
          className="sm:col-span-2 border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 text-xs outline-none"
        >
          <option value="-order_date">Newest Orders</option>
          <option value="-disruption_probability">Highest Risk</option>
          <option value="-order_value">Highest Value</option>
          <option value="expected_delivery">Earliest ETA</option>
        </select>
      </div>

      {loading ? (
        <LoadingState label="Loading purchase orders..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : orders.length === 0 ? (
        <EmptyState title="No Purchase Orders Found" description="Create a new purchase order or clear filters." />
      ) : (
        <div className="border border-[#DCDAD0] bg-white overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead>
              <tr className="border-b border-[#DCDAD0] bg-[#F3F2EC]/70 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A928C]">
                <th className="px-4 py-3.5">PO ID</th>
                <th className="px-4 py-3.5">Supplier</th>
                <th className="px-4 py-3.5">Product</th>
                <th className="px-4 py-3.5">Qty</th>
                <th className="px-4 py-3.5">Value</th>
                <th className="px-4 py-3.5">Expected</th>
                <th className="px-4 py-3.5">Mode</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">ML Risk / Delay</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCDAD0]">
              {orders.map((po) => (
                <tr key={po.id} className="hover:bg-[#F3F2EC]/50">
                  <td className="px-4 py-3.5 font-mono font-bold text-[#244A3B]">{po.po_number}</td>
                  <td className="px-4 py-3.5 font-medium">{po.supplier_name}</td>
                  <td className="px-4 py-3.5">{po.product_name}</td>
                  <td className="px-4 py-3.5">{po.quantity.toLocaleString()}</td>
                  <td className="px-4 py-3.5 font-semibold">${Number(po.order_value).toLocaleString()}</td>
                  <td className="px-4 py-3.5">{po.expected_delivery}</td>
                  <td className="px-4 py-3.5 uppercase text-[#8A928C]">{po.shipping_method}</td>
                  <td className="px-4 py-3.5 uppercase font-semibold">{po.status}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <RiskBadge level={po.risk_category} />
                      <span className="text-[11px] text-[#8A928C]">
                        {(po.disruption_probability * 100).toFixed(0)}% · +{po.predicted_delay_days.toFixed(1)}d
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(po)}
                        className="p-1 text-[#244A3B] hover:bg-[#F3F2EC]"
                        title="View Order & Status Transitions"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {canWrite && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditOrder(po)}
                            className="p-1 text-[#252B27] hover:bg-[#F3F2EC]"
                            title="Edit Order"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(po)}
                            className="p-1 text-[#D65C54] hover:bg-[#D65C54]/10"
                            title="Delete Order"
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
        </div>
      )}

      {/* Order Detail & Validated Status Transitions Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Purchase Order ${selectedOrder.po_number}` : ''}
        subtitle={selectedOrder ? `${selectedOrder.supplier_name} · ${selectedOrder.product_name}` : ''}
      >
        {selectedOrder && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F3F2EC] p-4 tabular-nums">
              <div>
                <span className="text-[10px] uppercase text-[#8A928C]">Order Value</span>
                <p className="mt-1 font-display text-base font-bold">${Number(selectedOrder.order_value).toLocaleString()}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase text-[#8A928C]">Current Status</span>
                <p className="mt-1 font-display text-base font-bold uppercase text-[#244A3B]">{selectedOrder.status}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase text-[#8A928C]">Disruption Prob</span>
                <p className="mt-1 font-display text-base font-bold text-[#D65C54]">
                  {(selectedOrder.disruption_probability * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <span className="text-[10px] uppercase text-[#8A928C]">Est. Delay</span>
                <p className="mt-1 font-display text-base font-bold text-[#E6A34A]">
                  +{selectedOrder.predicted_delay_days.toFixed(1)}d
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div><span className="text-[#8A928C]">Order Date:</span> <strong>{selectedOrder.order_date}</strong></div>
              <div><span className="text-[#8A928C]">Expected Delivery:</span> <strong>{selectedOrder.expected_delivery}</strong></div>
              <div><span className="text-[#8A928C]">Origin:</span> <strong>{selectedOrder.origin || 'Supplier Hub'}</strong></div>
              <div><span className="text-[#8A928C]">Destination:</span> <strong>{selectedOrder.destination}</strong></div>
            </div>

            {canWrite && (
              <div className="border-t border-[#DCDAD0] pt-4">
                <p className="font-semibold uppercase tracking-wider text-[#8A928C]">
                  Validated Status Transitions
                </p>
                {selectedOrder.allowed_next_statuses.length === 0 ? (
                  <p className="mt-2 text-[#8A928C]">Order is in a terminal state ({selectedOrder.status}).</p>
                ) : (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {selectedOrder.allowed_next_statuses.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleStatusTransition(selectedOrder, st)}
                        className="border border-[#244A3B] px-3 py-1.5 font-bold uppercase tracking-wider text-[#244A3B] hover:bg-[#244A3B] hover:text-white"
                      >
                        Transition → {st}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Create / Edit PO Modal */}
      <Modal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setEditingOrder(null);
        }}
        title={editingOrder ? `Edit Purchase Order · ${editingOrder.po_number}` : 'Create Purchase Order'}
        subtitle="Order is immediately scored by the ML Disruption & Delay Engine."
      >
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          {formError && <div className="border border-[#D65C54]/50 bg-[#D65C54]/10 p-3 text-[#D65C54]">{formError}</div>}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">PO Number</label>
              <input
                type="text"
                required
                value={form.po_number}
                onChange={(e) => setForm({ ...form, po_number: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Supplier</label>
              <select
                required
                value={form.supplier}
                onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.company_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Product</label>
              <select
                required
                value={form.product}
                onChange={(e) => {
                  const p = products.find((item) => String(item.id) === e.target.value);
                  setForm({
                    ...form,
                    product: e.target.value,
                    order_value: p ? (Number(p.unit_cost) * form.quantity).toFixed(2) : form.order_value,
                  });
                }}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.sku} · {p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Quantity</label>
              <input
                type="number"
                min={1}
                required
                value={form.quantity}
                onChange={(e) => {
                  const q = Number(e.target.value);
                  const p = products.find((item) => String(item.id) === form.product);
                  setForm({
                    ...form,
                    quantity: q,
                    order_value: p ? (Number(p.unit_cost) * q).toFixed(2) : form.order_value,
                  });
                }}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Order Value (USD)</label>
              <input
                type="number"
                step="0.01"
                required
                value={form.order_value}
                onChange={(e) => setForm({ ...form, order_value: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Shipping Method</label>
              <select
                value={form.shipping_method}
                onChange={(e) => setForm({ ...form, shipping_method: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none"
              >
                <option value="sea">Ocean Freight</option>
                <option value="air">Air Cargo</option>
                <option value="road">Road Freight</option>
                <option value="rail">Rail Freight</option>
              </select>
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Order Date</label>
              <input
                type="date"
                required
                value={form.order_date}
                onChange={(e) => setForm({ ...form, order_date: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Expected Delivery</label>
              <input
                type="date"
                required
                value={form.expected_delivery}
                onChange={(e) => setForm({ ...form, expected_delivery: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Destination</label>
              <input
                type="text"
                required
                value={form.destination}
                onChange={(e) => setForm({ ...form, destination: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="font-semibold uppercase text-[#8A928C]">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="mt-1 w-full border border-[#DCDAD0] bg-[#F3F2EC] px-3 py-2 outline-none"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-[#DCDAD0] pt-4">
            <button type="button" onClick={() => setCreateOpen(false)} className="border border-[#DCDAD0] px-4 py-2 font-semibold uppercase">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="bg-[#244A3B] px-5 py-2 font-bold uppercase text-white">
              {saving ? 'Scoring Order...' : 'Create & Score PO'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Purchase Order"
        message={`Permanently delete ${deleteTarget?.po_number}?`}
        confirmLabel="Delete Order"
      />
    </div>
  );
};
