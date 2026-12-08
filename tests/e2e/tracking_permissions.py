import asyncio,json
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True);c=await b.new_context(permissions=['geolocation'],geolocation={'latitude':-26.2384,'longitude':27.9097});page=await c.new_page();await page.goto('http://localhost:8080',wait_until='domcontentloaded');await page.get_by_role('button',name='Start Live Tracking').click();await page.get_by_label('Your display name').fill('Test person');await page.get_by_role('checkbox').check();await page.get_by_role('button',name='Accept & Start Sharing').click();await page.get_by_role('button',name='Open Live Map').wait_for();await page.wait_for_timeout(2500)
  await c.set_offline(True);await c.set_geolocation({'latitude':-26.2375,'longitude':27.911});await page.wait_for_timeout(2500)
  assert await page.evaluate("JSON.parse(localStorage.getItem('zingela-queue:'+JSON.parse(localStorage.getItem('zingela-owner')).id)).length>0")
  await c.set_offline(False);await page.wait_for_timeout(4000)
  assert await page.evaluate("JSON.parse(localStorage.getItem('zingela-queue:'+JSON.parse(localStorage.getItem('zingela-owner')).id)).length===0")
  security=await page.evaluate('''async()=>{const {supabase}=await import('/src/integrations/supabase/client.ts');const s=JSON.parse(localStorage.getItem('zingela-owner'));const bad=await supabase.rpc('stop_tracking_session',{p_session_id:s.id,p_write_token:crypto.randomUUID()});const rows=await supabase.from('location_points').select('id').limit(1);const read=await supabase.rpc('read_tracking_session',{p_session_id:s.id});return {wrongTokenDenied:!!bad.error,tableReadDenied:!!rows.error||rows.data?.length===0,sessionStillActive:read.data.active};}''')
  print('security:',json.dumps(security));assert all(security.values())
  await page.get_by_role('button',name='Open Live Map').click();await page.set_viewport_size({'width':390,'height':844});await page.wait_for_timeout(4000);await page.screenshot(path='/tmp/browser/zingela/mobile-map.png')
  print('mobile map overflow:',await page.evaluate('document.documentElement.scrollWidth>innerWidth'))
  await page.get_by_role('button',name='Details',exact=True).click();await page.get_by_role('button',name="I've Arrived · End Trip",exact=True).click();await page.get_by_role('button',name='Telemetry',exact=True).click();await page.get_by_role('button',name='Start Live Tracking').wait_for();print('ready for a new journey:',True)
  await b.close()
asyncio.run(main())
