import React, { useState, useRef, useEffect } from 'react';
import { Customer, DistanceAuditLog, Driver } from '../types';
import { MapPin, Plus, Trash2, Upload, FileSpreadsheet, Loader2, Search, Eye, EyeOff, ArrowUpDown, Filter, History as HistoryIcon, Merge, RefreshCw, Map as MapIcon, X, Key, Navigation, CheckCircle2, AlertCircle, Compass, ChevronDown, Sparkles, Download, Truck, ShieldAlert, Users, SlidersHorizontal } from 'lucide-react';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import DistanceAuditModal from '../components/DistanceAuditModal';
import CoordinateInspectorModal from '../components/CoordinateInspectorModal';
import CustomerDispatchRuleModal from '../components/CustomerDispatchRuleModal';
import { syncGoogleDistanceMatrix } from '../utils/distance';
import { ConfirmDialog } from '../components/ConfirmDialog';

const WAREHOUSE_PRESETS = [
  { id: 'kho_a', label: 'Kho A (Sóng Thần 1, Dĩ An)', address: 'Đường số 3, KCN Sóng Thần 1, Dĩ An, Bình Dương', lat: 10.8677, lng: 106.7566 },
  { id: 'kho_b', label: 'Kho B (Linh Xuân, TP. Thủ Đức)', address: 'Quốc lộ 1K, Linh Xuân, TP. Thủ Đức, TP. Hồ Chí Minh', lat: 10.8752, lng: 106.7725 },
  { id: 'kho_c', label: 'Kho C (Bình Thung, Dĩ An)', address: 'Bình Thung, Bình An, Dĩ An, Bình Dương', lat: 10.9025, lng: 106.7820 },
  { id: 'custom', label: 'Kho Cổng Cảng VPPX+53V', address: 'VPPX+53V, Đường số 3, Dĩ An, Hồ Chí Minh, Việt Nam', lat: 10.8677, lng: 106.7566 },
];

interface Props {
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  distanceAuditLogs?: DistanceAuditLog[];
  setDistanceAuditLogs?: React.Dispatch<React.SetStateAction<DistanceAuditLog[]>>;
  recordDistanceChange?: (entry: any) => void;
  drivers?: Driver[];
}

