const fs = require('fs');
let content = fs.readFileSync('src/pages/History.tsx', 'utf8');

if (!content.includes('import * as XLSX from "xlsx"')) {
  content = content.replace("import { Search, Calendar, User, History as HistoryIcon } from 'lucide-react';", 
    "import { Search, Calendar, User, History as HistoryIcon, Download, FileSpreadsheet } from 'lucide-react';\nimport * as XLSX from 'xlsx';");
  
  const buttonsStr = `
        <div className="flex gap-2">
          <button 
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 rounded text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
          >
            <Download size={14} />
            Xuất CSV
          </button>
          <button 
            onClick={exportExcel}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 border border-emerald-700 rounded text-xs font-semibold text-white hover:bg-emerald-700 transition-colors shadow-sm"
          >
            <FileSpreadsheet size={14} />
            Xuất Excel
          </button>
        </div>
      </div>
      <div className="bg-white p-4 rounded-lg shadow-sm`;

  content = content.replace('</div>\n      <div className="bg-white p-4 rounded-lg shadow-sm', buttonsStr);
  
  const exportFns = `
  const exportCSV = () => {
    if (trips.length === 0) return alert('Không có dữ liệu để xuất.');
    const headers = ['ID', 'Ngày', 'Tài xế', 'Chuyến', 'Tên khách hàng', 'ID Khách hàng', 'Số bao', 'Lơ xe'];
    const rows = trips.map(t => {
      const helperNames = (t.helperIds || []).map(id => helpers.find(h => h.id === id)?.name).filter(Boolean);
      if (t.helperId) {
        const legacyHelper = helpers.find(h => h.id === t.helperId);
        if (legacyHelper) helperNames.push(legacyHelper.name);
      }
      return [
        t.id, t.date, t.driver, t.tripNumber, t.customerName || '', t.customerId || '', t.bags, helperNames.join(', ')
      ].join(',');
    });
    const csvContent = "data:text/csv;charset=utf-8,\\uFEFF" + [headers.join(','), ...rows].join('\\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", \`LichSuChuyenXe_\${new Date().toISOString().split('T')[0]}.csv\`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportExcel = () => {
    if (trips.length === 0) return alert('Không có dữ liệu để xuất.');
    const worksheetData = trips.map(t => {
      const helperNames = (t.helperIds || []).map(id => helpers.find(h => h.id === id)?.name).filter(Boolean);
      if (t.helperId) {
        const legacyHelper = helpers.find(h => h.id === t.helperId);
        if (legacyHelper) helperNames.push(legacyHelper.name);
      }
      return {
        'ID': t.id,
        'Ngày': t.date,
        'Tài xế': t.driver,
        'Chuyến': t.tripNumber,
        'Tên khách hàng': t.customerName || '',
        'ID Khách hàng': t.customerId || '',
        'Số bao': t.bags,
        'Lơ xe': helperNames.join(', ')
      };
    });
    const ws = XLSX.utils.json_to_sheet(worksheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "LichSu");
    XLSX.writeFile(wb, \`LichSuChuyenXe_\${new Date().toISOString().split('T')[0]}.xlsx\`);
  };

  const filteredTrips = trips.filter(t => {`;
  
  content = content.replace('const filteredTrips = trips.filter(t => {', exportFns);
  
  fs.writeFileSync('src/pages/History.tsx', content);
}
