const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const bulkDeleteModal = `
      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 print:hidden">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <h3 className="font-bold text-slate-800 flex items-center gap-2 text-red-600">
                <Trash2 size={18} />
                Xóa dữ liệu hàng loạt
              </h3>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Xóa theo</label>
                <select 
                  className="w-full border border-slate-300 rounded p-2 text-sm outline-none focus:border-red-500"
                  value={deleteMode}
                  onChange={e => setDeleteMode(e.target.value as any)}
                >
                  <option value="day">Theo ngày</option>
                  <option value="week">Theo tuần (T5 - T4)</option>
                  <option value="range">Theo khoảng ngày (tuần gãy)</option>
                  <option value="month">Theo tháng</option>
                </select>
              </div>

              {(deleteMode === 'day' || deleteMode === 'week') && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Chọn ngày</label>
                  <input type="date" className="w-full border border-slate-300 rounded p-2 text-sm outline-none focus:border-red-500" value={deleteDateStr} onChange={e => setDeleteDateStr(e.target.value)} />
                </div>
              )}
              {deleteMode === 'month' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Chọn tháng</label>
                  <input type="month" className="w-full border border-slate-300 rounded p-2 text-sm outline-none focus:border-red-500" value={deleteDateStr.substring(0,7)} onChange={e => setDeleteDateStr(e.target.value + '-01')} />
                </div>
              )}
              {deleteMode === 'range' && (
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Từ ngày</label>
                    <input type="date" className="w-full border border-slate-300 rounded p-2 text-sm outline-none focus:border-red-500" value={deleteStartDate} onChange={e => setDeleteStartDate(e.target.value)} />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Đến ngày</label>
                    <input type="date" className="w-full border border-slate-300 rounded p-2 text-sm outline-none focus:border-red-500" value={deleteEndDate} onChange={e => setDeleteEndDate(e.target.value)} />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mật khẩu xác nhận</label>
                <input 
                  type="password" 
                  className="w-full border border-slate-300 rounded p-2 text-sm outline-none focus:border-red-500" 
                  placeholder="Nhập mật khẩu"
                  value={bulkDeletePassword} 
                  onChange={e => setBulkDeletePassword(e.target.value)} 
                />
              </div>
              
              {bulkDeleteError && (
                <p className="text-red-500 text-xs font-bold">{bulkDeleteError}</p>
              )}
              <p className="text-xs text-slate-500 italic">Hành động này sẽ xóa vĩnh viễn các chuyến xe trong khoảng thời gian đã chọn.</p>
            </div>
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button 
                onClick={() => {
                  setIsBulkDeleteModalOpen(false);
                  setBulkDeleteError('');
                  setBulkDeletePassword('');
                }}
                className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-200 rounded"
              >
                Hủy
              </button>
              <button 
                onClick={handleBulkDelete}
                className="px-4 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded shadow-sm"
              >
                Xác nhận Xóa
              </button>
            </div>
          </div>
        </div>
      )}`;

const replacement = `      </div>\n${bulkDeleteModal}\n    </div>\n  );\n}`;

content = content.replace(/      <\/div>\n    <\/div>\n  \);\n}/, replacement);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Fixed Modal insertion');
