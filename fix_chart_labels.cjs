const fs = require('fs');
let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

// Custom label for the bags bar
const customLabelCode = `
const CustomBarLabel = (props: any) => {
  const { x, y, width, value } = props;
  const tons = (value * 25) / 1000;
  return (
    <text x={x + width / 2} y={y - 10} fill="#64748b" fontSize={9} textAnchor="middle" dy={-6}>
      <tspan x={x + width / 2} dy="0">{value} bao</tspan>
      <tspan x={x + width / 2} dy="12">({tons}t)</tspan>
    </text>
  );
};
`;

content = content.replace("export default function Dashboard({ trips, customers }: Props) {", customLabelCode + "\nexport default function Dashboard({ trips, customers }: Props) {");

const barChartReplace = `
              <BarChart data={chartData} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="driver" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '4px', fontSize: '12px', border: '1px solid #e2e8f0' }}
                  cursor={{ fill: '#f1f5f9' }}
                />
                <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                <Bar yAxisId="left" dataKey="bags" name="Tổng Số Bao" fill="#6366f1" radius={[2, 2, 0, 0]} barSize={32} label={<CustomBarLabel />} />
                <Bar yAxisId="right" dataKey="trips" name="Số Chuyến" fill="#10b981" radius={[2, 2, 0, 0]} barSize={16} />
              </BarChart>
`;

content = content.replace(/              <BarChart data=\{chartData\} margin=\{\{ top: 10, right: 10, left: -20, bottom: 0 \}\}>[\s\S]*?<\/BarChart>/, barChartReplace);

const last7DaysChartReplace = `
              <BarChart data={last7DaysData} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '4px', fontSize: '12px', border: '1px solid #e2e8f0' }}
                  cursor={{ fill: '#f1f5f9' }}
                />
                <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                <Bar dataKey="bags" name="Số Bao/Ngày" fill="#f43f5e" radius={[2, 2, 0, 0]} barSize={32} label={<CustomBarLabel />} />
              </BarChart>
`;

content = content.replace(/              <BarChart data=\{last7DaysData\} margin=\{\{ top: 10, right: 10, left: -20, bottom: 0 \}\}>[\s\S]*?<\/BarChart>/, last7DaysChartReplace);

fs.writeFileSync('src/pages/Dashboard.tsx', content);
