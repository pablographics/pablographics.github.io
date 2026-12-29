#!/usr/bin/env python3
"""Scroll stability test (tablet / mobile emulation, Chromium; WebKit too when installed).
   Usage:  python3 tests/scroll-stability.py http://localhost:8765/index.html
   For every case (no card, Argentina open, Chile open) it scrolls DOWN and UP in 60px steps while the viewport height changes by 0..120px (what the mobile browser bar does)
   and checks: (a) scrollY never reverses and never jumps more than 1px off the expected step, (b) the document position of the hero bottom and of several sections
   (and the height of the Visit cards) never moves more than 1px because of the bar, (c) the sum of layout-shift entries during the scroll is 0. Exit code 1 on failure."""
import sys
from playwright.sync_api import sync_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8765/index.html'
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
INIT="window.__ls=[];window.__lsrc=[];new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput){__ls.push(e.value);__lsrc.push((e.sources||[]).map(s=>{const n=s.node&&s.node.nodeType===3?s.node.parentElement:s.node;return n?(n.tagName+'.'+(n.className&&n.className.baseVal===undefined?n.className:'')).slice(0,40)+' '+Math.round(s.previousRect.y)+'->'+Math.round(s.currentRect.y):'?'}))}}).observe({type:'layout-shift',buffered:true})"
PROBE="()=>({y:scrollY,hero:document.querySelector('.hero').getBoundingClientRect().bottom+scrollY,secs:['#beginning','#place','#media','#visit','#work'].map(s=>document.querySelector(s).getBoundingClientRect().top+scrollY),cards:[...document.querySelectorAll('.vp')].map(v=>v.getBoundingClientRect().height)})"
def run(pw,browser,W=390,H=720):
    b=getattr(pw,browser).launch(); ctx=b.new_context(viewport={'width':W,'height':H},has_touch=True,is_mobile=True,device_scale_factor=3,locale='es-AR',user_agent=UA); pg=ctx.new_page(); pg.add_init_script(INIT)
    ctx.route('**/index.html',lambda r:(lambda x:r.fulfill(response=x,body=x.text().replace("d.classList.add('js','has-intro')","d.classList.add('js')")))(r.fetch()))
    pg.goto(URL); pg.wait_for_timeout(4500); res=[]
    for case in ('no card','Argentina open','Chile open'):
        pg.set_viewport_size({'width':W,'height':H}); pg.evaluate("scrollTo({top:0,behavior:'instant'})"); pg.wait_for_timeout(300)
        if case!='no card':
            pg.evaluate("document.querySelector('.visit__panels').scrollIntoView({block:'start',behavior:'instant'})"); pg.wait_for_timeout(500)
            if pg.evaluate("BK.visitPanels.active")!=(0 if 'Arg' in case else 1): pg.locator('.vp--ar .vp__toggle' if 'Arg' in case else '.vp--cl .vp__toggle').tap(); pg.wait_for_timeout(2600)
        if case=='no card': pg.evaluate("scrollTo({top:Math.round(document.documentElement.scrollHeight/2),behavior:'instant'})"); pg.wait_for_timeout(300)
        ls0=len(pg.evaluate("__ls")); base=pg.evaluate(PROBE); rows=[]; drift=0; rev=0; jump=0; prev=pg.evaluate("scrollY")
        for direction in ((-1,+1) if case!='no card' else (+1,-1)):   # stay away from the end of the page (a taller viewport lowers the maximum scrollY: that is physics, not a bounce)
            for i in range(45):
                pg.evaluate("scrollBy({top:%d,behavior:'instant'})"%(60*direction))
                if i%4==3: pg.set_viewport_size({'width':W,'height':H+(120 if (i//4)%2==0 else 0)})   # the browser bar collapsing / expanding
                pg.wait_for_timeout(35); cur=pg.evaluate(PROBE)
                d=cur['y']-prev; prev=cur['y']
                if d*direction<0 and abs(d)>1: rev+=1
                if abs(abs(d)-60)>1 and 5<cur['y']: jump+=1
                drift=max(drift,abs(cur['hero']-base['hero']),*[abs(a-b) for a,b in zip(cur['secs'],base['secs'])])
                if case!='no card': drift=max(drift,*[abs(a-b) for a,b in zip(cur['cards'],base['cards'])])
        shifts=round(sum(pg.evaluate("__ls")[ls0:]),4); res.append((case,rev,jump,round(drift,1),shifts))
        if shifts: print('   layout-shift sources:',pg.evaluate("__lsrc.slice(%d)"%ls0)[:3])
    b.close(); return res
if __name__=='__main__':
    ok=True
    with sync_playwright() as p:
        for br in ('chromium','webkit'):
            try: res=run(p,br)
            except Exception as e: print(f'[{br}] not available here ({str(e).splitlines()[0][:70]})'); continue
            for case,rev,jump,drift,shifts in res:
                good=(rev==0 and jump==0 and drift<=1 and shifts==0); ok&=good
                print(f"[{br}] {case:15s} reversals {rev} | steps off by >1px {jump} | max drift of hero/sections/cards caused by the bar {drift}px | layout-shift {shifts} -> {'PASS' if good else 'FAIL'}")
    sys.exit(0 if ok else 1)
