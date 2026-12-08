const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

const oldState = `  const [newTrip, setNewTrip] = useState<{
    date: string;
    driver: string;
    bags: number | string;
    customerId: string;
    tripNumber: number;
    helperIds: string[];
    warehouse: string;
    note: string;
  }>({
    date: localToday,
    driver: '',
    bags: '',
    customerId: '',
    tripNumber: 1,
    helperIds: [],
    warehouse: '',
    note: ''
  });`;

const newState = `  const [newTrip, setNewTrip] = useState<{
    date: string;
    driver: string;
    bags: number | string;
    customerId: string;
    tripNumber: number;
    helperIds: string[];
    warehouse: string;
    note: string;
    isTransfer?: boolean;
    transferDriver?: string;
  }>({
    date: localToday,
    driver: '',
    bags: '',
    customerId: '',
    tripNumber: 1,
    helperIds: [],
    warehouse: '',
    note: '',
    isTransfer: false,
    transferDriver: ''
  });`;

if (code.includes(oldState)) {
    code = code.replace(oldState, newState);
    fs.writeFileSync('src/pages/Trips.tsx', code);
    console.log('updated newTrip state');
} else {
    console.log('could not find newTrip state exactly');
}
