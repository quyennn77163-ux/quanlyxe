const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

content = content.replace(
  "customerId: '',\n      helperIds: [],",
  "customerId: '',\n      warehouse: '',\n      helperIds: [],"
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('handleAdd reset fixed');
