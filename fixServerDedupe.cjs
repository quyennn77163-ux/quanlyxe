const fs = require('fs');

let content = fs.readFileSync('server.ts', 'utf8');

const dedupeCode = `
    const text = response.text || "[]";
    let data = JSON.parse(text);
    
    // Server-side deduplication
    if (Array.isArray(data)) {
      const uniqueTrips = [];
      const seen = new Set();
      
      data.forEach(trip => {
        // Create a unique key for the trip (ignoring ID and bags if they differ slightly)
        const key = \`\${trip.date}_\${trip.driver}_\${trip.tripNumber}_\${trip.customerName}\`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueTrips.push(trip);
        } else {
          console.log("Removed duplicate trip from AI response:", key);
        }
      });
      data = uniqueTrips;
    }
`;

content = content.replace(
  `    const text = response.text || "[]";
    const data = JSON.parse(text);`,
  dedupeCode
);

fs.writeFileSync('server.ts', content);
console.log('Added server-side deduplication to server.ts');
