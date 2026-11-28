"""Josuas Farben: violett (Pflaume) (statt dem grünen Grundschema). apply(s) für die öffentliche Seite und die Claude-Seite.
Eigenständig: python3 werkzeug/josua_stil.py <Claude-index.html> <ziel.html>  (Claude-Version zum Veröffentlichen)"""
import sys
GREEN_LIGHT=["--bg:#edf2ee; --surface:#ffffff; --ink:#15271e; --mute:#52625a; --line:#cfd9d2;",
             "--accent:#2a6849; --accent-ink:#ffffff; --accent-soft:#dbeadf; --off:#dbe4de;",
             "--sheet:rgba(21,39,30,.45);"]
LILA_LIGHT=["--bg:#f8f0f6; --surface:#ffffff; --ink:#2a1426; --mute:#6a5266; --line:#e8d5e3;",
            "--accent:#8a2c7c; --accent-ink:#ffffff; --accent-soft:#f3dcee; --off:#ecdbe8;",
            "--sheet:rgba(42,20,38,.45);"]
GREEN_DARK=["--bg:#111b15; --surface:#1a2920; --ink:#e5eee7; --mute:#9bafa2; --line:#2b3f33;",
            "--accent:#7ccfa2; --accent-ink:#0e1f16; --accent-soft:#24402f; --off:#294034;"]
LILA_DARK=["--bg:#1a0f18; --surface:#271724; --ink:#f5e8f2; --mute:#bda2b6; --line:#42283c;",
           "--accent:#e59ad6; --accent-ink:#2a0b24; --accent-soft:#4a2343; --off:#43283d;"]
def apply(s):
    for g,b in zip(GREEN_LIGHT,LILA_LIGHT):
        assert s.count(g)==1,g; s=s.replace(g,b)
    for g,b in zip(GREEN_DARK,LILA_DARK):
        assert s.count(g)==2,g; s=s.replace(g,b)
    s=s.replace('<meta name="theme-color" content="#2a6849">','<meta name="theme-color" content="#8a2c7c">')
    return s
if __name__=="__main__":
    open(sys.argv[2],"w",encoding="utf-8").write(apply(open(sys.argv[1],encoding="utf-8").read()));print("lila ok")
