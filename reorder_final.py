import re
import sys

def parse_tr_to_tds(tr_html):
    parts = tr_html.split('<td className="')
    tds = []
    for p in parts[1:]:
        tds.append('<td className="' + p)
    return parts[0], tds

with open("src/pages/Trips.tsx", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update the headers
header_pattern = r'(<thead.*?<tr>\s*)(<th.*?>Ngày</th>\s*)(<th.*?>Kho</th>\s*)(<th.*?>Tài xế</th>\s*)(<th.*?>Tăng bo</th>\s*)(<th.*?>Số bao</th>\s*)(<th.*?>Chuyến</th>\s*)(<th.*?>Khách hàng</th>\s*)(<th.*?>Số KM</th>\s*)(<th.*?>Lơ xe</th>\s*)(<th.*?>Ghi chú</th>\s*)(<th.*?></th>\s*)(</tr>\s*</thead>)'

def replace_headers(match):
    prefix = match.group(1)
    ngay = match.group(2)
    kho = match.group(3)
    tx = match.group(4)
    tb = match.group(5)
    sb = match.group(6)
    ch = match.group(7)
    kh = match.group(8)
    skm = match.group(9)
    lx = match.group(10)
    gc = match.group(11)
    btn = match.group(12)
    suffix = match.group(13)
    
    # Kho, Tài xế, Chuyến, Số Bao, Tăng bo, Khách Hàng, Số KM, lơ xe, ghi chú
    # + Ngày at start, btn at end
    return prefix + ngay + kho + tx + ch + sb + tb + kh + skm + lx + gc + btn + suffix

content = re.sub(header_pattern, replace_headers, content, flags=re.DOTALL)

with open("src/pages/Trips.tsx", "w", encoding="utf-8") as f:
    f.write(content)

with open("src/pages/Trips.tsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

start_idx = -1
end_idx = -1
for i, line in enumerate(lines):
    if "<tr key={t.id}" in line:
        start_idx = i
        break

if start_idx != -1:
    for i in range(start_idx, len(lines)):
        if "                  </tr>" in lines[i]:
            end_idx = i
            break

if start_idx != -1 and end_idx != -1:
    tr_content = "".join(lines[start_idx:end_idx+1])
    prefix, tds = parse_tr_to_tds(tr_content)
    
    if len(tds) == 11:
        # Old index mapping:
        # 0: Ngày
        # 1: Kho
        # 2: Tài xế
        # 3: Tăng bo
        # 4: Số bao
        # 5: Chuyến
        # 6: Khách hàng
        # 7: Số KM
        # 8: Lơ xe
        # 9: Ghi chú
        # 10: Thao tác
        
        # New order:
        # 0: Ngày
        # 1: Kho
        # 2: Tài xế
        # 5: Chuyến
        # 4: Số bao
        # 3: Tăng bo
        # 6: Khách hàng
        # 7: Số KM
        # 8: Lơ xe
        # 9: Ghi chú
        # 10: Thao tác
        
        new_tds = [
            tds[0],  # Ngày
            tds[1],  # Kho
            tds[2],  # Tài xế
            tds[5],  # Chuyến
            tds[4],  # Số bao
            tds[3],  # Tăng bo
            tds[6],  # Khách hàng
            tds[7],  # Số KM
            tds[8],  # Lơ xe
            tds[9],  # Ghi chú
            tds[10]  # Thao tác
        ]
        
        new_tr_content = prefix + "".join(new_tds)
        lines[start_idx:end_idx+1] = [new_tr_content]
        
        with open("src/pages/Trips.tsx", "w", encoding="utf-8") as f:
            f.write("".join(lines))
        print("Success")
    else:
        print(f"Error: Found {len(tds)} tds")
else:
    print("Could not find tr")
