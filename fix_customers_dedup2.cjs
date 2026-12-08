const fs = require('fs');
let content = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

const oldDedup = `  React.useEffect(() => {
    if (customers.length === 0) return;
    const deduped: Customer[] = [];
    let changed = false;
    for (const c of customers) {
      const exists = deduped.find(d => d.code === c.code && d.name === c.name && d.address === c.address);
      if (exists) {
         changed = true;
      } else {
         deduped.push(c);
      }
    }
    if (changed) {
      setCustomers(deduped);
    }
  }, [customers, setCustomers]);`;

const newDedup = `  React.useEffect(() => {
    if (customers.length === 0) return;
    const deduped: Customer[] = [];
    let changed = false;
    for (const c of customers) {
      const exists = deduped.find(d => d.code === c.code && d.name === c.name && d.address === c.address);
      if (exists) {
         changed = true;
         if (c.distanceKm > exists.distanceKm) {
             exists.distanceKm = c.distanceKm;
         }
      } else {
         deduped.push({...c});
      }
    }
    if (changed) {
      setCustomers(deduped);
    }
  }, [customers, setCustomers]);`;

content = content.replace(oldDedup, newDedup);
fs.writeFileSync('src/pages/Customers.tsx', content);
