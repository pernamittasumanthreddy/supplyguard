export type UserRole = 'admin' | 'procurement_manager' | 'supply_chain_analyst';
export type RiskLevel = 'low' | 'medium' | 'high';

export interface UserProfile {
  role: UserRole;
  role_display: string;
  department: string;
  organization: string;
  job_title: string;
  phone: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  date_joined: string;
  role: UserRole;
  profile: UserProfile;
}

export interface SupplierPerformance {
  id: number;
  recorded_date: string;
  on_time_rate: number;
  avg_delay_days: number;
  lead_time_variation: number;
  fulfillment_rate: number;
  reliability_score: number;
  disruption_probability: number;
  risk_category: RiskLevel;
  orders_completed: number;
  disruptions_count: number;
}

export interface Supplier {
  id: number;
  supplier_code: string;
  company_name: string;
  location: string;
  country: string;
  region: string;
  latitude: number | null;
  longitude: number | null;
  material_category: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  average_lead_time_days: number;
  on_time_delivery_rate: number;
  fulfillment_rate: number;
  avg_delay_days: number;
  lead_time_variation: number;
  cancellation_rate: number;
  historical_disruptions_count: number;
  reliability_score: number;
  disruption_probability: number;
  risk_category: RiskLevel;
  performance_trend: 'improving' | 'stable' | 'deteriorating';
  is_anomaly: boolean;
  anomaly_score: number;
  status: 'active' | 'under_watch' | 'suspended';
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface SupplierDetail extends Supplier {
  performance_history: SupplierPerformance[];
  recent_orders: Array<{
    id: number;
    po_number: string;
    product_name: string;
    quantity: number;
    order_value: number;
    order_date: string;
    expected_delivery: string;
    actual_delivery: string | null;
    status: string;
    disruption_probability: number;
    risk_category: RiskLevel;
  }>;
  anomaly_assessment: {
    is_anomaly: boolean;
    anomaly_score: number;
    anomaly_severity?: number;
    confirmed_disruption: boolean;
    interpretation: string;
  };
  reliability_breakdown: {
    reliability_score: number;
    risk_category: RiskLevel;
    performance_trend?: string;
    components?: Record<string, number>;
  };
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  category: string;
  unit_cost: string;
  unit_of_measure: string;
  criticality: string;
  description: string;
}

export interface PurchaseOrder {
  id: number;
  po_number: string;
  supplier: number;
  supplier_name: string;
  supplier_code: string;
  product: number;
  product_name: string;
  product_sku: string;
  quantity: number;
  order_value: string;
  order_date: string;
  expected_delivery: string;
  actual_delivery: string | null;
  shipping_method: 'sea' | 'air' | 'road' | 'rail';
  origin: string;
  destination: string;
  distance_km: number;
  priority: 'low' | 'normal' | 'high' | 'critical';
  status: 'draft' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'delayed' | 'cancelled';
  allowed_next_statuses: string[];
  disruption_probability: number;
  risk_category: RiskLevel;
  predicted_delay_days: number;
  notes: string;
  created_at: string;
}

export interface ShipmentEvent {
  id: number;
  event_type: string;
  event_type_display: string;
  location: string;
  description: string;
  event_timestamp: string;
  recorded_by_username: string | null;
}

export interface Shipment {
  id: number;
  shipment_code: string;
  purchase_order: number;
  po_number: string;
  po_risk_category: RiskLevel;
  po_disruption_probability: number;
  supplier: number;
  supplier_name: string;
  origin: string;
  destination: string;
  origin_lat: number | null;
  origin_lng: number | null;
  destination_lat: number | null;
  destination_lng: number | null;
  has_coordinates: boolean;
  transport_mode: 'sea' | 'air' | 'road' | 'rail';
  carrier_name: string;
  tracking_reference: string;
  departure_date: string | null;
  expected_arrival: string;
  actual_arrival: string | null;
  predicted_arrival: string | null;
  progress_percent: number;
  shipment_status: 'preparing' | 'in_transit' | 'customs_clearance' | 'out_for_delivery' | 'delayed' | 'delivered';
  delay_days_estimated: number;
  notes: string;
  events: ShipmentEvent[];
}

export interface InventoryIntelligence {
  available_quantity: number;
  incoming_quantity: number;
  incoming_at_risk_quantity: number;
  earliest_incoming_date: string | null;
  days_of_supply: number;
  projected_stockout_date: string;
  shortage_risk_level: RiskLevel;
  needs_reorder: boolean;
  recommended_reorder_qty: number;
  supplier_dependency_risk: RiskLevel;
  supplier_disruption_probability: number;
}

export interface InventoryItem {
  id: number;
  material_id: string;
  sku: string;
  material_name: string;
  product: number | null;
  product_name: string | null;
  supplier: number;
  supplier_name: string;
  current_quantity: number;
  reserved_quantity: number;
  reorder_level: number;
  minimum_stock: number;
  average_daily_demand: number;
  lead_time_days: number;
  unit_of_measure: string;
  warehouse_location: string;
  intelligence: InventoryIntelligence;
  recent_transactions: Array<{
    id: number;
    transaction_type: string;
    quantity_change: number;
    reference_code: string;
    notes: string;
    performed_by_username: string | null;
    created_at: string;
  }>;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  entity_type: string;
  entity_id: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface RecommendationItem {
  id: number;
  title: string;
  category: string;
  risk_level: RiskLevel;
  reason: string;
  recommended_action: string;
  supporting_data: Record<string, unknown>;
  supplier: number | null;
  supplier_name: string | null;
  purchase_order: number | null;
  po_number: string | null;
  inventory: number | null;
  material_sku: string | null;
  status: 'open' | 'acknowledged' | 'implemented' | 'dismissed';
  created_at: string;
}

export interface ContributingFactor {
  feature: string;
  label: string;
  value: number;
  baseline_mean: number;
  weight: number;
  direction: 'risk_increasing' | 'risk_mitigating' | 'neutral';
}

export interface PredictionResult {
  model_version: string;
  predicted_at: string;
  disruption_probability: number;
  risk_category: RiskLevel;
  expected_delay_days: number;
  delay_probability: number;
  confidence_interval: {
    coverage: number;
    lower_days: number;
    upper_days: number;
  };
  predicted_arrival_date: string | null;
  contributing_factors: ContributingFactor[];
  anomaly_assessment?: {
    is_anomaly: boolean;
    anomaly_score: number;
    anomaly_severity: number;
    confirmed_disruption: boolean;
    interpretation: string;
  };
}
