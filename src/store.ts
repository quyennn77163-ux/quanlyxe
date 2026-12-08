import { useState, useEffect, useRef } from 'react';
import { Customer, Trip, Helper, AuditLog, Settings, DistanceAuditLog, Vehicle, MaintenanceRecord, Driver, DailyVehicleInspection, ExternalCarrier } from './types';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { getLocalDateString } from './utils/date';

export const defaultDrivers: Driver[] = [
  { id: 'd1', name: 'Thắng', phone: '0908123456', defaultVehiclePlate: '61C-15342', status: 'active', notes: 'Nguyễn Đức Thắng • Phụ trách xe 61C-15342 (14T) & 61C-21086 (2.35T)' },
  { id: 'd2', name: 'Hưng', phone: '0908567890', defaultVehiclePlate: '61C-57975', status: 'active', notes: 'Trần Hưng • Phụ trách xe 61C-57975 (8T) & 61C-61354 (5.2T)' },
  { id: 'd3', name: 'Tình', phone: '0908456789', defaultVehiclePlate: '61C-61653', status: 'active', notes: 'Lê Xuân Tình • Phụ trách xe 61C-61653 (7.7T) & 61C-22807 (2.35T)' },
  { id: 'd4', name: 'Thuận', phone: '0908345678', defaultVehiclePlate: '61C-20678', status: 'active', notes: 'Đoàn Văn Thuận • Phụ trách xe 61C-20678 (6.8T) & 61C-20994 (4.65T)' },
  { id: 'd5', name: 'Sương', phone: '0908234567', defaultVehiclePlate: '61C-61422', status: 'active', notes: 'Phan Văn Sương • Phụ trách xe 61C-61422 (6.8T) & 61C-46101 (2.55T)' },
  { id: 'd7', name: 'Huỳnh Thanh Hoài', phone: '0908789012', defaultVehiclePlate: '51M-427.92', status: 'active', notes: 'Huỳnh Thanh Hoài • Tài xế Xe Đầu Kéo Container 51M-427.92' },
  { id: 'd8', name: 'Lê Huy Hùng', phone: '0908890123', defaultVehiclePlate: '51N-008.91', status: 'active', notes: 'Lê Huy Hùng • Tài xế Xe Đầu Kéo Container 51N-008.91' },
  { id: 'd6', name: 'Khách', phone: '', defaultVehiclePlate: 'Xe Ngoài', status: 'active', notes: 'Khách tự chở / Thuê xe ngoài' },
];

