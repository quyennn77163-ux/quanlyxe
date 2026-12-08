const fs = require('fs');
let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const validationLogic = `
  const validateTrip = (tripData: any, currentTripId?: string) => {
    const FLEET_DRIVERS = ["Thắng", "Sương", "Thuận", "Tình", "Hưng", "Tường", "Khách", "Chưa xếp xe"];
    const normDriver = normalizeDriverName(tripData.driver || '');
    
    if (normDriver && !FLEET_DRIVERS.includes(normDriver)) {
      if (!confirm(\`Cảnh báo: Tài xế "\${normDriver}" không nằm trong danh sách phân bổ chuẩn. Bạn có chắc chắn muốn lưu?\`)) {
        return false;
      }
    }

    const duplicate = trips.find(t => 
      t.id !== currentTripId &&
      t.date === tripData.date && 
      t.driver === normDriver && 
      t.customerId === tripData.customerId &&
      t.tripNumber === tripData.tripNumber
    );

    if (duplicate) {
      if (!confirm(\`Cảnh báo: Phát hiện chuyến xe TRÙNG LẶP (Cùng ngày, cùng tài xế \${normDriver}, cùng khách hàng, cùng chuyến C\${tripData.tripNumber}). Bạn có muốn tiếp tục lưu?\`)) {
        return false;
      }
    }

    return true;
  };
`;

if (!content.includes('const validateTrip =')) {
  content = content.replace(
    `  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrip.driver || !newTrip.customerId) return;`,
    validationLogic + `\n  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrip.driver || !newTrip.customerId) return;
    if (!validateTrip(newTrip)) return;`
  );

  content = content.replace(
    `  const handleSaveEdit = (id: string) => {
    const original = trips.find(t => t.id === id);`,
    `  const handleSaveEdit = (id: string) => {
    const original = trips.find(t => t.id === id);
    if (!validateTrip(editTrip, id)) return;`
  );
  fs.writeFileSync('src/pages/Trips.tsx', content);
  console.log('Added validation to Trips.tsx');
} else {
  console.log('Validation already exists.');
}
