import sys,os,subprocess,time,webbrowser,msvcrt
from pathlib import Path
here=Path(__file__).resolve()
os.chdir(here.parent)
try:
    import uvicorn,httpx
    from store import root,port
except ImportError:
    sys.exit('Missing packages. Run setup.bat first.')
url=f'http://127.0.0.1:{port}'
flag=root/'temp'/f'stop-{port}'
marker=root/'temp'/f'active-{port}'
def ready():
    try:
        return marker.exists() and httpx.get(url+'/api/state',trust_env=False,timeout=2).json()['folder']==str(root)
    except Exception:
        return False

def serve():
    (root/'temp').mkdir(exist_ok=True,parents=True)
    with open(root/'temp'/'server.lock','a+b') as f:
        msvcrt.locking(f.fileno(),msvcrt.LK_NBLCK,1)
        flag.unlink(missing_ok=True)
        server=uvicorn.Server(uvicorn.Config('main:app',host='127.0.0.1',port=port,access_log=False))
        import threading
        def watch():
            while not flag.exists():
                time.sleep(.25)
            server.should_exit=True
        threading.Thread(target=watch,daemon=True).start()
        marker.touch()
        try:
            server.run()
        finally:
            marker.unlink(missing_ok=True)

if __name__=='__main__':
    cmd=sys.argv[1]
    if cmd=='serve':
        serve()
    elif cmd=='start':
        if not (here.parents[1]/'frontend/dist/index.html').exists():
            sys.exit('Missing frontend. Run setup.bat.')
        if not ready():
            (root/'logs').mkdir(exist_ok=True,parents=True)
            with open(root/'logs/server.log','a') as log:
                proc=subprocess.Popen([sys.executable,str(here),'serve'],stdin=subprocess.DEVNULL,stdout=log,stderr=log,creationflags=subprocess.CREATE_NO_WINDOW)
            for _ in range(60):
                if ready(): break
                if proc.poll() is not None: break
                time.sleep(.25)
            if not ready():
                sys.exit(f'Cannot start. Check port {port} and {root}/logs/server.log')
        print('NEXUS ready',url)
        if not os.getenv('NEXUS_NO_BROWSER'):
            webbrowser.open(url)
    elif cmd=='stop':
        if ready():
            flag.touch()
            for _ in range(80):
                if not marker.exists():break
                time.sleep(.15)
            if marker.exists():sys.exit('Shutdown delayed. Check server.log.')
            print('NEXUS stopped')
        else:print('No matching healthy NEXUS server detected.')
    elif cmd=='backup':
        if ready():
            print(httpx.post(url+'/api/backup',headers={'X-Nexus':'1'},trust_env=False,timeout=60).raise_for_status().json())
        else:
            from store import initialize,backup,sqlite3,db,closing
            initialize()
            with closing(sqlite3.connect(db)) as c:print(backup(c))
    elif cmd=='diagnostics':
        import psutil
        print(sys.version,root,url,'Ready:',ready(),'Available GiB:',round(psutil.virtual_memory().available/2**30,2))
        subprocess.run([sys.executable,'-m','pip','check'],check=True)
        if ready():print(httpx.get(url+'/api/health',trust_env=False).json())
