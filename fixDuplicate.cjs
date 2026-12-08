const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

content = content.replace(
  "customerId: '',\n      warehouse: '',\n    helperIds: [],\n    note: '',\n    warehouse: ''",
  "customerId: '',\n    warehouse: '',\n    helperIds: [],\n    note: ''"
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Duplicate fixed');
