const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const oldSave = `      helperIds: newTrip.helperIds,
      note: newTrip.note,
      warehouse: newTrip.warehouse
    };`;

const newSave = `      helperIds: newTrip.helperIds,
      note: newTrip.note,
      warehouse: newTrip.warehouse,
      isTransfer: newTrip.isTransfer,
      transferDriver: newTrip.transferDriver
    };`;

code = code.replace(oldSave, newSave);

const oldReset = `    setNewTrip({
      date: today,
      driver: '',
      tripNumber: 1,
      bags: '',
      customerId: '',
      warehouse: '',
      helperIds: [],
      note: ''
    });`;

const newReset = `    setNewTrip({
      date: today,
      driver: '',
      tripNumber: 1,
      bags: '',
      customerId: '',
      warehouse: '',
      helperIds: [],
      note: '',
      isTransfer: false,
      transferDriver: ''
    });`;

code = code.replace(oldReset, newReset);

fs.writeFileSync('src/pages/Trips.tsx', code);
console.log('done updating save and reset');
