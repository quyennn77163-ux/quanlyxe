const fs = require('fs');
let code = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

code = code.replace(
  "const incompleteTrips = trips.filter(t => !t.customerId || !t.driver || t.driver === 'Chưa xếp xe');",
  "const incompleteTrips = trips.filter(t => !t.customerId || !t.driver || t.driver === 'Chưa xếp xe');\n  const transferTrips = trips.filter(t => t.isTransfer && !t.transferDriver);"
);

const newWidget = `
      {transferTrips.length > 0 && (
        <div className="bg-yellow-50 rounded-lg shadow-sm border border-yellow-300 overflow-hidden mb-6 animate-pulse shadow-[0_0_10px_rgba(250,204,21,0.3)]">
          <div className="bg-yellow-200/50 border-b border-yellow-300 p-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-yellow-700 font-bold text-sm uppercase tracking-wide flex items-center gap-1"><Truck size={16}/> ⚠️ Cần Xe Tăng Bo Gấp</span>
              <span className="bg-yellow-600 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">{transferTrips.length}</span>
            </div>
          </div>
          <div className="p-3">
            <p className="text-xs text-yellow-800 mb-2">Đang có <span className="font-bold">{transferTrips.length}</span> chuyến cần xe tăng bo nhưng chưa có tài xế phụ trách.</p>
            <div className="max-h-40 overflow-y-auto pr-2 space-y-1">
              {transferTrips.map(t => {
                const customer = customers.find(c => c.id === t.customerId);
                return (
                  <div key={t.id} className="flex justify-between items-center text-xs bg-white border border-yellow-200 p-2 rounded">
                    <div>
                      <span className="font-mono text-yellow-600 font-bold">{new Date(t.date).toLocaleDateString('vi-VN')}</span>
                      <span className="mx-2 text-slate-300">|</span>
                      <span className="font-bold">{t.customerName || customer?.name || 'Chưa có KH'}</span>
                      <span className="mx-2 text-slate-300">|</span>
                      <span>Chính: {t.driver}</span>
                    </div>
                    <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded font-medium border border-yellow-200">Chờ Tài Xế T.Bo</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
`;

code = code.replace(
  "{incompleteTrips.length > 0 && (",
  newWidget + "\n      {incompleteTrips.length > 0 && ("
);

fs.writeFileSync('src/pages/Dashboard.tsx', code);
console.log('patched Dashboard.tsx');
