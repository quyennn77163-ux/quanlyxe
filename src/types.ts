export interface Customer {
  id: string;
  code?: string;
  name: string;
  address: string;
  distanceKm: number;
  lat?: number;
  lng?: number;
  googleLat?: number;
  googleLng?: number;
  geocodedAddress?: string;
  coordsSource?: string;
  // Dispatch rules & delivery constraints
  allowedDriverNames?: string[];   // Tài xế ưu tiên / được phép
  bannedDriverNames?: string[];    // Tài xế bị cấm vào địa chỉ này
  maxTonnageTon?: number;          // Tải trọng xe tối đa (Tấn) được vào kho (VD: 3.5, 5, 8, hoặc undefined nếu không giới hạn)
  defaultHelperCount?: number;     // Số lơ xe khuyến nghị (0, 1, 2)
  deliveryNotes?: string;          // Ghi chú cung đường / khung giờ cấm tải / cổng vào
}

export interface DistanceAuditLog {
  id: string;
  customerId: string;
  customerName: string;
  customerCode?: string;
  address: string;
  oldDistanceKm: number;
  newDistanceKm: number;
  deltaKm: number;
  changedBy: string; // 'Người dùng (Sửa tay)', 'Đo Google Maps', 'Tính hàng loạt', 'Khôi phục sao lưu', etc.
  timestamp: string;
  systemCoords?: { lat: number; lng: number };
  googleCoords?: { lat: number; lng: number };
  discrepancyAnalysis?: string;
  note?: string;
}

export type TripStatus = 'Đang chờ' | 'Đang vận chuyển' | 'Đã hoàn thành';

export type ExternalCarrierType = 'app' | 'partner_fleet' | 'broker' | 'customer_self';

export interface ExternalDispatchInfo {
  carrierType: ExternalCarrierType;
  providerId?: string;
  providerName: string;
  bookingCode?: string;
  driverName?: string;
  driverPhone?: string;
  vehiclePlate?: string;
  vehicleTonnageTon?: number;
  costVnd?: number;
  trackingUrl?: string;
  status?: 'quoted' | 'booked' | 'in_transit' | 'delivered';
  bookedAt?: string;
  note?: string;
}

export interface ExternalCarrier {
  id: string;
  name: string;
  carrierType: 'partner_fleet' | 'broker' | 'app';
  contactName?: string;
  phone: string;
  zaloPhone?: string;
  minTonnageTon: number;
  maxTonnageTon: number;
  vehicleTypes: string[];
  routesCovered?: string;
  referenceRateNote?: string;
  portalUrl?: string;
  rating?: number;
  isFavorite?: boolean;
  status: 'active' | 'inactive';
  notes?: string;
  createdAt?: string;
}

export interface Trip {
  isTransferHelper?: boolean;
  kg?: number;
  id: string;
  date: string;
  driver: string;
  vehicle?: string;
  tripNumber: number; // 1, 2, 3
  bags: number;
  unitType?: 'bao25' | 'bao20' | 'tui';
  customKg?: number;
  customerId: string;
  customerName?: string; // Stored if customerId is not found
  helperId?: string; // Legacy support
  helperIds?: string[];
  note?: string;
  warehouse?: string;
  isTransfer?: boolean;
  transferDriver?: string;
  status?: TripStatus;
  createdAt?: string;
  externalDispatch?: ExternalDispatchInfo;
}

export interface Helper {
  id: string;
  name: string;
  isBackup?: boolean;
}

export interface Driver {
  id: string;
  name: string;
  phone?: string;
  licenseNumber?: string;
  defaultVehiclePlate?: string;
  status: 'active' | 'inactive';
  joinedDate?: string;
  notes?: string;
}

export interface AuditLog {
  id: string;
  tripId: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  timestamp: string;
  user: string;
  details: string;
}

export type ArchivedTrip = Trip;

export interface Settings {
  kmWarningThreshold: number;
  dieselPriceVnd?: number;
  defaultFuelRateL100Km?: number;
  oilChangeIntervalKm?: number;
  registrationWarningDays?: number;
  // Firebase Cloud Functions Email Notification Settings
  managerEmail?: string;
  enableAutoEmailAlerts?: boolean;
  alertOnKmThreshold?: boolean;
  alertOnUrgentMaintenance?: boolean;
  lastEmailAlertSentAt?: string;
  // Zalo Webhook Dispatch Integration Settings
  zaloWebhookUrl?: string;
  zaloSecretToken?: string;
  zaloChannelName?: string;
  autoSendZaloOnDispatch?: boolean;
  lastZaloWebhookSentAt?: string;
  zaloWebhookStatus?: 'connected' | 'untested' | 'error';
}

export interface EmailAlertRecord {
  id: string;
  to: string[];
  subject: string;
  htmlContent: string;
  plainText: string;
  alertType: 'maintenance_urgent' | 'km_exceeded' | 'combined';
  status: 'sent' | 'queued' | 'simulated';
  sentAt: string;
  triggeredBy: 'automatic' | 'manual';
  cloudFunction: string;
  summary: {
    urgentVehiclesCount: number;
    kmExceededDriversCount: number;
    vehiclesList: string[];
    driversList: string[];
  };
}

export type VehicleCategory = 'truck' | 'container' | 'passenger';

export interface Vehicle {
  id: string;
  plate: string;
  driverName?: string;
  brand?: 'Hino' | 'Isuzu' | 'Hyundai' | 'Thaco' | 'Fuso' | 'Khác' | string;
  model?: string;
  manufactureYear?: number;
  tonnageTon: number;
  vehicleCategory?: VehicleCategory; // 'truck' (Xe tải), 'container' (Xe cont/đầu kéo), 'passenger' (Xe du lịch)
  initialOdometerKm: number;
  odometerUpdatedAt?: string;
  lastOilChangeKm: number;
  oilChangeIntervalKm: number;
  registrationExpiryDate: string;
  insuranceExpiryDate?: string;
  roadFeeExpiryDate?: string;
  fuelRateLitersPer100Km?: number;
  tireChangeKm?: number;
  tireChangeDate?: string;
  preferredGarage?: string;
  status: 'active' | 'maintenance' | 'idle' | 'inactive';
  notes?: string;
}

export interface MaintenanceRecord {
  id: string;
  vehiclePlate: string;
  vehicleCategory?: VehicleCategory;
  date: string;
  type: 'oil_change' | 'inspection' | 'tire' | 'repair' | 'level_1' | 'level_2' | 'level_3' | 'level_4' | 'level_5' | 'other';
  odometerKm: number;
  costVnd: number;
  description: string;
  performedBy?: string;
  serviceLevel?: string;
  partsDetails?: string;
  invoiceNumber?: string;
  garageName?: string;
}

export type InspectionStatus = 'pass' | 'defect' | 'na';

export interface InspectionCheckItem {
  id: string;
  category: 'ac' | 'brakes_tires_lights' | 'coolant_battery' | 'air_filter' | 'safety_other';
  name: string;
  status: InspectionStatus;
  notes?: string;
}

export interface DailyVehicleInspection {
  id: string;
  vehiclePlate: string;
  driverName?: string;
  date: string; // YYYY-MM-DD
  checkedAt: string;
  checkedBy: string;
  overallStatus: 'pass' | 'defect';
  defectsSummary?: string;
  items: InspectionCheckItem[];
}

