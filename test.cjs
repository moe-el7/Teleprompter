// Run: node test.cjs  (needs Playwright; uses a simulated camera)
const assert = require('assert'), http = require('http'), fs = require('fs');
const { chromium } = require('playwright');
(async () => {
  const srv = http.createServer((q, r) => r.setHeader('content-type', 'text/html').end(fs.readFileSync(__dirname + '/index.html'))).listen(0);
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const shot = n => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${n}.png` });
    const url = `http://localhost:${srv.address().port}`;
    const y = () => page.evaluate(() => pos);
    await page.goto(url);
    await page.click('#open');
    assert.match(await page.textContent('#msg'), /script first/);
    await page.fill('#script', 'مرحبا بكم في قناتي، اليوم نتكلم عن أداة جديدة AI tool رائعة.\n' + 'Hello and welcome back to the channel. '.repeat(20));
    await page.reload();
    assert.match(await page.inputValue('#script'), /Hello/, 'script is remembered');
    await shot('edit');

    await page.click('#open');
    await page.waitForSelector('#camera:not([hidden])');
    await page.click('#record');
    await page.click('#record');
    await page.waitForTimeout(3500);
    assert.equal(await page.evaluate(() => recorder), undefined, 'countdown can be cancelled');

    await page.click('#record');
    await page.waitForFunction(() => recorder?.state === 'recording');
    await page.waitForTimeout(2500);
    const a = await y();
    assert(a > 20, 'scrolls while recording');
    await shot('record');
    await page.click('#adjust');
    await page.locator('#speed').fill('200');
    assert.equal(await page.textContent('#speedOut'), '200 wpm');
    await shot('adjust');
    await page.click('#scroll');
    assert.equal(await page.evaluate(() => scrolling), false, 'pause button pauses');
    await page.click('#scroll');
    await page.mouse.click(200, 150);
    const b = await y();
    await page.waitForTimeout(400);
    assert.equal(await y(), b, 'tap pauses');
    await page.mouse.move(200, 250); await page.mouse.down(); await page.mouse.move(200, 150, { steps: 4 }); await page.mouse.up();
    assert(Math.abs(await y() - b - 100) < 2, 'drag moves the text');
    await page.evaluate(() => { moveTo(1e6); setScrolling(true); });
    await page.waitForFunction(() => !scrolling);
    assert.equal(await page.evaluate(() => recorder.state), 'recording', 'end of script keeps recording');

    await page.click('#record');
    await page.waitForSelector('#review:not([hidden])');
    assert(await page.evaluate(() => file.size) > 10000, 'video has data');
    await page.waitForFunction(() => playback.videoWidth > 0 && playback.readyState >= 2 && !playback.seeking);
    await shot('review');
    page.once('dialog', d => d.dismiss());
    await page.click('#retake');
    assert(await page.isVisible('#review'), 'unsaved video is not deleted without consent');
    const dl = page.waitForEvent('download');
    await page.click('#save');
    await dl;
    await page.click('#retake');
    await page.waitForSelector('#camera:not([hidden])');
    assert.deepEqual(errors, []);
    console.log('all checks passed');
  } finally { await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
