const fs = require('fs');
let app = fs.readFileSync('src/App.tsx', 'utf8');

const notifCode = `
  const prevTripsRef = React.useRef<import('./types').Trip[]>([]);
  
  React.useEffect(() => {
    if (loading || prevTripsRef.current.length === 0) {
      prevTripsRef.current = trips;
      return;
    }
    
    // Request permission if not granted
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
    
    // Check for new trips
    const oldIds = new Set(prevTripsRef.current.map(t => t.id));
    const newTrips = trips.filter(t => !oldIds.has(t.id));
    
    if (newTrips.length > 0 && Notification.permission === 'granted') {
      newTrips.forEach(t => {
        new Notification('Chuyến xe mới được phân bổ', {
          body: \`Tài xế \${t.driver} vừa được phân bổ chuyến C\${t.tripNumber} (\${t.bags} bao)\`
        });
        
        // Calculate KM today for this driver
        const todayTrips = trips.filter(trip => trip.date === t.date && trip.driver === t.driver);
        let totalKm = 0;
        todayTrips.forEach(trip => {
          const cust = customers.find(c => c.id === trip.customerId);
          if (cust) {
            totalKm += (cust.distanceKm * 2);
          }
        });
        
        // Threshold let's say 300km
        if (totalKm > 300) {
          setTimeout(() => {
            new Notification('Cảnh báo vượt định mức', {
              body: \`Tài xế \${t.driver} đã chạy \${totalKm} km hôm nay (vượt 300km)\`
            });
          }, 1000); // 1 sec later to prevent stacking too fast
        }
      });
    }
    
    prevTripsRef.current = trips;
  }, [trips, loading, customers]);
`;

if (!app.includes('Notification.permission')) {
  app = app.replace(
    '  React.useEffect(() => {\n    if (loading || customers.length === 0) return;',
    notifCode + '\n  React.useEffect(() => {\n    if (loading || customers.length === 0) return;'
  );
  fs.writeFileSync('src/App.tsx', app);
  console.log('Added notifications');
} else {
  console.log('Already added');
}
