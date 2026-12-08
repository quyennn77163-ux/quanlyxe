const fs = require('fs');

let content = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// Append targetDate
content = content.replace(
  `formData.append('customers', JSON.stringify(customers.map(c => ({ id: c.id, name: c.name }))));`,
  `formData.append('customers', JSON.stringify(customers.map(c => ({ id: c.id, name: c.name }))));
    formData.append('targetDate', uploadDate);`
);

fs.writeFileSync('src/pages/Trips.tsx', content);
console.log('Added targetDate to FormData');
