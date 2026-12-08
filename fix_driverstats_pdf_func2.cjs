const fs = require('fs');
let content = fs.readFileSync('src/pages/DriverStats.tsx', 'utf8');

const oldFuncStart = "  const handleExportPDF = () => {";
const oldFuncEnd = "doc.save(`BaoCaoTaiXe_${new Date().toISOString().split('T')[0]}.pdf`);\n  };";

if (content.includes(oldFuncStart) && content.includes(oldFuncEnd)) {
  const startIdx = content.indexOf(oldFuncStart);
  const endIdx = content.indexOf(oldFuncEnd) + oldFuncEnd.length;
  
  const oldStr = content.substring(startIdx, endIdx);
  
  const newPdfFunc = `  const handleExportPDF = () => {
    const doc = new jsPDF();
    doc.text('BÁO CÁO TỔNG HỢP THEO TÀI XẾ', 14, 15);
    doc.setFontSize(10);
    doc.text(\`Ngày xuất: \${new Date().toLocaleDateString('vi-VN')}\`, 14, 22);

    const filteredForPDF = selectedDriver ? trips.filter(t => t.driver === selectedDriver) : trips;
    const allDriverKms = calculateDriverKms(filteredForPDF, customers);
    const driverStatsMap: Record<string, { trips: number, bags: number }> = {};
    
    filteredForPDF.forEach(t => {
      if (!driverStatsMap[t.driver]) driverStatsMap[t.driver] = { trips: 0, bags: 0 };
      driverStatsMap[t.driver].trips += 1;
      driverStatsMap[t.driver].bags += t.bags;
    });

    const tableData = Object.keys(driverStatsMap).sort().map(d => {
      const stats = driverStatsMap[d];
      return [
        d,
        stats.trips.toString(),
        stats.bags.toString(),
        (stats.bags * 25).toString(),
        Math.round(allDriverKms[d] || 0).toString()
      ];
    });

    autoTable(doc, {
      startY: 30,
      head: [['Tài xế', 'Tổng chuyến', 'Tổng bao', 'Tổng kg', 'Tổng KM']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229] },
      styles: { font: 'helvetica', fontSize: 10 }
    });

    doc.save(\`BaoCaoTaiXe_\${new Date().toISOString().split('T')[0]}.pdf\`);
  };`;
  
  content = content.replace(oldStr, newPdfFunc);
  fs.writeFileSync('src/pages/DriverStats.tsx', content);
} else {
  console.log("Could not find func");
}
