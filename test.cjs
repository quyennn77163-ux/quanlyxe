const d = new Date();
const day = d.getDay();
const diffToThursday = day >= 4 ? day - 4 : day + 3;
const lastThursday = new Date(d);
lastThursday.setDate(d.getDate() - diffToThursday);
const nextWednesday = new Date(lastThursday);
nextWednesday.setDate(lastThursday.getDate() + 6);
console.log(lastThursday.toISOString().split('T')[0], nextWednesday.toISOString().split('T')[0]);
