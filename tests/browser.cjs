// Run with Playwright available on NODE_PATH. No dependency is shipped to the site.
const {chromium, webkit} = require('playwright')
const assert = require('node:assert/strict')
const url = process.argv[2] || 'http://127.0.0.1:8000/'
const sizes = [[320,568],[390,844],[430,932],[568,320],[844,390],[768,1024],[1024,768],[1440,900]]
async function check(browser,width,height) {
  const mobile = width < 1000
  const p = await browser.newPage({viewport:{width,height}, hasTouch:mobile, isMobile:mobile,
    reducedMotion:width === 320 ? 'reduce' : 'no-preference'})
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  p.setDefaultTimeout(5000)
  const find = s => p.locator(s)
  const press = s => mobile ? find(s).tap() : find(s).click()
  const checkLayout = async () => {
    const problems = await p.evaluate(() => {
      const bad = []
      if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('horizontal overflow')
      for (const el of document.querySelectorAll('button')) {
        const {x,y,width,height} = el.getBoundingClientRect()
        if (!width || getComputedStyle(el).visibility === 'hidden') continue
        if (x < -1 || x + width > innerWidth + 1) bad.push(el.textContent + ' clipped')
        const mid = y + height/2
        if (mid >= 0 && mid < innerHeight && !el.contains(document.elementFromPoint(x+width/2, mid))) bad.push(el.textContent + ' blocked')
      }
      return bad
    })
    assert.deepEqual(problems,[])
  }
  await p.goto(url,{waitUntil:'domcontentloaded'})
  await find('#enter').waitFor()
  await p.evaluate(()=>document.fonts.ready)
  assert.ok(await find('header').isHidden())
  if (width === 320) assert.equal(await find('circle').first().evaluate(e=>getComputedStyle(e).transitionDuration),'0s')
  if (mobile) await p.touchscreen.tap(14,32)
  else await p.mouse.click(14,32)
  await find('#compare').waitFor()
  await checkLayout()
  const blocked = await p.evaluate(()=> {
    const dots = [...document.querySelectorAll('circle')]
    return dots.filter(el=>{
      const r=el.getBoundingClientRect()
      const target = document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
      return !target?.closest('#plot')
    }).length
  })
  assert.equal(blocked,0,'dot centers covered by controls')
  const dot = await find('circle').nth(100).boundingBox()
  const xy = [dot.x+dot.width/2,dot.y+dot.height/2]
  if (mobile) await p.touchscreen.tap(...xy)
  else await p.mouse.click(...xy)
  assert.equal(await find('circle.chosen').count(),1)
  await press('#center')
  assert.equal(await find('#records tbody tr').count(),6)
  if (width<=760) assert.ok(await find('.scroll').evaluate(el=>el.scrollWidth <= el.clientWidth+1))
  await press('#records form button')
  await press('#reset')
  for (const month of ['January','April','July','October','December']) {
    const s = '#months [aria-label="'+month+'"]'
    await press(s)
    assert.equal(await find(s).getAttribute('aria-pressed'),'true')
    await press(s)
  }
  for(let i=1;i<=6;i++) await press('#legend button:nth-child('+i+')')
  assert.equal(await find('#legend [aria-pressed=true]').count(),6)
  await press('h1 button')
  await press('[data-dialog=about]')
  await press('#about form button')
  await press('#guide form button')
  await press('#compare')
  assert.ok(await find('#modes').evaluate(el=>el.getBoundingClientRect().top < innerHeight))
  await press('[data-mode=peaks]')
  await press('[data-mode=positivity]')
  await press('[data-mode=shared]')
  await press('#locate')
  await checkLayout()
  assert.match(await find('#center').innerText(),/4 peaks/)
  await press('#next')
  assert.doesNotMatch(await find('#center').innerText(),/January 2017/)
  await press('#covid')
  await press('#pandemicRange')
  assert.equal(await find('#years [aria-pressed=true]').count(),5)
  await press('[data-year="2022"]')
  assert.equal(await find('#years [aria-pressed=true]').count(),1)
  await press('#allYears')
  if(mobile && browser.browserType() === chromium) {
    const client = await p.context().newCDPSession(p)
    const send = async (type, year) => {
      const box = year && await find('[data-year="'+year+'"]').boundingBox()
      const touchPoints = box ? [{x:box.x+box.width/2,y:box.y+box.height/2}] : []
      await client.send('Input.dispatchTouchEvent',{type,touchPoints})
    }
    await send('touchStart',2019)
    await send('touchMove',2023)
    await send('touchEnd')
    assert.equal(await find('#years [aria-pressed=true]').count(),5)
    await press('#allYears')
  }
  await press('#recordsLink')
  assert.equal(await find('#records tbody tr').count(),1290)
  await press('#records form button')
  if(!mobile) {
    await find('[data-year="2014"]').focus()
    await p.keyboard.press('Enter')
    await p.keyboard.press('Shift+ArrowRight')
    assert.equal(await find('#years [aria-pressed=true]').count(),2)
    await find('[data-year="2016"]').dragTo(find('[data-year="2021"]'))
    assert.equal(await find('#years [aria-pressed=true]').count(),6)
    await p.keyboard.press('Escape')
    assert.ok(await find('#comparison').isHidden())
  }
  await press('#exit')
  await find('#enter').waitFor()
  await p.keyboard.press('Tab')
  await find('#enter').focus()
  await p.keyboard.press('Enter')
  assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('aria-label')),'January')
  await p.keyboard.press('Escape')
  await find('#enter').waitFor()
  assert.deepEqual(errors,[])
  await p.close()
}
;(async()=>{
  for (const engine of [chromium,webkit]) {
    const browser = await engine.launch(engine===chromium ? {channel:'chrome'} : {})
    try {
      for (const [width,height] of sizes) {
        try {
          await check(browser,width,height)
          console.log(engine.name(),width,height,'OK')
        } catch(e) {
          console.error(engine.name(),width,height,e.message,e.stack.split('\n').find(l=>l.includes('at check')))
          process.exitCode = 1
        }
      }
    } finally {await browser.close()}
  }
})()
