const fs = require('fs');

let tripsCode = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// The file currently has:
// <option value="Tường">Tường</option>
//                 <option value="Thu">Thu</option>
//                       <option value="Thu">Thu</option>
// (at around line 725)
// And the second occurrence of Tường is at around line 1067 and it has NOT been replaced.

// Let's just remove all <option value="Thu">Thu</option> first
tripsCode = tripsCode.split('\n').filter(line => !line.includes('<option value="Thu">Thu</option>')).join('\n');

// Now we replace using replaceAll on the exact Tường line, inserting Thu immediately after.
tripsCode = tripsCode.replaceAll(
  '<option value="Tường">Tường</option>',
  '<option value="Tường">Tường</option>\n<option value="Thu">Thu</option>'
);

fs.writeFileSync('src/pages/Trips.tsx', tripsCode);
console.log('Fixed Thu');
