import asyncio
from pathlib import Path
from playwright.async_api import async_playwright,expect
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True);c=await b.new_context(viewport={'width':320,'height':740});page=await c.new_page()
  try:
   await page.route('https://tile.openstreetmap.org/**',lambda r:r.abort())
   await page.goto('http://localhost:8080',wait_until='domcontentloaded')
   await page.get_by_role('button',name='Live Map',exact=True).click()
   await expect(page.get_by_text('Map unavailable. Your live telemetry is still available.',exact=True)).to_be_visible()
   await expect(page.get_by_role('button',name='Telemetry',exact=True)).to_have_attribute('aria-pressed','true')
   await expect(page.get_by_role('region',name='Live GPS map',exact=True)).to_have_count(0)
   assert not await page.evaluate('document.documentElement.scrollWidth>innerWidth')
   print('PASS: unavailable tiles return to Telemetry without phone overflow')
  except Exception: print(await page.locator('body').aria_snapshot());raise
  finally: await b.close()
asyncio.run(main())
