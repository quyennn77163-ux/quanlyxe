const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// update newTrip state
content = content.replace(
  'helperIds: string[];\n    note: string;\n  }>({',
  'helperIds: string[];\n    note: string;\n    warehouse: string;\n  }>({'
);
content = content.replace(
  "helperIds: [],\n    note: ''\n  });",
  "helperIds: [],\n    note: '',\n    warehouse: ''\n  });"
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('newTrip state updated');
