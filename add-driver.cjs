const fs = require('fs');

// 1. Update DriverStats.tsx
let statsCode = fs.readFileSync('src/pages/DriverStats.tsx', 'utf8');
statsCode = statsCode.replace(
  'const FLEET_DRIVERS = ["Thắng", "Sương", "Thuận", "Tình", "Hưng", "Tường"];',
  'const FLEET_DRIVERS = ["Thắng", "Sương", "Thuận", "Tình", "Hưng", "Tường", "Thu"];'
);
fs.writeFileSync('src/pages/DriverStats.tsx', statsCode);

// 2. Update Dashboard.tsx
let dashCode = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');
dashCode = dashCode.replace(
  'const FLEET_DRIVERS = ["Thắng", "Sương", "Thuận", "Tình", "Hưng", "Tường"];',
  'const FLEET_DRIVERS = ["Thắng", "Sương", "Thuận", "Tình", "Hưng", "Tường", "Thu"];'
);
fs.writeFileSync('src/pages/Dashboard.tsx', dashCode);

// 3. Update Trips.tsx
let tripsCode = fs.readFileSync('src/pages/Trips.tsx', 'utf8');
tripsCode = tripsCode.replace(
  'const FLEET_DRIVERS = ["Thắng", "Sương", "Thuận", "Tình", "Hưng", "Tường", "Khách", "Chưa xếp xe"];',
  'const FLEET_DRIVERS = ["Thắng", "Sương", "Thuận", "Tình", "Hưng", "Tường", "Thu", "Khách", "Chưa xếp xe"];'
);
tripsCode = tripsCode.replace(
  'danh sách phân bổ chuẩn (Thắng, Sương, Thuận, Tình, Hưng, Tường)',
  'danh sách phân bổ chuẩn (Thắng, Sương, Thuận, Tình, Hưng, Tường, Thu)'
);
tripsCode = tripsCode.replace(
  '<option value="Tường">Tường</option>',
  '<option value="Tường">Tường</option>\n                      <option value="Thu">Thu</option>'
);
tripsCode = tripsCode.replace(
  '<option value="Tường">Tường</option>', // second occurrence
  '<option value="Tường">Tường</option>\n                <option value="Thu">Thu</option>'
);
fs.writeFileSync('src/pages/Trips.tsx', tripsCode);

console.log('Driver Thu added successfully');
