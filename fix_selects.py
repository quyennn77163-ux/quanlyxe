import re
import glob

def add_menu_position(filename):
    with open(filename, 'r') as f:
        content = f.read()

    # The Lơ xe inline edit needs to look exactly like the Khách hàng inline edit.
    # What does Khách Hàng inline edit look like?
    # CreatableSelect className="w-48 text-[10px]"
    # My Lơ xe inline edit is className="w-40 text-[10px]". I should change it to w-48 text-[10px]
    content = content.replace('className="w-40 text-[10px]"', 'className="w-48 text-[10px]"')

    # Also adding menuPosition="fixed" to all places having menuPortalTarget={document.body}
    # find menuPortalTarget={document.body} without menuPosition="fixed" after it
    # We can do this simply:
    content = content.replace('menuPortalTarget={document.body}', 'menuPortalTarget={document.body}\n  menuPosition="fixed"')
    content = content.replace('menuPosition="fixed"\n  menuPosition="fixed"', 'menuPosition="fixed"')
    content = content.replace('menuPosition="fixed"\n                    menuPosition="fixed"', 'menuPosition="fixed"')

    with open(filename, 'w') as f:
        f.write(content)

for file in glob.glob('src/**/*.tsx', recursive=True):
    add_menu_position(file)