export const defaultVehicles: Vehicle[] = [
  // 1. Xe Tải: 61C-20678 (Hạn: 10/11/2026 - Còn 6 ngày, Thuận)
  { 
    id: 'v7', 
    plate: '61C-20678', 
    driverName: 'Thuận', 
    brand: 'Isuzu', 
    model: 'Isuzu FRR 6.8T', 
    tonnageTon: 6.8, 
    vehicleCategory: 'truck',
    initialOdometerKm: 0, 
    lastOilChangeKm: 0, 
    oilChangeIntervalKm: 7000, 
    registrationExpiryDate: '2026-11-10', 
    insuranceExpiryDate: '2026-11-25', 
    fuelRateLitersPer100Km: 14.5, 
    status: 'active', 
    notes: 'Tài xế Đoàn Văn Thuận • Xe 6.8T (Hạn xét xe: 10/11/2026 - CỰC GẤP)' 
  },

  // 2. Xe Tải: 61C-61422 (Hạn: 12/11/2026 - Còn 8 ngày, Sương)
  { 
    id: 'v10', 
    plate: '61C-61422', 
    driverName: 'Sương', 
    brand: 'Hino', 
    model: 'Hino 500 6.8T', 
    tonnageTon: 6.8, 
    vehicleCategory: 'truck',
    initialOdometerKm: 0, 
    lastOilChangeKm: 0, 
    oilChangeIntervalKm: 7000, 
    registrationExpiryDate: '2026-11-12', 
    insuranceExpiryDate: '2026-11-28', 
    fuelRateLitersPer100Km: 14.5, 
    status: 'active', 
    notes: 'Tài xế Phan Văn Sương • Xe 6.8T (Hạn xét xe: 12/11/2026 - CỰC GẤP)' 
  },

  // 3. Xe Tải: 61C-61354 (Hạn: 13/11/2026 - Còn 9 ngày, Hưng)
  { 
    id: 'v4', 
    plate: '61C-61354', 
    driverName: 'Hưng', 
    brand: 'Hino', 
    model: 'Hino 300 XZU 5.2T', 
    tonnageTon: 5.2, 
    vehicleCategory: 'truck',
    initialOdometerKm: 0, 
    lastOilChangeKm: 0, 
    oilChangeIntervalKm: 7000, 
    registrationExpiryDate: '2026-11-13', 
    insuranceExpiryDate: '2026-12-05', 
    fuelRateLitersPer100Km: 13.5, 
    status: 'active', 
    notes: 'Tài xế Trần Hưng • Xe 5.2T (Hạn xét xe: 13/11/2026 - CẬN HẠN)' 
  },

  // 4. Xe Tải: 61C-61653 (Hạn: 17/11/2026 - Còn 13 ngày, Tình)
  { 
    id: 'v5', 
    plate: '61C-61653', 
    driverName: 'Tình', 
    brand: 'Hyundai', 
    model: 'Hyundai HD120 7.7T', 
    tonnageTon: 7.7, 
    vehicleCategory: 'truck',
    initialOdometerKm: 0, 
    lastOilChangeKm: 0, 
    oilChangeIntervalKm: 7000, 
    registrationExpiryDate: '2026-11-17', 
    insuranceExpiryDate: '2026-12-20', 
    fuelRateLitersPer100Km: 15.0, 
    status: 'active', 
    notes: 'Tài xế Lê Xuân Tình • Xe 7.7T (Hạn xét xe: 17/11/2026)' 
  },

  // 5. Xe Tải: 61C-21086 (Hạn: 21/11/2026 - Còn 17 ngày, Thắng)
  { 
    id: 'v2', 
    plate: '61C-21086', 
    driverName: 'Thắng', 
    brand: 'Isuzu', 
    model: 'Isuzu QKR 2.35T', 
    tonnageTon: 2.35, 
    vehicleCategory: 'truck',
    initialOdometerKm: 0, 
    lastOilChangeKm: 0, 
    oilChangeIntervalKm: 7000, 
    registrationExpiryDate: '2026-11-21', 
    insuranceExpiryDate: '2026-12-10', 
    fuelRateLitersPer100Km: 11.0, 
    status: 'active', 
    notes: 'Tài xế Nguyễn Đức Thắng • Xe nhỏ 2.35T (Hạn xét xe: 21/11/2026)' 
  },

  // 6. Xe Tải: 61C-15342 (Hạn: 28/11/2026 - Còn 24 ngày, Thắng)
  { 
    id: 'v1', 
    plate: '61C-15342', 
    driverName: 'Thắng', 
    brand: 'Hyundai', 
    model: 'Hyundai HD260 14T (3 chân)', 
    tonnageTon: 14, 
    vehicleCategory: 'truck',
    initialOdometerKm: 0, 
    lastOilChangeKm: 0, 
    oilChangeIntervalKm: 7000, 
    registrationExpiryDate: '2026-11-28', 
    insuranceExpiryDate: '2026-12-15', 
    fuelRateLitersPer100Km: 22.0, 
    status: 'active', 
    notes: 'Tài xế Nguyễn Đức Thắng • Xe tải 14T sức chở lớn (Hạn xét xe: 28/11/2026)' 
  },

  // 7. Xe Tải: 61C-57975 (Hạn: 16/12/2026 - Còn 42 ngày, Hưng)
  { 
    id: 'v3', 
    plate: '61C-57975', 
    driverName: 'Hưng', 
    brand: 'Isuzu', 
    model: 'Isuzu FVR 8T', 
    tonnageTon: 8, 
    vehicleCategory: 'truck',
    initialOdometerKm: 0, 
    lastOilChangeKm: 0, 
    oilChangeIntervalKm: 7000, 
    registrationExpiryDate: '2026-12-16', 
    insuranceExpiryDate: '2027-01-15', 
    fuelRateLitersPer100Km: 15.5, 
    status: 'active', 
    notes: 'Tài xế Trần Hưng • Xe 8T (Hạn xét xe: 16/12/2026)' 
  },

  // 8. Xe Tải: 61C-22807 (Hạn: 09/01/2027, Tình)
  { 
    id: 'v6', 
    plate: '61C-22807', 
    driverName: 'Tình', 
    brand: 'Isuzu', 
    model: 'Isuzu QKR 2.35T', 
    tonnageTon: 2.35, 
    vehicleCategory: 'truck',
    initialOdometerKm: 0, 
    lastOilChangeKm: 0, 
    oilChangeIntervalKm: 7000, 
    registrationExpiryDate: '2027-01-09', 
    insuranceExpiryDate: '2027-02-15', 
    fuelRateLitersPer100Km: 11.0, 
    status: 'active', 
    notes: 'Tài xế Lê Xuân Tình • Xe 2.35T (Hạn xét xe: 09/01/2027)' 
  },

  // 9. Xe Tải: 61C-20994 (Hạn: 05/02/2027, Thuận)
  { 
    id: 'v8', 
    plate: '61C-20994', 
    driverName: 'Thuận', 
    brand: 'Thaco', 
    model: 'Thaco Ollin 4.65T', 
    tonnageTon: 4.65, 
    vehicleCategory: 'truck',
    initialOdometerKm: 0, 
    lastOilChangeKm: 0, 
    oilChangeIntervalKm: 7000, 
    registrationExpiryDate: '2027-02-05', 
    insuranceExpiryDate: '2027-03-01', 
    fuelRateLitersPer100Km: 13.0, 
    status: 'active', 
    notes: 'Tài xế Đoàn Văn Thuận • Xe 4.65T (Hạn xét xe: 05/02/2027)' 
  },

  // 10. Xe Tải: 61C-46101 (Hạn: 04/08/2027, Sương)
  { 
    id: 'v9', 
    plate: '61C-46101', 
    driverName: 'Sương', 
    brand: 'Isuzu', 
    model: 'Isuzu QKR 2.55T', 
    tonnageTon: 2.55, 
    vehicleCategory: 'truck',
    initialOdometerKm: 0, 
    lastOilChangeKm: 0, 
    oilChangeIntervalKm: 7000, 
    registrationExpiryDate: '2027-08-04', 
    insuranceExpiryDate: '2027-08-20', 
    fuelRateLitersPer100Km: 11.5, 
    status: 'active', 
    notes: 'Tài xế Phan Văn Sương • Xe nhỏ 2.55T (Hạn xét xe: 04/08/2027)' 
  },

  // 11. Xe Đầu Kéo (Container): 51M-427.92 (Tài xế: Huỳnh Thanh Hoài)
  {
    id: 'v-cont-1',
    plate: '51M-427.92',
    driverName: 'Huỳnh Thanh Hoài',
    brand: 'Khác',
    model: 'Đầu Kéo Container 51M-427.92',
    tonnageTon: 32,
    vehicleCategory: 'container',
    initialOdometerKm: 0,
    lastOilChangeKm: 0,
    oilChangeIntervalKm: 7000,
    registrationExpiryDate: '',
    fuelRateLitersPer100Km: 34.0,
    status: 'active',
    notes: 'Tài xế Huỳnh Thanh Hoài • Xe Đầu Kéo Container'
  },

  // 12. Xe Đầu Kéo (Container): 51N-008.91 (Tài xế: Lê Huy Hùng)
  {
    id: 'v-cont-2',
    plate: '51N-008.91',
    driverName: 'Lê Huy Hùng',
    brand: 'Khác',
    model: 'Đầu Kéo Container 51N-008.91',
    tonnageTon: 32,
    vehicleCategory: 'container',
    initialOdometerKm: 0,
    lastOilChangeKm: 0,
    oilChangeIntervalKm: 7000,
    registrationExpiryDate: '',
    fuelRateLitersPer100Km: 34.0,
    status: 'active',
    notes: 'Tài xế Lê Huy Hùng • Xe Đầu Kéo Container'
  },

  // 13. Xe Du Lịch: 61A-54333 (Hạn: 05/05/2027)
  {
    id: 'v-tour-1',
    plate: '61A-54333',
    driverName: '',
    brand: 'Khác',
    model: 'Xe Du Lịch 61A-54333',
    tonnageTon: 2.0,
    vehicleCategory: 'passenger',
    initialOdometerKm: 0,
    lastOilChangeKm: 0,
    oilChangeIntervalKm: 7000,
    registrationExpiryDate: '2027-05-05',
    fuelRateLitersPer100Km: 8.5,
    status: 'active',
    notes: 'Xe Du Lịch (Hạn đăng kiểm: 05/05/2027)'
  },

  // 14. Xe Du Lịch: 51B-14332 (Hạn: 15/04/2027)
  {
    id: 'v-tour-2',
    plate: '51B-14332',
    driverName: '',
    brand: 'Khác',
    model: 'Xe Du Lịch 51B-14332',
    tonnageTon: 3.5,
    vehicleCategory: 'passenger',
    initialOdometerKm: 0,
    lastOilChangeKm: 0,
    oilChangeIntervalKm: 7000,
    registrationExpiryDate: '2027-04-15',
    fuelRateLitersPer100Km: 10.0,
    status: 'active',
    notes: 'Xe Du Lịch (Hạn đăng kiểm: 15/04/2027)'
  },

  // 15. Xe Du Lịch: 51F-73442 (Hạn: 25/02/2027)
  {
    id: 'v-tour-3',
    plate: '51F-73442',
    driverName: '',
    brand: 'Khác',
    model: 'Xe Du Lịch 51F-73442',
    tonnageTon: 2.0,
    vehicleCategory: 'passenger',
    initialOdometerKm: 0,
    lastOilChangeKm: 0,
    oilChangeIntervalKm: 7000,
    registrationExpiryDate: '2027-02-25',
    fuelRateLitersPer100Km: 8.5,
    status: 'active',
    notes: 'Xe Du Lịch (Hạn đăng kiểm: 25/02/2027)'
  },

  // 16. Xe Du Lịch: 61B-03700 (Hạn: 14/07/2027)
  {
    id: 'v-tour-4',
    plate: '61B-03700',
    driverName: '',
    brand: 'Khác',
    model: 'Xe Du Lịch 61B-03700',
    tonnageTon: 3.5,
    vehicleCategory: 'passenger',
    initialOdometerKm: 0,
    lastOilChangeKm: 0,
    oilChangeIntervalKm: 7000,
    registrationExpiryDate: '2027-07-14',
    fuelRateLitersPer100Km: 10.0,
    status: 'active',
    notes: 'Xe Du Lịch (Hạn đăng kiểm: 14/07/2027)'
  },

  // 17. Xe Du Lịch: 61K-37395 (Hạn: 11/08/2027)
  {
    id: 'v-tour-5',
    plate: '61K-37395',
    driverName: '',
    brand: 'Khác',
    model: 'Xe Du Lịch 61K-37395',
    tonnageTon: 2.0,
    vehicleCategory: 'passenger',
    initialOdometerKm: 0,
    lastOilChangeKm: 0,
    oilChangeIntervalKm: 7000,
    registrationExpiryDate: '2027-08-11',
    fuelRateLitersPer100Km: 8.5,
    status: 'active',
    notes: 'Xe Du Lịch (Hạn đăng kiểm: 11/08/2027)'
  },

  // 18. Xe Du Lịch: 61A-41233 (Hạn: 14/04/2027)
  {
    id: 'v-tour-6',
    plate: '61A-41233',
    driverName: '',
    brand: 'Khác',
    model: 'Xe Du Lịch 61A-41233',
    tonnageTon: 2.0,
    vehicleCategory: 'passenger',
    initialOdometerKm: 0,
    lastOilChangeKm: 0,
    oilChangeIntervalKm: 7000,
    registrationExpiryDate: '2027-04-14',
    fuelRateLitersPer100Km: 8.5,
    status: 'active',
    notes: 'Xe Du Lịch (Hạn đăng kiểm: 14/04/2027)'
  },

  // 19. Xe Du Lịch: 61A-85285 (Hạn: 20/05/2027)
  {
    id: 'v-tour-7',
    plate: '61A-85285',
    driverName: '',
    brand: 'Khác',
    model: 'Xe Du Lịch 61A-85285',
    tonnageTon: 2.0,
    vehicleCategory: 'passenger',
    initialOdometerKm: 0,
    lastOilChangeKm: 0,
    oilChangeIntervalKm: 7000,
    registrationExpiryDate: '2027-05-20',
    fuelRateLitersPer100Km: 8.5,
    status: 'active',
    notes: 'Xe Du Lịch (Hạn đăng kiểm: 20/05/2027)'
  }
];

