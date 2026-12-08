const fs = require('fs');
let code = fs.readFileSync('src/pages/Trips.tsx', 'utf8');

// Replace import
code = code.replace(
  "import Select from 'react-select';",
  "import Select from 'react-select';\nimport CreatableSelect from 'react-select/creatable';"
);

// Replace Select with CreatableSelect in Add Form
const addFormSelect = `<Select
                  required
                  formatOptionLabel={formatOptionLabel}
                  options={customers.map(c => ({ value: c.id, label: c.name }))}
                  value={customers.find(c => c.id === newTrip.customerId) ? { value: newTrip.customerId, label: customers.find(c => c.id === newTrip.customerId)?.name } : null}
                  onChange={(option: any) => setNewTrip({...newTrip, customerId: option?.value || ''})}`;

const addFormCreatable = `<CreatableSelect
                  required
                  formatOptionLabel={formatOptionLabel}
                  options={customers.map(c => ({ value: c.id, label: c.name }))}
                  value={customers.find(c => c.id === newTrip.customerId) ? { value: newTrip.customerId, label: customers.find(c => c.id === newTrip.customerId)?.name } : null}
                  onChange={(option: any) => setNewTrip({...newTrip, customerId: option?.value || ''})}
                  onCreateOption={(inputValue) => {
                    const newId = \`KH-\${Date.now()}\`;
                    const newCustomer = { id: newId, name: inputValue, address: '', distanceKm: 0 };
                    setCustomers([...customers, newCustomer]);
                    setNewTrip({...newTrip, customerId: newId});
                  }}
                  formatCreateLabel={(inputValue) => \`Thêm khách hàng "\${inputValue}"\`}`;

code = code.replace(addFormSelect, addFormCreatable);

// Replace Select with CreatableSelect in Edit Row
const editRowSelect = `<Select
                           formatOptionLabel={formatOptionLabel}
                           options={customers.map(c => ({ value: c.id, label: c.name }))}
                           value={customers.find(c => c.id === editTrip.customerId) ? { value: editTrip.customerId, label: customers.find(c => c.id === editTrip.customerId)?.name } : null}
                           onChange={(option: any) => setEditTrip({...editTrip, customerId: option?.value || ''})}`;

const editRowCreatable = `<CreatableSelect
                           formatOptionLabel={formatOptionLabel}
                           options={customers.map(c => ({ value: c.id, label: c.name }))}
                           value={customers.find(c => c.id === editTrip.customerId) ? { value: editTrip.customerId, label: customers.find(c => c.id === editTrip.customerId)?.name } : null}
                           onChange={(option: any) => setEditTrip({...editTrip, customerId: option?.value || ''})}
                           onCreateOption={(inputValue) => {
                             const newId = \`KH-\${Date.now()}\`;
                             const newCustomer = { id: newId, name: inputValue, address: '', distanceKm: 0 };
                             setCustomers([...customers, newCustomer]);
                             setEditTrip({...editTrip, customerId: newId});
                           }}
                           formatCreateLabel={(inputValue) => \`Thêm "\${inputValue}"\`}`;

code = code.replace(editRowSelect, editRowCreatable);

fs.writeFileSync('src/pages/Trips.tsx', code);
console.log('done select');
