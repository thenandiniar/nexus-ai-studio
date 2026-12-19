import social
import os, sqlite3, json, re, threading
from pathlib import Path
from datetime import datetime, timezone
from contextlib import closing
from sqlalchemy import create_engine, Column, String, Text, URL
from sqlalchemy.pool import NullPool
from alembic.operations import Operations
from alembic.migration import MigrationContext
from pydantic import BaseModel, ConfigDict, Field
from typing import Literal
from fastapi import HTTPException

root = Path(os.getenv('NEXUS_DATA', r'D:\NexusData')).resolve()
port = int(os.getenv('NEXUS_PORT','8765'))
db = root/'database'/'studio.sqlite'
folder = root/'backups'
lock = threading.RLock()
kinds = ['Content','Project','Task','Note']
states = ['Idea','Researching','Draft','Script Ready','Production','Video Ready','Review','Approved','Scheduled','Published','Archived']
options = dict(Content=states,Project=['Active','Planned','On hold','Completed'],Task=['Open','Completed'],Note=['Note'])
platforms = 'YouTube|YouTube Shorts|Instagram|Facebook|LinkedIn|Pinterest|TikTok|Telegram|Blog|Other'.split('|')
types = 'Content Idea|Short Video|Long Video|Reel|Carousel|Image Post|Article|Newsletter|Text Post|Other'.split('|')

class Schema(BaseModel):
    model_config = ConfigDict(extra='forbid', str_max_length=500000)

class Record(Schema):
    title: str = Field(min_length=1,max_length=200)
    description: str=''
    topic: str=''
    platform: str='YouTube'
    type: str='Content Idea'
    language: str='English'
    audience: str=''
    script: str=''
    caption: str=''
    hashtags: str=''
    status: str
    priority: Literal['Low','Normal','High']='Normal'
    date: str=''
    project: str=''
    pinned: bool=False
    previous: str='Idea'

class Preferences(Schema):
    name: str=Field(default='',max_length=50)
    theme: Literal['dark','light']='dark'
    language: str='English'
    platform: str='YouTube'
    timezone: str=''
    offline: bool=True
    cloud: bool=False

def initialize():
    for name in 'database assets/images assets/videos assets/music assets/fonts assets/voiceovers projects research documents templates prompts workflows exports backups models cache temp logs'.split():
        (root/name).mkdir(exist_ok=True, parents=True)
    engine=create_engine(URL.create('sqlite', database=str(db)),poolclass=NullPool)
    with engine.begin() as conn:
        version=conn.exec_driver_sql('PRAGMA user_version').scalar()
        if version==0:
            conn.exec_driver_sql('BEGIN IMMEDIATE')
            op=Operations(MigrationContext.configure(conn))
            op.create_table('items',Column('id',String,primary_key=True),*[Column(n,Text,nullable=False) for n in ('kind','body','created','updated')])
            op.create_table('prefs',Column('body',Text,nullable=False))
            conn.exec_driver_sql('INSERT INTO prefs VALUES (?)',(Preferences().model_dump_json(),))
            conn.exec_driver_sql('PRAGMA user_version=1')
        elif version not in (1,2):
            raise RuntimeError('Unsupported database version. Use the matching NEXUS release.')

    if version==1:
        with closing(sqlite3.connect(db)) as old:
            backup(old)
    if version<2:
        with engine.begin() as conn:
            conn.exec_driver_sql('BEGIN IMMEDIATE')
            op=Operations(MigrationContext.configure(conn))
            op.create_table('batches',Column('id',String,primary_key=True),Column('created',Text,nullable=False),Column('source',Text,nullable=False))
            op.create_table('observations',Column('batch',String,nullable=False),*[Column(n,Text,primary_key=True) for n in ('platform','account','period','external','observed')],Column('body',Text,nullable=False))
            conn.exec_driver_sql('PRAGMA user_version=2')

