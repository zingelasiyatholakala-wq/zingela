import asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path('/tmp/browser/live-trip')
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  context=await browser.new_context(permissions=['geolocation','clipboard-read','clipboard-write'],geolocation={'latitude':-26.2384,'longitude':27.9097,'accuracy':30})
  page=await context.new_page();errors=[];maps=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:maps.append(r.url) if 'openfreemap' in r.url else None)
  await page.goto('http://localhost:8080',wait_until='domcontentloaded')
  assert await page.get_by_role('button',name='Telemetry',exact=True).get_attribute('aria-pressed')=='true'
  assert not maps
  await page.get_by_role('button',name='Start Live Tracking',exact=True).click()
  await page.get_by_label('Your display name').fill('Live trip test')
  await page.get_by_role('checkbox').check()
  await page.get_by_role('button',name='Accept & Start Sharing',exact=True).click()
  await page.get_by_role('button',name='Accept & Start Sharing',exact=True).wait_for(state='hidden',timeout=30000)
  await page.get_by_text('LAT',exact=False).first.wait_for()
  await page.wait_for_timeout(1500)
  status=await page.locator('.connection').inner_text()
  assert 'LIVE · Expires in 07:59:' in status,status
  before=status
  await page.wait_for_timeout(1100)
  assert await page.locator('.connection').inner_text()!=before
  assert not maps
  await page.get_by_role('button',name='Copy Link',exact=True).click()
  await page.get_by_text('Copied!',exact=True).wait_for()
  link=await page.evaluate('navigator.clipboard.readText()')
  assert 'mode=view' in link and 'write_token' not in link
  await page.evaluate("window.open=(url)=>{window.__outgoing=url;return null}")
  await page.get_by_role('button',name='Share on WhatsApp',exact=True).click()
  outgoing=await page.evaluate('window.__outgoing')
  from urllib.parse import urlparse,parse_qs
  text=parse_qs(urlparse(outgoing).query)['text'][0]
  assert text==f"Sawubona — I'm sharing my live trip with you on Zingela. Track me here: {link} (Private link · auto-expires in 8 hours)."
  viewercontext=await browser.new_context()
  viewer=await viewercontext.new_page();await viewer.goto(link,wait_until='domcontentloaded')
  await viewer.get_by_text('-26.238400',exact=True).wait_for(timeout=20000)
  assert await viewer.get_by_role('button',name="I've Arrived · End Trip",exact=True).count()==0
  await page.screenshot(path=str(ROOT/'telemetry.png'))
  await page.get_by_role('button',name='Live Map',exact=True).click()
  await page.locator('.live-position-pin').wait_for(timeout=30000)
  await page.wait_for_timeout(5000)
  assert maps
  assert await page.locator('.maplibregl-canvas').count()==1
  await page.screenshot(path=str(ROOT/'map-desktop.png'))
  await context.set_geolocation({'latitude':-26.2378,'longitude':27.9115,'accuracy':30})
  await viewer.get_by_text('-26.237800',exact=True).wait_for(timeout=20000)
  await page.set_viewport_size({'width':605,'height':517})
  await page.wait_for_timeout(1500)
  await page.screenshot(path=str(ROOT/'map-compact.png'))
  assert not await page.evaluate('document.documentElement.scrollWidth>innerWidth')
  await page.mouse.move(310,250);await page.mouse.down();await page.mouse.move(430,290,steps=10);await page.mouse.up()
  await page.get_by_role('button',name='Recenter',exact=True).wait_for()
  await page.screenshot(path=str(ROOT/'panned.png'))
  await page.get_by_role('button',name='Recenter',exact=True).click()
  await page.get_by_role('button',name='Recenter',exact=True).wait_for(state='hidden')
  await page.set_viewport_size({'width':390,'height':844});await page.wait_for_timeout(1000)
  await page.screenshot(path=str(ROOT/'map-phone.png'))
  assert not await page.evaluate('document.documentElement.scrollWidth>innerWidth')
  await page.get_by_role('button',name='Telemetry',exact=True).click()
  assert await page.locator('.maplibregl-canvas').count()==0
  async def failed_stop(route):
   await route.fulfill(status=503,content_type='application/json',body='{"message":"Test connection interruption"}')
  await page.route('**/rest/v1/rpc/stop_tracking_session',failed_stop)
  await page.get_by_role('button',name="I've Arrived · End Trip",exact=True).click()
  await page.get_by_text('Phone tracking stopped.',exact=False).wait_for()
  assert await page.get_by_role('button',name='Send Safe Arrival on WhatsApp',exact=True).count()==0
  await page.unroute('**/rest/v1/rpc/stop_tracking_session',failed_stop)
  await page.get_by_role('button',name="I've Arrived · End Trip",exact=True).click()
  await page.get_by_role('button',name='Send Safe Arrival on WhatsApp',exact=True).wait_for()
  assert await page.evaluate("localStorage.getItem('zingela-owner')===null")
  await viewer.get_by_text('This sharing session has ended or expired.',exact=True).wait_for(timeout=20000)
  await page.get_by_role('button',name='Send Safe Arrival on WhatsApp',exact=True).click()
  arrival=await page.evaluate('window.__outgoing')
  assert parse_qs(urlparse(arrival).query)['text'][0]=='Made it safely! My Zingela live tracking link has been closed.'
  await page.screenshot(path=str(ROOT/'arrival-phone.png'))
  print(json.dumps({'countdown':status,'map_requests':len(maps),'viewer_movement':True,'revoked':True,'safe_arrival_only_after_confirmed_stop':True,'errors':errors}))
  assert not errors
  await browser.close()
asyncio.run(main())
