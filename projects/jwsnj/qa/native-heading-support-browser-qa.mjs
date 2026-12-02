import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const url = new URL(process.argv[2]);
assert.equal(url.protocol, 'http:');
assert.equal(url.hostname, '127.0.0.1');
assert.match(url.searchParams.get('page_id') || '', /^[1-9]\d*$/);
assert.ok(process.env.CSS_QA_MODULE_ROOT);
const require = createRequire(process.env.CSS_QA_MODULE_ROOT + '/package.json');
const { chromium, firefox, webkit } = require('playwright');
mkdirSync('form-qa-results', { recursive: true });
const variants = ['plain', 'color', 'background', 'small', 'medium', 'large', 'x-large', 'explicit-margin'];
const near = (a, b) => Math.abs(a - b) < 1;
let cases = 0;
const failures = [];
for (const [engineName, engine] of Object.entries({ chromium, firefox, webkit })) {
  const browser = await engine.launch();
  try {
    for (const width of [320, 375, 767, 768, 1380]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      try {
        await page.route('**/*', route => new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort());
        assert.equal((await page.goto(url.href, { waitUntil: 'load' })).status(), 200);
        await page.evaluate(() => document.fonts.ready);
        assert.match(await page.title(), /JWSNJ Native Heading Support QA/);
        const root = page.locator('.block-editor_wrap');
        assert.equal(await root.count(), 1);
        const initialRootSize = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
        for (const scale of ([375, 1380].includes(width) ? [1, 1.5, 2] : [1])) {
          await page.evaluate(size => { document.documentElement.style.fontSize = size + 'px'; }, initialRootSize * scale);
          for (const level of [2, 3, 4]) {
            for (const variant of variants) {
              cases++;
              try {
                const heading = root.locator('#qa-heading-' + level + '-' + variant);
                const data = await heading.evaluate(h => {
                  const p = h.nextElementSibling;
                  if (!p || p.tagName !== 'P') throw new Error('missing adjacent paragraph');
                  const hs = getComputedStyle(h), ps = getComputedStyle(p);
                  return {
                    rootSize: parseFloat(getComputedStyle(document.documentElement).fontSize),
                    wide: matchMedia('(calc(768 * (1 / 16 * 1rem)) <= width)').matches,
                    tag: h.tagName, headingMargin: parseFloat(hs.marginBottom), paragraphMargin: parseFloat(ps.marginTop),
                    gap: p.getBoundingClientRect().top - h.getBoundingClientRect().bottom,
                    headingFits: h.scrollWidth <= h.clientWidth + 1, paragraphFits: p.scrollWidth <= p.clientWidth + 1,
                    classes: [...p.classList], color: ps.color, background: ps.backgroundColor
                  };
                });
                assert.ok(near(data.rootSize, initialRootSize * scale), JSON.stringify(data));
                assert.equal(data.wide, width >= 768, 'CSS media boundary');
                const expected = (level === 2 ? (data.wide ? 40 : 32) : level === 3 ? (data.wide ? 30 : 24) : 20) * scale;
                assert.equal(data.tag, 'H' + level);
                assert.ok(near(data.headingMargin, expected), JSON.stringify(data));
                assert.ok(data.headingFits && data.paragraphFits, JSON.stringify(data));
                if (variant === 'explicit-margin') {
                  assert.ok(near(data.paragraphMargin, 48) && data.gap >= Math.max(48, expected) - 1, JSON.stringify(data));
                } else {
                  assert.ok(near(data.paragraphMargin, 0) && near(data.gap, expected), JSON.stringify(data));
                }
                if (variant === 'color') assert.equal(data.color, 'rgb(24, 90, 145)');
                if (variant === 'background') assert.equal(data.background, 'rgb(229, 242, 245)');
                if (['small', 'medium', 'large', 'x-large'].includes(variant)) assert.ok(data.classes.includes('has-' + variant + '-font-size'));
                console.log(JSON.stringify({ nativeHeadingSupport: 'PASS', engineName, width, scale, level, variant, data }));
              } catch (error) {
                const failure = { engineName, width, scale, level, variant, error: String(error) };
                failures.push(failure);
                console.error(JSON.stringify({ nativeHeadingSupport: 'FAIL', ...failure }));
              }
            }
          }
          if (scale === 1 && [375, 1380].includes(width)) {
            await root.screenshot({ path: 'form-qa-results/native-heading-support-' + engineName + '-' + width + '.png' });
          }
        }
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
assert.equal(cases, 648, 'All baseline, boundary and text enlargement cases must execute');
assert.deepEqual(failures, [], 'Native heading/paragraph spacing');
