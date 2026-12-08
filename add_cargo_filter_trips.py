import re

with open("src/pages/Trips.tsx", "r", encoding="utf-8") as f:
    content = f.read()

cargo_filter = """
        <div>
          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Loại Hàng</label>
          <select className="border border-slate-300 rounded p-1.5 text-xs outline-none focus:border-primary-500 bg-slate-50 min-w-[100px]" value={globalCargoFilter} onChange={e => setGlobalCargoFilter && setGlobalCargoFilter(e.target.value as any)}>
            <option value="all">Tất cả</option>
            <option value="bao25">Bao 25kg</option>
            <option value="bao20">Bao 20kg</option>
            <option value="tui">Túi</option>
          </select>
        </div>"""

content = content.replace(
    """      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-3 flex flex-wrap gap-4 items-end mb-4 print:hidden">
        <div>""",
    f"""      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-3 flex flex-wrap gap-4 items-end mb-4 print:hidden">{cargo_filter}
        <div>"""
)

with open("src/pages/Trips.tsx", "w", encoding="utf-8") as f:
    f.write(content)
