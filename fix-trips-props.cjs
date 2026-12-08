const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const oldProps = `interface Props {
  trips: Trip[];
  setTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
  customers: Customer[];
  helpers: Helper[];
  setAuditLogs: React.Dispatch<React.SetStateAction<import('../types').AuditLog[]>>;
}`;

const newProps = `interface Props {
  trips: Trip[];
  setTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  helpers: Helper[];
  setAuditLogs: React.Dispatch<React.SetStateAction<import('../types').AuditLog[]>>;
  setArchivedTrips?: React.Dispatch<React.SetStateAction<Trip[]>>;
}`;

code = code.replace(oldProps, newProps);

const oldComp = `export default function Trips({ trips, setTrips, customers, helpers, setAuditLogs, setArchivedTrips }: Props) {`;
const newComp = `export default function Trips({ trips, setTrips, customers, setCustomers, helpers, setAuditLogs, setArchivedTrips }: Props) {`;

code = code.replace(oldComp, newComp);

fs.writeFileSync('src/pages/Trips.tsx', code);
console.log('done Trips.tsx props');
