set -e
cd /home/claude/repo && python3 werkzeug/ai_worker.py josua-eicher ../https-nuria-willi-pflanzenwerk/index.html | tail -1
cp werkzeug/ai_worker.py ../https-nuria-willi-pflanzenwerk/werkzeug/ai_worker.py
cd ../https-nuria-willi-pflanzenwerk && python3 ../repo/werkzeug/ai_worker.py nuria-willi | tail -1
