const fs = require('fs');

let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

// Replace "Biểu Đồ Hiệu Suất Tài Xế (Tổng)" with "Biểu Đồ Sản Lượng Bao & Số KM"
content = content.replace(
  />Biểu Đồ Hiệu Suất Tài Xế \(Tổng\)</g,
  '>Biểu Đồ Sản Lượng Bao & Số KM<'
);

// Replace "trips" with "km" in the Bar chart
content = content.replace(
  /<Bar yAxisId="right" dataKey="trips" name="Số Chuyến" fill="var\(--theme-300\)" radius=\{\[2, 2, 0, 0\]\} barSize=\{16\} \/>/g,
  '<Bar yAxisId="right" dataKey="km" name="Số KM" fill="var(--theme-300)" radius={[2, 2, 0, 0]} barSize={16} />'
);

fs.writeFileSync('src/pages/Dashboard.tsx', content);
console.log('Chart updated');
