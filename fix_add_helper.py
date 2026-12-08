import re

with open('src/pages/Trips.tsx', 'r') as f:
    content = f.read()

# Replace the button mapping with a Select
# First find the block
start_idx = content.find('<div className="flex flex-wrap gap-2 max-h-[160px] overflow-y-auto content-start">')
end_idx = content.find('</div>', start_idx) + 6 # might be the inner div
# Let's use regex
pattern = re.compile(r'<div className="flex flex-wrap gap-2 max-h-\[160px\] overflow-y-auto content-start">.*?</div>\s*</div>\s*</div>', re.DOTALL)
match = pattern.search(content)

new_code = """<div className="flex flex-col gap-2">
  <Select
    isMulti
    options={helpers.map(h => {
      const kpis = calculateHelperKPIs(trips, globalFilterDateStr || new Date().toISOString().split('T')[0]);
      const kpi = kpis[h.id] || 0;
      return { value: h.id, label: `${h.name} (KPI: ${kpi.toFixed(1)}) ${h.isBackup ? ' - Dự bị' : ''}` };
    })}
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
  />
</div>
</div>
</div>"""

if match:
    content = content[:match.start()] + new_code + content[match.end():]
    with open('src/pages/Trips.tsx', 'w') as f:
        f.write(content)
    print("Replaced Add Form Helper successfully.")
else:
    print("Add form helper block not found!")
