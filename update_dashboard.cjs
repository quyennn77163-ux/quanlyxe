const fs = require('fs');

let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

content = content.replace(
  'const statsPayload = Object.values(filteredDriverStats).map(s => ({',
  `const statsPayload = Object.values(filteredDriverStats)
        .filter(s => s.driver !== "Khách" && s.driver !== "Chưa xếp xe")
        .map(s => ({`
);

content = content.replace(
  'Object.keys(filteredDriverStats).forEach(driver => {',
  `Object.keys(filteredDriverStats).forEach(driver => {
      if (driver === "Khách" || driver === "Chưa xếp xe") return;`
);

fs.writeFileSync('src/pages/Dashboard.tsx', content);
