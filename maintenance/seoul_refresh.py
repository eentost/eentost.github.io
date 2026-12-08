"""Refresh only the Seoul OA-15486 public sample in the published deals JSON."""
import argparse
from datetime import date, datetime, timezone
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request
from zoneinfo import ZoneInfo

API = 'http://openapi.seoul.go.kr:8088/sample/json/culturalEventInfo/1/5/'
DATASET = 'https://data.seoul.go.kr/dataList/OA-15486/S/1/datasetView.do'
MAX_BYTES = 128_000

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def get_public_sample():
    req = Request(API, headers={'Accept':'application/json','User-Agent':'SaenghwalDeal/1.0 (public daily sample)'})
    with build_opener(NoRedirect()).open(req, timeout=15) as response:
        raw = response.read(MAX_BYTES+1)
    if len(raw)>MAX_BYTES:
        raise ValueError('Response too large')
    return json.loads(raw)

def clean(s, n=180):
    return ' '.join(s.split())[:n] if isinstance(s,str) else ''

def day(s):
    return date.fromisoformat(clean(s)[:10]).isoformat()

def official_url(s):
    try:
        u=urlsplit(clean(s,600))
        m=re.fullmatch(r'/culture/culture/cultureEvent/view\.do',u.path)
        if u.scheme in ('http','https') and u.netloc=='culture.seoul.go.kr' and m:
            code=re.search(r'(?:^|&)cultcode=(\d{1,10})(?:&|$)',u.query)
            menu=re.search(r'(?:^|&)menuNo=(\d{1,10})(?:&|$)',u.query)
            if code and menu:
                return f'https://culture.seoul.go.kr{u.path}?cultcode={code[1]}&menuNo={menu[1]}'
    except ValueError:
        pass
    return None

def refresh(old, payload, now):
    src=payload.get('culturalEventInfo',{})
    raw=src.get('row')
    if src.get('RESULT',{}).get('CODE')!='INFO-000' or not isinstance(raw,list) or not 1<=len(raw)<=5:
        return 'source_error',old
    if any(not isinstance(r,dict) or 'IS_FREE' not in r or 'TITLE' not in r for r in raw):
        return 'source_error',old
    today=now.astimezone(ZoneInfo('Asia/Seoul')).date().isoformat()
    stamp=now.astimezone(timezone.utc).isoformat(timespec='seconds')
    rows={}
    for r in raw:
        if clean(r.get('IS_FREE'))!='무료':
            continue
        title,place=clean(r.get('TITLE')),clean(r.get('PLACE'))
        url=official_url(r.get('HMPG_ADDR'))
        try:
            start,end=day(r.get('STRTDATE')),day(r.get('END_DATE'))
        except ValueError:
            return 'source_error',old
        if not title or not place or not url or start>end:
            return 'source_error',old
        if end<today:
            continue
        key=re.sub(r'\W','',title.casefold())+'|'+start+'|'+re.sub(r'\W','',place.casefold())
        ident='seoul-'+hashlib.sha256(key.encode()).hexdigest()[:16]
        rows[ident]=dict(id=ident,origin='seoul_api',title=title,category='문화·여가',region='서울',district=clean(r.get('GUNAME'),25),place=place,channel='현장',benefit='서울시 API 무료 표기',kind='free',conditions=['예약·좌석 확인'],start=start,end=end,source='서울 열린데이터광장',steps='운영 시간과 사전 예약 여부는 공식 상세에서 확인하세요.',note=clean(r.get('PRO_TIME'),115),url=url,source_license=DATASET,fetched_at=stamp)
    # The sample is only a rolling five-row window. Absence is not cancellation.
    # Keep last verified still-relevant candidates and their own timestamps.
    prev=[x for x in old['deals'] if x.get('origin')=='seoul_api']
    editorial=[x for x in old['deals'] if x.get('origin')!='seoul_api']
    merged={x['id']:x for x in prev if x.get('end','')>=today}
    if not rows:
        return 'no_eligible_sample',old
    for k,x in rows.items():
        prior=merged.get(k)
        # A new eligible observation refreshes the date, but identical replays
        # on the same KST day should not cause a second public deployment.
        if prior and all(prior.get(f)==y for f,y in x.items() if f!='fetched_at'):
            try:
                if datetime.fromisoformat(prior['fetched_at']).astimezone(ZoneInfo('Asia/Seoul')).date().isoformat()==today:
                    continue
            except (KeyError,ValueError):
                pass
        merged[k]=x
    # A daily pull can accumulate candidate rows, never silently claim completeness.
    current=sorted(merged.values(),key=lambda x:(x['start'],x['id']))[:120]
    if current==prev:
        return 'unchanged',old
    meta={'status':'ok','fetched_at':stamp,'scope':'sample','sample_rows':len(raw),'count':len(current)}
    return 'updated', {**old,'source':meta,'sources':{**old.get('sources',{}),'seoul_api':meta},'updated_at':stamp,'deals':editorial+current}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--input',type=Path,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--fixture',type=Path)
    a=p.parse_args()
    if a.input.resolve()==a.output.resolve():
        raise SystemExit('Input and output paths must differ')
    try:
        old=json.loads(a.input.read_text())
        payload=json.loads(a.fixture.read_text()) if a.fixture else get_public_sample()
        status,out=refresh(old,payload,datetime.now(timezone.utc))
    except (OSError, ValueError, AttributeError, TypeError, KeyError):
        status,out='source_error',None
    if status=='updated':
        a.output.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
    print(json.dumps({'status':status,'seoul_candidates':out.get('source',{}).get('count') if out else None}))
    raise SystemExit(2 if status=='source_error' else 0)
