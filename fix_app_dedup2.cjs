const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const oldDedup = `  React.useEffect(() => {
    if (loading || customers.length === 0) return;
    const deduped = [];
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
  }, [loading, customers, setCustomers]);`;

const newDedup = `  React.useEffect(() => {
    if (loading || customers.length === 0) return;
    const deduped: import('./types').Customer[] = [];
    let changed = false;
    for (const c of customers) {
      const exists = deduped.find(d => d.code === c.code && d.name === c.name && d.address === c.address);
      if (exists) {
         changed = true;
         // Keep the max distance if duplicates found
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
  }, [loading, customers, setCustomers]);`;

content = content.replace(oldDedup, newDedup);
fs.writeFileSync('src/App.tsx', content);