export const defaultMaintenanceRecords: MaintenanceRecord[] = [];

const defaultHelpers: Helper[] = Array.from({ length: 12 }).map((_, i) => ({
  id: `helper-${i + 1}`,
  name: `Lơ xe ${i + 1}`,
  isBackup: i >= 10
}));

const cleanUndefined = (obj: any): any => {
  if (Array.isArray(obj)) {
    return obj.map(cleanUndefined);
  } else if (obj !== null && typeof obj === 'object') {
    const newObj: any = {};
    for (const key in obj) {
      if (obj[key] !== undefined) {
        newObj[key] = cleanUndefined(obj[key]);
      }
    }
    return newObj;
  }
  return obj;
};

// Queue and Debounce manager to prevent Firestore write exhaustion and rapid loops
class DebouncedFirestoreWriter {
  private pending: Map<string, any> = new Map();
  private timers: Map<string, any> = new Map();
  private inFlight: Map<string, boolean> = new Map();

  schedule(docKey: string, data: any, delayMs: number = 350) {
    this.pending.set(docKey, cleanUndefined(data));

    if (this.timers.has(docKey)) {
      clearTimeout(this.timers.get(docKey));
    }

    const timer = setTimeout(() => {
      this.timers.delete(docKey);
      this.flush(docKey);
    }, delayMs);

    this.timers.set(docKey, timer);
  }

