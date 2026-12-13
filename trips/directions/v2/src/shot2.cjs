const { chromium } = require('playwright');
(async () => {
  const scale = +process.env.SCALE || 1;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: scale });
  for (const n of process.argv.slice(2)) {
    await p.goto(`file:///workspace/playground/trips/directions/v2/0${n}.html`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: `${process.env.OUT || '/tmp/claude-0/s/370418149795/scratchpad'}/v${n}.${scale > 1 ? 'jpg' : 'png'}`, ...(scale > 1 ? { type: 'jpeg', quality: 90 } : {}) });
  }
  await b.close();
})();
