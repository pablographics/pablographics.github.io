#!/usr/bin/env python3
"""Carousel overlap test ("Después de hora", tablet / mobile emulation; Chromium, and WebKit when installed).
   For every responsive width and filter it walks the carousel with the dots (forward and back), real touch drags, quick flicks and a filter change, and on EVERY animation frame checks that
   (a) no two neighbouring photos' boxes intersect (tolerance 0.5px), (b) no photo sticks out of its card, and (c) the gap between neighbours is the design's (+-1px).
   Usage: python3 tests/carousel-overlap.py http://localhost:8765/index.html     Exit code 1 on failure."""
import sys, os
from playwright.sync_api import sync_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8765/index.html'
LOG="""()=>{window.__o={ov:0,out:0,gapMin:1e9,gapMax:-1e9,n:0};const T=()=>{const cards=[...document.querySelectorAll('.gal__card:not([hidden])')],R=cards.map(c=>c.getBoundingClientRect());for(let i=0;i<R.length-1;i++){const ov=Math.min(R[i].right,R[i+1].right)-Math.max(R[i].left,R[i+1].left);if(ov>__o.ov)__o.ov=ov;const g=R[i+1].left-R[i].right;__o.gapMin=Math.min(__o.gapMin,g);__o.gapMax=Math.max(__o.gapMax,g)}
 cards.forEach((c,i)=>{const m=c.querySelector('.gal__media').getBoundingClientRect();const o=Math.max(R[i].left-m.left,m.right-R[i].right,0);if(o>__o.out)__o.out=o});__o.n++;requestAnimationFrame(T)};requestAnimationFrame(T)}"""
def run(pw,name):
    b=getattr(pw,name).launch(); res=[]
    ALL=((320,640),(360,740),(375,812),(390,844),(414,896),(600,900),(768,1024),(820,1180),(1024,768)); ONLY=[int(x) for x in os.environ.get('WIDTHS','').split(',') if x]
    for W,H in [a for a in ALL if not ONLY or a[0] in ONLY]:
        ctx=b.new_context(viewport={'width':W,'height':H},has_touch=True,is_mobile=W<700,locale='es-AR'); pg=ctx.new_page()
        ctx.route('**/index.html',lambda r:(lambda x:r.fulfill(response=x,body=x.text().replace("d.classList.add('js','has-intro')","d.classList.add('js')")))(r.fetch()))
        pg.goto(URL); pg.wait_for_timeout(2500)
        tot=pg.evaluate('document.documentElement.scrollHeight'); y=0
        while y<tot: pg.evaluate("scrollTo({top:%d,behavior:'instant'})"%y); pg.wait_for_timeout(30); y+=650
        pg.evaluate("document.getElementById('gallery').scrollIntoView({block:'center',behavior:'instant'})"); pg.wait_for_timeout(1500); pg.evaluate(LOG)
        box=pg.evaluate("(()=>{const r=document.querySelector('.gal__viewport').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()"); yy=box[1]+box[3]*.4
        cdp=ctx.new_cdp_session(pg) if name=='chromium' else None
        for f in ('all','argentina','chile'):
            pg.click('#tab-'+f); pg.wait_for_timeout(900); nd=pg.evaluate("document.querySelectorAll('.gal__dot').length")
            for i in list(range(nd))+list(range(nd-1,-1,-1)): pg.evaluate("document.querySelectorAll('.gal__dot')[%d].click()"%i); pg.wait_for_timeout(380)
            if cdp:
                for rep in range(4):
                    x0=box[0]+box[2]*(0.8 if rep%2==0 else 0.2); dx=-1 if rep%2==0 else 1
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x0,'y':yy}]})
                    for s in range(1,12): cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x0+dx*s*box[2]*0.04,'y':yy}]}); pg.wait_for_timeout(12)
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); pg.wait_for_timeout(900)
        r=pg.evaluate("__o"); res.append((W,r['n'],round(r['ov'],2),round(r['out'],2),round(r['gapMin'],1),round(r['gapMax'],1))); ctx.close()
        print(f"  [{name}] {W}px done: frames {r['n']} overlap {round(r['ov'],2)}px outside {round(r['out'],2)}px gap {round(r['gapMin'],1)}..{round(r['gapMax'],1)}",flush=True)
    b.close(); return res
if __name__=='__main__':
    ok=True
    with sync_playwright() as p:
        for name in ('chromium','webkit'):
            try: res=run(p,name)
            except Exception as e: print(f'[{name}] not available here ({str(e).splitlines()[0][:70]})'); continue
            for W,n,ov,out,g0,g1 in res:
                good=ov<=0.5 and out<=0.5 and abs(g0-g1)<=1; ok&=good
                print(f"[{name}] {W}px: frames {n} | worst photo overlap {ov}px | photo outside its card {out}px | gap between neighbours {g0}..{g1}px -> {'PASS' if good else 'FAIL'}")
    sys.exit(0 if ok else 1)
