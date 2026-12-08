const fs = require('fs');

let typesContent = fs.readFileSync('src/types.ts', 'utf8');
if (!typesContent.includes('ArchivedTrip')) {
  typesContent += `\nexport type ArchivedTrip = Trip;`;
  fs.writeFileSync('src/types.ts', typesContent);
}

let storeContent = fs.readFileSync('src/store.ts', 'utf8');
if (!storeContent.includes('archivedTrips')) {
  storeContent = storeContent.replace(
    'const [trips, setTripsState] = useState<Trip[]>([]);',
    `const [trips, setTripsState] = useState<Trip[]>([]);
  const [archivedTrips, setArchivedTripsState] = useState<Trip[]>([]);`
  );
  
  storeContent = storeContent.replace(
    'if (loadedCount === 4) setLoading(false);',
    `if (loadedCount === 5) setLoading(false);`
  );
  
  const tripHook = `
    const unsubT = onSnapshot(doc(db, 'appData', 'trips'), (docSnap) => {
      if (docSnap.exists()) {
        setTripsState(docSnap.data().data || []);
      }
      checkLoaded();
    });`;
    
  const archivedTripHook = `
    const unsubAT = onSnapshot(doc(db, 'appData', 'archivedTrips'), (docSnap) => {
      if (docSnap.exists()) {
        setArchivedTripsState(docSnap.data().data || []);
      }
      checkLoaded();
    });`;
    
  storeContent = storeContent.replace(tripHook, tripHook + archivedTripHook);
  storeContent = storeContent.replace('unsubT();', 'unsubT(); unsubAT();');
  
  const setTripsFunc = `  const setTrips = (updater: React.SetStateAction<Trip[]>) => {
    setTripsState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      setDoc(doc(db, 'appData', 'trips'), { data: next }).catch(console.error);
      return next;
    });
  };`;
  
  const setArchivedTripsFunc = `  const setArchivedTrips = (updater: React.SetStateAction<Trip[]>) => {
    setArchivedTripsState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      setDoc(doc(db, 'appData', 'archivedTrips'), { data: next }).catch(console.error);
      return next;
    });
  };`;
  
  storeContent = storeContent.replace(setTripsFunc, setTripsFunc + '\n' + setArchivedTripsFunc);
  
  storeContent = storeContent.replace(
    'trips, setTrips,',
    'trips, setTrips, archivedTrips, setArchivedTrips,'
  );
  
  fs.writeFileSync('src/store.ts', storeContent);
}
console.log('Done types and store');
