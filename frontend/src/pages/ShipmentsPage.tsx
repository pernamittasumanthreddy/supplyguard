import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Plus, Ship, Truck, Plane, Train } from 'lucide-react';
import { Modal } from '../components/Modal';
import { RiskBadge } from '../components/RiskBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusViews';
import { useAuth } from '../context/AuthContext';
import { apiClient, extractErrorMessage } from '../services/api';
import type { PurchaseOrder, Shipment } from '../types';

function projectCoord(lat: number, lng: number): { x: number; y: number } {
  // Simple equirectangular projection onto 800x320 route schematic
  const x = ((lng + 180) / 360) * 760 + 20;
  const y = ((90 - lat) / 180) * 280 + 20;
  return { x, y };
}

export const ShipmentsPage: React.FC = () => {
  const { canWrite } = useAuth();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [selected, setSelected] = useState<Shipment | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [shipmentForm, setShipmentForm] = useState({
    shipment_code: '',
    purchase_order: '',
    carrier_name: 'Maersk Maritime Line',
    expected_arrival: new Date(Date.now() + 12 * 86400000).toISOString().slice(0, 10),
  });

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [eventForm, setEventForm] = useState({
    event_type: 'in_transit_checkpoint',
    location: '',
    description: '',
    event_timestamp: new Date().toISOString().slice(0, 16),
  });
  const [submittingEvent, setSubmittingEvent] = useState(false);

  const loadShipments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {};
      if (statusFilter) params.shipment_status = statusFilter;
      const [res, poRes] = await Promise.all([
        apiClient.get<{ results: Shipment[] }>('/shipments/', { params }),
        apiClient.get<{ results: PurchaseOrder[] }>('/procurement/orders/?page_size=100'),
      ]);
      setShipments(res.data.results);
      setOrders(poRes.data.results);
      setSelected((prev) => {
        if (!res.data.results.length) return null;
        if (prev) return res.data.results.find((s) => s.id === prev.id) || res.data.results[0];
        return res.data.results[0];
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load shipments.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadShipments();
  }, [loadShipments]);

  const handleCreateShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    const po = orders.find((o) => String(o.id) === shipmentForm.purchase_order);
    if (!po) return;
    await apiClient.post('/shipments/', {
      shipment_code: shipmentForm.shipment_code,
      purchase_order: po.id,
      supplier: po.supplier,
      origin: po.origin || 'Supplier Hub',
      destination: po.destination,
      transport_mode: po.shipping_method,
      carrier_name: shipmentForm.carrier_name,
      departure_date: new Date().toISOString().slice(0, 10),
      expected_arrival: shipmentForm.expected_arrival,
      shipment_status: 'in_transit',
      progress_percent: 15,
    });
    setCreateModalOpen(false);
    await loadShipments();
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSubmittingEvent(true);
    try {
      const res = await apiClient.post<Shipment>(`/shipments/${selected.id}/events/`, {
        ...eventForm,
        event_timestamp: new Date(eventForm.event_timestamp).toISOString(),
      });
      setShipments((prev) => prev.map((s) => (s.id === res.data.id ? res.data : s)));
      setSelected(res.data);
      setEventModalOpen(false);
    } finally {
      setSubmittingEvent(false);
    }
  };

  const ModeIcon = ({ mode }: { mode: string }) => {
    if (mode === 'air') return <Plane className="h-4 w-4 text-[#E6A34A]" />;
    if (mode === 'rail') return <Train className="h-4 w-4 text-[#89967A]" />;
    if (mode === 'road') return <Truck className="h-4 w-4 text-[#89967A]" />;
    return <Ship className="h-4 w-4 text-[#E6A34A]" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#26342E] pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#89967A]">
            CORRIDOR & TRANSIT TELEMETRY
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight">
            Shipment Monitor & Milestone Timelines
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <select
            aria-label="Filter shipment status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-[#26342E] bg-[#19241F] px-3 py-2 text-xs text-[#F3F2EC] outline-none"
          >
            <option value="">All Transit States</option>
            <option value="preparing">Preparing</option>
            <option value="in_transit">In Transit</option>
            <option value="delayed">Delayed</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
          </select>
          {canWrite && orders.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setShipmentForm({
                  shipment_code: `SHP-2026-${Math.floor(200 + Math.random() * 800)}`,
                  purchase_order: String(orders[0].id),
                  carrier_name: 'Maersk Maritime Line',
                  expected_arrival: orders[0].expected_delivery,
                });
                setCreateModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 bg-[#E6A34A] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#101916]"
            >
              <Plus className="h-3.5 w-3.5" /> Dispatch Shipment
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingState dark label="Loading shipment corridors..." />
      ) : error ? (
        <ErrorState dark message={error} onRetry={loadShipments} />
      ) : shipments.length === 0 ? (
        <EmptyState dark title="No Shipments Found" description="No active or historical shipments match this filter." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Shipment List */}
          <div className="lg:col-span-5 border border-[#26342E] bg-[#19241F] divide-y divide-[#26342E] max-h-[760px] overflow-y-auto">
            {shipments.map((sh) => {
              const active = selected?.id === sh.id;
              return (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => setSelected(sh)}
                  className={`w-full text-left p-5 transition-colors ${
                    active ? 'bg-[#101916] border-l-2 border-[#E6A34A]' : 'hover:bg-[#101916]/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ModeIcon mode={sh.transport_mode} />
                      <span className="font-mono text-xs font-bold text-[#F3F2EC]">{sh.shipment_code}</span>
                      <span className="text-[11px] text-[#8A928C]">({sh.po_number})</span>
                    </div>
                    <RiskBadge
                      level={sh.shipment_status === 'delayed' ? 'high' : sh.po_risk_category}
                      label={sh.shipment_status.replace(/_/g, ' ')}
                    />
                  </div>
                  <p className="mt-2 text-xs font-medium text-[#F3F2EC]">
                    {sh.origin} → {sh.destination}
                  </p>
                  <div className="mt-3">
                    <div className="flex justify-between text-[11px] text-[#8A928C] tabular-nums">
                      <span>Progress {sh.progress_percent}%</span>
                      <span className="text-[#E6A34A]">+{sh.delay_days_estimated.toFixed(1)}d forecast</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full bg-[#26342E] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${sh.progress_percent}%` }}
                        transition={{ duration: 0.6 }}
                        className={`h-full ${sh.shipment_status === 'delayed' ? 'bg-[#D65C54]' : 'bg-[#E6A34A]'}`}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Shipment Route Visualization & Timeline */}
          {selected && (
            <div className="lg:col-span-7 space-y-6">
              {/* Coordinate Route Map (shown when documented coordinates exist; no fake GPS) */}
              <div className="border border-[#26342E] bg-[#19241F] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#26342E] pb-4">
                  <div>
                    <span className="font-mono text-xs text-[#E6A34A]">{selected.shipment_code}</span>
                    <h2 className="mt-0.5 font-display text-xl font-bold">
                      {selected.origin} → {selected.destination}
                    </h2>
                  </div>
                  {canWrite && (
                    <button
                      type="button"
                      onClick={() => {
                        setEventForm({
                          event_type: 'in_transit_checkpoint',
                          location: selected.destination,
                          description: '',
                          event_timestamp: new Date().toISOString().slice(0, 16),
                        });
                        setEventModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 bg-[#E6A34A] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#101916]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Record Event
                    </button>
                  )}
                </div>

                {selected.has_coordinates &&
                selected.origin_lat !== null &&
                selected.origin_lng !== null &&
                selected.destination_lat !== null &&
                selected.destination_lng !== null ? (
                  <div className="mt-5 border border-[#26342E] bg-[#101916] p-4">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-[#8A928C] mb-2">
                      <span>Verified Corridor Coordinates (Origin/Destination Schematic)</span>
                      <span>Carrier: {selected.carrier_name || 'Assigned Carrier'}</span>
                    </div>
                    {(() => {
                      const p1 = projectCoord(selected.origin_lat, selected.origin_lng);
                      const p2 = projectCoord(selected.destination_lat, selected.destination_lng);
                      const midX = (p1.x + p2.x) / 2;
                      const midY = Math.min(p1.y, p2.y) - 36;
                      return (
                        <svg viewBox="0 0 800 320" className="w-full h-56">
                          {/* Subtle latitude/longitude grid */}
                          {[64, 128, 192, 256].map((y) => (
                            <line key={y} x1="0" y1={y} x2="800" y2={y} stroke="#19241F" strokeWidth="1" />
                          ))}
                          {[160, 320, 480, 640].map((x) => (
                            <line key={x} x1={x} y1="0" x2={x} y2="320" stroke="#19241F" strokeWidth="1" />
                          ))}
                          <path
                            d={`M ${p1.x} ${p1.y} Q ${midX} ${midY} ${p2.x} ${p2.y}`}
                            fill="none"
                            stroke="#E6A34A"
                            strokeWidth="2.5"
                            strokeDasharray="6 4"
                          />
                          <circle cx={p1.x} cy={p1.y} r="6" fill="#89967A" />
                          <text x={p1.x + 10} y={p1.y + 4} fill="#F3F2EC" fontSize="11">
                            Origin ({selected.origin_lat.toFixed(1)}, {selected.origin_lng.toFixed(1)})
                          </text>
                          <circle cx={p2.x} cy={p2.y} r="6" fill="#E6A34A" />
                          <text x={p2.x - 140} y={p2.y - 10} fill="#E6A34A" fontSize="11">
                            Dest ({selected.destination_lat.toFixed(1)}, {selected.destination_lng.toFixed(1)})
                          </text>
                        </svg>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="mt-5 border border-[#26342E] bg-[#101916] p-4 text-xs text-[#8A928C]">
                    <MapPin className="inline h-3.5 w-3.5 mr-1 text-[#E6A34A]" />
                    Origin/destination geographic coordinates not registered for this lane. Tracking via verified milestone events below.
                  </div>
                )}

                {/* Dates & Forecast Strip */}
                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                  <div className="border border-[#26342E] bg-[#101916] p-3">
                    <span className="text-[10px] uppercase text-[#8A928C]">Departure</span>
                    <p className="mt-1 font-semibold">{selected.departure_date || 'Pending'}</p>
                  </div>
                  <div className="border border-[#26342E] bg-[#101916] p-3">
                    <span className="text-[10px] uppercase text-[#8A928C]">Scheduled Arrival</span>
                    <p className="mt-1 font-semibold">{selected.expected_arrival}</p>
                  </div>
                  <div className="border border-[#26342E] bg-[#101916] p-3">
                    <span className="text-[10px] uppercase text-[#8A928C]">ML Predicted Arrival</span>
                    <p className="mt-1 font-bold text-[#E6A34A]">{selected.predicted_arrival || 'Calculating'}</p>
                  </div>
                  <div className="border border-[#26342E] bg-[#101916] p-3">
                    <span className="text-[10px] uppercase text-[#8A928C]">Actual Arrival</span>
                    <p className="mt-1 font-semibold text-[#89967A]">{selected.actual_arrival || 'In Transit'}</p>
                  </div>
                </div>
              </div>

              {/* Milestone Event Timeline */}
              <div className="border border-[#26342E] bg-[#19241F] p-6">
                <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#89967A]">
                  Shipment Event History
                </h3>
                <div className="mt-5 space-y-5 border-l-2 border-[#26342E] pl-5">
                  {selected.events.length === 0 ? (
                    <p className="text-xs text-[#8A928C]">No milestone events recorded yet.</p>
                  ) : (
                    selected.events.map((ev) => (
                      <div key={ev.id} className="relative text-xs">
                        <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full bg-[#E6A34A]" />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#F3F2EC]">{ev.event_type_display}</span>
                          <span className="font-mono text-[11px] text-[#8A928C]">
                            {new Date(ev.event_timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[#89967A]">{ev.location}</p>
                        {ev.description && <p className="mt-1 text-[#8A928C]">{ev.description}</p>}
                        {ev.recorded_by_username && (
                          <p className="mt-1 text-[10px] uppercase tracking-wider text-[#8A928C]">
                            Recorded by {ev.recorded_by_username}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Manual Event Update Modal */}
      <Modal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        theme="dark"
        title={`Record Event · ${selected?.shipment_code || ''}`}
        subtitle="Authorized operators can log verified transit or customs milestones."
      >
        <form onSubmit={handleAddEvent} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold uppercase text-[#8A928C]">Milestone Type</label>
            <select
              value={eventForm.event_type}
              onChange={(e) => setEventForm({ ...eventForm, event_type: e.target.value })}
              className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
            >
              <option value="dispatched">Dispatched</option>
              <option value="port_departure">Port Departure</option>
              <option value="in_transit_checkpoint">Transit Checkpoint</option>
              <option value="customs_hold">Customs Hold</option>
              <option value="customs_cleared">Customs Cleared</option>
              <option value="weather_delay">Weather / Congestion Delay</option>
              <option value="arrived_hub">Arrived at Distribution Hub</option>
              <option value="delivered">Delivered</option>
            </select>
          </div>
          <div>
            <label className="font-semibold uppercase text-[#8A928C]">Location</label>
            <input
              type="text"
              required
              value={eventForm.location}
              onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
              className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
            />
          </div>
          <div>
            <label className="font-semibold uppercase text-[#8A928C]">Event Timestamp</label>
            <input
              type="datetime-local"
              required
              value={eventForm.event_timestamp}
              onChange={(e) => setEventForm({ ...eventForm, event_timestamp: e.target.value })}
              className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
            />
          </div>
          <div>
            <label className="font-semibold uppercase text-[#8A928C]">Operational Notes</label>
            <textarea
              rows={3}
              value={eventForm.description}
              onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
              className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-[#26342E] pt-4">
            <button type="button" onClick={() => setEventModalOpen(false)} className="border border-[#26342E] px-4 py-2 uppercase">
              Cancel
            </button>
            <button type="submit" disabled={submittingEvent} className="bg-[#E6A34A] px-5 py-2 font-bold uppercase text-[#101916]">
              {submittingEvent ? 'Recording...' : 'Save Milestone'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Dispatch Shipment Modal */}
      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        theme="dark"
        title="Dispatch New Shipment"
        subtitle="Creates a monitored shipment linked to an existing Purchase Order."
      >
        <form onSubmit={handleCreateShipment} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold uppercase text-[#8A928C]">Shipment Code</label>
            <input
              type="text"
              required
              value={shipmentForm.shipment_code}
              onChange={(e) => setShipmentForm({ ...shipmentForm, shipment_code: e.target.value })}
              className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
            />
          </div>
          <div>
            <label className="font-semibold uppercase text-[#8A928C]">Purchase Order</label>
            <select
              required
              value={shipmentForm.purchase_order}
              onChange={(e) => setShipmentForm({ ...shipmentForm, purchase_order: e.target.value })}
              className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
            >
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.po_number} · {o.supplier_name} → {o.destination}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold uppercase text-[#8A928C]">Carrier Name</label>
            <input
              type="text"
              required
              value={shipmentForm.carrier_name}
              onChange={(e) => setShipmentForm({ ...shipmentForm, carrier_name: e.target.value })}
              className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
            />
          </div>
          <div>
            <label className="font-semibold uppercase text-[#8A928C]">Expected Arrival</label>
            <input
              type="date"
              required
              value={shipmentForm.expected_arrival}
              onChange={(e) => setShipmentForm({ ...shipmentForm, expected_arrival: e.target.value })}
              className="mt-1 w-full border border-[#26342E] bg-[#101916] px-3 py-2 text-[#F3F2EC]"
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-[#26342E] pt-4">
            <button type="button" onClick={() => setCreateModalOpen(false)} className="border border-[#26342E] px-4 py-2 uppercase">
              Cancel
            </button>
            <button type="submit" className="bg-[#E6A34A] px-5 py-2 font-bold uppercase text-[#101916]">
              Dispatch Shipment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
