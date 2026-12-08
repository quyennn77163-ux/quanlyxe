const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// Update Props
content = content.replace(
  `  setAuditLogs: React.Dispatch<React.SetStateAction<import('../types').AuditLog[]>>;
}`,
  `  setAuditLogs: React.Dispatch<React.SetStateAction<import('../types').AuditLog[]>>;
  setArchivedTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
}`
);

// Update Trips component signature
content = content.replace(
  `export default function Trips({ trips, setTrips, customers, helpers, setAuditLogs }: Props) {`,
  `export default function Trips({ trips, setTrips, customers, helpers, setAuditLogs, setArchivedTrips }: Props) {
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);`
);

// Update handleRemove
const handleRemoveOld = `  const handleRemove = (id: string) => {
    if (confirm('Bạn có chắc muốn xóa chuyến đi này?')) {
      const trip = trips.find(t => t.id === id);
      setTrips(trips.filter(t => t.id !== id));
      if (trip) {
        setAuditLogs(prev => [{
          id: crypto.randomUUID(),
          tripId: id,
          action: 'DELETE',
          timestamp: new Date().toISOString(),
          user: 'Người dùng',
          details: \`Xóa chuyến xe C\${trip.tripNumber} của tài xế \${trip.driver}\`
        }, ...prev]);
      }
    }
  };`;

const handleRemoveNew = `  const confirmDelete = (id: string) => {
    const trip = trips.find(t => t.id === id);
    if (trip) {
      setDeleteConfirmId(id);
    }
  };

  const executeDelete = () => {
    if (!deleteConfirmId) return;
    const trip = trips.find(t => t.id === deleteConfirmId);
    if (trip) {
      setTrips(trips.filter(t => t.id !== deleteConfirmId));
      setArchivedTrips(prev => [...prev, trip]);
      setAuditLogs(prev => [{
        id: crypto.randomUUID(),
        tripId: deleteConfirmId,
        action: 'DELETE',
        timestamp: new Date().toISOString(),
        user: 'Người dùng',
        details: \`Xóa chuyến xe C\${trip.tripNumber} của tài xế \${trip.driver} (Đưa vào thùng rác)\`
      }, ...prev]);
    }
    setDeleteConfirmId(null);
  };`;
content = content.replace(handleRemoveOld, handleRemoveNew);

// Replace onClick={() => handleRemove(t.id)}
content = content.replace(/onClick=\{\(\) => handleRemove\(t.id\)\}/g, `onClick={() => confirmDelete(t.id)}`);

// Add alert triangle import if not there
if (!content.includes('AlertTriangle')) {
  content = content.replace(
    `import { Plus, Trash2, ClipboardList, Camera, Sparkles, Loader2, Mic, MicOff } from 'lucide-react';`,
    `import { Plus, Trash2, ClipboardList, Camera, Sparkles, Loader2, Mic, MicOff, AlertTriangle } from 'lucide-react';`
  );
}

// Add the modal at the end
const deleteModal = `
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 print:hidden">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center mb-4">
                <AlertTriangle className="text-orange-600" size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">Chuyển vào thùng rác</h3>
              <p className="text-slate-600 text-sm mb-6">Bạn có chắc chắn muốn xóa chuyến xe này? Dữ liệu sẽ được chuyển vào Kho lưu trữ (Thùng rác).</p>
              <div className="flex w-full gap-3">
                <button 
                  onClick={() => setDeleteConfirmId(null)}
                  className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg transition-colors"
                >
                  Hủy
                </button>
                <button 
                  onClick={executeDelete}
                  className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-medium rounded-lg transition-colors shadow-sm shadow-orange-200"
                >
                  Xóa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}`;

content = content.replace(/      \{isBulkDeleteModalOpen && \(/, deleteModal + '\n      {isBulkDeleteModalOpen && (');

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Trips updated');
