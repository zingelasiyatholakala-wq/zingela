import asyncio
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True);c=await b.new_context(viewport={'width':320,'height':740});page=await c.new_page()
  await page.route('https://tiles.openfreemap.org/styles/positron',lambda r:r.abort())
  await page.goto('http://localhost:8080',wait_until='domcontentloaded')
  await page.get_by_role('button',name='Live Map',exact=True).click()
  await page.get_by_text('Map unavailable. Your live telemetry is still available.',exact=True).wait_for(timeout=30000)
  assert await page.get_by_role('button',name='Telemetry',exact=True).get_attribute('aria-pressed')=='true'
  assert await page.locator('.maplibregl-canvas').count()==0
  assert not await page.evaluate('document.documentElement.scrollWidth>innerWidth')
  await page.screenshot(path='/tmp/browser/live-trip/fallback-phone.png')
  print('PASS: unavailable map returns to Telemetry; 320px phone has no overflow')
  await b.close()
asyncio.run(main())
