const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// Add imports
content = content.replace(
  "import { useVirtualizer } from '@tanstack/react-virtual';",
  "import { useVirtualizer } from '@tanstack/react-virtual';\nimport Select from 'react-select';\nimport jsPDF from 'jspdf';\nimport autoTable from 'jspdf-autotable';"
);

// Add export function
const exportCode = `
  const handleExportPDF = () => {
    const doc = new jsPDF();
    doc.text('DANH SÁCH CHUYẾN XE', 14, 15);
    doc.setFontSize(10);
    doc.text(\`Ngày xuất: \${new Date().toLocaleDateString('vi-VN')}\`, 14, 22);

    const tableData = displayedTrips.map(t => {
      const customer = customers.find(c => c.id === t.customerId);
      return [
        new Date(t.date).toLocaleDateString('vi-VN'),
        t.driver,
        \`C\${t.tripNumber}\`,
        customer ? customer.name : 'Chưa chọn',
        t.bags,
        customer ? customer.distanceKm : 0
      ];
    });

    autoTable(doc, {
      startY: 25,
      head: [['Ngày', 'Tài xế', 'Chuyến', 'Khách hàng', 'Số bao', 'Khoảng cách (km)']],
      body: tableData,
      theme: 'grid',
      styles: { fontSize: 8, font: 'helvetica' },
      headStyles: { fillColor: [79, 70, 229] }
    });

    doc.save(\`Danh_Sach_Chuyen_Xe_\${new Date().getTime()}.pdf\`);
  };
`;

content = content.replace(
  "const startListening = () => {",
  exportCode + "\n  const startListening = () => {"
);

// Add export button
content = content.replace(
  /<button\s+onClick=\{handleSuggestDispatch\}/,
  `<button 
            onClick={handleExportPDF}
            className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-bold rounded hover:bg-slate-50 flex items-center gap-1 shadow-sm"
          >
            <span className="hidden sm:inline">XUẤT PDF</span>
            <span className="sm:hidden">PDF</span>
          </button>
          <button 
            onClick={handleSuggestDispatch}`
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('PDF export added');
