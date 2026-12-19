"""Offline social observations. No credential fields or external requests."""
import csv
import io
import json
import math
import re
from datetime import date, datetime, timezone
from dataclasses import dataclass
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field

@dataclass(frozen=True)
class Provider:
    platform: str
    formats: tuple
    metrics: tuple
    setup: tuple

    def status(self):
        return dict(platform=self.platform, formats=self.formats, metrics=self.metrics,
                    setup=self.setup, connected=False, permissions=[], lastSync=None,
                    quota=None, sync='Manual only')

    def sync(self):
        raise PermissionError('Live authorization unavailable. Import an export instead.')

common=('views','likes','comments','shares','watchSeconds','averageSeconds')
providers={
    'YouTube':Provider('YouTube',('Unknown','Short','Long-form','Live'),
        common+('engagedViews','subscribersGained','subscribersLost','averagePercent','impressions','ctr'),
        ('Choose a Google Cloud project without billing. Enable YouTube Data API v3 and YouTube Analytics API.',
         'Configure Google Auth Platform audience and test users. Choose Desktop app for the planned local client.',
         'Planned read-only scopes: youtube.readonly and yt-analytics.readonly. No authorization or channel selection in this build. Export Studio data instead.')),
    'Instagram':Provider('Instagram',('Unknown','Reel','Story','Carousel','Post'),
        common+('reach','saves','follows','profileActivity','interactions'),
        ('Check Creator or Business eligibility. Use Instagram API with Instagram Login in Meta for Developers.',
         'Confirm tester roles, current insights permissions and callback requirements before configuring a client.',
         'Live login is unavailable. Export individual media insights or enter metrics below.'))
}
pillars='AI Tools|AI Automation|Coding|Python Projects|Programming Tutorials|Software Reviews|Free Software Alternatives|Open Source|Student Technology|Productivity|Local AI|AI Experiments|Technology News|Building in Public|Other'.split('|')
metadata=['externalId','title','published','observed','format','pillar','promotion','studioId']
class Batch(BaseModel):
    model_config=ConfigDict(extra='forbid')
    platform: Literal['YouTube','Instagram']
    account: str=Field(min_length=1,max_length=100)
    period: Literal['Daily','Lifetime','First 24h','First 48h','First 7d','First 28d']
    source: Literal['CSV','JSON','Manual']
    pattern: Literal['%Y-%m-%d','%d/%m/%Y','%m/%d/%Y','%b %d, %Y']='%Y-%m-%d'
    decimal: Literal['.',',']='.'
    text: str=Field(max_length=1048576)
    mapping: dict[str,str]={}

def parse(b):
    if len(b.text.encode())>1048576 or not b.account.strip():
        raise ValueError('Enter an account and use files up to 1 MiB.')
    text=b.text.lstrip('\ufeff')
    if b.source=='CSV':
        reader=csv.DictReader(io.StringIO(text,newline=''),delimiter=';' if text.partition('\n')[0].count(';')>text.partition('\n')[0].count(',') else ',',strict=True)
        headers=reader.fieldnames or []
        if len(set(headers))!=len(headers):
            raise ValueError('Duplicate column names.')
        rows=[]
        for row in reader:
            if len(rows)>=2000:
                raise ValueError('Too many rows.')
            rows.append(row)
    else:
        def unique(pairs):
            if len(dict(pairs))!=len(pairs): raise ValueError('Duplicate JSON keys.')
            return dict(pairs)
        rows=json.loads(text,object_pairs_hook=unique,parse_float=str,parse_constant=lambda x:None)
    if not isinstance(rows,list) or not 1<=len(rows)<=2000 or any(not isinstance(r,dict) or None in r or len(r)>100 for r in rows):
        raise ValueError('Use 1–2000 flat records with at most 100 columns. Check delimiters.')
    headers=list(dict.fromkeys(k for r in rows for k in r))
    if len(headers)>100 or any(not k.strip() for k in headers):
        raise ValueError('Too many columns.')
    return headers,rows

def number(raw,key,decimal):
    s=str(raw).strip().replace('\u00a0',' ').replace('\u202f',' ')
    if ':' in s and key.endswith('Seconds'):
        parts=s.split(':')
        if len(s)>14 or len(parts) not in (2,3) or not all(v.isdigit() for v in parts) or any(int(v)>=60 for v in parts[1:]):
            raise ValueError('Use mm:ss or hh:mm:ss.')
        return sum(int(v)*60**i for i,v in enumerate(reversed(parts)))
    if key in ('averagePercent','ctr'):
        s=s.removesuffix('%')
    if decimal==',':
        s=s.translate(str.maketrans(',.','.,'))
    if not re.fullmatch(r'(?:\d+|\d{1,3}(?:[ ,]\d{3})+)(?:\.\d+)?',s):
        raise ValueError('Check numeric separators for '+key)
    v=float(s.replace(',','').replace(' ',''))
    if not math.isfinite(v) or v>1e15 or (key=='ctr' and v>100):
        raise ValueError('Invalid '+key)
    if key not in ('averagePercent','ctr','averageSeconds','watchSeconds') and not v.is_integer():
        raise ValueError('Expected whole count for '+key)
    return v

