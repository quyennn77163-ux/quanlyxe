with open('src/store.ts', 'r') as f:
    content = f.read()

import re

# Update types import
content = content.replace(
    "import { Customer, Trip, Helper, AuditLog } from './types';",
    "import { Customer, Trip, Helper, AuditLog, Settings } from './types';"
)

# Add settings state
state_declarations = """  const [helpers, setHelpersState] = useState<Helper[]>(defaultHelpers);
  const [auditLogs, setAuditLogsState] = useState<AuditLog[]>([]);
  const [settings, setSettingsState] = useState<Settings>({ kmWarningThreshold: 300 });"""

content = content.replace(
    """  const [helpers, setHelpersState] = useState<Helper[]>(defaultHelpers);
  const [auditLogs, setAuditLogsState] = useState<AuditLog[]>([]);""",
    state_declarations
)

# Load settings from Firestore
loading_settings = """    const unsubSettings = onSnapshot(doc(db, 'appData', 'settings'), (docSnap) => {
      if (docSnap.exists()) {
        setSettingsState(docSnap.data().data || { kmWarningThreshold: 300 });
      }
      checkLoaded();
    });
"""

content = content.replace(
    "if (loadedCount === 5) setLoading(false);",
    "if (loadedCount === 6) setLoading(false);"
)

content = content.replace(
    "const unsubAL = onSnapshot(doc(db, 'appData', 'auditLogs')",
    loading_settings + "\n    const unsubAL = onSnapshot(doc(db, 'appData', 'auditLogs')"
)

content = content.replace(
    "unsubAL();\n      unsubC();",
    "unsubSettings();\n      unsubAL();\n      unsubC();"
)

# Add setSettings function
set_settings_func = """
  const setSettings = (updater: React.SetStateAction<Settings>) => {
    setSettingsState(prev => {
      const next = typeof updater === 'function' ? (updater as any)(prev) : updater;
      setDoc(doc(db, 'appData', 'settings'), { data: cleanUndefined(next) }).catch(console.error);
      return next;
    });
  };
"""

content = content.replace(
    "  const setAuditLogs = ",
    set_settings_func + "\n  const setAuditLogs = "
)

# Add to return statement
return_stmt = """    auditLogs, setAuditLogs,
    settings, setSettings,
    helpers, setHelpers,"""

content = content.replace(
    """    auditLogs, setAuditLogs,
    helpers, setHelpers,""",
    return_stmt
)

with open('src/store.ts', 'w') as f:
    f.write(content)