  async flush(docKey: string) {
    if (this.inFlight.get(docKey)) {
      return;
    }

    if (!this.pending.has(docKey)) return;

    const dataToWrite = this.pending.get(docKey);
    this.pending.delete(docKey);
    this.inFlight.set(docKey, true);

    try {
      await setDoc(doc(db, 'appData', docKey), { data: dataToWrite, initialized: true });
    } catch (err: any) {
      console.warn(`Firestore save handled for ${docKey}:`, err?.message || err);
      // Re-queue with exponential delay if write stream exhausted
      if (!this.pending.has(docKey)) {
        this.pending.set(docKey, dataToWrite);
        setTimeout(() => this.flush(docKey), 2000);
      }
    } finally {
      this.inFlight.set(docKey, false);
      if (this.pending.has(docKey)) {
        this.flush(docKey);
      }
    }
  }
}

const firestoreWriter = new DebouncedFirestoreWriter();

export function useAppStore() {
  const [customers, setCustomersState] = useState<Customer[]>([]);
  const [trips, setTripsState] = useState<Trip[]>([]);
  const [archivedTrips, setArchivedTripsState] = useState<Trip[]>([]);
  const [helpers, setHelpersState] = useState<Helper[]>(defaultHelpers);
  const [drivers, setDriversState] = useState<Driver[]>(defaultDrivers);
  const [auditLogs, setAuditLogsState] = useState<AuditLog[]>([]);
  const [distanceAuditLogs, setDistanceAuditLogsState] = useState<DistanceAuditLog[]>([]);
  const [vehicles, setVehiclesState] = useState<Vehicle[]>(defaultVehicles);
  const [maintenanceRecords, setMaintenanceRecordsState] = useState<MaintenanceRecord[]>([]);
  const [inspections, setInspectionsState] = useState<DailyVehicleInspection[]>(() => {
    try {
      const stored = localStorage.getItem('fleet_daily_inspections');
      if (stored) return JSON.parse(stored);
    } catch {}
    return [];
  });
  const [externalCarriers, setExternalCarriersState] = useState<ExternalCarrier[]>(() => {
    try {
      const stored = localStorage.getItem('fleet_external_carriers');
      if (stored) return JSON.parse(stored);
    } catch {}
    return [];
  });
  const [settings, setSettingsState] = useState<Settings>(() => {
    try {
      const stored = localStorage.getItem('app_settings');
      if (stored) return JSON.parse(stored);
    } catch {}
    return { kmWarningThreshold: 300, dieselPriceVnd: 21500, defaultFuelRateL100Km: 14.5, oilChangeIntervalKm: 7000, registrationWarningDays: 30 };
  });
  const [loading, setLoading] = useState(true);
  const [migrated, setMigrated] = useState(false);
  const hasArchivedRef = useRef(false);

  useEffect(() => {
    let loadedCount = 0;
    const checkLoaded = () => {
      loadedCount++;
      if (loadedCount >= 12) setLoading(false);
    };

    const unsubC = onSnapshot(doc(db, 'appData', 'customers'), (docSnap) => {
      if (docSnap.exists()) {
        setCustomersState(docSnap.data().data || []);
      }
      checkLoaded();
    }, (err) => {
      console.warn("Firestore customers snapshot error:", err.message);
      checkLoaded();
    });
    
    const unsubT = onSnapshot(doc(db, 'appData', 'trips'), (docSnap) => {
      if (docSnap.exists()) {
        setTripsState(docSnap.data().data || []);
      }
      checkLoaded();
    }, (err) => {
      console.warn("Firestore trips snapshot error:", err.message);
      checkLoaded();
    });

    const unsubAT = onSnapshot(doc(db, 'appData', 'archivedTrips'), (docSnap) => {
      if (docSnap.exists()) {
        setArchivedTripsState(docSnap.data().data || []);
      }
      checkLoaded();
    }, (err) => {
      console.warn("Firestore archivedTrips snapshot error:", err.message);
      checkLoaded();
    });

    const unsubH = onSnapshot(doc(db, 'appData', 'helpers'), (docSnap) => {
      if (docSnap.exists()) {
        const parsed = docSnap.data().data || [];
        if (parsed.length >= 12) {
          setHelpersState(parsed);
        } else if (parsed.length > 0) {
          const newHelpers = [...parsed];
          for (let i = parsed.length; i < 12; i++) {
            newHelpers.push({ id: `helper-${i + 1}`, name: `Lơ xe ${i + 1}`, isBackup: i >= 10 });
          }
          setHelpersState(newHelpers);
        } else {
          setHelpersState(defaultHelpers);
        }
      } else {
        setHelpersState(defaultHelpers);
      }
      checkLoaded();
    }, (err) => {
      console.warn("Firestore helpers snapshot error:", err.message);
      checkLoaded();
    });

    const unsubSettings = onSnapshot(doc(db, 'appData', 'settings'), (docSnap) => {
      if (docSnap.exists()) {
        const cloudData = docSnap.data().data || { kmWarningThreshold: 300 };
        setSettingsState(cloudData);
        try {
          localStorage.setItem('app_settings', JSON.stringify(cloudData));
        } catch {}
      }
      checkLoaded();
    }, (err) => {
      console.warn("Firestore settings snapshot error:", err.message);
      checkLoaded();
    });

    const unsubAL = onSnapshot(doc(db, 'appData', 'auditLogs'), (docSnap) => {
      if (docSnap.exists()) {
        setAuditLogsState(docSnap.data().data || []);
      }
      checkLoaded();
    }, (err) => {
      console.warn("Firestore auditLogs snapshot error:", err.message);
      checkLoaded();
    });

    const unsubDAL = onSnapshot(doc(db, 'appData', 'distanceAuditLogs'), (docSnap) => {
      if (docSnap.exists()) {
        setDistanceAuditLogsState(docSnap.data().data || []);
      }
      checkLoaded();
    }, (err) => {
      console.warn("Firestore distanceAuditLogs snapshot error:", err.message);
      checkLoaded();
    });

    const FAKE_MOCK_PLATES = new Set(['51C-98765', '61H-12345', '61A-78912', '61B-34567']);

    const unsubVehicles = onSnapshot(doc(db, 'appData', 'vehicles'), (docSnap) => {
      if (docSnap.exists()) {
        const snapData = docSnap.data();
        if (snapData && Array.isArray(snapData.data) && snapData.data.length > 0) {
          const hasOldMock = snapData.data.some((v: Vehicle) => 
            v.plate.includes('60C-284') || 
            v.plate.includes('51D-491') ||
            FAKE_MOCK_PLATES.has(v.plate)
          );
          
          // Filter out any mock vehicles
          const cleaned = snapData.data.filter((v: Vehicle) => 
            !FAKE_MOCK_PLATES.has(v.plate) &&
            !v.plate.includes('60C-284') &&
            !v.plate.includes('51D-491')
          ).map((v: Vehicle) => {
            const matchDefault = defaultVehicles.find(dv => dv.plate === v.plate);
            return {
              ...v,
              vehicleCategory: v.vehicleCategory || matchDefault?.vehicleCategory || (v.tonnageTon >= 30 ? 'container' : 'truck'),
              oilChangeIntervalKm: (v.oilChangeIntervalKm === 5000 || !v.oilChangeIntervalKm) ? 7000 : v.oilChangeIntervalKm
            };
          });

          // Ensure all 19 default vehicles are present
          const existingPlates = new Set(cleaned.map((v: Vehicle) => v.plate));
          const missingDefaults = defaultVehicles.filter(dv => !existingPlates.has(dv.plate));
          const merged = [...cleaned, ...missingDefaults];

          setVehiclesState(merged);
          if (hasOldMock || missingDefaults.length > 0) {
            firestoreWriter.schedule('vehicles', merged, 200);
          }
        } else {
          setVehiclesState(defaultVehicles);
          firestoreWriter.schedule('vehicles', defaultVehicles, 200);
        }
      } else {
        setVehiclesState(defaultVehicles);
        firestoreWriter.schedule('vehicles', defaultVehicles, 200);
      }
      checkLoaded();
    }, (err) => {
      console.warn("Firestore vehicles snapshot error:", err.message);
      checkLoaded();
    });

    const unsubMaint = onSnapshot(doc(db, 'appData', 'maintenanceRecords'), (docSnap) => {
      if (docSnap.exists() && Array.isArray(docSnap.data().data) && docSnap.data().data.length > 0) {
        const rawMaint = docSnap.data().data;
        const hasFakeMaint = rawMaint.some((r: MaintenanceRecord) => FAKE_MOCK_PLATES.has(r.vehiclePlate));
        if (hasFakeMaint) {
          const cleanedMaint = rawMaint.filter((r: MaintenanceRecord) => !FAKE_MOCK_PLATES.has(r.vehiclePlate));
          setMaintenanceRecordsState(cleanedMaint);
          firestoreWriter.schedule('maintenanceRecords', cleanedMaint, 200);
        } else {
          setMaintenanceRecordsState(rawMaint);
        }
      } else {
        setMaintenanceRecordsState(defaultMaintenanceRecords);
        firestoreWriter.schedule('maintenanceRecords', defaultMaintenanceRecords, 200);
      }
      checkLoaded();
    }, (err) => {
      console.warn("Firestore maintenanceRecords snapshot error:", err.message);
      setMaintenanceRecordsState(defaultMaintenanceRecords);
      checkLoaded();
    });

    const unsubDrivers = onSnapshot(doc(db, 'appData', 'drivers'), (docSnap) => {
      if (docSnap.exists()) {
        const snapData = docSnap.data();
        if (snapData && Array.isArray(snapData.data) && snapData.data.length > 0) {
          const hasOldDrivers = snapData.data.some((d: Driver) => d.name === 'Tường' || d.name === 'Thu');
          const existingNames = new Set(snapData.data.map((d: Driver) => d.name));
          const missingDrivers = defaultDrivers.filter(dd => !existingNames.has(dd.name));

          if (hasOldDrivers) {
            setDriversState(defaultDrivers);
            firestoreWriter.schedule('drivers', defaultDrivers, 200);
          } else if (missingDrivers.length > 0) {
            const mergedDrivers = [...snapData.data, ...missingDrivers];
            setDriversState(mergedDrivers);
            firestoreWriter.schedule('drivers', mergedDrivers, 200);
          } else {
            setDriversState(snapData.data);
          }
        } else {
          setDriversState(defaultDrivers);
          firestoreWriter.schedule('drivers', defaultDrivers, 200);
        }
      } else {
        setDriversState(defaultDrivers);
        firestoreWriter.schedule('drivers', defaultDrivers, 200);
      }
      checkLoaded();
    }, (err) => {
      console.warn("Firestore drivers snapshot error:", err.message);
      checkLoaded();
    });

    const unsubInspections = onSnapshot(doc(db, 'appData', 'dailyInspections'), (docSnap) => {
      if (docSnap.exists()) {
        const snapData = docSnap.data();
        if (snapData && Array.isArray(snapData.data)) {
          setInspectionsState(snapData.data);
          try {
            localStorage.setItem('fleet_daily_inspections', JSON.stringify(snapData.data));
          } catch {}
        } else if (snapData && snapData.initialized) {
          setInspectionsState([]);
        }
      }
      checkLoaded();
    }, (err) => {
      console.warn("Firestore dailyInspections snapshot error:", err.message);
      checkLoaded();
    });

    const unsubExtCarriers = onSnapshot(doc(db, 'appData', 'externalCarriers'), (docSnap) => {
      if (docSnap.exists()) {
        const snapData = docSnap.data();
        if (snapData && Array.isArray(snapData.data)) {
          setExternalCarriersState(snapData.data);
          try {
            localStorage.setItem('fleet_external_carriers', JSON.stringify(snapData.data));
          } catch {}
        } else if (snapData && snapData.initialized) {
          setExternalCarriersState([]);
        }
      }
      checkLoaded();
    }, (err) => {
      console.warn("Firestore externalCarriers snapshot error:", err.message);
      checkLoaded();
    });

    return () => {
      unsubSettings();
      unsubAL();
      unsubDAL();
      unsubVehicles();
      unsubDrivers();
      unsubMaint();
      unsubInspections();
      unsubExtCarriers();
      unsubC();
      unsubT(); 
      unsubAT();
      unsubH();
    };
  }, []);

  // Auto archive trips older than 3 months (run once safely when data is ready)
  useEffect(() => {
    if (!loading && trips.length > 0 && !hasArchivedRef.current) {
      hasArchivedRef.current = true;
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
      const cutoffDate = getLocalDateString(threeMonthsAgo);

      const oldTrips = trips.filter(t => t.date < cutoffDate);
      if (oldTrips.length > 0) {
        const newActive = trips.filter(t => t.date >= cutoffDate);
        setArchivedTrips(prev => {
          const combined = [...prev, ...oldTrips];
          const unique = Array.from(new Map(combined.map(item => [item.id, item])).values());
          return unique;
        });
        setTrips(newActive);
      }
    }
  }, [loading, trips.length]);

  // Sync local storage on first load if cloud is empty
  useEffect(() => {
    if (!loading && !migrated) {
      const migrate = () => {
        if (customers.length === 0) {
          const savedC = localStorage.getItem('fleet_customers');
          if (savedC) {
            try {
              const parsed = JSON.parse(savedC);
              if (parsed.length > 0) setCustomers(parsed);
            } catch {}
          }
        }
        
        if (trips.length === 0) {
          const savedT = localStorage.getItem('fleet_trips');
          if (savedT) {
            try {
              const parsed = JSON.parse(savedT);
              if (parsed.length > 0) setTrips(parsed);
            } catch {}
          }
        }
        
        setMigrated(true);
      };
      
      migrate();
    }
  }, [loading, customers.length, trips.length, migrated]);

  const setCustomers = (updater: React.SetStateAction<Customer[]>) => {
    setCustomersState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      queueMicrotask(() => {
        firestoreWriter.schedule('customers', next, 400);
      });
      return next;
    });
  };

  const setTrips = (updater: React.SetStateAction<Trip[]>) => {
    setTripsState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      queueMicrotask(() => {
        firestoreWriter.schedule('trips', next, 400);
      });
      return next;
    });
  };

  const setArchivedTrips = (updater: React.SetStateAction<Trip[]>) => {
    setArchivedTripsState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      queueMicrotask(() => {
        firestoreWriter.schedule('archivedTrips', next, 400);
      });
      return next;
    });
  };

  const setHelpers = (updater: React.SetStateAction<Helper[]>) => {
    setHelpersState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      queueMicrotask(() => {
        firestoreWriter.schedule('helpers', next, 400);
      });
      return next;
    });
  };

  const setSettings = (updater: React.SetStateAction<Settings>) => {
    setSettingsState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      try {
        localStorage.setItem('app_settings', JSON.stringify(next));
      } catch {}
      queueMicrotask(() => {
        firestoreWriter.schedule('settings', next, 400);
      });
      return next;
    });
  };

  const setAuditLogs = (updater: React.SetStateAction<AuditLog[]>) => {
    setAuditLogsState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      queueMicrotask(() => {
        firestoreWriter.schedule('auditLogs', next, 500);
      });
      return next;
    });
  };

  const setDistanceAuditLogs = (updater: React.SetStateAction<DistanceAuditLog[]>) => {
    setDistanceAuditLogsState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      queueMicrotask(() => {
        firestoreWriter.schedule('distanceAuditLogs', next, 400);
      });
      return next;
    });
  };

  const recordDistanceChange = (entry: {
    customerId: string;
    customerName: string;
    customerCode?: string;
    address: string;
    oldDistanceKm: number;
    newDistanceKm: number;
    deltaKm?: number;
    changedBy: string;
    systemCoords?: { lat: number; lng: number };
    googleCoords?: { lat: number; lng: number };
    discrepancyAnalysis?: string;
    note?: string;
  }) => {
    if (entry.oldDistanceKm === entry.newDistanceKm) return;
    const diff = typeof entry.deltaKm === 'number' 
      ? entry.deltaKm 
      : Number((entry.newDistanceKm - entry.oldDistanceKm).toFixed(1));

    const newLog: DistanceAuditLog = {
      id: `dal-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      customerId: entry.customerId,
      customerName: entry.customerName,
      customerCode: entry.customerCode || '',
      address: entry.address,
      oldDistanceKm: entry.oldDistanceKm,
      newDistanceKm: entry.newDistanceKm,
      deltaKm: diff,
      changedBy: entry.changedBy || 'Người dùng (Sửa tay)',
      systemCoords: entry.systemCoords,
      googleCoords: entry.googleCoords,
      discrepancyAnalysis: entry.discrepancyAnalysis,
      note: entry.note
    };

    setDistanceAuditLogs(prev => [newLog, ...prev.slice(0, 499)]);
  };

  const setDrivers = (updater: React.SetStateAction<Driver[]>) => {
    setDriversState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      queueMicrotask(() => {
        firestoreWriter.schedule('drivers', next, 400);
      });
      return next;
    });
  };

  const setVehicles = (updater: React.SetStateAction<Vehicle[]>) => {
    setVehiclesState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      queueMicrotask(() => {
        firestoreWriter.schedule('vehicles', next, 400);
      });
      return next;
    });
  };

  const setMaintenanceRecords = (updater: React.SetStateAction<MaintenanceRecord[]>) => {
    setMaintenanceRecordsState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      queueMicrotask(() => {
        firestoreWriter.schedule('maintenanceRecords', next, 400);
      });
      return next;
    });
  };

  const setInspections = (updater: React.SetStateAction<DailyVehicleInspection[]>) => {
    setInspectionsState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      try {
        localStorage.setItem('fleet_daily_inspections', JSON.stringify(next));
      } catch {}
      queueMicrotask(() => {
        firestoreWriter.schedule('dailyInspections', next, 400);
      });
      return next;
    });
  };

  const setExternalCarriers = (updater: React.SetStateAction<ExternalCarrier[]>) => {
    setExternalCarriersState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      try {
        localStorage.setItem('fleet_external_carriers', JSON.stringify(next));
      } catch {}
      queueMicrotask(() => {
        firestoreWriter.schedule('externalCarriers', next, 400);
      });
      return next;
    });
  };

  return {
    customers, setCustomers,
    trips, setTrips, archivedTrips, setArchivedTrips,
    auditLogs, setAuditLogs,
    distanceAuditLogs, setDistanceAuditLogs, recordDistanceChange,
    settings, setSettings,
    helpers, setHelpers,
    drivers, setDrivers,
    vehicles, setVehicles,
    maintenanceRecords, setMaintenanceRecords,
    inspections, setInspections,
    externalCarriers, setExternalCarriers,
    loading
  };
}
