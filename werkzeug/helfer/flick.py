"""Gleiche Änderung in beide Seiten: jede alte Stelle muss genau n-mal vorkommen."""
import os
J=os.path.dirname(os.path.dirname(os.path.dirname(os.path.realpath(__file__))))
SEITEN=[J+"/index.html",os.path.join(os.path.dirname(J),"https-nuria-willi-pflanzenwerk/index.html")]
class Flick:
    def __init__(s,pfade=SEITEN): s.t={p:open(p,encoding="utf-8").read() for p in pfade}
    def rep(s,a,b,n=1):
        for p in s.t:
            c=s.t[p].count(a)
            assert c==n,(p.split("/")[-2],c,a[:110])
            s.t[p]=s.t[p].replace(a,b)
    def nach(s,a,b): s.rep(a,a+b)
    def vor(s,a,b): s.rep(a,b+a)
    def fertig(s):
        for p,t in s.t.items(): open(p,"w",encoding="utf-8").write(t)
        print("ok",len(s.t))
