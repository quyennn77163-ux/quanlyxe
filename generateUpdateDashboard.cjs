const fs = require('fs');

let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

const newChartLogic = `
  const weekStart = new Date(filterDateStr);
  const day = weekStart.getDay();
  const diffToMonday = weekStart.getDate() - day + (day === 0 ? -6 : 1);
  weekStart.setDate(diffToMonday);

  const weekChartData = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    const dayLabel = d.toLocaleDateString('vi-VN', { weekday: 'short' });
    const dayTrips = trips.filter(t => t.date === dateStr);
    const bags = dayTrips.reduce((sum, t) => sum + t.bags, 0);
    return { name: dayLabel, date: dateStr, bags, tons: (bags * 25) / 1000 };
  });
`;

content = content.replace(
  /const last7DaysData = Array\.from\(\{ length: 7 \}\)\.map\(\(_, i\) => \{[\s\S]*?\}\);/,
  newChartLogic
);

content = content.replace(
  /<BarChart data=\{last7DaysData\}/,
  '<BarChart data={weekChartData}'
);

content = content.replace(
  />Khối Lượng Vận Chuyển \(7 Ngày\)</,
  '>Khối Lượng Vận Chuyển Theo Tuần<'
);

fs.writeFileSync('src/pages/Dashboard.tsx', content);
console.log('Dashboard Recharts updated');
