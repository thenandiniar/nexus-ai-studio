import csv, io, shutil, platform, uuid, psutil, httpx
from fastapi import FastAPI, Request, Body
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from store import *

app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None)
from assistant_api import router
from media_api import router as media_router
app.include_router(media_router)
app.include_router(router)
initialize()

@app.middleware('http')
async def local(req:Request,call_next):
    host=f'127.0.0.1:{port}'
    if req.headers.get('host')!=host or req.headers.get('origin','http://'+host)!='http://'+host or (req.method!='GET' and req.headers.get('x-nexus')!='1'):
        return Response(status_code=403)
    res=await call_next(req)
    res.headers['Content-Security-Policy']="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'"
    res.headers['Cache-Control']='no-store'
    return res

@app.exception_handler(sqlite3.Error)
@app.exception_handler(OSError)
async def storage_error(request,exc):
    return JSONResponse({'detail':'Storage error. Check drive space, permissions and database access.'},503)

@app.get('/api/state')
def state():
    with lock, closing(sqlite3.connect(db)) as c:
        return dict(items=read(c),prefs=json.loads(c.execute('SELECT body FROM prefs').fetchone()[0]),
            folder=str(root),backups=sorted([p.name for p in folder.glob('nexus-*.sqlite')],reverse=True),
            platforms=platforms,types=types,options=options,version='0.2.0-alpha.1')

@app.get('/api/health')
def health():
    with closing(sqlite3.connect(db)) as c:
        c.execute('SELECT 1 FROM prefs').fetchone()
    ram=psutil.virtual_memory()
    info={'Backend':'Online','Database':'Connected','Version':'0.2.0-alpha.1','Python':platform.python_version(),
        'CPU':f'{psutil.cpu_percent(.15)}%','RAM usable':f'{ram.total/2**30:.2f} GiB','RAM available':f'{ram.available/2**30:.2f} GiB',
        'RAM usage':f'{ram.percent}%','Drive free':f'{shutil.disk_usage(root).free/2**30:.1f} GiB','GPU':'Unavailable',
        'FFmpeg':'Installed' if shutil.which('ffmpeg') else 'Not on PATH','Ollama CLI':'Installed' if shutil.which('ollama') else 'Not on PATH',
        'Ollama service':'Unreachable','Local models':'Unknown','Selected model':'None'}
    try:
        with httpx.Client(timeout=1,trust_env=False) as client:
            names=[m['name'] for m in client.get('http://127.0.0.1:11434/api/tags').raise_for_status().json()['models']]
            info.update({'Ollama service':'Running','Local models':', '.join(names) or 'None'})
    except (httpx.HTTPError,KeyError,ValueError,TypeError):
        pass
    return info

@app.post('/api/settings')
def settings(s:Preferences):
    try:
        preferences(s)
    except ValueError as e:
        raise HTTPException(422,str(e))
    with lock,closing(sqlite3.connect(db)) as c,c:
        c.execute('UPDATE prefs SET body=?',(s.model_dump_json(),))
    return 'Preferences saved'

@app.post('/api/save/{kind}')
def save(kind:str,r:Record,id:str=''):
    try:
        check(kind,r)
    except ValueError as e:
        raise HTTPException(422,str(e))
    now=datetime.now(timezone.utc).isoformat()
    with lock,closing(sqlite3.connect(db)) as c,c:
        if r.project and not c.execute("SELECT 1 FROM items WHERE id=? AND kind='Project'",(r.project,)).fetchone():
            raise HTTPException(422,'Select an existing project.')
        if id:
            if not c.execute('UPDATE items SET body=?,updated=? WHERE id=? AND kind=?',(r.model_dump_json(),now,id,kind)).rowcount:
                raise HTTPException(404,'Record no longer exists.')
        else:
            c.execute('INSERT INTO items VALUES(?,?,?,?,?)',(uuid.uuid4().hex,kind,r.model_dump_json(),now,now))
    return kind+' saved'

