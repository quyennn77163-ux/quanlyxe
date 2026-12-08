const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

content = content.replace(
  "customerName: t.customerName || '',\n            helperIds: [],\n      note: ''\n          };",
  "customerName: t.customerName || '',\n            warehouse: t.warehouse || '',\n            helperIds: [],\n            note: ''\n          };"
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Extracted trips updated');
