const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// 1. Remove parentRef and rowVirtualizer from the top
const oldTop = `
  const parentRef = React.useRef<HTMLDivElement>(null);
  
  const rowVirtualizer = useVirtualizer({
    count: displayedTrips.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 64, // 64px approx row height
    overscan: 5
  });
`;

content = content.replace(oldTop, "");

// 2. Add it back after displayedTrips calculation
const oldDisplayedTrips = `  displayedTrips = displayedTrips.sort((a, b) => {
    if (sortBags !== 'none') {
       if (sortBags === 'desc') return b.bags - a.bags;
       if (sortBags === 'asc') return a.bags - b.bags;
    }
    if (sortKm !== 'none') {
       const kmA = customers.find(c => c.id === a.customerId)?.distanceKm || 0;
       const kmB = customers.find(c => c.id === b.customerId)?.distanceKm || 0;
       if (sortKm === 'desc') return kmB - kmA;
       if (sortKm === 'asc') return kmA - kmB;
    }
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });`;

content = content.replace(oldDisplayedTrips, oldDisplayedTrips + "\n" + oldTop);

fs.writeFileSync('src/pages/Trips.tsx', content);
