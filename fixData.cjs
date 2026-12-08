const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// We'll add a quick data fix hook in Trips.tsx
const dataFix = `
  React.useEffect(() => {
    // ONE-TIME FIX FOR USER DATA (17/08/2026)
    let hasChanges = false;
    let newTrips = [...trips];

    // Fix 1: Change "Hưng" to "Tình" for "CT MINH PHÁT HUY" on "2026-08-17"
    newTrips = newTrips.map(t => {
      if (t.date === '2026-08-17' && t.driver === 'Hưng' && t.customerName === 'CT MINH PHÁT HUY') {
        hasChanges = true;
        return { ...t, driver: 'Tình' };
      }
      return t;
    });

    // Fix 2: Remove duplicate "NGỌC LINH LONG" for "Hưng" on "2026-08-17"
    const linhLongTrips = newTrips.filter(t => t.date === '2026-08-17' && t.driver === 'Hưng' && t.customerName?.includes('NGỌC LINH LONG'));
    if (linhLongTrips.length > 1) {
      // Keep only the first one
      const idsToRemove = linhLongTrips.slice(1).map(t => t.id);
      if (idsToRemove.length > 0) {
        newTrips = newTrips.filter(t => !idsToRemove.includes(t.id));
        hasChanges = true;
      }
    }

    if (hasChanges) {
      setTrips(newTrips);
    }
  }, [trips, setTrips]);
`;

content = content.replace(
  `  React.useEffect(() => {
    // Normalization logic for existing trips`,
  dataFix + `\n  React.useEffect(() => {
    // Normalization logic for existing trips`
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Added data fix hook');
