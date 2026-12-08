const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const oldState = `  const [newTrip, setNewTrip] = useState<{
    date: string;
    driver: string;
    tripNumber: number;
    bags: string;
    customerId: string;
    helperIds: string[];
    note: string;
    warehouse: string;
  }>({
    date: today,
    driver: '',
    tripNumber: 1,
    bags: '',
    customerId: '',
    warehouse: '',
    helperIds: [],
    note: ''
  });`;

const newState = `  const [newTrip, setNewTrip] = useState<{
    date: string;
    driver: string;
    tripNumber: number;
    bags: string;
    customerId: string;
    helperIds: string[];
    note: string;
    warehouse: string;
    isTransfer?: boolean;
    transferDriver?: string;
  }>({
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

code = code.replace(oldState, newState);
fs.writeFileSync('src/pages/Trips.tsx', code);
console.log('done updating state');
