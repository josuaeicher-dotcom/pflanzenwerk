"""Gemeinsame Pfade für alle Tests, damit immer die echten Repos geprüft werden (nicht alte Kopien).
Josua: dieses Repo (zwei Ordner über werkzeug/test). Nuria: daneben, oder per Umgebungsvariable NURIA_REPO.
Claude-Versionen (Artifacts) werden nur geprüft, wenn ihre Datei da ist."""
import os, shutil, subprocess, tempfile, time
from pathlib import Path

JOSUA = Path(__file__).resolve().parents[2]
NURIA = Path(os.environ.get("NURIA_REPO", JOSUA.parent / "https-nuria-willi-pflanzenwerk"))
CLAUDE_J = Path(os.environ.get("JOSUA_CLAUDE", JOSUA.parent / "josua_claude.html"))
CLAUDE_N = NURIA / "werkzeug" / "claude_index.html"
BILDER = Path(tempfile.gettempdir()) / "pk-test"
BILDER.mkdir(exist_ok=True)

def seiten(port, claude=True):
    """Startet die Server und gibt (Prozesse, {Name: URL}) zurück. Ports: port, port+1, port+2."""
    srv = [(JOSUA, port), (NURIA, port + 1)]
    pages = {"Josua": f"http://127.0.0.1:{port}/index.html", "Nuria": f"http://127.0.0.1:{port + 1}/index.html"}
    if claude and CLAUDE_J.exists():
        srv.append((CLAUDE_J.parent, port + 2)); pages["Josua-Claude"] = f"http://127.0.0.1:{port + 2}/{CLAUDE_J.name}"
    if claude and CLAUDE_N.exists():
        pages["Nuria-Claude"] = f"http://127.0.0.1:{port + 1}/werkzeug/claude_index.html"
    procs = [subprocess.Popen(["python3", "-m", "http.server", str(pt), "--bind", "127.0.0.1"], cwd=str(d),
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for d, pt in srv]
    time.sleep(1.2)
    return procs, pages

def mehr(pg, knopf):
    """Knopf im «Mehr»-Menü einer Lerndoku drücken (Word herunterladen, Drucken, Versionen, Löschen …)."""
    pg.evaluate("()=>{const m=document.getElementById('pwMehr');if(m)m.open=true}"); pg.click(knopf)

def axe():
    """Inhalt von axe.min.js (Barrierefreiheits-Prüfung). Wird beim ersten Mal in einen Zwischenordner geladen."""
    for p in [JOSUA / "werkzeug/test/node_modules/axe-core/axe.min.js", Path.home() / ".cache/pk-axe/node_modules/axe-core/axe.min.js",
              Path("/home/claude/audit2/node_modules/axe-core/axe.min.js")]:
        if p.exists():
            return p.read_text()
    ziel = Path.home() / ".cache/pk-axe"; ziel.mkdir(parents=True, exist_ok=True)
    subprocess.run([shutil.which("npm") or "npm", "install", "--silent", "--no-audit", "--no-fund", "--prefix", str(ziel), "axe-core@4"], check=True)
    return (ziel / "node_modules/axe-core/axe.min.js").read_text()
