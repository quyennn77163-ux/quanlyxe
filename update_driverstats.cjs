const fs = require('fs');

let content = fs.readFileSync('src/pages/DriverStats.tsx', 'utf8');

const fleetDriversStr = `const FLEET_DRIVERS = ["Thắng", "Sương", "Thuận", "Tình", "Hưng", "Tường"];`;

content = content.replace(
  '  const drivers = Array.from(new Set(trips.map(t => t.driver))).filter(Boolean).sort();',
  `  ${fleetDriversStr}\n  const drivers = Array.from(new Set(trips.map(t => t.driver))).filter(Boolean).filter(d => d !== "Khách" && d !== "Chưa xếp xe").sort();`
);

content = content.replace(
  '  const kpiData: Record<string, { trips: number, bags: number, km: number, status: string }> = {};',
  `  const kpiData: Record<string, { trips: number, bags: number, km: number, status: string }> = {};
  FLEET_DRIVERS.forEach(d => {
    kpiData[d] = { trips: 0, bags: 0, km: 0, status: '' };
  });`
);

content = content.replace(
  `    if (!kpiData[t.driver]) kpiData[t.driver] = { trips: 0, bags: 0, km: currentKpiDriverKms[t.driver] || 0, status: '' };
    kpiData[t.driver].trips += 1;
    kpiData[t.driver].bags += t.bags;`,
  `    if (FLEET_DRIVERS.includes(t.driver)) {
      if (!kpiData[t.driver]) kpiData[t.driver] = { trips: 0, bags: 0, km: 0, status: '' };
      kpiData[t.driver].trips += 1;
      kpiData[t.driver].bags += t.bags;
      kpiData[t.driver].km = currentKpiDriverKms[t.driver] || 0;
    }`
);

fs.writeFileSync('src/pages/DriverStats.tsx', content);