@app.post('/api/delete/{id}')
def delete(id:str,confirm:bool=Body(False,embed=True)):
    if not confirm:
        raise HTTPException(400,'Confirmation required.')
    with lock,closing(sqlite3.connect(db)) as c,c:
        if any(r['project']==id for r in read(c)):
            raise HTTPException(409,'Unlink associated records first.')
        if not c.execute('DELETE FROM items WHERE id=?',(id,)).rowcount:
            raise HTTPException(404,'Record not found.')
    return 'Deleted'

@app.post('/api/backup')
def create():
    with lock,closing(sqlite3.connect(db)) as c:
        return 'Saved '+backup(c)

@app.post('/api/check/{name}')
def inspect_copy(name:str,restore:bool=False,confirm:bool=Body(False,embed=True)):
    if restore and not confirm:
        raise HTTPException(400,'Restore requires confirmation.')
    with lock,closing(sqlite3.connect(db)) as c:
        return recover(c,name,restore)

@app.get('/api/download/{name}')
def download(name:str):
    return FileResponse(path_for(name),filename=name)

@app.get('/api/export/{fmt}')
def export(fmt:Literal['json','csv'],kind:str=''):
    data=state()
    rows=[r for r in data['items'] if not kind or r['kind']==kind]
    headers={'Content-Disposition':f'attachment; filename=nexus.{fmt}'}
    if fmt=='json':
        return JSONResponse(rows if kind else dict(items=rows,settings=data['prefs']),headers=headers)
    out=io.StringIO()
    writer=csv.writer(out)
    keys=['id','kind',*Record.model_fields,'created','updated']
    writer.writerow(keys)
    for row in rows:
        writer.writerow(["'"+v if isinstance(v,str) and v.lstrip().startswith(('=','+','-','@')) else v for v in (row[k] for k in keys)])
    return Response('\ufeff'+out.getvalue(),media_type='text/csv',headers=headers)

@app.get('/api/social')
def intelligence():
    with lock,closing(sqlite3.connect(db)) as c:
        return social.summary(c)

@app.post('/api/social/import')
def ingest(b:social.Batch,commit:bool=False):
    with lock,closing(sqlite3.connect(db)) as c,c:
        try:
            result=social.prepare(c,b)
        except ValueError as e:
            if str(e).startswith('Record '):
                raise HTTPException(422,str(e).split(':')[0]+' failed validation. Check dates, title, ID, mapped categories and numeric metrics.')
            raise HTTPException(422,'Check the file structure, date format and column selections.')
        except (csv.Error,OverflowError,RecursionError):
            raise HTTPException(422,'Invalid file or row. Check date format, required fields, mappings and numbers.')
        if 'records' not in result: return result
        records=result.pop('records')
        if commit and records:
            uid=uuid.uuid4().hex
            c.execute('INSERT INTO batches VALUES(?,?,?)',(uid,datetime.now(timezone.utc).isoformat(),b.source))
            c.executemany('INSERT INTO observations VALUES(?,?,?,?,?,?,?)',[(uid,b.platform,b.account.strip(),b.period,r['externalId'],r['observed'],json.dumps(r)) for r in records])
        return dict(**result,count=len(records),sample=records[:5])

@app.post('/api/social/undo/{uid}')
def undo(uid:str,confirm:bool=Body(False,embed=True)):
    if not confirm: raise HTTPException(400,'Please confirm removal.')
    with lock,closing(sqlite3.connect(db)) as c,c:
        c.execute('DELETE FROM observations WHERE batch=?',(uid,))
        if not c.execute('DELETE FROM batches WHERE id=?',(uid,)).rowcount:
            raise HTTPException(404,'Batch not found.')
    return 'Batch removed'

app.mount('/',StaticFiles(directory=Path(__file__).resolve().parents[1]/'frontend/dist',html=True))
