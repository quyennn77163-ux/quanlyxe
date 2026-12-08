import re

def update_file(filename):
    with open(filename, 'r') as f:
        content = f.read()

    # 1. Update Warehouse options
    old_warehouse_options = """{ value: 'Kho A', label: 'Kho A' },
                      { value: 'Kho B', label: 'Kho B' },
                      { value: 'Kho C', label: 'Kho C' },
                      { value: 'Kho Tân Phú', label: 'Kho Tân Phú' },
                      { value: 'Kho Quận 9', label: 'Kho Quận 9' }"""
    
    new_warehouse_options = """{ value: 'Kho A', label: 'Kho A' },
                      { value: 'Kho B', label: 'Kho B' },
                      { value: 'Kho C', label: 'Kho C' },
                      { value: 'Kho Ngoài', label: 'Kho Ngoài' }"""
                      
    content = content.replace(old_warehouse_options, new_warehouse_options)
    
    old_w2 = """{ value: 'Kho A', label: 'Kho A' },
    { value: 'Kho B', label: 'Kho B' },
    { value: 'Kho C', label: 'Kho C' },
    { value: 'Kho Tân Phú', label: 'Kho Tân Phú' },
    { value: 'Kho Quận 9', label: 'Kho Quận 9' }"""
    
    new_w2 = """{ value: 'Kho A', label: 'Kho A' },
    { value: 'Kho B', label: 'Kho B' },
    { value: 'Kho C', label: 'Kho C' },
    { value: 'Kho Ngoài', label: 'Kho Ngoài' }"""
    
    content = content.replace(old_w2, new_w2)

    with open(filename, 'w') as f:
        f.write(content)

update_file('src/pages/Trips.tsx')
update_file('src/components/SimpleAddTripWizard.tsx')

# 2. Update Helper for inline edit in Trips.tsx
with open('src/pages/Trips.tsx', 'r') as f:
    content = f.read()

# Replace the select tag for helperIds in edit mode
pattern = re.compile(r'<select multiple value=\{editTrip.helperIds \|\| \[\]\} onChange=\{e => setEditTrip\(\{\.\.\.editTrip, helperIds: Array\.from\(e\.target\.selectedOptions, option => option\.value\)\}\)\} className="border rounded px-1 w-24 text-\[10px\] h-12">.*?\{helpers\.map\(h => <option key=\{h\.id\} value=\{h\.id\}>\{h\.name\}</option>\)\}.*?</select>', re.DOTALL)

new_helper_html = """<Select
  isMulti
  options={helpers.map(h => {
    const kpis = calculateHelperKPIs(trips, globalFilterDateStr || new Date().toISOString().split('T')[0]);
    const kpi = kpis[h.id] || 0;
    return { value: h.id, label: `${h.name} (KPI: ${kpi.toFixed(1)}) ${h.isBackup ? ' - Dự bị' : ''}` };
  })}
  value={(editTrip.helperIds || []).map(hId => {
    const h = helpers.find(x => x.id === hId);
    return h ? { value: h.id, label: h.name } : { value: hId, label: hId };
  })}
  onChange={(selected: any) => setEditTrip({...editTrip, helperIds: selected.map((s:any) => s.value)})}
  placeholder="Lơ xe..."
  menuPortalTarget={document.body}
  styles={{
    control: (base, state) => ({
      ...base,
      minHeight: '36px',
      padding: '2px',
      borderRadius: '0.25rem',
      borderColor: state.isFocused ? '#14b8a6' : '#ccfbf1',
      boxShadow: state.isFocused ? '0 0 0 4px rgba(20, 184, 166, 0.2)' : 'none',
      transition: 'all 0.2s ease',
      '&:hover': {
        borderColor: state.isFocused ? '#14b8a6' : '#99f6e4'
      }
    }),
    menuPortal: base => ({ ...base, zIndex: 9999 })
  }}
  className="w-40 text-[10px]"
/>"""

if pattern.search(content):
    content = pattern.sub(new_helper_html, content)
    print("Replaced inline helper select")
else:
    print("Could not find inline helper select pattern")

with open('src/pages/Trips.tsx', 'w') as f:
    f.write(content)

