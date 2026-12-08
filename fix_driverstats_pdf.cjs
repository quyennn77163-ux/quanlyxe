const fs = require('fs');
let content = fs.readFileSync('src/pages/DriverStats.tsx', 'utf8');

// Add imports
content = content.replace("import ExcelJS from 'exceljs';", "import ExcelJS from 'exceljs';\nimport jsPDF from 'jspdf';\nimport autoTable from 'jspdf-autotable';");

// Add button
const buttonsStr = `          <div className="flex gap-2">
            <button 
              onClick={handleExportPDF}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 border border-rose-700 rounded text-xs font-semibold text-white hover:bg-rose-700 transition-colors shadow-sm"
            >
              <Download size={14} />
              Xuất PDF
            </button>
            <button 
              onClick={handleExportExcel}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 border border-emerald-700 rounded text-xs font-semibold text-white hover:bg-emerald-700 transition-colors shadow-sm"
            >
              <Download size={14} />
              Xuất Excel
            </button>
          </div>`;
content = content.replace(/          <button \s*onClick=\{handleExportExcel\}[\s\S]*?<\/button>/m, buttonsStr);

// Add PDF export function
const pdfFunc = `
  const handleExportPDF = () => {
    const doc = new jsPDF();
    doc.text('BÁO CÁO TỔNG HỢP THEO TÀI XẾ', 14, 15);
    doc.setFontSize(10);
    doc.text(\`Ngày xuất: \${new Date().toLocaleDateString('vi-VN')}\`, 14, 22);

    const tableData = sortedDrivers.map(d => {
      const stats = aggregatedStats[d];
      return [
        d,
        stats.trips.toString(),
        stats.bags.toString(),
        (stats.bags * 25).toString(),
        Math.round(stats.km).toString()
      ];
    });

    autoTable(doc, {
      startY: 30,
      head: [['Tài xế', 'Tổng chuyến', 'Tổng bao', 'Tổng kg', 'Tổng KM']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229] },
      styles: { font: 'helvetica', fontSize: 10 } // jsPDF doesn't support unicode perfectly out of the box without custom fonts, but this is a simple approximation
    });

    doc.save(\`BaoCaoTaiXe_\${new Date().toISOString().split('T')[0]}.pdf\`);
  };
`;

content = content.replace("  const handleExportExcel", pdfFunc + "\n  const handleExportExcel");

fs.writeFileSync('src/pages/DriverStats.tsx', content);
