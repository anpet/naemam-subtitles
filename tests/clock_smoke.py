"""Run the extension scripts in separate worlds against a synthetic Disney+ clock.
Usage: python3 tests/clock_smoke.py /path/to/chrome-headless-shell
Requires Playwright and ffmpeg. All page requests are fulfilled in memory.
"""
import json, sys, tempfile, subprocess, base64
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SRT = """1
00:00:02,000 --> 00:00:05,000
일반 영상

2
00:10:02,000 --> 00:10:05,000
본편 대사

3
00:10:06,000 --> 00:10:08,000
두 번째 대사

4
00:10:10,000 --> 00:10:12,000
다음 대사
"""
PLAYER = """() => {
  window.v = document.querySelector('video');
  window.web = document.querySelector('disney-web-player');
  window.seeks = []; window.offset = 600000; window.bad = false;
  window.model = {
    timeline:{get info(){return {playheadPositionMs: bad ? NaN : Math.round(v.currentTime*1000) + offset, programDurationMs:620000}}},
    seek(ms){seeks.push(ms);v.currentTime=(ms-offset)/1000},
    pause(){v.pause()}, play(){return v.play()}
  };
}"""
class Page:
    def __init__(self, browser, media, root=ROOT, host='www.disneyplus.com', kind='direct'):
        self.root = root
        self.p = p = browser.new_page(viewport={'width':1280,'height':800})
        self.errors = []
        p.on('pageerror', lambda error:self.errors.append(str(error)))
        html = '<!doctype html><body><disney-web-player><video class="hive-video" muted width="760" height="440" src="data:video/webm;base64,'+media+'"></video></disney-web-player></body>'
        p.route('**/*', lambda route:route.fulfill(content_type='text/html',body=html))
        p.goto('https://'+host+'/play/local-mock')
        p.evaluate(PLAYER)
        p.wait_for_function('v.readyState>=2')
        p.evaluate('v.currentTime=3')
        p.wait_for_function('!v.seeking')
        if kind == 'direct': p.evaluate('web.mediaPlayer=model')
        if kind == 'react': p.evaluate('v.__reactFiber$test={return:{memoizedState:{memoizedState:{current:model}}}}')
        self.c = c = p.context.new_cdp_session(p)
        frame = c.send('Page.getFrameTree')['frameTree']['frame']['id']
        self.world = c.send('Page.createIsolatedWorld',{'frameId':frame,'worldName':'subtitle-test'})['executionContextId']
        self.mount()
        doc=c.send('DOM.getDocument',{'pierce':True,'depth':1})['root']
        node=c.send('DOM.querySelector',{'nodeId':doc['nodeId'],'selector':'#offline-srt-overlay'})['nodeId']
        sr=c.send('DOM.describeNode',{'nodeId':node,'pierce':True})['node']['shadowRoots'][0]
        obj=c.send('DOM.resolveNode',{'backendNodeId':sr['backendNodeId'],'executionContextId':self.world})['object']['objectId']
        c.send('Runtime.callFunctionOn',{'objectId':obj,'functionDeclaration':'function(){globalThis.sr=this;globalThis.q=s=>sr.querySelector(s)}'})
        self.load(SRT,'fixture.srt')
        self.run("q('input[type=checkbox]').click()")
        p.wait_for_timeout(140)

    def mount(self):
        self.run((self.root/'overlay.js').read_text())
        if (self.root/'disney.js').exists():
            self.p.evaluate((self.root/'disney.js').read_text())

    def load(self,text,name):
        self.run("""(() => { const f=q('input[type=file]'), t=new DataTransfer();
        t.items.add(new File([%s],%s));f.files=t.files;f.dispatchEvent(new Event('change')) })()""" % (json.dumps(text),json.dumps(name)))
        self.p.wait_for_timeout(80)
        assert name in self.run("q('.file').textContent")

    def run(self,expr):
        result=self.c.send('Runtime.evaluate',{'contextId':self.world,'expression':expr,'returnByValue':True,'awaitPromise':True})
        assert 'exceptionDetails' not in result, str(result)[:500]
        return result['result'].get('value')

    def state(self):
        return self.run("[q('.current-time').textContent,q('.subtitle').textContent,q('.sync-options [role=status]').textContent]")

    def check(self,expected):
        self.p.wait_for_timeout(130)
        state=self.state()
        assert state[:2]==expected, (state,expected)

    def close(self):
        self.run("q('.title-row button:last-child').click()")
        assert not self.p.query_selector('#offline-srt-overlay')
        self.p.close()
        assert not self.errors,self.errors

