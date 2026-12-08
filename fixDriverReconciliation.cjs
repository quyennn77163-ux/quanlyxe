const fs = require('fs');

let content = fs.readFileSync('src/pages/DriverStats.tsx', 'utf8');

// Add handleExportReconciliationPDF
const handleExportReconciliationPDF = `
  const handleExportReconciliationPDF = async () => {
    const doc = await getPdfDoc();
    doc.text('BÁO CÁO ĐỐI SOÁT TÀI XẾ', 14, 15);
    doc.setFontSize(10);
    doc.text(\`Ngày xuất: \${new Date().toLocaleDateString('vi-VN')} | Tài xế: \${selectedDriver || 'Tất cả'}\`, 14, 22);

    const tableData = sortedKeys.map(key => {
      const data = groupedData[key];
      return [
        data.label,
        data.trips.toString(),
        data.bags.toString(),
        data.km.toString()
      ];
    });

    tableData.push([
      'TỔNG CỘNG',
      sortedKeys.reduce((sum, key) => sum + groupedData[key].trips, 0).toString(),
      sortedKeys.reduce((sum, key) => sum + groupedData[key].bags, 0).toString(),
      sortedKeys.reduce((sum, key) => sum + groupedData[key].km, 0).toString()
    ]);

    autoTable(doc, {
      startY: 25,
      head: [['Thời gian', 'Tổng chuyến', 'Tổng bao', 'Tổng KM']],
      body: tableData,
      theme: 'grid',
      styles: { fontSize: 8, font: 'Roboto' },
      headStyles: { fillColor: [79, 70, 229] },
      footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' }
    });

    doc.save(\`Doi_Soat_Tai_Xe_\${new Date().getTime()}.pdf\`);
  };
`;

content = content.replace(
  "  const handleExportPDF = async () => {",
  handleExportReconciliationPDF + "\n  const handleExportPDF = async () => {"
);

const buttonsDiv = `          <button 
            onClick={() => setViewMode('month')}
            className={\`px-3 py-1.5 text-xs font-bold rounded border transition-colors \${viewMode === 'month' ? 'bg-primary-50 text-primary-700 border-primary-200' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}\`}
          >
            THEO THÁNG
          </button>
        </div>
        <div className="ml-auto">
          <button 
            onClick={handleExportReconciliationPDF}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 border border-rose-700 rounded text-xs font-bold text-white hover:bg-rose-700 transition-colors shadow-sm"
          >
            <Download size={14} />
            Xuất báo cáo
          </button>
        </div>
      </div>`;

content = content.replace(
  /          <button \n            onClick={\(\) => setViewMode\('month'\)}\n            className=\{`px-3 py-1.5 text-xs font-bold rounded border transition-colors \$\{viewMode === 'month' \? 'bg-primary-50 text-primary-700 border-primary-200' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'\}`\}\n          >\n            THEO THÁNG\n          <\/button>\n        <\/div>\n      <\/div>/,
  buttonsDiv
);

fs.writeFileSync('src/pages/DriverStats.tsx', content);
console.log('Added export reconciliation PDF');
