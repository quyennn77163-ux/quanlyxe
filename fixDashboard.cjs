const fs = require('fs');
let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

content = content.replace(
  /const dayTrips = trips\.filter\(t => t\.date === dateStr\);\s*const bags = dayTrips\.reduce\(\(sum, t\) => sum \+ t\.bags, 0\);\s*return \{ name: dayLabel, date: dateStr, bags, tons: \(bags \* 25\) \/ 1000 \};\s*\}\);\s*const dayTrips = trips\.filter\(t => t\.date === dateStr\);\s*const bags = dayTrips\.reduce\(\(sum, t\) => sum \+ t\.bags, 0\);\s*return \{ name: dayLabel, date: dateStr, bags, tons: \(bags \* 25\) \/ 1000 \};\s*\}\);/g,
  `const dayTrips = trips.filter(t => t.date === dateStr);
    const bags = dayTrips.reduce((sum, t) => sum + t.bags, 0);
    return { name: dayLabel, date: dateStr, bags, tons: (bags * 25) / 1000 };
  });`
);

fs.writeFileSync('src/pages/Dashboard.tsx', content);
