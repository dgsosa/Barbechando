import re
from pathlib import Path

old = Path("Schema.sql").read_text(encoding="utf-8")
new = Path("schema-remoto.sql").read_text(encoding="utf-8")

def tables(text):
    matches = re.findall(r'CREATE TABLE(?: IF NOT EXISTS)?\s+(?:public\.|"public"\.)?(["a-zA-Z0-9_]+)', text, re.I)
    return {name.strip('"') for name in matches}

def views(text):
    return set(re.findall(r'(?:CREATE OR REPLACE VIEW|CREATE VIEW)\s+(?:"public"\.?)?"([a-zA-Z0-9_]+)"', text, re.I))

def policies(text):
    return set(re.findall(r'CREATE POLICY "([^"]+)" ON "public"\."([a-zA-Z0-9_]+)"', text, re.I))

def funcs(text):
    return set(re.findall(r'CREATE OR REPLACE FUNCTION\s+"public"\."([a-zA-Z0-9_]+)"', text, re.I))

old_tables, new_tables = tables(old), tables(new)
new_views = views(new)
old_policies, new_policies = policies(old), policies(new)
old_funcs, new_funcs = funcs(old), funcs(new)

print("Tablas Schema.sql:", len(old_tables))
print("Tablas remoto:", len(new_tables))
print("Solo remoto:", sorted(new_tables - old_tables))
print("Solo referencia:", sorted(old_tables - new_tables))
print("Vistas vistas en dump:", len(new_views))
print("Políticas en remoto:", len(new_policies))
print("Funciones en remoto:", len(new_funcs))
print("vista_stock_ppp:", "sí" if re.search(r'vista_stock_ppp', new, re.I) else "no")
print("costo_labor_usd en remoto:", sorted(set(re.findall(r'[a-zA-Z0-9_]*costo_labor_usd[a-zA-Z0-9_]*', new, re.I))))
print("RLS ENABLE en remoto:", len(re.findall(r'ENABLE ROW LEVEL SECURITY', new, re.I)))
