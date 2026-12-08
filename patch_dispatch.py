with open('src/pages/DispatchBoard.tsx', 'r') as f:
    content = f.read()

import re

# Add imports for autoSuggestHelpers
content = content.replace(
    "import { Truck, Users, Package, AlertTriangle, Lightbulb, Move, Sparkles, ClipboardPaste, Minimize2, X } from 'lucide-react';",
    "import { Truck, Users, Package, AlertTriangle, Lightbulb, Move, Sparkles, ClipboardPaste, Minimize2, X } from 'lucide-react';\nimport { autoSuggestHelpers } from '../utils/helperLogic';"
)

old_drop = """  const handleDrop = (e: React.DragEvent, targetDriver: string) => {
    e.preventDefault();
    const tripId = e.dataTransfer.getData('text/plain') || draggedTripId;
    if (!tripId) return;

    const trip = trips.find(t => t.id === tripId);
    if (!trip) return;

    if (trip.driver === targetDriver) {
      setDraggedTripId(null);
      return; // No change
    }

    if (!window.confirm(`Bạn có chắc chắn muốn thay đổi tài xế cho chuyến này sang ${targetDriver}?`)) {
      setDraggedTripId(null);
      return;
    }

    setTrips(prev => prev.map(t => t.id === tripId ? { ...t, driver: targetDriver } : t));
    
    // Log audit
    setAuditLogs(prev => [{
      id: `log-${Date.now()}`,
      tripId: tripId,
      action: 'UPDATE',
      timestamp: new Date().toISOString(),
      user: 'Điều Phối Viên',
      details: `Đổi xe từ ${trip.driver} sang ${targetDriver}`
    }, ...prev]);
    
    toast.success('Đã xếp xe thành công!');
    setDraggedTripId(null);
  };"""

new_drop = """  const handleDrop = (e: React.DragEvent, targetDriver: string) => {
    e.preventDefault();
    const tripId = e.dataTransfer.getData('text/plain') || draggedTripId;
    if (!tripId) return;

    const trip = trips.find(t => t.id === tripId);
    if (!trip) return;

    if (trip.driver === targetDriver) {
      setDraggedTripId(null);
      return; // No change
    }

    if (!window.confirm(`Bạn có chắc chắn muốn thay đổi tài xế cho chuyến này sang ${targetDriver}?`)) {
      setDraggedTripId(null);
      return;
    }
    
    const suggestedHelpers = autoSuggestHelpers(targetDriver, trip.tripNumber, trip.bags || 0, trips, helpers, trip.date);

    setTrips(prev => prev.map(t => t.id === tripId ? { ...t, driver: targetDriver, helperIds: suggestedHelpers.length > 0 ? suggestedHelpers : t.helperIds } : t));
    
    // Log audit
    setAuditLogs(prev => [{
      id: `log-${Date.now()}`,
      tripId: tripId,
      action: 'UPDATE',
      timestamp: new Date().toISOString(),
      user: 'Điều Phối Viên',
      details: `Đổi xe từ ${trip.driver} sang ${targetDriver}` + (suggestedHelpers.length > 0 ? ` (Tự động gán lơ xe)` : '')
    }, ...prev]);
    
    if (suggestedHelpers.length > 0) {
      toast.success(`Đã xếp xe thành công & Tự động gán lơ xe!`);
    } else {
      toast.success('Đã xếp xe thành công!');
    }
    setDraggedTripId(null);
  };"""

content = content.replace(old_drop, new_drop)

with open('src/pages/DispatchBoard.tsx', 'w') as f:
    f.write(content)