def check(kind,r):
    if not r.title.strip() or r.status not in options.get(kind,[]) or r.previous not in states or r.platform not in platforms or r.type not in types or (kind=='Project' and r.project):
        raise ValueError('Check title, project, platform, type and status.')
    if r.date:
        datetime.strptime(r.date,'%Y-%m-%d')

def preferences(s):
    if s.platform not in platforms or (s.offline and s.cloud) or not s.language.strip():
        raise ValueError('Check language, platform and offline permissions.')
    return s

def read(c):
    return [dict(**json.loads(body),id=i,kind=k,created=a,updated=b) for i,k,body,a,b in c.execute('SELECT * FROM items ORDER BY updated DESC')]

def validate(src):
    src.execute('PRAGMA trusted_schema=OFF')
    version=src.execute('PRAGMA user_version').fetchone()[0]
    expected={('table','items'),('table','prefs')}
    if version==2:
        expected.update({('table','observations'),('table','batches')})
    if src.execute('PRAGMA integrity_check').fetchone()!=('ok',) or version not in (1,2) or set(src.execute("SELECT type,name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'"))!=expected:
        raise ValueError('Invalid schema')
    [(body,)]=src.execute('SELECT * FROM prefs')
    preferences(Preferences.model_validate_json(body))
    rows=list(src.execute('SELECT * FROM items'))
    projects={i for i,k,*_ in rows if k=='Project'}
    for i,k,data,a,b in rows:
        if not re.fullmatch('[0-9a-f]{32}',i):
            raise ValueError()
        datetime.fromisoformat(a)
        datetime.fromisoformat(b)
        r=Record.model_validate_json(data)
        check(k,r)
        if r.project and r.project not in projects:
            raise ValueError()
    batches,obs=[],[]
    if version==2:
        batches=list(src.execute('SELECT * FROM batches'))
        obs=list(src.execute('SELECT * FROM observations'))
        ids={i for i,t,s in batches if re.fullmatch('[a-f0-9]{32}',i) and s in ('CSV','JSON','Manual') and datetime.fromisoformat(t)}
        if len(ids)!=len(batches): raise ValueError()
        for batch,p,a,w,x,d,data in obs:
            r=json.loads(data)
            spec=social.Batch(platform=p,account=a,period=w,source='Manual',text='')
            if batch not in ids or r['externalId']!=x or r['observed']!=d or social.normalize(spec,{**r,**r['metrics']})!=r:
                raise ValueError('Invalid observation')
    return rows,body,batches,obs

def backup(c):
    path=folder/(datetime.now(timezone.utc).strftime('nexus-%Y%m%d-%H%M%S-%f.sqlite'))
    with closing(sqlite3.connect(path)) as dest:
        c.backup(dest)
        validate(dest)
    return path.name

def path_for(name):
    p=folder/name
    if not re.fullmatch(r'nexus-\d{8}-\d{6}-\d{6}\.sqlite',name) or not p.is_file() or p.resolve().parent!=folder.resolve() or p.is_symlink():
        raise HTTPException(404,'Backup not found.')
    return p

def recover(c,name,restore):
    try:
        with closing(sqlite3.connect(path_for(name).as_uri()+'?mode=ro',uri=True)) as src:
            rows,body,batches,obs=validate(src)
    except (sqlite3.Error,ValueError,TypeError,KeyError):
        raise HTTPException(422,'Invalid or incompatible backup. Nothing restored.')
    if restore:
        safety=backup(c)
        with c:
            c.execute('DELETE FROM observations')
            c.execute('DELETE FROM batches')
            c.executemany('INSERT INTO batches VALUES (?,?,?)',batches)
            c.executemany('INSERT INTO observations VALUES (?,?,?,?,?,?,?)',obs)
            c.execute('DELETE FROM items')
            c.executemany('INSERT INTO items VALUES (?,?,?,?,?)',rows)
            c.execute('UPDATE prefs SET body=?',(body,))
        return 'Restored. Safety copy '+safety
    return f'Valid backup · {len(rows)} records'
