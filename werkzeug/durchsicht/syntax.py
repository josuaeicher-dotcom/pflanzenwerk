"""Alle Inline-Skripte einer Seite mit node auf Syntax prüfen."""
import re, sys, subprocess, tempfile, os
for p in sys.argv[1:]:
    s = open(p).read(); fehler = 0
    for i, m in enumerate(re.finditer(r'<script(?![^>]*src=)([^>]*)>(.*?)</script>', s, re.S)):
        attrs, code = m.group(1), m.group(2)
        if 'type="module"' in attrs or "application/json" in attrs or not code.strip(): continue
        f = tempfile.NamedTemporaryFile("w", suffix=".js", delete=False); f.write(code); f.close()
        r = subprocess.run(["node", "--check", f.name], capture_output=True, text=True); os.unlink(f.name)
        if r.returncode: fehler += 1; print(p, "Skript", i, r.stderr.strip().splitlines()[-1][:200])
    print(p, "Syntax ok" if not fehler else f"{fehler} Fehler")
