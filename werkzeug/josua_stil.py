"""Josuas Farben: violett (statt dem grünen Grundschema). apply(s) für die öffentliche Seite und die Claude-Seite.
Eigenständig: python3 werkzeug/josua_stil.py <Claude-index.html> <ziel.html>  (Claude-Version zum Veröffentlichen)"""
import sys
GREEN_LIGHT=["--bg:#edf2ee; --surface:#ffffff; --ink:#15271e; --mute:#52625a; --line:#cfd9d2;",
             "--accent:#2a6849; --accent-ink:#ffffff; --accent-soft:#dbeadf; --off:#dbe4de;",
             "--sheet:rgba(21,39,30,.45);"]
LILA_LIGHT=["--bg:#f3eff9; --surface:#ffffff; --ink:#221735; --mute:#5d5373; --line:#dcd3ea;",
            "--accent:#6b3fa0; --accent-ink:#ffffff; --accent-soft:#e9dff6; --off:#e3dbef;",
            "--sheet:rgba(34,23,53,.45);"]
GREEN_DARK=["--bg:#111b15; --surface:#1a2920; --ink:#e5eee7; --mute:#9bafa2; --line:#2b3f33;",
            "--accent:#7ccfa2; --accent-ink:#0e1f16; --accent-soft:#24402f; --off:#294034;"]
LILA_DARK=["--bg:#16111f; --surface:#211a2e; --ink:#ede6f7; --mute:#ab9fc0; --line:#382c4c;",
           "--accent:#c4a3f0; --accent-ink:#1d1030; --accent-soft:#3a2a57; --off:#352a49;"]
ICON='<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 64 64%27%3E%3Crect width=%2764%27 height=%2764%27 rx=%2714%27 fill=%27{bg}%27/%3E%3Cpath d=%27M16 48C16 28 30 16 50 14C48 34 36 48 16 48Z%27 fill=%27{fg}%27/%3E%3Cpath d=%27M16 48L40 24%27 stroke=%27{bg}%27 stroke-width=%273%27/%3E%3C/svg%3E"><link rel="alternate icon" href="favicon.ico" sizes="any"><link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">'
def apply(s):
    for g,b in zip(GREEN_LIGHT,LILA_LIGHT):
        assert s.count(g)==1,g; s=s.replace(g,b)
    for g,b in zip(GREEN_DARK,LILA_DARK):
        assert s.count(g)==2,g; s=s.replace(g,b)
    s=s.replace('<meta name="theme-color" content="#2a6849">','<meta name="theme-color" content="#6b3fa0">')
    s=s.replace('<link rel="icon" href="icon-192.png">',ICON.format(bg='%236b3fa0',fg='%23f3eff9'))
    return s
if __name__=="__main__":
    open(sys.argv[2],"w",encoding="utf-8").write(apply(open(sys.argv[1],encoding="utf-8").read()));print("lila ok")
