const fs = require('fs');
let content = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

// Fix Excel import duplication
const oldSetCustomers = "      setCustomers(prev => [...prev, ...finalCustomers]);";
const newSetCustomers = `      setCustomers(prev => {
        const next = [...prev];
        for (const newCust of finalCustomers) {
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
content = content.replace(oldSetCustomers, newSetCustomers);

// Insert deduplication effect
const dedupEffect = `
  React.useEffect(() => {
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
  }, [customers, setCustomers]);
`;

content = content.replace("export default function Customers({ customers, setCustomers }: Props) {", "export default function Customers({ customers, setCustomers }: Props) {" + dedupEffect);

fs.writeFileSync('src/pages/Customers.tsx', content);
