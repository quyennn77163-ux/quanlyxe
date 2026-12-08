const fs = require('fs');
let content = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

const oldSetCustomersCsv = "setCustomers([...customers, ...newCustomers]);";
const newSetCustomersCsv = `setCustomers(prev => {
        const next = [...prev];
        for (const newCust of newCustomers) {
          const matchIdx = next.findIndex(c => 
            c.code === newCust.code && 
            c.name === newCust.name && 
            c.address === newCust.address
          );
          if (matchIdx !== -1) {
             next[matchIdx] = { ...next[matchIdx], distanceKm: newCust.distanceKm };
          } else {
             next.push(newCust);
          }
        }
        return next;
      });`;

content = content.replace(oldSetCustomersCsv, newSetCustomersCsv);
fs.writeFileSync('src/pages/Customers.tsx', content);
