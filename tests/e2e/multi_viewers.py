import asyncio
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True)
  owner=await b.new_context(permissions=['geolocation','clipboard-read','clipboard-write'],geolocation={'latitude':-26.2384,'longitude':27.9097})
  r=await owner.new_page(); await r.goto('http://localhost:8080',wait_until='domcontentloaded')
  await r.get_by_role('button',name='Start Live Tracking').click();await r.get_by_label('Your display name').fill('Shared target');await r.get_by_role('checkbox').check();await r.get_by_role('button',name='Accept & Start Sharing').click()
  await r.get_by_role('button',name='Accept & Start Sharing').wait_for(state='hidden',timeout=30000)
  await r.get_by_role('button',name='Copy Link',exact=True).click();link=await r.evaluate('navigator.clipboard.readText()')
  viewers=[];errors=[]
  for i in range(10):
   c=await b.new_context();v=await c.new_page();v.on('pageerror',lambda e:errors.append(str(e)));await v.goto(link,wait_until='domcontentloaded');viewers.append(v)
  for v in viewers:
   assert await v.locator('.telemetry-drawer').count()==0
   await v.get_by_role('button',name='Live Map',exact=True).click()
   await v.get_by_role('button',name='Details',exact=True).click()
   await v.get_by_text('Shared target',exact=True).wait_for(timeout=30000)
   await v.get_by_text('-26.238400, 27.909700',exact=False).wait_for(timeout=20000)
   assert await v.get_by_role('button',name="I've Arrived · End Trip",exact=True).count()==0
  await owner.set_geolocation({'latitude':-26.2378,'longitude':27.9115})
  for v in viewers: await v.get_by_text('-26.237800, 27.911500',exact=False).wait_for(timeout=20000)
  print('PASS: ten independent viewers read the same GPS movement, none can stop target')
  await viewers[0].get_by_role('button',name='Telemetry',exact=True).click();await viewers[0].get_by_role('button',name='Track a consenting person').click();await viewers[0].get_by_label('Person’s name').fill('Shared target');await viewers[0].get_by_label('Phone number or email').fill('+27821234567');await viewers[0].get_by_role('tab',name='Saved people').click();await viewers[0].get_by_label('Person’s Magic Viewing Link').fill(link);await viewers[0].get_by_label('IMEI · optional reference only').fill('123456789012345');await viewers[0].get_by_role('button',name='Save person').click();await viewers[0].get_by_role('button',name='View Shared target',exact=True).wait_for();await viewers[0].screenshot(path='/tmp/browser/multi/registry.png');await viewers[0].get_by_role('button',name='View Shared target',exact=True).click();await viewers[0].get_by_role('button',name='Live Map',exact=True).click();await viewers[0].get_by_role('button',name='Details',exact=True).click();await viewers[0].get_by_text('-26.237800, 27.911500',exact=False).wait_for(timeout=20000)
  print('PASS: registered phone reopens consented live target')
  await r.get_by_role('button',name='Open Live Map').click();await r.get_by_role('button',name='Details',exact=True).click();await r.get_by_role('button',name="I've Arrived · End Trip",exact=True).click()
  for v in viewers: await v.get_by_text('This sharing session has ended or expired.').wait_for(timeout=20000)
  print('PASS: stopping revokes every viewer; browser errors:',errors)
  await viewers[1].set_viewport_size({'width':390,'height':844});await viewers[1].screenshot(path='/tmp/browser/multi/mobile.png')
  assert not errors
  await b.close()
asyncio.run(main())
