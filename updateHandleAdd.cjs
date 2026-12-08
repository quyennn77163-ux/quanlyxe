const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

content = content.replace(
  'customerId: newTrip.customerId,\n      helperIds: newTrip.helperIds,\n      note: newTrip.note\n    };',
  'customerId: newTrip.customerId,\n      helperIds: newTrip.helperIds,\n      note: newTrip.note,\n      warehouse: newTrip.warehouse\n    };'
);

content = content.replace(
  "customerId: '',",
  "customerId: '',\n      warehouse: '',"
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('handleAdd updated');
