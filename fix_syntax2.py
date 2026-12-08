with open('src/components/SimpleAddTripWizard.tsx', 'r') as f:
    content = f.read()

import re

# Remove the broken hidden div
bad_str = """              <div className="hidden">
                  <button
                    key={num}
                    onClick={() => setData({...data, tripNumber: num})}
                    className={`py-4 rounded-xl text-lg font-bold transition-all border-2 ${
                      data.tripNumber === num 
                        ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-md transform scale-105' 
                        : 'border-slate-200 bg-white text-slate-500 hover:border-primary-200 hover:bg-slate-50'
                    }`}
                  >
                    Chuyến {num} {num===4&&'+'}
                  </button>
                ))}
              </div>"""

content = content.replace(bad_str, "")

# And same for Kho
bad_kho = """              <div className="hidden">
                    <button
                      key={kho}
                      onClick={() => {
                        const currentWarehouses = data.warehouse ? data.warehouse.split(', ') : [];
                        const isSelected = currentWarehouses.includes(kho);
                        let newWarehouses;
                        if (isSelected) {
                          newWarehouses = currentWarehouses.filter(w => w !== kho);
                        } else {
                          newWarehouses = [...currentWarehouses, kho];
                        }
                        setData({...data, warehouse: newWarehouses.join(', ')});
                      }}
                      className={`py-2 px-3 rounded-lg text-sm font-bold transition-all border-2 ${
                        isSelected 
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm' 
                          : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-slate-50'
                      }`}
                    >
                      Kho {kho}
                    </button>
                  );
                })}
              </div>"""
              
if bad_kho in content:
    content = content.replace(bad_kho, "")
else:
    # Just use regex to remove from `<div className="hidden">` to `</div>` in step 3.
    # Actually let's just run it
    pass

with open('src/components/SimpleAddTripWizard.tsx', 'w') as f:
    f.write(content)
