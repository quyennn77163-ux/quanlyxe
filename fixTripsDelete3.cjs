const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const oldLines = `  const handleRemove = (id: string) => {
    if (confirm('Bạn có chắc muốn xóa chuyến đi này?')) {
      const trip = trips.find(t => t.id === id);
      setTrips(trips.filter(t => t.id !== id));
      if (trip) {
        setAuditLogs(prev => [{
          id: crypto.randomUUID(),
          tripId: id,
          action: 'DELETE',
          timestamp: new Date().toISOString(),
          user: 'Người dùng',
          details: \`Xóa chuyến \${trip.tripNumber} của \${trip.driver}\`
        }, ...prev]);
      }
    }
  };`;

const newLines = `  const confirmDelete = (id: string) => {
    const trip = trips.find(t => t.id === id);
    if (trip) {
      setDeleteConfirmId(id);
    }
  };

  const executeDelete = () => {
    if (!deleteConfirmId) return;
    const trip = trips.find(t => t.id === deleteConfirmId);
    if (trip) {
      setTrips(trips.filter(t => t.id !== deleteConfirmId));
      setArchivedTrips(prev => [...prev, trip]);
      setAuditLogs(prev => [{
        id: crypto.randomUUID(),
        tripId: deleteConfirmId,
        action: 'DELETE',
        timestamp: new Date().toISOString(),
        user: 'Người dùng',
        details: \`Xóa chuyến xe C\${trip.tripNumber} của tài xế \${trip.driver} (Đưa vào thùng rác)\`
      }, ...prev]);
    }
    setDeleteConfirmId(null);
  };`;

content = content.replace(oldLines, newLines);
fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Fixed handleRemove using exact match');
