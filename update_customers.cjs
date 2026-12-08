const fs = require('fs');
let content = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

// Update imports
content = content.replace(
  "import { MapPin, Plus, Trash2, Upload, FileSpreadsheet, Loader2, Search, Eye, EyeOff, ArrowUpDown, Filter, History as HistoryIcon } from 'lucide-react';",
  "import { MapPin, Plus, Trash2, Upload, FileSpreadsheet, Loader2, Search, Eye, EyeOff, ArrowUpDown, Filter, History as HistoryIcon, Merge, RefreshCw, Map as MapIcon, X } from 'lucide-react';"
);

// Add state variables
const stateVarsInsert = `
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState<{processed: number, total: number} | null>(null);
  const [dedupModalOpen, setDedupModalOpen] = useState(false);
  const [mergedCustomers, setMergedCustomers] = useState<Customer[]>([]);
  const [duplicatesCount, setDuplicatesCount] = useState(0);
  const [mapModalOpen, setMapModalOpen] = useState<{isOpen: boolean, customer: Customer | null}>({isOpen: false, customer: null});
`;
content = content.replace(
  "const fileInputRef = useRef<HTMLInputElement>(null);",
  "const fileInputRef = useRef<HTMLInputElement>(null);" + stateVarsInsert
);

// Add functions
const functionsInsert = `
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
       alert("Không tìm thấy khách hàng trùng lặp nào (dựa trên tên hoặc mã)!");
    }
  };

  const confirmDedup = () => {
     localStorage.setItem('customers_backup', JSON.stringify(customers));
     setHasBackup(true);
     setCustomers(mergedCustomers);
     setDedupModalOpen(false);
     alert(\`Đã dọn dẹp \${duplicatesCount} khách hàng trùng lặp!\`);
  };

  const handleSyncMissingDistances = async () => {
    const missing = customers.filter(c => c.distanceKm === 0 && c.address && c.address.length > 5);
    if (missing.length === 0) {
       alert('Không có khách hàng nào thiếu khoảng cách (hoặc không có địa chỉ hợp lệ).');
       return;
    }
    
    if (!baseAddress) {
       alert('Vui lòng nhập địa chỉ cơ sở (kho hàng) trước!');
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
            const contentType = response.headers.get("content-type");
            if (response.ok && contentType && contentType.includes("application/json")) {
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
       } catch(e) {
          console.error("Sync error:", e);
       }
    }
    
    setIsSyncing(false);
    setSyncProgress(null);
    alert('Đã hoàn tất đồng bộ khoảng cách!');
  };
`;
content = content.replace(
  "const handleAdd = (e: React.FormEvent) => {",
  functionsInsert + "\n  const handleAdd = (e: React.FormEvent) => {"
);

// Add buttons
const buttonsInsert = `
          <button 
            onClick={handleFindDuplicates}
            className="px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold rounded hover:bg-amber-100 flex items-center gap-1 shadow-sm transition-all duration-200"
          >
            <Merge size={14} />
            <span className="hidden sm:inline">DỌN TRÙNG LẶP</span>
          </button>
          <button 
            onClick={handleSyncMissingDistances}
            disabled={isSyncing}
            className="px-3 py-1.5 bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold rounded hover:bg-blue-100 flex items-center gap-1 shadow-sm transition-all duration-200 disabled:opacity-50"
          >
            {isSyncing ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
            <span className="hidden sm:inline">{isSyncing && syncProgress ? \`ĐỒNG BỘ (\${syncProgress.processed}/\${syncProgress.total})\` : 'ĐỒNG BỘ 0KM'}</span>
          </button>
`;
content = content.replace(
  "<button \n            onClick={() => setShowCsvImport(!showCsvImport)}",
  buttonsInsert + "\n          <button \n            onClick={() => setShowCsvImport(!showCsvImport)}"
);

// Add Map Action button in Table
const mapActionInsert = `
                          <button 
                            onClick={() => setMapModalOpen({isOpen: true, customer: c})}
                            className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                            title="Xem bản đồ & Tuyến đường"
                          >
                            <MapIcon size={14} />
                          </button>
`;
content = content.replace(
  /onClick=\{\(\) => \{\s*setEditingId\(c\.id\);\s*setEditDistance\(c\.distanceKm\.toString\(\)\);\s*\}\}/,
  (match) => mapActionInsert + "\n" + match
);
content = content.replace(
  /<button \n                            onClick=\{\(\) => \{\n                              setEditingId\(c\.id\);\n                              setEditDistance\(c\.distanceKm\.toString\(\)\);\n                            \}\}/,
  mapActionInsert + "\n<button \n                            onClick={() => {\n                              setEditingId(c.id);\n                              setEditDistance(c.distanceKm.toString());\n                            }}"
);

// Add Modals at the end of the file
const modalsInsert = `
      {dedupModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold text-slate-800 mb-2 flex items-center gap-2">
              <Merge className="text-amber-500" />
              Dọn dẹp trùng lặp
            </h3>
            <p className="text-sm text-slate-600 mb-4">
              Hệ thống tìm thấy <strong>{duplicatesCount}</strong> khách hàng trùng lặp (trùng mã hoặc trùng tên). 
              Các dữ liệu này sẽ được gộp lại, ưu tiên giữ lại khách hàng có <strong>khoảng cách KM lớn nhất</strong>.
            </p>
            <div className="flex gap-3 justify-end mt-6">
              <button 
                onClick={() => setDedupModalOpen(false)}
                className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded transition-colors"
              >
                HỦY
              </button>
              <button 
                onClick={confirmDedup} 
                className="px-4 py-2 text-sm font-bold bg-amber-500 text-white hover:bg-amber-600 rounded transition-colors"
              >
                XÁC NHẬN GỘP
              </button>
            </div>
          </div>
        </div>
      )}

      {mapModalOpen.isOpen && mapModalOpen.customer && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <MapIcon className="text-blue-500" size={18} />
                Bản đồ & Lộ trình: {mapModalOpen.customer.name}
              </h3>
              <button onClick={() => setMapModalOpen({isOpen: false, customer: null})} className="text-slate-400 hover:text-slate-600">
                 <X size={20} />
              </button>
            </div>
            <div className="p-4 flex-grow flex flex-col gap-4">
              <div className="flex flex-col md:flex-row justify-between text-sm gap-2">
                 <div><span className="font-bold text-slate-600">Từ (Kho):</span> {baseAddress}</div>
                 <div><span className="font-bold text-slate-600">Đến (KH):</span> {mapModalOpen.customer.address}</div>
                 <div className="text-indigo-600 font-bold bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100 whitespace-nowrap">Hệ thống: {mapModalOpen.customer.distanceKm} km</div>
              </div>
              <div className="flex-grow bg-slate-100 rounded border border-slate-200 overflow-hidden relative min-h-[400px]">
                 <iframe 
                   width="100%" 
                   height="100%" 
                   frameBorder="0" 
                   style={{border:0}}
                   src={\`https://maps.google.com/maps?saddr=\${encodeURIComponent(baseAddress)}&daddr=\${encodeURIComponent(mapModalOpen.customer.address)}&output=embed\`}
                   allowFullScreen
                 ></iframe>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
`;
content = content.replace("    </div>\n  );\n}", modalsInsert);

fs.writeFileSync('src/pages/Customers.tsx', content);