export default function Customers({ 
  customers, 
  setCustomers,
  distanceAuditLogs = [],
  setDistanceAuditLogs,
  recordDistanceChange,
  drivers = []
}: Props) {
  const [ruleModalCustomer, setRuleModalCustomer] = useState<Customer | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [showAddress, setShowAddress] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDistance, setEditDistance] = useState<string>('');
  const [showDistanceAuditModal, setShowDistanceAuditModal] = useState(false);
  const [inspectCustomer, setInspectCustomer] = useState<Customer | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortDistance, setSortDistance] = useState<'none' | 'asc' | 'desc'>('none');
  const [filterDistance, setFilterDistance] = useState('');
  const [isMeasuringNew, setIsMeasuringNew] = useState(false);
  const [newCustomer, setNewCustomer] = useState<{
    code: string;
    name: string;
    address: string;
    distanceKm: string;
    lat?: number;
    lng?: number;
  }>({ code: '', name: '', address: '', distanceKm: '' });
  const [csvInput, setCsvInput] = useState('');
  const [showCsvImport, setShowCsvImport] = useState(false);
  const [baseAddress, setBaseAddress] = useState(() => localStorage.getItem('default_base_address') || 'VPPX+53V, Đường số 3, Dĩ An, Hồ Chí Minh, Việt Nam');
  const [baseCoords, setBaseCoords] = useState<{ lat: number; lng: number } | null>(() => {
    try {
      const stored = localStorage.getItem('default_base_coords');
      return stored ? JSON.parse(stored) : { lat: 10.8677, lng: 106.7566 };
    } catch {
      return { lat: 10.8677, lng: 106.7566 };
    }
  });
  const [mapsApiKey, setMapsApiKey] = useState(() => localStorage.getItem('google_maps_api_key') || 'AIzaSyAI9kPkskayYti5ttrZL_UfBlL3OkMEbvs');
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
  const [tempKey, setTempKey] = useState('');
  const [isTestingKey, setIsTestingKey] = useState(false);
  const [keyTestStatus, setKeyTestStatus] = useState<{ success: boolean; msg: string } | null>(null);
  const [calculatingRowId, setCalculatingRowId] = useState<string | null>(null);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [isProcessingExcel, setIsProcessingExcel] = useState(false);
  const [hasBackup, setHasBackup] = useState(() => !!localStorage.getItem('customers_backup'));
  const [deleteConfirm, setDeleteConfirm] = useState<{isOpen: boolean, type: 'single' | 'all', id?: string, step: 1 | 2, password: string, error?: string}>({isOpen: false, type: 'single', step: 1, password: ''});
  const [restoreConfirm, setRestoreConfirm] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{processed: number, total: number} | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState<{processed: number, total: number} | null>(null);
  const [dedupModalOpen, setDedupModalOpen] = useState(false);
  const [mergedCustomers, setMergedCustomers] = useState<Customer[]>([]);
  const [duplicatesCount, setDuplicatesCount] = useState(0);
  const [mapModalOpen, setMapModalOpen] = useState<{isOpen: boolean, customer: Customer | null}>({isOpen: false, customer: null});
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportScope, setExportScope] = useState<'displayed' | 'all'>('displayed');
  const [pendingLargeExcel, setPendingLargeExcel] = useState<{
    totalCount: number;
    finalCustomers: any[];
    customersToFetch: any[];
  } | null>(null);

  // Clean up any previously seeded mock/dummy data
  useEffect(() => {
    if (customers.length > 0) {
      const mockNotes = [
        'Cổng kho hẹp, chỉ cho phép xe dưới 5 tấn. Bảo vệ yêu cầu kiểm tra danh tính tài xế.',
        'Khách hàng có xe nâng tự xuống hàng, không cần bố trí lơ xe.'
      ];
      const hasMockData = customers.some(c => c.deliveryNotes && mockNotes.includes(c.deliveryNotes));
      if (hasMockData) {
        setCustomers(prev => prev.map(c => {
          if (c.deliveryNotes && mockNotes.includes(c.deliveryNotes)) {
            const clean = { ...c };
            delete clean.deliveryNotes;
            delete clean.allowedDriverNames;
            delete clean.bannedDriverNames;
            delete clean.maxTonnageTon;
            delete clean.defaultHelperCount;
            return clean;
          }
          return c;
        }));
      }
    }
  }, [customers]);

  // Export customer list to Excel (.xlsx)
  const handleExportExcel = (scope: 'all' | 'displayed' = exportScope) => {
    const targetList = scope === 'all' ? customers : displayedCustomers;
    if (!targetList || targetList.length === 0) {
      toast.error('Không có dữ liệu khách hàng nào để xuất file Excel!');
      return;
    }

    try {
      toast.loading('Đang chuẩn bị file Excel...', { id: 'export-excel' });

      const excelRows = targetList.map((c, index) => {
        const distVal = typeof c.distanceKm === 'number'
          ? Number(c.distanceKm.toFixed(1))
          : parseFloat(c.distanceKm as any) || 0;

        let providerLabel = 'Chưa xác định';
        if (c.coordsSource === 'user_custom') {
          providerLabel = 'Ghim tay trên bản đồ';
        } else if (c.coordsSource === 'google_places') {
          providerLabel = 'Google Places API';
        } else if (c.googleLat && c.googleLng) {
          providerLabel = 'Google Maps Routes API';
        } else if (c.lat && c.lng) {
          providerLabel = 'Tọa độ GPS hệ thống';
        } else {
          providerLabel = 'Định vị mặc định';
        }

        return {
          'STT': index + 1,
          'Mã Khách Hàng': c.code || `KH-${index + 1}`,
          'Tên Khách Hàng': c.name || '',
          'Địa Chỉ Giao Nhận': c.address || '',
          'Kho Xuất Phát Tham Chiếu': baseAddress || '',
          'Khoảng Cách (KM)': distVal,
          'Vĩ Độ (Lat)': c.lat ?? c.googleLat ?? '',
          'Kinh Độ (Lng)': c.lng ?? c.googleLng ?? '',
          'Nguồn Định Vị': providerLabel,
          'Địa Chỉ Chuẩn Hóa': c.geocodedAddress || ''
        };
      });

      const worksheet = XLSX.utils.json_to_sheet(excelRows);

      // Auto-fit column widths with padding
      const colKeys = Object.keys(excelRows[0] || {});
      const colWidths = colKeys.map(key => {
        let maxLen = key.length;
        for (const row of excelRows) {
          const str = String((row as any)[key] ?? '');
          if (str.length > maxLen) {
            maxLen = str.length;
          }
        }
        return { wch: Math.min(Math.max(maxLen + 4, 12), 65) };
      });
      worksheet['!cols'] = colWidths;

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Khách Hàng');

      const todayStr = new Date().toISOString().slice(0, 10);
      const suffix = scope === 'all' ? 'ToanBo' : (searchTerm || filterDistance ? 'DaLoc' : 'DanhSach');
      const fileName = `Danh_Sach_Khach_Hang_${suffix}_${todayStr}.xlsx`;

      XLSX.writeFile(workbook, fileName);
      toast.success(`Đã xuất thành công ${targetList.length} khách hàng ra file "${fileName}"!`, { id: 'export-excel' });
      setExportModalOpen(false);
    } catch (err: any) {
      console.error('Lỗi khi xuất file Excel:', err);
      toast.error('Có lỗi xảy ra khi tạo file Excel: ' + (err?.message || ''), { id: 'export-excel' });
    }
  };

  const handleSetBaseAddress = (addr: string, coords?: { lat: number; lng: number }) => {
    setBaseAddress(addr);
    localStorage.setItem('default_base_address', addr);
    if (coords && coords.lat && coords.lng) {
      setBaseCoords(coords);
      localStorage.setItem('default_base_coords', JSON.stringify(coords));
    } else {
      const match = WAREHOUSE_PRESETS.find(w => w.address.toLowerCase() === addr.toLowerCase());
      if (match && match.lat && match.lng) {
        setBaseCoords({ lat: match.lat, lng: match.lng });
        localStorage.setItem('default_base_coords', JSON.stringify({ lat: match.lat, lng: match.lng }));
      }
    }
  };

  const handleTestMapsKey = async (keyToTest: string) => {
    setIsTestingKey(true);
    setKeyTestStatus(null);
    try {
      const res = await fetch('/api/maps/test-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: keyToTest.trim() })
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        setKeyTestStatus({
          success: true,
          msg: `Kết nối Google Maps Routes API thành công! (Mẫu đo: ${data.sampleDistanceKm || 24} km)`
        });
        toast.success('Khóa Google Maps hợp lệ!');
      } else {
        setKeyTestStatus({
          success: false,
          msg: data.error || 'Khóa không hợp lệ. Vui lòng kiểm tra lại quyền truy cập Routes API trên Google Cloud.'
        });
        toast.error('Khóa Google Maps chưa hợp lệ');
      }
    } catch (e: any) {
      setKeyTestStatus({ success: false, msg: 'Lỗi mạng khi kiểm tra khóa: ' + e.message });
    } finally {
      setIsTestingKey(false);
    }
  };

  const handleSaveMapsKey = () => {
    const trimmed = tempKey.trim();
    setMapsApiKey(trimmed);
    localStorage.setItem('google_maps_api_key', trimmed);
    setIsKeyModalOpen(false);
    toast.success(trimmed ? 'Đã lưu khóa Google Maps API!' : 'Đã xóa khóa tùy chỉnh, sử dụng chế độ tự động.');
  };

  // Recalculate single customer distance
  const handleRecalculateSingle = async (customer: Customer) => {
    if (!customer.address || customer.address.trim().length < 3) {
      toast.error(`Khách "${customer.name}" chưa có địa chỉ cụ thể.`);
      return;
    }
    setCalculatingRowId(customer.id);
    try {
      const res = await fetch('/api/maps/calculate-single', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: baseAddress,
          originCoords: baseCoords || undefined,
          destination: customer.address,
          destCoords: (customer.lat && customer.lng) ? { lat: customer.lat, lng: customer.lng } : undefined,
          apiKey: mapsApiKey || undefined
        })
      });
      const data = await res.json();
      if (res.ok && typeof data.distanceKm === 'number') {
        const oldKm = customer.distanceKm;
        const newKm = data.distanceKm;
        const newLat = data.destCoords?.lat ?? customer.lat;
        const newLng = data.destCoords?.lng ?? customer.lng;

        setCustomers(prev => prev.map(c => c.id === customer.id ? { 
          ...c, 
          distanceKm: newKm,
          lat: newLat,
          lng: newLng,
          googleLat: data.googleCoords?.lat ?? customer.googleLat,
          googleLng: data.googleCoords?.lng ?? customer.googleLng,
          coordsSource: data.provider
        } : c));

        const providerName = data.provider === 'google_maps' 
          ? 'Google Maps chuẩn' 
          : data.provider === 'osrm' 
          ? 'Lộ trình đường bộ OSRM' 
          : 'Phân vùng Logistics';

        if (recordDistanceChange && oldKm !== newKm) {
          recordDistanceChange({
            customerId: customer.id,
            customerName: customer.name,
            customerCode: customer.code,
            address: customer.address,
            oldDistanceKm: oldKm,
            newDistanceKm: newKm,
            deltaKm: Number((newKm - oldKm).toFixed(1)),
            changedBy: providerName,
            systemCoords: data.destCoords,
            googleCoords: data.googleCoords,
            discrepancyAnalysis: `Cập nhật tự động từ ${oldKm} km thành ${newKm} km qua ${providerName}`
          });
        }

        toast.success(`Đã cập nhật ${customer.name}: ${data.distanceKm} km (${providerName})`);
      } else {
        toast.error(data.error || 'Không thể đo khoảng cách.');
      }
    } catch (err: any) {
      toast.error('Lỗi khi tính khoảng cách: ' + (err.message || ''));
    } finally {
      setCalculatingRowId(null);
    }
  };

  // Batch calculation
  const handleRunBatchDistanceSync = async (mode: 'missing' | 'all') => {
    const targets = mode === 'missing' 
      ? customers.filter(c => (c.distanceKm === 0 || !c.distanceKm) && c.address && c.address.length > 3)
      : customers.filter(c => c.address && c.address.length > 3);

    if (targets.length === 0) {
      toast('Không có khách hàng nào cần tính lại khoảng cách.', { icon: 'ℹ️' });
      setBatchModalOpen(false);
      return;
    }

    setBatchModalOpen(false);
    setIsSyncing(true);
    setSyncProgress({ processed: 0, total: targets.length });

    const chunkSize = 20;
    let updatedCount = 0;

    for (let i = 0; i < targets.length; i += chunkSize) {
      const chunk = targets.slice(i, i + chunkSize);
      try {
        const response = await fetch('/api/ai/calculate-distances', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            baseAddress, 
            originCoords: baseCoords || undefined,
            customers: chunk,
            apiKey: mapsApiKey || undefined
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const distanceData = await response.json();
        if (Array.isArray(distanceData)) {
          setCustomers(prev => {
            const updated = [...prev];
            for (const item of distanceData) {
              if (typeof item.distanceKm === 'number') {
                const idx = updated.findIndex(x => x.id === item.id);
                if (idx !== -1) {
                  const oldKm = updated[idx].distanceKm;
                  const newKm = item.distanceKm;
                  if (oldKm !== newKm || !updated[idx].lat) {
                    updated[idx] = { 
                      ...updated[idx], 
                      distanceKm: newKm,
                      lat: item.destCoords?.lat ?? updated[idx].lat,
                      lng: item.destCoords?.lng ?? updated[idx].lng,
                      googleLat: item.googleCoords?.lat ?? updated[idx].googleLat,
                      googleLng: item.googleCoords?.lng ?? updated[idx].googleLng,
                      coordsSource: item.provider
                    };
                    updatedCount++;
                    if (recordDistanceChange && oldKm !== newKm) {
                      recordDistanceChange({
                        customerId: updated[idx].id,
                        customerName: updated[idx].name,
                        customerCode: updated[idx].code,
                        address: updated[idx].address,
                        oldDistanceKm: oldKm,
                        newDistanceKm: newKm,
                        deltaKm: Number((newKm - oldKm).toFixed(1)),
                        changedBy: item.provider === 'google_maps' ? 'Đo Google Maps (Chuẩn)' : 'Tính toán hàng loạt',
                        systemCoords: item.destCoords,
                        googleCoords: item.googleCoords,
                        discrepancyAnalysis: `Đồng bộ cự ly chuẩn Google Maps: ${oldKm} km -> ${newKm} km (${item.provider})`
                      });
                    }
                  }
                }
              }
            }
            return updated;
          });
        }

        setSyncProgress({ processed: Math.min(i + chunkSize, targets.length), total: targets.length });
        if (i + chunkSize < targets.length) {
          await new Promise(r => setTimeout(r, 600));
        }
      } catch (e: any) {
        toast.error('Lỗi trong quá trình cập nhật: ' + e.message);
        break;
      }
    }

    setIsSyncing(false);
    setSyncProgress(null);
    toast.success(`Đã cập nhật khoảng cách cho ${updatedCount} khách hàng!`);
  };

  // Google Maps Distance Matrix batch sync
  const handleSyncDistanceMatrix = async () => {
    setBatchModalOpen(false);
    setIsSyncing(true);
    const toastId = toast.loading('Đang đồng bộ Google Maps Distance Matrix giữa các khách hàng...', { duration: 15000 });

    try {
      const res = await syncGoogleDistanceMatrix(
        customers,
        {
          name: 'Kho xuất phát',
          address: baseAddress,
          lat: 10.8677,
          lng: 106.7566
        },
        mapsApiKey || undefined,
        (processed, total) => {
          setSyncProgress({ processed, total });
        }
      );

      const providerLabel = res.provider === 'google_maps' 
        ? 'Google Maps Distance Matrix API' 
        : res.provider === 'osrm' 
        ? 'Lộ trình đường bộ OSRM' 
        : 'Tính toán tọa độ chuẩn xác';

      toast.success(`Đã đồng bộ ${res.syncedPairs} cặp lộ trình (${providerLabel}) cho toàn bộ tuyến xe!`, { id: toastId });
    } catch (e: any) {
      toast.error('Lỗi khi đồng bộ ma trận: ' + (e.message || String(e)), { id: toastId });
    } finally {
      setIsSyncing(false);
      setSyncProgress(null);
    }
  };


  
  const handleFindDuplicates = () => {
    let toKeep: Customer[] = [];
    let dupCount = 0;
    
    // Sort by distance desc so we naturally keep the highest distance
    const sorted = [...customers].sort((a,b) => b.distanceKm - a.distanceKm);
    
    for (const c of sorted) {
       const codeKey = c.code ? c.code.toLowerCase().trim() : null;
       const nameKey = c.name ? c.name.toLowerCase().trim() : null;
       
       let isDuplicate = false;
       for (const kept of toKeep) {
          const kCode = kept.code ? kept.code.toLowerCase().trim() : null;
          const kName = kept.name ? kept.name.toLowerCase().trim() : null;
          
          if ((codeKey && kCode && codeKey === kCode) || (nameKey && kName && nameKey === kName)) {
             isDuplicate = true;
             // Merge missing data
             if (!kept.code && c.code) kept.code = c.code;
             if (!kept.address && c.address) kept.address = c.address;
             break;
          }
       }
       
       if (isDuplicate) {
          dupCount++;
       } else {
          toKeep.push({...c});
       }
    }
    
    if (dupCount > 0) {
       setDuplicatesCount(dupCount);
       setMergedCustomers(toKeep);
       setDedupModalOpen(true);
    } else {
       toast("Không tìm thấy khách hàng trùng lặp nào (dựa trên tên hoặc mã).");
    }
  };

  const handleSaveCustomerDistance = (c: Customer, newDistStr: string) => {
    const parsed = parseFloat(newDistStr);
    const newKm = isNaN(parsed) ? 0 : Math.max(0, Number(parsed.toFixed(1)));
    const oldKm = c.distanceKm;
    if (oldKm !== newKm) {
      setCustomers(prev => prev.map(cust => cust.id === c.id ? { ...cust, distanceKm: newKm } : cust));
      if (recordDistanceChange) {
        recordDistanceChange({
          customerId: c.id,
          customerName: c.name,
          customerCode: c.code,
          address: c.address,
          oldDistanceKm: oldKm,
          newDistanceKm: newKm,
          deltaKm: Number((newKm - oldKm).toFixed(1)),
          changedBy: 'Người dùng (Sửa tay)',
          systemCoords: c.lat && c.lng ? { lat: c.lat, lng: c.lng } : undefined,
          discrepancyAnalysis: `Người dùng điều chỉnh cự ly thủ công từ ${oldKm} km thành ${newKm} km`
        });
      }
      toast.success(`Đã đổi khoảng cách ${c.name} thành ${newKm} km`);
    }
    setEditingId(null);
  };

  const handleSaveCustomerDispatchRules = (updatedCustomer: Customer) => {
    setCustomers(prev => prev.map(c => c.id === updatedCustomer.id ? updatedCustomer : c));
    toast.success(`Đã cập nhật quy tắc xe & tài xế cho "${updatedCustomer.name}"!`);
  };

  const confirmDedup = () => {
     localStorage.setItem('customers_backup', JSON.stringify(customers));
     setHasBackup(true);
     setCustomers(mergedCustomers);
     setDedupModalOpen(false);
     toast.success(`Đã dọn dẹp ${duplicatesCount} khách hàng trùng lặp!`);
  };

  const handleSyncMissingDistances = async () => {
    const missing = customers.filter(c => c.distanceKm === 0 && c.address && c.address.length > 5);
    if (missing.length === 0) {
       toast('Không có khách hàng nào thiếu khoảng cách (hoặc không có địa chỉ hợp lệ).');
       return;
    }
    
    if (!baseAddress) {
       toast.error('Vui lòng nhập địa chỉ cơ sở (kho hàng) trước!');
       return;
    }
    
    setIsSyncing(true);
    setSyncProgress({ processed: 0, total: missing.length });
    
    const chunkSize = 20;
    
    for (let i = 0; i < missing.length; i += chunkSize) {
       const chunk = missing.slice(i, i + chunkSize);
       
       try {
            const response = await fetch('/api/ai/calculate-distances', {
               method: 'POST',
               headers: { 'Content-Type': 'application/json' },
               body: JSON.stringify({ baseAddress, customers: chunk })
            });
            
            let distanceData: any = [];
            if (!response.ok) {
     let errStr = `Lỗi API: ${response.status}`;
     try { const errData = await response.json(); errStr += " " + (errData.details || errData.error || ""); } catch(e) {}
     throw new Error(errStr);
  }
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
     const ct = response.headers.get("content-type");
      if (!ct || !ct.includes("application/json")) {
        const txt = await response.text();
        throw new Error(`Lỗi mạng/server (${response.status} ${response.statusText}): ${txt.substring(0, 100)}`);
      }
      distanceData = await response.json();
  }
            
            setCustomers(prev => {
                const updated = [...prev];
                for (const c of chunk) {
                   const distObj = distanceData.find((d: any) => d.id === c.id);
                   if (distObj && distObj.distanceKm > 0) {
                       const idx = updated.findIndex(x => x.id === c.id);
                       if (idx !== -1) {
                          updated[idx] = { ...updated[idx], distanceKm: distObj.distanceKm };
                       }
                   }
                }
                return updated;
            });
            
            setSyncProgress({ processed: Math.min(i + chunkSize, missing.length), total: missing.length });
            
            if (i + chunkSize < missing.length) {
               await new Promise(resolve => setTimeout(resolve, 2000));
            }
       } catch(e: any) {
          console.error("Sync error:", e);
          toast.error("Lỗi khi cập nhật khoảng cách: " + (e.message || ""));
          break; // Stop syncing if there's an error (e.g. quota limit)
       }
    }
    
    setIsSyncing(false);
    setSyncProgress(null);
    toast.success('Đã hoàn tất đồng bộ khoảng cách!');
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomer.name) return;
    
    const parsedDist = parseFloat(newCustomer.distanceKm);
    const distNum = isNaN(parsedDist) ? 0 : Math.max(0, Number(parsedDist.toFixed(1)));

    const newCustItem: Customer = {
      id: crypto.randomUUID(),
      code: newCustomer.code || `KH${Math.floor(Math.random() * 10000)}`,
      name: newCustomer.name,
      address: newCustomer.address,
      distanceKm: distNum,
      lat: newCustomer.lat,
      lng: newCustomer.lng,
      coordsSource: newCustomer.lat ? 'google_maps' : undefined
    };

    setCustomers([...customers, newCustItem]);
    setNewCustomer({ code: '', name: '', address: '', distanceKm: '' });
    setIsAdding(false);
    toast.success(`Đã thêm khách hàng ${newCustomer.name} (${distNum} km)`);
  };

  const handleRemove = (id: string) => {
    setDeleteConfirm({ isOpen: true, type: 'single', id, step: 1, password: '' });
  };

  const handleImportCsv = () => {
    // Auto backup before importing
    localStorage.setItem('customers_backup', JSON.stringify(customers));
    setHasBackup(true);
    const lines = csvInput.split('\n');
    const newCustomers: Customer[] = [];
    
    lines.forEach(line => {
      // Split by tab (Excel) or comma (CSV)
      const parts = line.includes('\t') ? line.split('\t') : line.split(',');
      if (parts.length >= 2) {
        const code = parts[0]?.trim();
        const name = parts[1]?.trim();
        if (name) {
          newCustomers.push({
            id: crypto.randomUUID(),
            code,
            name,
            address: parts[2]?.trim() || '',
            distanceKm: Number(parts[3]?.trim()) || 0
          });
        }
      }
    });

    if (newCustomers.length > 0) {
      setCustomers(prev => {
        const next = [...prev];
        for (const newCust of newCustomers) {
          const matchIdx = next.findIndex(c => 
            c.code === newCust.code && 
            c.name === newCust.name && 
            c.address === newCust.address
          );
          if (matchIdx !== -1) {
             next[matchIdx] = { ...next[matchIdx], distanceKm: newCust.distanceKm };
          } else {
             next.push(newCust);
          }
        }
        return next;
      });
      setCsvInput('');
      setShowCsvImport(false);
      toast.success(`Đã nhập thành công ${newCustomers.length} khách hàng!`);
    }
  };

  const executeExcelDistanceSync = async (finalCustomers: any[], customersToFetch: any[]) => {
    setIsProcessingExcel(true);
    try {
      setUploadProgress({ processed: 0, total: customersToFetch.length });
      const chunkSize = 20;

      for (let i = 0; i < customersToFetch.length; i += chunkSize) {
        const chunk = customersToFetch.slice(i, i + chunkSize);

        try {
          const response = await fetch('/api/ai/calculate-distances', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ baseAddress, customers: chunk, apiKey: mapsApiKey || undefined })
          });

          let distanceData: any = [];
          if (!response.ok) {
            let errStr = `Lỗi API: ${response.status}`;
            try { const errData = await response.json(); errStr += ' ' + (errData.details || errData.error || ''); } catch {}
            throw new Error(errStr);
          }
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            distanceData = await response.json();
          } else {
            const txt = await response.text();
            throw new Error(`API error: ${response.status} ${txt.substring(0, 100)}`);
          }

          const chunkFinal = chunk.map(c => {
            const distObj = distanceData.find((d: any) => d.id === c.id);
            return { ...c, distanceKm: distObj?.distanceKm || 0 };
          });

          finalCustomers.push(...chunkFinal);
          setUploadProgress({ processed: Math.min(i + chunkSize, customersToFetch.length), total: customersToFetch.length });

          if (i + chunkSize < customersToFetch.length) {
            await new Promise(resolve => setTimeout(resolve, 2000));
          }
        } catch (err: any) {
          console.error('Chunk processing failed:', err);
          toast.error('Lỗi khi tính khoảng cách: ' + (err.message || ''));
          finalCustomers.push(...chunk.map(c => ({ ...c, distanceKm: 0 })));
          break;
        }
      }

      setCustomers(prev => {
        const next = [...prev];
        for (const newCust of finalCustomers) {
          const matchIdx = next.findIndex(c =>
            c.code === newCust.code &&
            c.name === newCust.name &&
            c.address === newCust.address
          );
          if (matchIdx !== -1) {
            next[matchIdx] = { ...next[matchIdx], distanceKm: newCust.distanceKm };
          } else {
            next.push(newCust);
          }
        }
        return next;
      });
      toast.success(`Đã nhập và ước tính khoảng cách cho ${finalCustomers.length} khách hàng!`);
      setShowCsvImport(false);
      setUploadProgress(null);
    } catch (error) {
      console.error(error);
      toast.error('Đã xảy ra lỗi khi xử lý file Excel hoặc ước tính khoảng cách.');
    } finally {
      setIsProcessingExcel(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    localStorage.setItem('customers_backup', JSON.stringify(customers));
    setHasBackup(true);
    if (!file) return;
    
    if (!baseAddress) {
      toast.error('Vui lòng nhập địa chỉ cơ sở (kho hàng) của bạn trước khi tải file!');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setIsProcessingExcel(true);
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      let headerRowIndex = -1;
      let colCode = -1, colName = -1, colAddress = -1;
      
      const removeAccents = (str: any) => {
        if (!str) return '';
        return str.toString()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/g, 'd')
          .replace(/Đ/g, 'D')
          .replace(/\s+/g, ' ')
          .toLowerCase()
          .trim();
      };
      
      for (let i = 0; i < Math.min(10, jsonData.length); i++) {
         const row = jsonData[i] as any[];
         if (!row) continue;
         let found = false;
         for (let j = 0; j < row.length; j++) {
            const val = removeAccents(row[j]);
            if (val === 'ma kh' || val.includes('ma khach') || val === 'ma' || val === 'mã kh' || val === 'id' || val === 'code') { colCode = j; found = true; }
            else if (val.includes('ten') || val.includes('khach hang') || val === 'khach' || val === 'name' || val === 'tên kh') { colName = j; found = true; }
            else if (val.includes('dia chi') || val.includes('address') || val === 'địa chỉ') { colAddress = j; found = true; }
         }
         if (found) {
            headerRowIndex = i;
            break;
         }
      }
      
      if (headerRowIndex === -1) {
         headerRowIndex = -1; 
         colCode = 0;
         colName = 1;
         colAddress = 2;
         const firstRow = jsonData[0] as any[];
         if (firstRow && firstRow.length > 0) {
            const firstCell = removeAccents(firstRow[0]);
            if (firstCell === 'stt' || (firstCell !== '' && !isNaN(Number(firstCell)))) {
               colCode = 1; colName = 2; colAddress = 3;
            }
         }
      }

      const extractedCustomers: {id: string, code?: string, name: string, address: string}[] = [];
      const finalCustomers: any[] = [];
      const customersToFetch: any[] = [];
      
      for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
         const row = jsonData[i] as any[];
         if (!row || row.length === 0) continue;
         
         // Fix out of bounds or empty cells
         const code = row[colCode] ? row[colCode].toString().trim() : '';
         const name = row[colName] ? row[colName].toString().trim() : '';
         const address = row[colAddress] ? row[colAddress].toString().trim() : '';
         
         if (name || address) {
            extractedCustomers.push({
               id: crypto.randomUUID(),
               code,
               name: name || 'Không có tên',
               address: address || ''
            });
         }
      }

      for (const parsed of extractedCustomers) {
         const existing = customers.find(c => c.code === parsed.code && c.name === parsed.name && c.address === parsed.address);
         if (existing && existing.distanceKm > 0) {
             finalCustomers.push({ ...parsed, distanceKm: existing.distanceKm });
         } else {
             customersToFetch.push(parsed);
         }
      }

      if (extractedCustomers.length === 0) {
        toast.error('Không tìm thấy dữ liệu hợp lệ trong file Excel (kiểm tra cột Mã KH, Tên KH, Địa chỉ).');
        setIsProcessingExcel(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }

      if (extractedCustomers.length > 1000) {
        setPendingLargeExcel({
          totalCount: extractedCustomers.length,
          finalCustomers,
          customersToFetch
        });
        setIsProcessingExcel(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }

      await executeExcelDistanceSync(finalCustomers, customersToFetch);
    } catch (error) {
      console.error(error);
      toast.error('Đã xảy ra lỗi khi đọc file Excel.');
      setIsProcessingExcel(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  
  const displayedCustomers = customers
    .filter(c => {
      const matchSearch = (c.name.toLowerCase() + ' ' + (c.code || '').toLowerCase()).includes(searchTerm.toLowerCase());
      const matchDist = filterDistance === '' || c.distanceKm.toString() === filterDistance;
      return matchSearch && matchDist;
    })
    .sort((a, b) => {
      if (sortDistance === 'asc') return a.distanceKm - b.distanceKm;
      if (sortDistance === 'desc') return b.distanceKm - a.distanceKm;
      return 0;
    });

  return (

    <div className="space-y-4">
      {/* WAREHOUSE ORIGIN & GOOGLE MAPS CALIBRATION HUB (PASTEL STYLE) */}
      <div className="bg-white dark:bg-slate-900 border border-sky-200/80 dark:border-sky-800/80 rounded-2xl p-4 shadow-2xs bg-gradient-to-r from-sky-50/50 via-white to-sky-50/30 dark:from-sky-950/20 dark:via-slate-900 dark:to-sky-950/10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[10px] font-black bg-sky-100 text-sky-800 dark:bg-sky-900/80 dark:text-sky-200 border border-sky-300/60 uppercase tracking-wide">
                <Navigation size={12} className="text-sky-600 dark:text-sky-300" />
                Điểm Gốc Xuất Phát (Kho)
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-300 px-2.5 py-0.5 rounded-lg border border-emerald-200/80">
                <CheckCircle2 size={12} className="text-emerald-600" />
                Google Maps Routes API (Đo đường bộ lái xe - Số lẻ 0.1 km)
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <div className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <MapPin size={12} />
              </div>
              <span className="truncate max-w-xl">{baseAddress}</span>
              {baseCoords && (
                <span className="font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
                  {baseCoords.lat.toFixed(4)}, {baseCoords.lng.toFixed(4)}
                </span>
              )}
            </div>
          </div>

          {/* Quick preset selector buttons */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {WAREHOUSE_PRESETS.map(w => {
              const isSelected = baseAddress === w.address;
              return (
                <button
                  key={w.id}
                  onClick={() => handleSetBaseAddress(w.address, w.lat && w.lng ? { lat: w.lat, lng: w.lng } : undefined)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                      : 'bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                  title={`${w.label}: ${w.address}`}
                >
                  {w.id === 'kho_a' ? 'Kho A (Sóng Thần 1)' : w.id === 'kho_b' ? 'Kho B (Linh Xuân)' : w.id === 'kho_c' ? 'Kho C (Bình Thung)' : 'Kho VPPX+53V'}
                </button>
              );
            })}
            <button
              onClick={() => setBatchModalOpen(true)}
              className="px-3 py-1.5 text-xs font-bold rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800 transition-all flex items-center gap-1 cursor-pointer"
              title="Đổi địa chỉ kho tùy chỉnh hoặc ghim tọa độ"
            >
              <span>+ Kho khác</span>
            </button>
          </div>
        </div>
      </div>

      {/* HEADER & ACTION BUTTONS TOOLBAR */}
      <div className="flex justify-between items-center flex-wrap gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white uppercase tracking-tight">
              Danh Sách Khách Hàng & Cự Ly
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800">
              {customers.length} khách hàng
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Kho xuất phát:</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300 truncate max-w-sm">{baseAddress}</span>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          {hasBackup && (
            <button 
              onClick={() => setRestoreConfirm(true)}
              className="px-3 py-2 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold rounded-xl hover:bg-amber-100 flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
            >
              <HistoryIcon size={14} />
              <span>KHÔI PHỤC</span>
            </button>
          )}

          <button 
            onClick={() => setDeleteConfirm({ isOpen: true, type: 'all', step: 1, password: '' })}
            className="px-3 py-2 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl hover:bg-rose-100 flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
          >
            <Trash2 size={14} />
            <span>XÓA TẤT CẢ</span>
          </button>
          
          <button 
            onClick={handleFindDuplicates}
            className="px-3 py-2 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold rounded-xl hover:bg-amber-100 flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
          >
            <Merge size={14} />
            <span className="hidden sm:inline">DỌN TRÙNG</span>
          </button>

          {/* Google Maps Distance Calculation Button */}
          <button 
            onClick={() => setBatchModalOpen(true)}
            disabled={isSyncing}
            className="px-3.5 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 flex items-center gap-1.5 shadow-2xs transition-all disabled:opacity-50 cursor-pointer"
          >
            {isSyncing ? <Loader2 size={14} className="animate-spin" /> : <Compass size={14} />}
            <span>{isSyncing && syncProgress ? `ĐANG ĐO (${syncProgress.processed}/${syncProgress.total})` : 'TÍNH KM MAPS'}</span>
          </button>

          {/* Distance Audit Log Button */}
          <button 
            onClick={() => setShowDistanceAuditModal(true)}
            className="px-3 py-2 bg-purple-50 border border-purple-200 text-purple-800 text-xs font-bold rounded-xl hover:bg-purple-100 flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
            title="Xem nhật ký lịch sử thay đổi khoảng cách và sai số của từng khách hàng"
          >
            <HistoryIcon size={14} className="text-purple-600" />
            <span className="hidden md:inline">NHẬT KÝ KM</span>
            {distanceAuditLogs && distanceAuditLogs.length > 0 && <span>({distanceAuditLogs.length})</span>}
          </button>

          {/* Google Maps API Key Config */}
          <button 
            onClick={() => {
              setTempKey(mapsApiKey);
              setKeyTestStatus(null);
              setIsKeyModalOpen(true);
            }}
            className="px-2.5 py-2 bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-200 flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
            title="Cấu hình Google Maps API Key"
          >
            <Key size={13} className={mapsApiKey ? "text-emerald-600" : "text-amber-500"} />
            <span className="hidden lg:inline">API KEY</span>
          </button>

          {/* Export to Excel Button (Pastel Green) */}
          <button 
            onClick={() => {
              setExportScope(searchTerm || filterDistance ? 'displayed' : 'all');
              setExportModalOpen(true);
            }}
            className="px-3.5 py-2 bg-emerald-600 border border-emerald-700 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
            title="Tải về dữ liệu khách hàng dưới dạng file Excel (.xlsx)"
          >
            <FileSpreadsheet size={14} />
            <span>XUẤT EXCEL</span>
          </button>

          {/* Import Data Button (Pastel Sky) */}
          <button 
            onClick={() => setShowCsvImport(!showCsvImport)}
            className="px-3.5 py-2 bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold rounded-xl hover:bg-sky-100 flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
          >
            <Upload size={14} />
            <span>NHẬP DATA</span>
          </button>

          {/* Add New Customer Button */}
          <button 
            onClick={() => setIsAdding(!isAdding)}
            className="px-3.5 py-2 bg-primary-600 text-white text-xs font-bold rounded-xl hover:bg-primary-700 flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
          >
            <Plus size={14} />
            <span>THÊM MỚI</span>
          </button>
        </div>
      </div>

      {showCsvImport && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 mb-4">
          <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-1 uppercase">Nhập Dữ Liệu Khách Hàng</h3>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-3">Tải lên file Excel (Cột 1: Mã KH, Cột 2: Tên KH, Cột 3: Địa chỉ) hoặc dán dạng CSV.</p>
          
          <div className="mb-4 p-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg">
            <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-2">1. Địa chỉ của bạn (Kho Hàng)</label>
            <input 
              type="text"
              placeholder="VD: 123 Nguyễn Văn Linh, Quận 7, TP.HCM"
              className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-xs focus:border-primary-500 outline-none mb-3"
              value={baseAddress}
              onChange={(e) => setBaseAddress(e.target.value)}
            />
            
            <label className="block text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-2">2. Tải File Excel (Hệ thống sẽ tự tính KM)</label>
            <div className="flex items-center gap-3">
              <input 
                type="file" 
                accept=".xlsx, .xls"
                className="hidden"
                ref={fileInputRef}
                onChange={handleExcelUpload}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessingExcel}
                className="px-3 py-1.5 bg-primary-600 text-white text-xs font-bold rounded-lg hover:bg-primary-700 flex items-center gap-1 disabled:opacity-50 transition-colors relative overflow-hidden"
              >
                {uploadProgress ? (
                   <div className="absolute inset-0 bg-primary-800 opacity-20" style={{ width: `${(uploadProgress.processed / uploadProgress.total) * 100}%` }}></div>
                ) : null}
                <div className="relative flex items-center gap-1 z-10">
                   {isProcessingExcel ? <Loader2 size={14} className="animate-spin" /> : <FileSpreadsheet size={14} />}
                   {uploadProgress 
                      ? `ĐANG XỬ LÝ: ${uploadProgress.processed}/${uploadProgress.total}` 
                      : isProcessingExcel ? 'ĐANG TÍNH TOÁN...' : 'CHỌN FILE EXCEL'
                   }
                </div>
              </button>
            </div>
          </div>

          <div className="relative flex items-center py-2 mb-2">
            <div className="flex-grow border-t border-slate-200 dark:border-slate-700"></div>
            <span className="flex-shrink-0 mx-4 text-slate-400 dark:text-slate-500 text-[10px] uppercase font-bold">Hoặc Nhập Thủ Công (CSV)</span>
            <div className="flex-grow border-t border-slate-200 dark:border-slate-700"></div>
          </div>

          <textarea 
            className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-xs font-mono h-24 focus:border-primary-500 outline-none"
            placeholder="Hưng Hưng Phát, Long An, 30&#10;An Đạt Phát, Bình Dương, 45"
            value={csvInput}
            onChange={(e) => setCsvInput(e.target.value)}
          />
          <div className="mt-2 flex justify-end gap-2">
            <button 
              onClick={() => setShowCsvImport(false)}
              className="px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs font-bold transition-colors"
            >
              HỦY
            </button>
            <button 
              onClick={handleImportCsv}
              className="px-3 py-1.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-xs font-bold transition-colors"
            >
              XÁC NHẬN CSV
            </button>
          </div>
        </div>
      )}

      {isAdding && (
        <form onSubmit={handleAdd} className="bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Mã KH (Tuỳ chọn)</label>
              <input 
                type="text" 
                className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-xs focus:border-primary-500 outline-none"
                value={newCustomer.code}
                onChange={e => setNewCustomer({...newCustomer, code: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Tên khách hàng</label>
              <input 
                required
                type="text" 
                className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-xs focus:border-primary-500 outline-none"
                value={newCustomer.name}
                onChange={e => setNewCustomer({...newCustomer, name: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Địa chỉ</label>
              <input 
                type="text" 
                placeholder="VD: Lô F, Đường số 3, KCN Sóng Thần 2, Dĩ An"
                className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-xs focus:border-primary-500 outline-none"
                value={newCustomer.address}
                onChange={e => setNewCustomer({...newCustomer, address: e.target.value})}
                onBlur={async () => {
                  if (newCustomer.address && newCustomer.address.trim().length > 3 && !newCustomer.distanceKm) {
                    setIsMeasuringNew(true);
                    try {
                      const res = await fetch('/api/maps/calculate-single', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ 
                          origin: baseAddress, 
                          originCoords: baseCoords || undefined,
                          destination: newCustomer.address, 
                          apiKey: mapsApiKey || undefined 
                        })
                      });
                      const data = await res.json();
                      if (res.ok && typeof data.distanceKm === 'number') {
                        setNewCustomer(prev => ({ 
                          ...prev, 
                          distanceKm: data.distanceKm.toString(),
                          lat: data.destCoords?.lat,
                          lng: data.destCoords?.lng
                        }));
                        toast.success(`Google Maps: ${data.distanceKm} km (${data.provider === 'google_maps' ? 'Routes API' : 'Lộ trình đường bộ'})`);
                      }
                    } catch {
                      // ignore
                    } finally {
                      setIsMeasuringNew(false);
                    }
                  }
                }}
              />
            </div>
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Khoảng cách (KM)</label>
                {newCustomer.address && newCustomer.address.trim().length > 3 && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!newCustomer.address) return;
                      setIsMeasuringNew(true);
                      try {
                        const res = await fetch('/api/maps/calculate-single', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ 
                            origin: baseAddress, 
                            originCoords: baseCoords || undefined,
                            destination: newCustomer.address, 
                            apiKey: mapsApiKey || undefined 
                          })
                        });
                        const data = await res.json();
                        if (res.ok && typeof data.distanceKm === 'number') {
                          setNewCustomer(prev => ({ 
                            ...prev, 
                            distanceKm: data.distanceKm.toString(),
                            lat: data.destCoords?.lat,
                            lng: data.destCoords?.lng
                          }));
                          toast.success(`Đã đo: ${data.distanceKm} km`);
                        } else {
                          toast.error(data.error || 'Không thể đo');
                        }
                      } catch {
                        toast.error('Lỗi khi đo khoảng cách');
                      } finally {
                        setIsMeasuringNew(false);
                      }
                    }}
                    disabled={isMeasuringNew}
                    className="text-[10px] text-blue-600 dark:text-blue-400 hover:text-blue-700 font-bold flex items-center gap-0.5 disabled:opacity-50"
                  >
                    {isMeasuringNew ? <Loader2 size={10} className="animate-spin" /> : <Compass size={10} />}
                    <span>{isMeasuringNew ? 'Đang đo...' : 'Đo Google Maps'}</span>
                  </button>
                )}
              </div>
              <input 
                type="number" 
                step="0.1"
                placeholder="0.0"
                className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-lg p-2 text-xs focus:border-primary-500 outline-none font-mono"
                value={newCustomer.distanceKm}
                onChange={e => setNewCustomer({...newCustomer, distanceKm: e.target.value})}
              />
            </div>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button 
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs font-bold"
            >
              HỦY
            </button>
            <button 
              type="submit"
              className="px-4 py-1.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-xs font-bold"
            >
              LƯU
            </button>
          </div>
        </form>
      )}

      
      {/* Search and Filters */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-2xs border border-slate-200/90 dark:border-slate-800 mb-4 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Tìm Kiếm Khách Hàng (Tên, Mã)</label>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
            <input 
              type="text" 
              placeholder="Nhập tên khách hàng hoặc mã..." 
              className="w-full pl-9 pr-3.5 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs focus:border-sky-500 outline-none transition-colors"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Khoảng Cách (KM)</label>
          <div className="relative">
            <Filter size={14} className="absolute left-3 top-2.5 text-slate-400" />
            <input 
              type="number" 
              placeholder="Lọc cự ly..." 
              className="w-32 pl-9 pr-3 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white rounded-xl text-xs focus:border-sky-500 outline-none font-mono"
              value={filterDistance}
              onChange={e => setFilterDistance(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Sắp Xếp Cự Ly</label>
          <button 
            onClick={() => setSortDistance(prev => prev === 'none' ? 'asc' : prev === 'asc' ? 'desc' : 'none')}
            className="px-3.5 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700 bg-white shadow-2xs transition-colors cursor-pointer"
          >
            <ArrowUpDown size={14} className="text-sky-600" />
            <span>{sortDistance === 'none' ? 'Mặc định' : sortDistance === 'asc' ? 'Gần nhất' : 'Xa nhất'}</span>
          </button>
        </div>
        <div>
          <label className="block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Hiển Thị</label>
          <button 
            onClick={() => setShowAddress(!showAddress)}
            className="px-3.5 py-2 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700 bg-white shadow-2xs transition-colors cursor-pointer"
          >
            {showAddress ? <EyeOff size={14} className="text-slate-500" /> : <Eye size={14} className="text-sky-600" />}
            <span>{showAddress ? 'Ẩn địa chỉ' : 'Hiện địa chỉ'}</span>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xs border border-slate-200/90 dark:border-slate-800 overflow-x-auto">
        <div className="px-4 py-2 bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200/90 dark:border-slate-700 flex items-center justify-between text-[11px] text-slate-500">
          <div className="font-semibold text-slate-700 dark:text-slate-300">
            Tổng cộng: <strong>{displayedCustomers.length}</strong> khách hàng
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span> Gần (&lt;15 km)
            </span>
            <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-amber-500 inline-block"></span> Vừa (15–35 km)
            </span>
            <span className="flex items-center gap-1 text-rose-700 dark:text-rose-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-rose-500 inline-block"></span> Xa (&gt;35 km)
            </span>
          </div>
        </div>

        <table className="w-full min-w-[760px] text-xs text-left border-collapse table-fixed">
          <thead className="bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-300">
            <tr>
              <th className="px-3 py-2.5 font-black text-[11px] uppercase tracking-wider w-16">Mã KH</th>
              <th className="px-3 py-2.5 font-black text-[11px] uppercase tracking-wider w-48">Khách Hàng</th>
              {showAddress && <th className="px-3 py-2.5 font-black text-[11px] uppercase tracking-wider">Địa Chỉ</th>}
              <th className="px-3 py-2.5 font-black text-[11px] uppercase tracking-wider w-32">Tọa Độ GPS</th>
              <th className="px-3 py-2.5 font-black text-[11px] uppercase tracking-wider w-44">Khoảng Cách</th>
              <th className="px-3 py-2.5 font-black text-[11px] uppercase tracking-wider w-44">Quy Tắc Điều Phối</th>
              <th className="px-3 py-2.5 font-black text-[11px] uppercase tracking-wider text-right w-20">Thao Tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {displayedCustomers.map(c => {
              const kmVal = typeof c.distanceKm === 'number' ? c.distanceKm : parseFloat(c.distanceKm as any) || 0;
              const distTier = kmVal <= 0 
                ? { label: 'Chưa đo', badgeClass: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700', dotClass: 'bg-slate-400' }
                : kmVal < 15
                ? { label: 'Gần', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800 shadow-2xs', dotClass: 'bg-emerald-500' }
                : kmVal <= 35
                ? { label: 'Vừa', badgeClass: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800 shadow-2xs', dotClass: 'bg-amber-500' }
                : { label: 'Xa', badgeClass: 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800 shadow-2xs', dotClass: 'bg-rose-500' };

              return (
                <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors h-11 max-h-11">
                  <td className="px-3 py-1.5 font-mono font-bold text-slate-600 dark:text-slate-400 whitespace-nowrap truncate">{c.code || '-'}</td>
                  <td className="px-3 py-1.5 font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap truncate max-w-[190px]" title={c.name}>{c.name}</td>
                  {showAddress && (
                    <td className="px-3 py-1.5 text-slate-600 dark:text-slate-300 whitespace-nowrap truncate max-w-[280px]">
                      {c.address ? (
                        <a 
                          href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(baseAddress)}&destination=${encodeURIComponent(c.address)}`} 
                          target="_blank" 
                          rel="noreferrer"
                          className="flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 hover:underline transition-colors truncate"
                          title="Xem đường đi trên Google Maps"
                        >
                          <MapPin size={11} className="shrink-0 text-slate-400" />
                          <span className="truncate">{c.address}</span>
                        </a>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                  )}
                  <td className="px-3 py-1.5 whitespace-nowrap">
                    <button
                      onClick={() => setInspectCustomer(c)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono transition-all border ${
                        c.lat && c.lng
                          ? 'bg-teal-50 hover:bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800 dark:hover:bg-teal-900/60'
                          : 'bg-slate-50 hover:bg-teal-50 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 dark:hover:bg-slate-700'
                      }`}
                      title="Đối chiếu tọa độ GPS & phân tích sai số"
                    >
                      <Compass size={11} className={c.lat && c.lng ? "text-teal-600 dark:text-teal-400" : "text-slate-400"} />
                      <span>{c.lat && c.lng ? `${c.lat.toFixed(2)}, ${c.lng.toFixed(2)}` : 'Đối chiếu GPS'}</span>
                    </button>
                  </td>
                  <td className="px-3 py-1.5 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <div 
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-xs font-bold font-mono tabular-nums ${distTier.badgeClass}`}
                        title={`${distTier.label} (${kmVal} km) - Nhấn vào số để chỉnh sửa`}
                      >
                        <span className={`w-2 h-2 rounded-full ${distTier.dotClass}`}></span>
                        {editingId === c.id ? (
                          <input 
                            type="number" 
                            step="0.1"
                            value={editDistance}
                            onChange={(e) => setEditDistance(e.target.value)}
                            onBlur={() => handleSaveCustomerDistance(c, editDistance)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleSaveCustomerDistance(c, editDistance);
                              }
                            }}
                            className="w-14 px-1 py-0 text-xs font-bold border border-blue-400 rounded outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            autoFocus
                          />
                        ) : (
                          <span 
                            className="cursor-pointer hover:underline" 
                            onClick={() => { setEditingId(c.id); setEditDistance(c.distanceKm.toString()); }}
                          >
                            {kmVal % 1 === 0 ? kmVal.toFixed(0) : kmVal.toFixed(1)} km
                          </span>
                        )}
                      </div>

                      <div className="inline-flex items-center gap-0.5 opacity-70 hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => handleRecalculateSingle(c)}
                          disabled={calculatingRowId === c.id}
                          className="p-1 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded transition-colors disabled:opacity-50"
                          title="Đo lại khoảng cách Google Maps từ Kho"
                        >
                          {calculatingRowId === c.id ? (
                            <Loader2 size={12} className="animate-spin text-blue-600" />
                          ) : (
                            <Compass size={12} />
                          )}
                        </button>
                        {c.address && (
                          <a 
                            href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(baseAddress)}&destination=${encodeURIComponent(c.address)}&travelmode=driving`} 
                            target="_blank" 
                            rel="noreferrer"
                            className="p-1 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded transition-colors"
                            title="Mở Google Maps dẫn đường"
                          >
                            <Navigation size={12} />
                          </a>
                        )}
                        <button 
                          onClick={() => setMapModalOpen({isOpen: true, customer: c})}
                          className="p-1 text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/40 rounded transition-colors"
                          title="Xem bản đồ"
                        >
                          <MapIcon size={12} />
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-1.5 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      {c.maxTonnageTon ? (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          <Truck size={10} className="text-amber-600 dark:text-amber-400" />
                          ≤{c.maxTonnageTon}T
                        </span>
                      ) : null}

                      {typeof c.defaultHelperCount === 'number' ? (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                          <Users size={10} className="text-blue-600 dark:text-blue-400" />
                          {c.defaultHelperCount === 0 ? '0 Lơ' : `${c.defaultHelperCount} Lơ`}
                        </span>
                      ) : null}

                      {c.allowedDriverNames && c.allowedDriverNames.length > 0 ? (
                        <span 
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 truncate max-w-[80px]" 
                          title={`Ưu tiên: ${c.allowedDriverNames.join(', ')}`}
                        >
                          <Sparkles size={9} className="text-emerald-600 dark:text-emerald-400" />
                          {c.allowedDriverNames.length} TX
                        </span>
                      ) : null}

                      {c.bannedDriverNames && c.bannedDriverNames.length > 0 ? (
                        <span 
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800 truncate max-w-[90px]" 
                          title={`Cấm: ${c.bannedDriverNames.join(', ')}`}
                        >
                          <ShieldAlert size={9} className="text-rose-600 dark:text-rose-400" />
                          Cấm {c.bannedDriverNames.length} TX
                        </span>
                      ) : null}

                      {!c.maxTonnageTon && c.defaultHelperCount === undefined && (!c.allowedDriverNames || c.allowedDriverNames.length === 0) && (!c.bannedDriverNames || c.bannedDriverNames.length === 0) && (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 italic">Mặc định</span>
                      )}

                      <button
                        type="button"
                        onClick={() => setRuleModalCustomer(c)}
                        className="p-1 text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 rounded transition-colors ml-auto"
                        title="Cài đặt quy tắc xe & tài xế vào địa chỉ này"
                      >
                        <SlidersHorizontal size={12} />
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-1.5 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <button 
                        onClick={() => setRuleModalCustomer(c)}
                        className="p-1 text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 rounded transition-colors"
                        title="Cài đặt quy tắc xe & tài xế vào địa chỉ này"
                      >
                        <SlidersHorizontal size={13} />
                      </button>
                      <button 
                        onClick={() => handleRemove(c.id)}
                        className="p-1 text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition-colors"
                        title="Xóa khách hàng"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {displayedCustomers.length === 0 && (
              <tr>
                <td colSpan={showAddress ? 7 : 6} className="px-3 py-8 text-center text-slate-400 dark:text-slate-500 italic">
                  Không tìm thấy khách hàng.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    
      {restoreConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-6 rounded-2xl shadow-xl w-96 max-w-full">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">Xác nhận khôi phục</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">Khôi phục dữ liệu sẽ ghi đè danh sách hiện tại bằng bản sao lưu gần nhất. Bạn có chắc chắn?</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setRestoreConfirm(false)} className="px-4 py-2 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors">HỦY</button>
              <button 
                onClick={() => {
                  const backup = localStorage.getItem('customers_backup');
                  if (backup) {
                    setCustomers(JSON.parse(backup));
                    toast.success('Đã khôi phục dữ liệu khách hàng');
                  }
                  setRestoreConfirm(false);
                }} 
                className="px-4 py-2 text-sm font-bold bg-primary-600 text-white hover:bg-primary-700 rounded-xl transition-colors"
              >
                XÁC NHẬN KHÔI PHỤC
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirm.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-6 rounded-2xl shadow-xl w-96 max-w-full">
            <h3 className="text-lg font-bold text-red-600 dark:text-red-400 mb-2">
              {deleteConfirm.step === 1 ? 'Xác nhận xóa' : 'Xác nhận lần 2'}
            </h3>
            
            {deleteConfirm.step === 1 ? (
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
                {deleteConfirm.type === 'all' 
                  ? 'Bạn có chắc chắn muốn xóa TẤT CẢ khách hàng? Hành động này không thể hoàn tác!' 
                  : 'Bạn có chắc muốn xóa khách hàng này?'}
              </p>
            ) : (
              <div className="mb-6">
                <p className="text-sm text-slate-600 dark:text-slate-300 mb-3 font-bold">Bạn có THỰC SỰ muốn xóa?</p>
                <input 
                  type="password" 
                  placeholder="Nhập mật khẩu (2202)"
                  className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-white rounded-xl p-2.5 text-sm focus:border-red-500 outline-none mb-1"
                  value={deleteConfirm.password}
                  onChange={e => setDeleteConfirm({...deleteConfirm, password: e.target.value as any, error: undefined})}
                  autoFocus
                />
                {deleteConfirm.error && <p className="text-red-500 dark:text-red-400 text-xs font-bold">{deleteConfirm.error}</p>}
              </div>
            )}
            
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setDeleteConfirm({ isOpen: false, type: 'single', step: 1, password: '' })} 
                className="px-4 py-2 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors"
              >
                HỦY
              </button>
              <button 
                onClick={() => {
                  if (deleteConfirm.step === 1) {
                    setDeleteConfirm({...deleteConfirm, step: 2});
                  } else {
                    if (deleteConfirm.password === '2202') {
                      if (deleteConfirm.type === 'all') {
                        localStorage.setItem('customers_backup', JSON.stringify(customers));
                        setHasBackup(true);
                        setCustomers([]);
                      } else if (deleteConfirm.id) {
                        setCustomers(customers.filter(c => c.id !== deleteConfirm.id));
                      }
                      setDeleteConfirm({ isOpen: false, type: 'single', step: 1, password: '' });
                    } else {
                      setDeleteConfirm({...deleteConfirm, error: 'Mật khẩu không đúng!'});
                    }
                  }
                }} 
                className="px-4 py-2 text-sm font-bold bg-red-600 text-white hover:bg-red-700 rounded-xl transition-colors"
              >
                {deleteConfirm.step === 1 ? 'TIẾP TỤC' : 'XÓA CHÍNH THỨC'}
              </button>
            </div>
          </div>
        </div>
      )}

      {dedupModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2 flex items-center gap-2">
              <Merge className="text-amber-500" />
              Dọn dẹp trùng lặp
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
              Hệ thống tìm thấy <strong>{duplicatesCount}</strong> khách hàng trùng lặp (trùng mã hoặc trùng tên). 
              Các dữ liệu này sẽ được gộp lại, ưu tiên giữ lại khách hàng có <strong>khoảng cách KM lớn nhất</strong>.
            </p>
            <div className="flex gap-3 justify-end mt-6">
              <button 
                onClick={() => setDedupModalOpen(false)}
                className="px-4 py-2 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors"
              >
                HỦY
              </button>
              <button 
                onClick={confirmDedup} 
                className="px-4 py-2 text-sm font-bold bg-amber-500 text-white hover:bg-amber-600 rounded-xl transition-colors"
              >
                XÁC NHẬN GỘP
              </button>
            </div>
          </div>
        </div>
      )}

      {mapModalOpen.isOpen && mapModalOpen.customer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-4 border-b border-slate-100 dark:border-slate-700">
              <h3 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <MapIcon className="text-primary-500" size={18} />
                Bản đồ & Lộ trình: {mapModalOpen.customer.name}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (mapModalOpen.customer) {
                      handleRecalculateSingle(mapModalOpen.customer);
                    }
                  }}
                  disabled={calculatingRowId === mapModalOpen.customer.id}
                  className="px-3 py-1.5 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 text-xs font-bold rounded flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  title="Đo lại khoảng cách chuẩn theo Google Maps và lưu"
                >
                  {calculatingRowId === mapModalOpen.customer.id ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Compass size={13} />
                  )}
                  <span>ĐO LẠI KM GOOGLE MAPS</span>
                </button>
                <button onClick={() => setMapModalOpen({isOpen: false, customer: null})} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700">
                   <X size={20} />
                </button>
              </div>
            </div>
            <div className="p-4 flex-grow flex flex-col gap-4">
              <div className="flex flex-col md:flex-row justify-between text-sm gap-2 text-slate-700 dark:text-slate-300">
                 <div><span className="font-bold text-slate-600 dark:text-slate-400">Từ (Kho):</span> {baseAddress}</div>
                 <div><span className="font-bold text-slate-600 dark:text-slate-400">Đến (KH):</span> {mapModalOpen.customer.address}</div>
                 <div className="text-primary-600 dark:text-primary-300 font-bold tabular-nums bg-primary-50 dark:bg-primary-950/60 px-3 py-1 rounded-full border border-primary-100 dark:border-primary-800 whitespace-nowrap">
                   Hệ thống: {customers.find(c => c.id === mapModalOpen.customer?.id)?.distanceKm ?? mapModalOpen.customer.distanceKm} km
                 </div>
              </div>
              <div className="flex-grow bg-slate-100 dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 overflow-hidden relative min-h-[400px]">
                 <iframe 
                   width="100%" 
                   height="100%" 
                   frameBorder="0" 
                   style={{border:0}}
                   src={`https://maps.google.com/maps?saddr=${encodeURIComponent(baseAddress)}&daddr=${encodeURIComponent(mapModalOpen.customer.address)}&output=embed`}
                   allowFullScreen
                 ></iframe>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Batch Calculation Modal */}
      {batchModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-w-lg w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950/80 text-blue-600 dark:text-blue-300 flex items-center justify-center">
                  <Compass size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase">Tính khoảng cách lộ trình Google Maps</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Đo chính xác theo mạng lưới đường bộ Google Routes API</p>
                </div>
              </div>
              <button onClick={() => setBatchModalOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1.5">
                  1. Chọn điểm xuất phát (Kho hàng):
                </label>
                <div className="grid grid-cols-2 gap-1.5 mb-2">
                  {WAREHOUSE_PRESETS.map(w => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => handleSetBaseAddress(w.address, w.lat && w.lng ? { lat: w.lat, lng: w.lng } : undefined)}
                      className={`text-left p-2 text-xs rounded border transition-all ${
                        baseAddress === w.address
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200 font-bold shadow-xs'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="truncate font-semibold">{w.label}</div>
                      {w.lat && w.lng && (
                        <div className="text-[10px] text-slate-400 dark:text-slate-500 font-mono mt-0.5 tabular-nums">
                          GPS: {w.lat.toFixed(4)}, {w.lng.toFixed(4)}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={baseAddress}
                  onChange={(e) => handleSetBaseAddress(e.target.value)}
                  placeholder="Nhập địa chỉ kho tùy chỉnh..."
                  className="w-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded px-2.5 py-2 text-xs focus:border-blue-500 outline-none"
                />
                <div className="flex items-center gap-2 mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Tọa độ GPS cổng kho:</span>
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-900 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 tabular-nums">
                    {baseCoords ? `${baseCoords.lat.toFixed(4)}, ${baseCoords.lng.toFixed(4)}` : 'Chưa ghim tọa độ'}
                  </span>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-700 pt-3">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-2">
                  2. Chọn phạm vi tính toán:
                </label>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => handleRunBatchDistanceSync('missing')}
                    className="w-full p-3 text-left rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 transition-all flex items-center justify-between group"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-300">
                        Chỉ tính các khách chưa có khoảng cách (0 km)
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Hiện có {customers.filter(c => (c.distanceKm === 0 || !c.distanceKm) && c.address && c.address.length > 3).length} khách hàng hợp lệ cần đo
                      </div>
                    </div>
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400 group-hover:translate-x-0.5 transition-transform">
                      Bắt đầu →
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRunBatchDistanceSync('all')}
                    className="w-full p-3 text-left rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 transition-all flex items-center justify-between group"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-300">
                        Đo lại toàn bộ tất cả khách hàng
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Cập nhật lại chuẩn xác cho toàn bộ {customers.filter(c => c.address && c.address.length > 3).length} khách hàng có địa chỉ
                      </div>
                    </div>
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400 group-hover:translate-x-0.5 transition-transform">
                      Bắt đầu →
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSyncDistanceMatrix}
                    className="w-full p-3 text-left rounded-lg border border-purple-200 dark:border-purple-800 bg-purple-50/40 dark:bg-purple-950/30 hover:border-purple-300 dark:hover:border-purple-700 hover:bg-purple-50 dark:hover:bg-purple-950/50 transition-all flex items-center justify-between group"
                  >
                    <div>
                      <div className="text-xs font-bold text-purple-900 dark:text-purple-200 group-hover:text-purple-700 dark:group-hover:text-purple-100 flex items-center gap-1.5">
                        <Sparkles size={13} className="text-purple-600 dark:text-purple-400" />
                        Đồng bộ Google Maps Distance Matrix giữa các khách hàng
                      </div>
                      <div className="text-[11px] text-purple-700/80 dark:text-purple-300/80">
                        Tính trước ma trận cự ly thực tế giữa các điểm dừng để phục vụ ghép xe (multi-drop) chính xác
                      </div>
                    </div>
                    <span className="text-xs font-bold text-purple-700 dark:text-purple-300 group-hover:translate-x-0.5 transition-transform">
                      Đồng bộ →
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
              >
                ĐÓNG
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Google Maps API Key Modal */}
      {isKeyModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-w-lg w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-300 flex items-center justify-center">
                  <Key size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase">Cấu hình Google Maps API Key</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Sử dụng Google Maps Platform Routes API để tính khoảng cách chuẩn xác</p>
                </div>
              </div>
              <button onClick={() => setIsKeyModalOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                  Google Maps API Key:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tempKey}
                    onChange={(e) => setTempKey(e.target.value)}
                    placeholder="VD: AIzaSyD..."
                    className="flex-grow border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded px-3 py-2 font-mono text-xs focus:border-blue-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleTestMapsKey(tempKey)}
                    disabled={isTestingKey}
                    className="px-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold rounded flex items-center gap-1 transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    {isTestingKey ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} className="text-amber-500" />}
                    <span>Kiểm tra</span>
                  </button>
                </div>
              </div>

              {/* Status callout */}
              {keyTestStatus && (
                <div className={`p-3 rounded-lg border flex items-start gap-2 ${
                  keyTestStatus.success 
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200' 
                    : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                }`}>
                  {keyTestStatus.success ? (
                    <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle size={16} className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="text-[11px] leading-relaxed">
                    {keyTestStatus.msg}
                  </div>
                </div>
              )}

              {/* Help tip */}
              <div className="p-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 space-y-1.5 leading-relaxed text-[11px]">
                <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1">
                  💡 Hướng dẫn nhận diện Google Maps API Key:
                </div>
                <p>
                  • Khóa Google Maps API chuẩn luôn bắt đầu bằng chuỗi <strong>AIzaSy...</strong> (gồm 39 ký tự).
                </p>
                <p>
                  • Nếu chuỗi có dạng kết thúc bằng dấu bằng (ví dụ: <code className="bg-slate-200 dark:bg-slate-800 px-1 py-0.5 rounded text-slate-700 dark:text-slate-200 font-mono">TxpCfX...=</code>), đó là <em>mã dấu vân tay SHA-1</em> chứng chỉ bảo mật, không phải API Key.
                </p>
                <p>
                  • Để lấy API Key: Vào <strong>Google Cloud Console → APIs & Services → Credentials</strong> → tạo hoặc sao chép <strong>API Key</strong> và bật dịch vụ <strong>Routes API</strong>.
                </p>
                <p>
                  • Nếu chưa có khóa, hệ thống vẫn tự động tích hợp đa tầng tuyến đường (OSRM & AI) để tính khoảng cách đường bộ thực tế mà không lo bị gián đoạn.
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsKeyModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
              >
                HỦY
              </button>
              <button
                type="button"
                onClick={handleSaveMapsKey}
                className="px-4 py-2 text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 rounded transition-colors"
              >
                LƯU CẤU HÌNH
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Distance Audit Logs Modal */}
      <DistanceAuditModal
        isOpen={showDistanceAuditModal}
        onClose={() => setShowDistanceAuditModal(false)}
        auditLogs={distanceAuditLogs || []}
        customers={customers}
        setCustomers={setCustomers}
        setDistanceAuditLogs={setDistanceAuditLogs || (() => {})}
        recordDistanceChange={recordDistanceChange || (() => {})}
      />

      {/* Coordinate & Google Maps Discrepancy Inspector Modal */}
      <CoordinateInspectorModal
        isOpen={!!inspectCustomer}
        onClose={() => setInspectCustomer(null)}
        customer={inspectCustomer}
        baseAddress={baseAddress}
        mapsApiKey={mapsApiKey}
        onUpdateCustomer={(updated) => {
          setCustomers(prev => prev.map(cust => cust.id === updated.id ? updated : cust));
          setInspectCustomer(updated);
        }}
        recordDistanceChange={recordDistanceChange || (() => {})}
      />

      {/* EXCEL EXPORT MODAL */}
      {exportModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-800 rounded-xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-700 dark:text-emerald-300">
                  <FileSpreadsheet size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase">Xuất Dữ Liệu Khách Hàng (Excel)</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Tải về file bảng tính .xlsx chuẩn hóa cự ly Google Maps & GPS</p>
                </div>
              </div>
              <button 
                onClick={() => setExportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase mb-2">
                  1. Chọn phạm vi xuất dữ liệu
                </label>
                <div className="space-y-2">
                  <label 
                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                      exportScope === 'displayed' 
                        ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100' 
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-900/40 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <input 
                      type="radio" 
                      name="exportScope" 
                      value="displayed" 
                      checked={exportScope === 'displayed'}
                      onChange={() => setExportScope('displayed')}
                      className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="text-xs">
                      <div className="font-bold flex items-center gap-1.5">
                        <span>Danh sách đang hiển thị / lọc</span>
                        <span className="px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-200 rounded text-[10px] font-mono tabular-nums">
                          {displayedCustomers.length} khách hàng
                        </span>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                        {searchTerm || filterDistance 
                          ? `Bao gồm các khách hàng khớp với từ khóa "${searchTerm}" hoặc bộ lọc cự ly hiện tại.` 
                          : 'Xuất toàn bộ danh sách khách hàng đang có trên màn hình.'}
                      </p>
                    </div>
                  </label>

                  <label 
                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                      exportScope === 'all' 
                        ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100' 
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-900/40 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <input 
                      type="radio" 
                      name="exportScope" 
                      value="all" 
                      checked={exportScope === 'all'}
                      onChange={() => setExportScope('all')}
                      className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="text-xs">
                      <div className="font-bold flex items-center gap-1.5">
                        <span>Toàn bộ cơ sở dữ liệu hệ thống</span>
                        <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded text-[10px] font-mono tabular-nums">
                          {customers.length} khách hàng
                        </span>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                        Bỏ qua các bộ lọc tìm kiếm hiện tại, xuất tất cả dữ liệu khách hàng lưu trong hệ thống.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Summary card */}
              <div className="p-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-lg text-xs space-y-2">
                <div className="font-bold text-slate-700 dark:text-slate-300 text-[11px] uppercase tracking-wide">
                  2. Cấu trúc thông tin file xuất
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Kho mốc tính khoảng cách:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100 text-right truncate max-w-[240px]">{baseAddress}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Định dạng file:</span>
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">Microsoft Excel Workbook (.xlsx)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Các cột dữ liệu:</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">10 cột chuẩn hóa tự động căn lề</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-[10px] text-slate-500 dark:text-slate-400 flex flex-wrap gap-1">
                  {['STT', 'Mã KH', 'Tên khách', 'Địa chỉ', 'Kho tham chiếu', 'Khoảng cách (km)', 'Vĩ độ Lat', 'Kinh độ Lng', 'Nguồn đo', 'Địa chỉ chuẩn hóa'].map((col) => (
                    <span key={col} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300 font-mono">
                      {col}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
              >
                HỦY
              </button>
              <button
                type="button"
                onClick={() => handleExportExcel(exportScope)}
                className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded flex items-center gap-2 shadow-sm transition-all"
              >
                <Download size={14} />
                <span>TẢI FILE EXCEL (.XLSX)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Dispatch Rules Configuration Modal */}
      {ruleModalCustomer && (
        <CustomerDispatchRuleModal
          isOpen={!!ruleModalCustomer}
          onClose={() => setRuleModalCustomer(null)}
          customer={ruleModalCustomer}
          drivers={drivers}
          onSaveCustomer={handleSaveCustomerDispatchRules}
        />
      )}

      <ConfirmDialog
        open={!!pendingLargeExcel}
        title="Xác nhận nhập danh sách lớn"
        message={`Bạn đang tải lên ${pendingLargeExcel?.totalCount || 0} khách hàng. Quá trình đo khoảng cách có thể mất vài phút. Bạn có muốn tiếp tục?`}
        confirmLabel="Tiếp tục xử lý"
        variant="warning"
        onCancel={() => setPendingLargeExcel(null)}
        onConfirm={() => {
          const payload = pendingLargeExcel;
          setPendingLargeExcel(null);
          if (payload) {
            executeExcelDistanceSync(payload.finalCustomers, payload.customersToFetch);
          }
        }}
      />
    </div>
  );
}

