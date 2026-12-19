import os, tempfile, pathlib, sqlite3
(pathlib.Path(__file__).resolve().parents[1]/'.cache').mkdir(exist_ok=True)
os.environ['NEXUS_DATA']=tempfile.mkdtemp(dir=pathlib.Path(__file__).resolve().parents[1]/'.cache')
from fastapi.testclient import TestClient
import main as m

client=TestClient(m.app,base_url=f'http://127.0.0.1:{m.port}',headers={'X-Nexus':'1'})
def state():
    return client.get('/api/state').json()
def post(url,body={}):
    result=client.post('/api/'+url,json=body)
    assert result.status_code==200,result.text
    return result.json()

def test_migrations():
    m.initialize()
    with sqlite3.connect(m.db) as c:
        assert c.execute('pragma user_version').fetchone()==(2,)
    assert client.get('/').is_success

def test_records():
    for k in m.kinds:
        data={'title':'=test','status':m.options[k][0]}
        post('save/'+k,data)
        key=state()['items'][0]['id']
        for status in m.options[k]:
            data.update(title='=new',status=status)
            post('save/'+k+'?id='+key,data)
            assert state()['items'][0]['status']==status
        assert client.get('/api/export/json?kind='+k).json()[0]['title']=='=new'
        assert "'=new" in client.get('/api/export/csv').text
        assert client.post('/api/delete/'+key,json={}).status_code==400
        post('delete/'+key,{'confirm':True})
        assert not state()['items']

def test_backup():
    post('settings',{'name':'Sample'})
    post('backup')
    name=state()['backups'][0]
    post('check/'+name)
    post('settings',{'name':'Changed'})
    assert client.post('/api/check/'+name+'?restore=true',json={}).status_code==400
    post('check/'+name+'?restore=true',{'confirm':True})
    assert state()['prefs']['name']=='Sample'
    safety=state()['backups'][0]
    post('check/'+safety+'?restore=true',{'confirm':True})
    assert state()['prefs']['name']=='Changed'
    (m.folder/name).write_bytes(b'bad')
    assert client.post('/api/check/'+name+'?restore=true',json={'confirm':True}).status_code==422
    assert state()['prefs']['name']=='Changed'

def test_privacy():
    assert client.post('/api/backup',headers={'origin':'https://example.org'}).status_code==403
    assert client.get('/api/state',headers={'host':'example.org'}).status_code==403
    assert client.post('/api/save/Task',json={'title':'x','status':'Open','project':'bad'}).status_code==422
    assert client.post('/api/settings',json={'offline':True,'cloud':True}).status_code==422

def test_missing(monkeypatch):
    monkeypatch.setattr(m.shutil,'which',lambda _:None)
    def down(*a,**kw):
        raise m.httpx.ConnectError('offline')
    monkeypatch.setattr(m.httpx.Client,'get',down)
    info=m.health()
    assert info['Ollama service']=='Unreachable' and info['FFmpeg']=='Not on PATH'


def test_social():
    import json
    import pytest
    for p in m.social.providers.values():
        assert not p.status()['connected']
        with pytest.raises(PermissionError): p.sync()
    spec=dict(platform='YouTube',account='synthetic',period='Daily',source='CSV',
              text='id,title,day,count,averageSeconds,ctr,subscribersGained\n1,Synthetic,31/01/2025,"1,200",01:05,3%,12',
              pattern='%d/%m/%Y')
    assert post('social/import',spec)['headers'][0]=='id'
    spec['mapping']=dict(externalId='id',title='title',observed='day',views='count',averageSeconds='averageSeconds',ctr='ctr',subscribersGained='subscribersGained')
    assert post('social/import',spec)['count']==1
    assert client.get('/api/social').json()['rows']==[]
    def commit(b):return post('social/import?commit=true',b)
    assert commit(spec)['count']==1 and commit(spec)['duplicates']==1
    record=client.get('/api/social').json()['rows'][0]
    assert record['metrics']['averageSeconds']==65 and record['rates']['Subscribers / 1k views']==10
    assert 'likes' not in record['metrics']
    assert commit(dict(spec,period='Lifetime'))['count']==1
    raw=dict(externalId='X',observed='2025-01-01',title='Test only',views=0,reach=200,follows=3,shares=5)
    ig=dict(platform='Instagram',account='test',period='Lifetime',text=json.dumps([raw]),source='Manual')
    assert commit(ig)['count']==1
    for day in ['2999-01-01','bad']:
        invalid=dict(ig,text=json.dumps([dict(raw,externalId='new'),dict(raw,observed=day)]))
        assert client.post('/api/social/import?commit=true',json=invalid).status_code==422
    mapped=dict(ig,source='JSON',mapping={k:k for k in raw},period='Daily')
    assert commit(mapped)['count']==1
    rows=client.get('/api/social').json()['rows']
    assert len(rows)==4
    assert rows[-1]['rates']['Follows / 1k reach']==15 and rows[-1]['rates']['Shares / 1k views'] is None
    post('backup')
    name=state()['backups'][0]
    post('social/undo/'+rows[0]['batch'],{'confirm':True})
    assert len(client.get('/api/social').json()['rows'])==3
    post('check/'+name+'?restore=true',{'confirm':True})
    assert len(client.get('/api/social').json()['rows'])==4

def test_upgrade(tmp_path,monkeypatch):
    import store
    monkeypatch.setattr(store,'db',tmp_path/'old.sqlite')
    with sqlite3.connect(store.db) as c:
        c.executescript("CREATE TABLE items(id,kind,body,created,updated); CREATE TABLE prefs(body); INSERT INTO prefs VALUES('{}'); PRAGMA user_version=1;")
        c.execute("INSERT INTO items VALUES(?,?,?,?,?)",('a'*32,'Note','{"title":"keep","status":"Note"}','2025-01-01','2025-01-01'))
    store.initialize()
    with sqlite3.connect(store.db) as c:
        assert c.execute('pragma user_version').fetchone()==(2,)
        assert store.read(c)[0]['title']=='keep'
        store.recover(c,max(store.folder.glob('nexus-*.sqlite')).name,True)
        assert store.read(c)[0]['title']=='keep'

def test_assistant_offline(monkeypatch):
    import assistant_api
    async def unavailable(*args,**kwargs):
        raise m.httpx.ConnectError('offline')
    monkeypatch.setattr(m.httpx.AsyncClient,'get',unavailable)
    assert client.get('/api/models').status_code==503
    assert client.post('/api/chat',json={'model':'missing','prompt':'test'}).status_code==503

def test_clips(tmp_path):
    import subprocess,pytest
    if not all(m.shutil.which(n) for n in ('ffprobe','ffmpeg')):
        pytest.skip('FFmpeg missing')
    path=tmp_path/'synthetic.mp4'
    subprocess.run(['ffmpeg','-loglevel','error','-f','lavfi','-i','color=c=red:s=160x120:d=1','-f','lavfi','-i','sine=duration=1','-threads','2',str(path)],check=True)
    def clip(out):
        return client.post('/api/media?source=mp4&seconds=0.5&output='+out,content=path.read_bytes())
    assert clip('info').json()['streams'][0]['width']==160
    assert clip('wav').content.startswith(b'RIFF')
    assert len(clip('mp3').content)>1000
    result=clip('square')
    assert result.status_code==200,result.text[:100]
    meta=client.post('/api/media?source=mp4',content=result.content).json()
    assert meta['streams'][0]['height']==1080 and float(meta['format']['duration'])<.7
    assert clip('unsupported').status_code==422