def smoke(browser,media):
    if len(sys.argv)>2:
        old=Page(browser,media,Path(sys.argv[2]))
        print('Before:',old.state())
        old.check(['00:00:03.000','일반 영상'])
        old.close()
    a=Page(browser,media)
    print('After:',a.state())
    a.check(['00:10:03.000','본편 대사'])
    assert '본편 시간 연결' in a.state()[2]
    print('PASS: primary player clock and local SRT')
    p=a.p
    p.evaluate('web.requestFullscreen()')
    p.wait_for_function('document.fullscreenElement===web && web.contains(document.querySelector("#offline-srt-overlay"))',timeout=2000)
    a.check(['00:10:03.000','본편 대사'])
    p.evaluate('document.exitFullscreen()')
    p.wait_for_function('!document.fullscreenElement && !web.contains(document.querySelector("#offline-srt-overlay"))',timeout=2000)
    a.run("q('.play').click()")
    p.wait_for_function('!v.paused && v.currentTime > 3.3')
    a.run("q('.play').click()")
    p.wait_for_timeout(160)
    assert p.evaluate('v.paused')
    paused=a.state()
    p.wait_for_timeout(200)
    assert a.state()==paused
    assert abs(a.run("Number(q('.timeline').value)")-p.evaluate('v.currentTime*1000+offset'))<3
    a.mount()
    a.run("q('.cue[data-cue-id=\"2\"]').click()")
    a.check(['00:10:06.000','두 번째 대사'])
    assert p.evaluate('seeks')==[606000]
    p.evaluate('v.currentTime=7.25')
    a.check(['00:10:07.250','두 번째 대사'])
    a.run("q('.align-cue[data-cue-id=\"2\"]').click()")
    a.check(['00:10:06.000','두 번째 대사'])
    assert p.evaluate('seeks')==[606000] and p.evaluate('v.currentTime')==7.25
    assert a.run("q('[aria-label=\"자막 지연 초\"]').value")=='1.25'
    a.run("q('.cue[data-cue-id=\"3\"]').click()")
    a.check(['00:10:10.000','다음 대사'])
    assert p.evaluate('seeks')==[606000,611250]
    a.run("q('.sync-options .time-input').closest('.row').querySelector('button').click()")
    a.check(['00:10:11.250','다음 대사'])
    print('PASS: pause/play, duplicate injection, native seek, align without moving, delay, reset')
    p.evaluate('bad=true')
    a.check(['영상 연결 대기',''])
    p.evaluate('bad=false; v.currentTime=3')
    a.check(['00:10:03.000','본편 대사'])
    p.evaluate('web.mediaPlayer={timeline:{info:{playheadPositionMs:606000}}}')
    a.check(['00:10:06.000','두 번째 대사'])
    p.evaluate('web.mediaPlayer=model')
    a.run("""(() => {const s=q('[aria-label="기준 영상"]');s.value='1';s.dispatchEvent(new Event('change'));})()""")
    a.check(['00:00:03.000','일반 영상'])
    a.run("""(() => {const s=q('[aria-label="기준 영상"]');s.value='auto';s.dispatchEvent(new Event('change'));})()""")
    a.check(['00:10:03.000','본편 대사'])
    a.run("q('input[type=checkbox]').click()")
    p.evaluate("v.currentTime=11")
    a.check(['00:10:03.000','본편 대사'])
    a.close()
    print('PASS: reconnect, new player, manual choice and leaving auto sync')
    b=Page(browser,media,kind='react')
    b.check(['00:10:03.000','본편 대사'])
    b.close()
    fallback=Page(browser,media,kind='missing')
    fallback.check(['00:00:03.000','일반 영상'])
    assert '본편 시간 미연결' in fallback.state()[2]
    fallback.p.evaluate('web.mediaPlayer=model')
    fallback.check(['00:10:03.000','본편 대사'])
    fallback.p.evaluate('v.remove(); offset=604000')
    fallback.check(['00:10:07.000','두 번째 대사'])
    fallback.close()
    print('PASS: component variant, missing and delayed Disney player')
    generic=Page(browser,media,host='notdisneyplus.com')
    generic.check(['00:00:03.000','일반 영상'])
    generic.run("q('.align-cue[data-cue-id=\"0\"]').click()")
    generic.check(['00:00:02.000','일반 영상'])
    generic.load('<SAMI><BODY><SYNC Start=2000><P Class=KRCC>에스엠아이<SYNC Start=5000><P Class=KRCC>&nbsp;</BODY></SAMI>','test.smi')
    generic.check(['00:00:03.000','에스엠아이'])
    generic.p.evaluate("v.currentTime=5.2")
    generic.check(['00:00:05.200',''])
    assert generic.p.evaluate('seeks')==[]
    generic.close()
    print('PASS: non-Disney domain exclusion, media clock, SMI, delay reset, teardown')

if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as d, sync_playwright() as pw:
        dest=Path(d)/'sample.webm'
        subprocess.run(['ffmpeg','-loglevel','error','-f','lavfi','-i','color=c=gray:size=384x216:rate=15','-t','20','-vcodec','libvpx','-b:v','90k','-an',str(dest)],check=True)
        args={'executable_path':str(Path(sys.argv[1]).absolute())} if len(sys.argv)>1 else {}
        browser=pw.chromium.launch(headless=True,**args)
        print('Chromium',browser.version)
        smoke(browser,base64.b64encode(dest.read_bytes()).decode('ascii'))
        browser.close()
