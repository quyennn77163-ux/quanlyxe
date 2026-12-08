const fs = require('fs');
let content = fs.readFileSync('src/store.ts', 'utf8');

if (!content.includes('auditLogs')) {
  // Update imports
  content = content.replace("import { Customer, Trip, Helper } from './types';", "import { Customer, Trip, Helper, AuditLog } from './types';");
  
  // Add state
  content = content.replace("const [helpers, setHelpersState] = useState<Helper[]>(defaultHelpers);", "const [helpers, setHelpersState] = useState<Helper[]>(defaultHelpers);\n  const [auditLogs, setAuditLogsState] = useState<AuditLog[]>([]);");
  
  // Update loadedCount condition
  content = content.replace("if (loadedCount === 3) setLoading(false);", "if (loadedCount === 4) setLoading(false);");
  
  // Add onSnapshot for auditLogs
  const auditLogsSnapshot = `
    const unsubAL = onSnapshot(doc(db, 'appData', 'auditLogs'), (docSnap) => {
      if (docSnap.exists()) {
        setAuditLogsState(docSnap.data().data || []);
      }
      checkLoaded();
    });
`;
  content = content.replace("    return () => {", auditLogsSnapshot + "\n    return () => {\n      unsubAL();");
  
  // Add setter
  const setterStr = `
  const setAuditLogs = (updater: React.SetStateAction<AuditLog[]>) => {
    setAuditLogsState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      setDoc(doc(db, 'appData', 'auditLogs'), { data: next }).catch(console.error);
      return next;
    });
  };
`;
  content = content.replace("  return {", setterStr + "\n  return {");
  
  // Add to returned object
  content = content.replace("trips, setTrips,", "trips, setTrips,\n    auditLogs, setAuditLogs,");
  
  fs.writeFileSync('src/store.ts', content);
}
