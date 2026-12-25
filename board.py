"""日序个人看板。Python 3.9+，全部内容保存在本机。"""
import argparse
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile
import threading
import urllib.request
import webbrowser
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = Path(__file__).resolve().parent
WEB = ROOT / 'web'
DATA = Path.home() / '.rixu-board'


def set_data(directory):
    global DOCS, BIN, COPIES
    data = Path(directory).expanduser().resolve()
    if data == ROOT or ROOT in data.parents:
        raise ValueError('请将数据文件夹放在项目目录之外。')
    DOCS, BIN, COPIES = [data / x for x in ('事项', '回收站', '备份')]


set_data(DATA)
LOCK = threading.Lock()
LANES = ['冥想池', '进行中', '重点跟进']
FLAGS = ['普通', '重要', '紧急']
PAGES = {'/': ('index.html','text/html'), '/style.css': ('style.css','text/css'),
         '/icon.svg': ('icon.svg','image/svg+xml')}
for module in "icons main art space editor interpret quick pet examples files personal privacy capture start".split():
    PAGES['/'+module+'.js'] = (module+'.js', 'text/javascript')
KEYS = {'id':'编号', 'lane':'栏目', 'priority':'优先级', 'created':'创建日期', 'changed':'更新日期',
        'due':'截止日期', 'time':'截止时间', 'rank':'顺序', 'finished':'完成时间',
        'oldIndex':'原顺序', 'prev':'完成前分项'}
def check(ok, message='请检查事项内容'):
    if not ok:
        raise ValueError(message)

def setup():
    for directory in [DOCS, BIN, COPIES]:
        check(not directory.is_symlink(), '请使用真实文件夹存放数据')
        directory.mkdir(parents=True,exist_ok=True,mode=0o700)

