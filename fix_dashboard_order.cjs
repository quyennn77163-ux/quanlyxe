const fs = require('fs');
let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

// Find the section where driverKms and driverStats are defined:
const driverStatsRegex = /const driverKms = calculateDriverKms\(trips, customers\);\s*const driverStats = trips\.reduce\(\(acc, trip\) => \{[\s\S]*?\}, \{\} as Record<string, \{ driver: string, trips: number, bags: number, km: number \}>\);/;
const match = content.match(driverStatsRegex);

if (match) {
  content = content.replace(match[0], ''); // Remove from original position
  
  // Insert it before filteredTrips
  content = content.replace('// Filter trips for AI', match[0] + '\n\n  // Filter trips for AI');
  
  fs.writeFileSync('src/pages/Dashboard.tsx', content);
  console.log('Fixed order in Dashboard.tsx');
} else {
  console.log('Regex did not match');
}
