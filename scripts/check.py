# Opens every page in a headless browser: reports console errors, page height, and saves a screenshot.
import sys, json
from playwright.sync_api import sync_playwright
base=sys.argv[1]; width=int(sys.argv[2]) if len(sys.argv)>2 else 1440; out=sys.argv[3] if len(sys.argv)>3 else '/tmp/sh'
routes=[r['route'] for r in json.load(open('/home/claude/site/generated/manifest.json'))]
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':width,'height':900}, device_scale_factor=1, is_mobile=width<700, has_touch=width<700)
    for r in routes:
        pg=ctx.new_page(); errs=[]
        pg.on('console', lambda m, e=errs: m.type=='error' and e.append(m.text[:220]))
        pg.on('pageerror', lambda x, e=errs: e.append('PAGEERR '+str(x)[:220]))
        pg.goto(base+r, wait_until='networkidle'); pg.wait_for_timeout(600)
        pg.add_style_tag(content='.reveal{animation:none!important}')
        h=pg.evaluate('document.documentElement.scrollHeight'); sw=pg.evaluate('document.documentElement.scrollWidth')
        name=(r.strip('/') or 'home').replace('/','__')
        pg.screenshot(path=f'{out}/{name}.png', full_page=True)
        print(f'{r:45s} h={h} overflowX={sw>width} errs={errs[:3]}')
        pg.close()
    b.close()