def validate(t):
    def text(s):
        return isinstance(s,str) and s.strip() and not any(k in s for k in ('\r','\n','\0'))
    check(isinstance(t,dict) and set(t) <= (set(KEYS)|{'title','subs','notes'}))
    check(re.fullmatch(r'[A-Za-z0-9_-]{8,64}', t['id']), '编号无效')
    check(text(t['title']) and isinstance(t['notes'],str) and '\r' not in t['notes'], '标题或备注无效')
    for k in ('lane','priority'):
        check(type(t[k]) is int and t[k] in range(3))
    check(type(t['rank']) is int and t['rank']>=0)
    check(isinstance(t['subs'],list))
    for entry in t['subs']:
        check(set(entry)=={'name','done'} and text(entry['name']) and type(entry['done']) is bool, '分项格式有误')
    for k in ('created','changed','due'):
        if k!='due' or t[k]!='':
            check(dt.date.fromisoformat(t[k]).isoformat()==t[k], '日期格式有误')
    if t['time']!='':
        check(t['due'] and re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d',t['time']), '请检查截止时间')
    if 'finished' in t:
        check(dt.datetime.fromisoformat(t['finished']).isoformat(timespec='minutes')==t['finished'])
        check(all(s['done'] for s in t['subs']), '已完成事项包含未完成的分项')
        check(isinstance(t['prev'],list) and all(type(x) is bool for x in t['prev']))
        check(type(t['oldIndex']) is int and t['oldIndex']>=0)
    else:
        check('prev' not in t and 'oldIndex' not in t)

def encode(t):
    meta=dict(t,lane=LANES[t['lane']],priority=FLAGS[t['priority']])
    header='\n'.join(f'{name}: {json.dumps(meta[k],ensure_ascii=False)}' for k,name in KEYS.items() if k in t)
    checks='\n'.join('- [{}] {}'.format('x' if i['done'] else ' ', i['name']) for i in t['subs'])
    return f"---\n{header}\n---\n\n# {t['title']}\n\n## 分项\n\n{checks}\n\n## 备注\n\n{t['notes']}\n".encode()

def decode(raw):
    data=raw.decode('utf-8-sig').replace('\r\n','\n')
    check(data.startswith('---\n'))
    head,body=data[4:].split('\n---\n',1)
    t={}
    keys={v:k for k,v in KEYS.items()}
    for row in head.split('\n'):
        if not row.strip(): continue
        field, value=row.split(':',1)
        k=keys[field.strip()]
        check(k not in t)
        value=value.strip()
        t[k]=json.loads(value) if value.startswith('"') or k in ('rank','prev','oldIndex') else value
    t.update(lane=LANES.index(t['lane']),priority=FLAGS.index(t['priority']))
    title,subsection=body.split('\n## 分项\n',1)
    checks,notes=subsection.split('\n## 备注\n',1)
    check(title.strip().startswith('# '))
    t.update(title=title.strip()[2:],notes=notes.removeprefix('\n').removesuffix('\n'),subs=[])
    for row in checks.split('\n'):
        if not row.strip():continue
        m=re.fullmatch(r'[-*] \[([ xX])\] (.+)',row)
        check(m,'分项格式有误')
        t['subs'].append({'name':m[2],'done':m[1]!=' '})
    validate(t)
    return t

def read_all():
    setup()
    entries={}
    digest=hashlib.sha256()
    for path in sorted(DOCS.glob('*.md')):
        if path.name.startswith('.'): continue
        check(not path.is_symlink() and path.is_file(),f'请检查「{path.name}」的类型')
        raw=path.read_bytes()
        try:
            t=decode(raw)
            check(t['id'] not in entries,'编号重复')
        except (ValueError,KeyError,IndexError,TypeError,AttributeError) as error:
            raise ValueError(f'请检查「{path.name}」的格式或编号，未覆盖原文件。') from error
        entries[t['id']]=(t,path,raw)
        digest.update(path.name.encode()+b'\0'+hashlib.sha256(raw).digest())
    order=sorted(entries.values(),key=lambda r:r[0]['rank'])
    board={'tasks':[],'archive':[],'rev':digest.hexdigest()}
    for task,_,_ in order:
        row=task.copy()
        row.pop('rank')
        board['archive' if 'finished' in task else 'tasks'].append(row)
    return board,entries

def atomic(path,raw):
    with tempfile.NamedTemporaryFile(dir=path.parent, prefix='.rixu-',delete=False) as f:
        tmp=Path(f.name)
        try:
            f.write(raw)
            f.flush()
            os.fsync(f.fileno())
            f.close()
            tmp.replace(path)
        finally:
            tmp.unlink(missing_ok=True)

def snapshot(entries):
    dest=COPIES / (dt.date.today().isoformat()+'.zip')
    if not entries or dest.exists():return
    with tempfile.NamedTemporaryFile(dir=COPIES,prefix='.day-',delete=False) as f:
        tmp=Path(f.name)
        try:
            with zipfile.ZipFile(f,'w',zipfile.ZIP_DEFLATED) as z:
                for _,path,raw in entries.values():
                    z.writestr('事项/'+path.name,raw)
            f.flush()
            os.fsync(f.fileno())
            f.close()
            tmp.replace(dest)
        finally:
            tmp.unlink(missing_ok=True)

def save(body,prev):
    rows={}
    for group in ('tasks','archive'):
        check(isinstance(body[group],list))
        for rank,task in enumerate(body[group]):
            t=dict(task,rank=rank)
            validate(t)
            check(('finished' in t)==(group=='archive'))
            check(t['id'] not in rows,'编号重复')
            rows[t['id']]=t
    removed=prev.keys()-rows.keys()
    check(set(body['removed'])==removed, '删除列表与文件不一致')
    writes=[]
    for key,t in rows.items():
        before,path,raw=prev.get(key,(None,None,None))
        if t==before: continue
        if not path:
            stem=re.sub(r'[/\\:*?"<>|\x00-\x1f]', '·', t['title'])[:40].strip(' .') or '事项'
            path=DOCS / f'{stem} · {key}.md'
        data=encode(t)
        check(decode(data)==t, '请检查事项格式')
        writes.append((path,raw,data))
    if not writes and not removed:return
    stamp=dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f')
    snapshot(prev)
    rollback=[]
    try:
        for path,raw,data in writes:
            check(not path.is_symlink() and (path.read_bytes() if path.exists() else None)==raw,'文件已在别处更新，请刷新')
            atomic(path,data)
            rollback.append((path,raw,None))
        for key in removed:
            _,path,raw=prev[key]
            check(not path.is_symlink() and path.read_bytes()==raw,'文件已在别处更新，请刷新')
            trash=BIN / f'{stamp}-{path.name}'
            check(not trash.exists() and not trash.is_symlink())
            path.rename(trash)
            rollback.append((path,raw,trash))
    except Exception:
        for path,raw,trash in reversed(rollback):
            if trash: trash.rename(path)
            elif raw is None: path.unlink(missing_ok=True)
            else: atomic(path,raw)
        raise

def identity():
    return {'name':'rixu-board-v1','folder':str(DOCS)}

class Board(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def reply(self,payload,code=200,typ='application/json'):
        if not isinstance(payload,bytes): payload=json.dumps(payload,ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type',typ+'; charset=utf-8')
        self.send_header('Content-Length',str(len(payload)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'")
        self.end_headers()
        self.wfile.write(payload)
    def trusted(self):
        return self.headers.get('Host')==self.server.local and self.headers.get('Sec-Fetch-Site')!='cross-site'
    def do_GET(self):
        if self.headers.get('Host')!=self.server.local:return self.reply({},403)
        path=self.path.split('?',1)[0]
        if path in PAGES:
            name,typ=PAGES[path]
            return self.reply((WEB/name).read_bytes(),200,typ)
        if not self.trusted():return self.reply({},403)
        if path=='/api/ping':return self.reply(identity())
        if path!='/api/board':return self.reply({},404)
        try:
            with LOCK: board,_=read_all()
            if self.headers.get('X-Board-Rev')==board['rev']:return self.reply({'same':True})
            self.reply(dict(board,folder=str(DOCS)))
        except (OSError,ValueError) as exc:self.reply({'error':str(exc)},422)
    def do_POST(self):
        if (not self.trusted() or self.headers.get('Origin')!='http://'+self.server.local or
            self.path!='/api/board' or self.headers.get_content_type()!='application/json'):
            return self.reply({},403)
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<32_000_000:return self.reply({'error':'本次写入超出大小限制'},413)
            body=json.loads(self.rfile.read(n))
            with LOCK:
                board,entries=read_all()
                if board['rev']!=body['rev']:
                    return self.reply({'error':'文件已在别处更新，尚未覆盖。请先导出本页，再重新读取。'},409)
                save(body,entries)
                result,_=read_all()
            self.reply({'rev':result['rev']})
        except (OSError,ValueError,KeyError,TypeError,IndexError) as exc:self.reply({'error':str(exc)},422)

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--port',type=int,default=18746)
    cli.add_argument('--open',action='store_true')
    cli.add_argument('--data-dir', type=Path, default=DATA, help='项目目录之外的专用数据文件夹')
    args=cli.parse_args()
    set_data(args.data_dir)
    addr=f'127.0.0.1:{args.port}'
    url='http://'+addr+'/'
    try:
        server=ThreadingHTTPServer(('127.0.0.1',args.port),Board)
    except OSError:
        if args.open:
            try:
                with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(url+'api/ping',timeout=2) as f:
                    if json.load(f)==identity():
                        webbrowser.open(url)
                        raise SystemExit(0)
            except (OSError,ValueError):pass
        raise
    setup()
    server.local=addr
    print('日序已开启  '+url+'\n请保留此窗口，可以最小化。按 Control + C 停止本地服务。',flush=True)
    if args.open:threading.Timer(.3,webbrowser.open,args=(url,)).start()
    try: server.serve_forever()
    except KeyboardInterrupt:print('日序已停止。')
    finally:server.server_close()
