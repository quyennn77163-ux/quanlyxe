const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const dedupEffect = `
  React.useEffect(() => {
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
  }, [loading, customers, setCustomers]);
`;

content = content.replace("  if (loading) {", dedupEffect + "\n  if (loading) {");

fs.writeFileSync('src/App.tsx', content);
