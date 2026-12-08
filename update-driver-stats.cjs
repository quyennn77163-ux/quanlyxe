const fs = require('fs');
let code = fs.readFileSync('src/pages/DriverStats.tsx', 'utf8');

// Add Recharts import if not present
if (!code.includes('import { BarChart')) {
  code = code.replace(
    "import { Calendar, Download, Truck, Search, TrendingUp, Filter } from 'lucide-react';",
    "import { Calendar, Download, Truck, Search, TrendingUp, Filter } from 'lucide-react';\nimport { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';"
  );
}

// Locate where to insert the chart. We can insert it inside the same KPI card, or below the table.
// The KPI card closes with `</div>` after the table.
// Let's find the closing tag of the KPI card table container.
const oldTableEnd = `              {Object.keys(kpiData).map(driver => {
                const data = kpiData[driver];
                let statusClass = "bg-slate-100 text-slate-600";
                if (data.status === 'Xuất Sắc') statusClass = "bg-primary-100 text-primary-700 border border-primary-200";
                if (data.status === 'Đạt Tiêu Chuẩn') statusClass = "bg-primary-100 text-primary-700 border border-primary-200";
                if (data.status === 'Cần Cải Thiện') statusClass = "bg-orange-100 text-orange-700 border border-orange-200";
                
                return (
                  <tr key={driver} className="hover:bg-slate-50 transition-colors">
                    <td className="px-3 py-2 font-medium text-slate-800">{driver}</td>
                    <td className="px-3 py-2 text-center text-slate-600 font-mono">{data.trips}</td>
                    <td className="px-3 py-2 text-right text-slate-600 font-mono">{data.bags}</td>
                    <td className="px-3 py-2 text-right font-bold text-slate-700 font-mono">{data.km}</td>
                    <td className="px-3 py-2 text-center">
                      <span className={\`text-[10px] font-bold px-2 py-0.5 rounded-full \${statusClass}\`}>
                        {data.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>`;

// Prepare chart data before return statement
// Wait, we need to prepare `chartData` inside the component.
// We can just calculate it directly in the JSX using `kpiData`.
// But to have a line for "trung bình đội xe", we calculate average KM.

const newTableEnd = `              {Object.keys(kpiData).map(driver => {
                const data = kpiData[driver];
                let statusClass = "bg-slate-100 text-slate-600";
                if (data.status === 'Xuất Sắc') statusClass = "bg-primary-100 text-primary-700 border border-primary-200";
                if (data.status === 'Đạt Tiêu Chuẩn') statusClass = "bg-primary-100 text-primary-700 border border-primary-200";
                if (data.status === 'Cần Cải Thiện') statusClass = "bg-orange-100 text-orange-700 border border-orange-200";
                
                return (
                  <tr key={driver} className="hover:bg-slate-50 transition-colors">
                    <td className="px-3 py-2 font-medium text-slate-800">{driver}</td>
                    <td className="px-3 py-2 text-center text-slate-600 font-mono">{data.trips}</td>
                    <td className="px-3 py-2 text-right text-slate-600 font-mono">{data.bags}</td>
                    <td className="px-3 py-2 text-right font-bold text-slate-700 font-mono">{data.km}</td>
                    <td className="px-3 py-2 text-center">
                      <span className={\`text-[10px] font-bold px-2 py-0.5 rounded-full \${statusClass}\`}>
                        {data.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        
        {/* Recharts Chart for KM */}
        <div className="p-4 border-t border-slate-200 bg-white">
          <h3 className="text-xs font-bold text-slate-700 mb-4 text-center uppercase">Biểu Đồ Số KM Chạy Theo Tài Xế</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={Object.keys(kpiData).map(driver => ({
                  name: driver,
                  km: kpiData[driver].km
                }))}
                margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 600, fill: '#64748B' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip 
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)' }}
                />
                <ReferenceLine 
                  y={Object.values(kpiData).reduce((sum, d) => sum + d.km, 0) / (Object.keys(kpiData).length || 1)} 
                  stroke="#F59E0B" 
                  strokeDasharray="3 3" 
                  label={{ position: 'top', value: 'Trung bình', fill: '#F59E0B', fontSize: 10, fontWeight: 'bold' }} 
                />
                <Bar dataKey="km" name="Số KM" fill="#4F46E5" radius={[4, 4, 0, 0]} maxBarSize={50} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>`;

code = code.replace(oldTableEnd, newTableEnd);
code = code.replace(/\\`/g, '`');
code = code.replace(/\\\$/g, '$');
fs.writeFileSync('src/pages/DriverStats.tsx', code);
console.log('done updating driver stats');
