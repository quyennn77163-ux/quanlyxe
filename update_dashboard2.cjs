const fs = require('fs');

let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

const fleetDriversStr = `const FLEET_DRIVERS = ["Thắng", "Sương", "Thuận", "Tình", "Hưng", "Tường"];`;

content = content.replace(
  'const driverStats = trips.reduce((acc, trip) => {',
  `${fleetDriversStr}\n  const driverStats = trips.reduce((acc, trip) => {
    if (!FLEET_DRIVERS.includes(trip.driver)) return acc;`
);

content = content.replace(
  'const filteredDriverStats = filteredTrips.reduce((acc, trip) => {',
  `const filteredDriverStats = filteredTrips.reduce((acc, trip) => {
    if (!FLEET_DRIVERS.includes(trip.driver)) return acc;`
);

fs.writeFileSync('src/pages/Dashboard.tsx', content);
