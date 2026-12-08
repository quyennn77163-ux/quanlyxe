const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const targetEffect = `  const [filterDateStr, setFilterDateStr] = useState(today);`;
const replaceEffect = `  const [filterDateStr, setFilterDateStr] = useState(today);

  React.useEffect(() => {
    // Normalization logic for existing trips
    const hasUnnormalized = trips.some(t => ['tính', 'tỉnh'].includes((t.driver || '').trim().toLowerCase()) || ['Tính', 'Tỉnh'].includes((t.driver || '').trim()));
    if (hasUnnormalized) {
      setTrips(trips.map(t => ({
        ...t,
        driver: normalizeDriverName(t.driver)
      })));
    }
  }, [trips, setTrips]);
`;

if(content.includes(targetEffect)) {
    content = content.replace(targetEffect, replaceEffect);
    fs.writeFileSync('src/pages/Trips.tsx', content);
    console.log("Effect added");
} else {
    console.log("Effect target not found");
}
