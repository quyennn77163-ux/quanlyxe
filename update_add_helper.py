import re

with open('src/pages/Trips.tsx', 'r') as f:
    content = f.read()

# Replace Phân công Lơ xe 
old_helper_html = """<div className="flex flex-wrap gap-2 max-h-[160px] overflow-y-auto content-start">
                {helpers.map(h => {
                  const isSelected = newTrip.helperIds.includes(h.id);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        let newHelpers = [...newTrip.helperIds];
                        if (isSelected) {
                          newHelpers = newHelpers.filter(id => id !== h.id);
                        } else {
                          newHelpers.push(h.id);
                        }
                        setNewTrip({...newTrip, helperIds: newHelpers});
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border-2 flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-teal-100 text-teal-700 border-teal-300 shadow-sm'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className={`w-2 h-2 rounded-full ${isSelected ? 'bg-teal-500' : 'bg-slate-300'}`}></div>
                      {h.name}
                    </button>
                  );
                })}
              </div>"""

new_helper_html = """<Select
                isMulti
                options={helpers.map(h => ({ value: h.id, label: h.name }))}
                value={(newTrip.helperIds || []).map(hId => {
                  const h = helpers.find(x => x.id === hId);
                  return h ? { value: h.id, label: h.name } : { value: hId, label: hId };
                })}
                onChange={(selected: any) => setNewTrip({...newTrip, helperIds: selected.map((s:any) => s.value)})}
                placeholder="Chọn lơ xe..."
                className="text-xs"
                menuPortalTarget={document.body}
                styles={{
                  control: (base, state) => ({
                    ...base,
                    minHeight: '42px',
                    borderRadius: '0.75rem',
                    borderWidth: '2px',
                    borderColor: state.isFocused ? '#14b8a6' : '#ccfbf1',
                    boxShadow: state.isFocused ? '0 0 0 4px rgba(20, 184, 166, 0.2)' : 'none',
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      borderColor: state.isFocused ? '#14b8a6' : '#99f6e4'
                    }
                  }),
                  menuPortal: base => ({ ...base, zIndex: 9999 }),
                  menu: base => ({ ...base, borderRadius: '0.75rem', overflow: 'hidden' })
                }}
              />"""
content = content.replace(old_helper_html, new_helper_html)

with open('src/pages/Trips.tsx', 'w') as f:
    f.write(content)
