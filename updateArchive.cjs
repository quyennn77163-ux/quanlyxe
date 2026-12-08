const fs = require('fs');
let content = fs.readFileSync('src/pages/Archive.tsx', 'utf8');

content = content.replace(
  `import { Archive as ArchiveIcon, Search } from 'lucide-react';`,
  `import { Archive as ArchiveIcon, Search, RotateCcw, Trash2, AlertTriangle } from 'lucide-react';\nimport { AuditLog } from '../types';`
);

content = content.replace(
  `  archivedTrips: Trip[];
  customers: Customer[];
}`,
  `  archivedTrips: Trip[];
  setArchivedTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
  trips: Trip[];
  setTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
  customers: Customer[];
  setAuditLogs: React.Dispatch<React.SetStateAction<AuditLog[]>>;
}`
);

content = content.replace(
  `export default function Archive({ archivedTrips, customers }: Props) {`,
  `export default function Archive({ archivedTrips, setArchivedTrips, trips, setTrips, customers, setAuditLogs }: Props) {
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const handleRestore = (id: string) => {
    const tripToRestore = archivedTrips.find(t => t.id === id);
    if (tripToRestore) {
      setTrips(prev => [...prev, tripToRestore]);
      setArchivedTrips(prev => prev.filter(t => t.id !== id));
      setAuditLogs(prev => [{
        id: crypto.randomUUID(),
        action: 'restore',
        details: \`Khôi phục chuyến xe C\${tripToRestore.tripNumber} của tài xế \${tripToRestore.driver}\`,
        timestamp: new Date().toISOString()
      }, ...prev]);
    }
  };

  const handlePermanentDelete = (id: string) => {
    const trip = archivedTrips.find(t => t.id === id);
    if (trip) {
      setArchivedTrips(prev => prev.filter(t => t.id !== id));
      setAuditLogs(prev => [{
        id: crypto.randomUUID(),
        action: 'delete',
        details: \`Xóa vĩnh viễn chuyến xe C\${trip.tripNumber} của tài xế \${trip.driver} từ thùng rác\`,
        timestamp: new Date().toISOString()
      }, ...prev]);
    }
    setDeleteConfirm(null);
  };
`
);

const theadOld = `<tr>
                <th className="px-4 py-3 font-semibold text-slate-600">Ngày</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Tài xế</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-center">Chuyến</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Khách hàng</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-right">Số bao</th>
              </tr>`;

const theadNew = `<tr>
                <th className="px-4 py-3 font-semibold text-slate-600">Ngày</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Tài xế</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-center">Chuyến</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Khách hàng</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-right">Số bao</th>
                <th className="px-4 py-3 font-semibold text-slate-600 text-right">Thao tác</th>
              </tr>`;
content = content.replace(theadOld, theadNew);

const trOld = `<td className="px-4 py-3 text-right font-mono font-medium text-slate-700">
                      {t.bags}
                    </td>
                  </tr>`;

const trNew = `<td className="px-4 py-3 text-right font-mono font-medium text-slate-700">
                      {t.bags}
                    </td>
                    <td className="px-4 py-3 text-right flex justify-end gap-2">
                      <button 
                        onClick={() => handleRestore(t.id)}
                        className="p-1.5 text-primary-600 hover:bg-primary-50 rounded transition-colors"
                        title="Khôi phục"
                      >
                        <RotateCcw size={16} />
                      </button>
                      <button 
                        onClick={() => setDeleteConfirm(t.id)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded transition-colors"
                        title="Xóa vĩnh viễn"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>`;
content = content.replace(trOld, trNew);

const deleteModal = `
      {deleteConfirm && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <AlertTriangle className="text-red-600" size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">Xóa vĩnh viễn</h3>
              <p className="text-slate-600 text-sm mb-6">Bạn có chắc chắn muốn xóa vĩnh viễn chuyến xe này? Hành động này không thể hoàn tác.</p>
              <div className="flex w-full gap-3">
                <button 
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg transition-colors"
                >
                  Hủy
                </button>
                <button 
                  onClick={() => handlePermanentDelete(deleteConfirm)}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors shadow-sm shadow-red-200"
                >
                  Xóa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
`;

content = content.replace(`    </div>\n  );\n}`, `\n${deleteModal}\n    </div>\n  );\n}`);

fs.writeFileSync('src/pages/Archive.tsx', content);
console.log('Archive page updated');
