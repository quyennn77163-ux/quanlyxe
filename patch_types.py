with open('src/types.ts', 'r') as f:
    content = f.read()

settings_type = """export interface Settings {
  kmWarningThreshold: number;
}
"""
if "export interface Settings" not in content:
    content += "\n" + settings_type
    with open('src/types.ts', 'w') as f:
        f.write(content)
