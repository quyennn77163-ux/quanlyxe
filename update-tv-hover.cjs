const fs = require('fs');
let code = fs.readFileSync('src/pages/TVTracking.tsx', 'utf8');

const oldTripItemClass = `className="bg-slate-800 border border-slate-700 rounded-lg p-2 flex gap-2.5 items-center hover:bg-slate-750 transition-colors"`;
const newTripItemClass = `className="bg-slate-800 border border-slate-700 rounded-lg p-2 flex gap-2.5 items-center hover:bg-slate-700/80 hover:shadow-lg hover:shadow-sky-500/10 hover:-translate-y-0.5 transition-all duration-300"`;

code = code.replace(new RegExp(oldTripItemClass.replace(/[.*+?^$\\{\\}()|[\\]\\\\]/g, '\\\\$&'), 'g'), newTripItemClass);

// Also enhance the driver card hover
const oldDriverCard = `className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden shadow-xl backdrop-blur-sm flex flex-col"`;
const newDriverCard = `className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden shadow-xl backdrop-blur-sm flex flex-col hover:border-slate-500/50 hover:shadow-sky-500/5 transition-all duration-500"`;

code = code.replace(new RegExp(oldDriverCard.replace(/[.*+?^$\\{\\}()|[\\]\\\\]/g, '\\\\$&'), 'g'), newDriverCard);

fs.writeFileSync('src/pages/TVTracking.tsx', code);
console.log('done tv tracking hover');
