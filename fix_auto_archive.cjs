const fs = require('fs');
let store = fs.readFileSync('src/store.ts', 'utf8');

const autoArchiveCode = `
  // Auto archive trips older than 3 months
  useEffect(() => {
    if (!loading && trips.length > 0) {
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
      const cutoffDate = threeMonthsAgo.toISOString().split('T')[0];

      const oldTrips = trips.filter(t => t.date < cutoffDate);
      if (oldTrips.length > 0) {
        const newActive = trips.filter(t => t.date >= cutoffDate);
        // We need to move oldTrips to archivedTrips
        setArchivedTrips(prev => {
          const combined = [...prev, ...oldTrips];
          // deduplicate just in case
          const unique = Array.from(new Map(combined.map(item => [item.id, item])).values());
          return unique;
        });
        setTrips(newActive);
      }
    }
  }, [loading, trips.length]);
`;

store = store.replace('// Sync local storage on first load if cloud is empty', autoArchiveCode + '\n  // Sync local storage on first load if cloud is empty');
fs.writeFileSync('src/store.ts', store);
console.log('Archiving added');
