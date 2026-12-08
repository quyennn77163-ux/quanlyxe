const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const bulkDeleteOld = `    const tripIdsToDelete = new Set(tripsToDelete.map(t => t.id));
    const newTrips = trips.filter(t => !tripIdsToDelete.has(t.id));
    
    setTrips(newTrips);
    setIsBulkDeleteModalOpen(false);`;

const bulkDeleteNew = `    const tripIdsToDelete = new Set(tripsToDelete.map(t => t.id));
    const newTrips = trips.filter(t => !tripIdsToDelete.has(t.id));
    
    setTrips(newTrips);
    setArchivedTrips(prev => [...prev, ...tripsToDelete]);
    setIsBulkDeleteModalOpen(false);`;

content = content.replace(bulkDeleteOld, bulkDeleteNew);
fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Bulk delete updated');
