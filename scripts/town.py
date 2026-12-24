# Takes the still picture of the town (assets/town) from the scene itself, for visitors without movement.
# With `npm run dev` or `npm start` running: python scripts/town.py http://127.0.0.1:4173   (needs playwright, Chrome and Pillow)
import io, sys; from PIL import Image; from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--enable-gpu']); g=b.new_page(viewport={'width':2400,'height':1200}); g.goto(sys.argv[1] + '/'); g.wait_for_timeout(1000)
    g.add_style_tag(content='.town-room{left:4vw!important;right:4vw!important;top:-3svh!important;bottom:3svh!important}.town h2,.town .tally,.town .ruler,header{visibility:hidden!important}')
    t=g.evaluate("(dispatchEvent(new Event('resize')),document.querySelector('.town').getBoundingClientRect().top+scrollY)"); g.set_viewport_size({'width':2400,'height':1201}); g.wait_for_timeout(300); g.set_viewport_size({'width':2400,'height':1200}); g.wait_for_timeout(600)
    t=g.evaluate("document.querySelector('.town').getBoundingClientRect().top+scrollY"); g.evaluate(f"scrollTo({{top:{t+2.25*1200},behavior:'instant'}})"); g.wait_for_timeout(5500)
    i=Image.open(io.BytesIO(g.screenshot())).convert('RGB'); i.save('assets/town/night.webp',quality=80,method=6); i.resize((1200,600),Image.LANCZOS).save('assets/town/night-s.webp',quality=80,method=6); print(i.getpixel((5,5)),i.getpixel((2395,1190))); b.close()