def normalize(b,r):
    provider=providers[b.platform]
    def get(k):
        x=r.get(k)
        if isinstance(x,(dict,list,bool)):
            raise ValueError('Use scalar fields.')
        return '' if x is None else str(x).strip()
    out={k:get(k) for k in metadata}
    if not out['externalId'] or not out['title'] or any(len(v)>500 for v in out.values()):
        raise ValueError('Provide a content ID and title. Limit text to 500 characters.')
    for k,allowed in [('format',provider.formats),('pillar',pillars),('promotion',('Unknown','Organic','Paid'))]:
        out[k]=out[k] or ('Other' if k=='pillar' else 'Unknown')
        if out[k] not in allowed:
            raise ValueError('Unsupported '+k+' value. Use '+', '.join(allowed))
    for k in ('published','observed'):
        if k=='published' and not out[k]: continue
        d=datetime.strptime(out[k],b.pattern).date()
        if d>date.today(): raise ValueError('Future date.')
        out[k]=d.isoformat()
    if out['published'] and out['published']>out['observed']:
        raise ValueError('Observation predates publication.')
    metrics={k:number(get(k),k,b.decimal) for k in provider.metrics if get(k).lower() not in ('','-','—','n/a','null')}
    if not metrics: raise ValueError('Map at least one measured metric.')
    return dict(**out,metrics=metrics)

def prepare(c,b):
    headers,rows=parse(b)
    fields=metadata+list(providers[b.platform].metrics)
    if not b.mapping and b.source!='Manual':
        return dict(headers=headers,fields=fields,sample=rows[:3])
    if len(set(b.mapping.values()))!=len(b.mapping) or any(k not in fields or v not in headers for k,v in b.mapping.items()):
        raise ValueError('Choose distinct valid columns.')
    seen=set(c.execute('SELECT external, observed FROM observations WHERE platform=? AND account=? AND period=?',(b.platform,b.account.strip(),b.period)))
    studio={x[0] for x in c.execute("SELECT id FROM items WHERE kind='Content'")}
    accepted=[]
    for n,row in enumerate(rows,1):
        try:
            if b.source!='Manual':
                row={k:row.get(v) for k,v in b.mapping.items()}
            item=normalize(b,row)
            if item['studioId'] and item['studioId'] not in studio:
                raise ValueError('Unknown Content Studio ID.')
        except ValueError as e:
            raise ValueError(f'Record {n}: {e}') from e
        key=item['externalId'],item['observed']
        if key not in seen:
            accepted.append(item)
            seen.add(key)
    return dict(records=accepted,duplicates=len(rows)-len(accepted),
                missing=[k for k in providers[b.platform].metrics if not any(k in r['metrics'] for r in accepted)])

def summary(c):
    batches=[dict(id=i,created=t,source=s,platform=p,account=a,period=w,count=n) for i,t,s,p,a,w,n in c.execute(
        'SELECT b.id,b.created,b.source,o.platform,o.account,o.period,count(*) FROM batches b JOIN observations o ON b.id=o.batch GROUP BY b.id ORDER BY b.created DESC')]
    rows=[]
    for batch,p,a,w,x,d,body in c.execute('SELECT * FROM observations ORDER BY observed DESC'):
        r=json.loads(body)
        m=r['metrics']
        def ratio(k,base='views',scale=1000):
            return round(m[k]*scale/m[base],3) if m.get(base) and k in m else None
        rates={'Shares / 1k views':ratio('shares'),'Watch seconds / view':ratio('watchSeconds','views',1)}
        if p=='Instagram':
            rates.update({'Follows / 1k reach':ratio('follows','reach'),'Saves / 1k reach':ratio('saves','reach'),'Interactions / reach (%)':ratio('interactions','reach',100)})
        else:
            rates['Subscribers / 1k views']=ratio('subscribersGained')
        rows.append(dict(**r,batch=batch,platform=p,account=a,period=w,rates=rates))
    return dict(rows=rows,batches=batches,providers=[p.status() for p in providers.values()],pillars=pillars,metadata=metadata)

