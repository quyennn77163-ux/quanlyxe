const fs = require('fs');
let code = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

const warningBlock = `
      {incompleteTrips.length > 0 && (
        <div className="bg-orange-50 rounded-lg shadow-sm border border-orange-200 overflow-hidden mb-6">
          <div className="bg-orange-100/50 border-b border-orange-200 p-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-orange-600 font-bold text-sm uppercase tracking-wide">⚠️ Cảnh báo điều phối</span>
              <span className="bg-orange-600 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">{incompleteTrips.length}</span>
            </div>
          </div>
          <div className="p-3">
            <p className="text-xs text-orange-800 mb-2">Phát hiện <span className="font-bold">{incompleteTrips.length}</span> chuyến xe thiếu thông tin Khách Hàng hoặc Tài Xế. Vui lòng cập nhật ngay.</p>
            <div className="max-h-40 overflow-y-auto pr-2 space-y-1">
              {incompleteTrips.map(t => (
                <div key={t.id} className="flex justify-between items-center text-xs bg-white border border-orange-100 p-2 rounded">
                  <div>
                    <span className="font-mono text-orange-600 font-bold">{new Date(t.date).toLocaleDateString('vi-VN')}</span>
                    <span className="mx-2 text-slate-300">|</span>
                    <span className="font-bold">{t.customerName || t.customerId || 'Thiếu KH'}</span>
                    <span className="mx-2 text-slate-300">|</span>
                    <span>Tài xế: {t.driver || 'Thiếu TX'}</span>
                  </div>
                  <span className="text-[10px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded font-medium">Chưa hoàn tất</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
`;

code = code.replace('<div className="grid grid-cols-1 md:grid-cols-3 gap-4">', warningBlock + '\n      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">');

fs.writeFileSync('src/pages/Dashboard.tsx', code);
console.log('Done');
