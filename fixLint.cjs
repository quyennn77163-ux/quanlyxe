const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

content = content.replace(
  `        setNewTrip({
          date: today,
          driver: data.driver,
          tripNumber: 1, // Will recalculate
          bags: '',
          customerId: data.customerId || '',
          helperIds: data.helperIds || [],
          note: ""
        });`,
  `        setNewTrip({
          date: today,
          driver: data.driver,
          tripNumber: 1, // Will recalculate
          bags: '',
          customerId: data.customerId || '',
          helperIds: data.helperIds || [],
          note: "",
          warehouse: ''
        });`
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Lint error fixed');
