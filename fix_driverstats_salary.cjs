const fs = require('fs');
let content = fs.readFileSync('src/pages/DriverStats.tsx', 'utf8');

const newPdfFunc = `  const handleExportPDF = () => {
    const doc = new jsPDF();
    doc.text('BÁO CÁO TỔNG HỢP & LƯƠNG TÀI XẾ', 14, 15);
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

    const ratePerKm = 1500;
    const ratePerBag = 3000;

    const tableData = Object.keys(driverStatsMap).sort().map(d => {
      const stats = driverStatsMap[d];
      const km = Math.round(allDriverKms[d] || 0);
      const estimatedSalary = (stats.bags * ratePerBag) + (km * ratePerKm);
      return [
        d,
        stats.trips.toString(),
        stats.bags.toString(),
        km.toString(),
        new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(estimatedSalary)
      ];
    });

    autoTable(doc, {
      startY: 30,
      head: [['Tài xế', 'Tổng chuyến', 'Tổng bao', 'Tổng KM', 'Ước tính Lương']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229] },
      styles: { font: 'helvetica', fontSize: 9 }
    });

    // Add note about formula
    const finalY = (doc as any).lastAutoTable.finalY || 30;
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text('*Ghi chú: Lương ước tính = (Số bao x 3,000đ) + (Số KM x 1,500đ)', 14, finalY + 10);

    doc.save(\`BaoCaoLuongTaiXe_\${new Date().toISOString().split('T')[0]}.pdf\`);
  };`;

content = content.replace(/  const handleExportPDF = \(\) => \{[\s\S]*?doc\.save\([^)]+\);\n  \};\n/m, newPdfFunc);

fs.writeFileSync('src/pages/DriverStats.tsx', content);
