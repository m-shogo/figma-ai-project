// Actual disposable WP frontend. Run independently of the navigation/TOP runner.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const [rawUrl, mode = 'combined'] = process.argv.slice(2);
assert.ok(rawUrl && ['paragraph', 'list', 'combined'].includes(mode), 'URL and paragraph/list/combined mode required');
const url = new URL(rawUrl);
assert.equal(url.hostname, '127.0.0.1', 'disposable runtime only');
assert.equal(url.protocol, 'http:');
assert.match(url.searchParams.get('page_id') || '', /^[1-9]\d*$/);
assert.ok(process.env.CSS_QA_MODULE_ROOT, 'Set CSS_QA_MODULE_ROOT');
const require = createRequire(resolve(process.env.CSS_QA_MODULE_ROOT, 'package.json'));
const { chromium, firefox, webkit } = require('playwright');
const output = 'form-qa-results';
mkdirSync(output, { recursive: true });
const near = (actual, expected) => Math.abs(actual - expected) < 0.12;
const failures = [];
let cases = 0;
for (const [engineName, engine] of Object.entries({ chromium, firefox, webkit })) {
  const browser = await engine.launch();
  try {
    for (const width of [320, 375, 768, 1380]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      try {
        const pageErrors = [];
        page.on('pageerror', error => pageErrors.push(String(error)));
        await page.route('**/*', route => new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort());
        assert.equal((await page.goto(url.href, { waitUntil: 'load' })).status(), 200);
        await page.evaluate(() => document.fonts.ready);
        assert.match(await page.title(), /JWSNJ Native Text List Support QA/);
        const root = page.locator('.block-editor_wrap');
        assert.equal(await root.count(), 1);
        const initialRootSize = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
        for (const scale of [1, 1.5, 2]) {
          cases++;
          try {
            await page.evaluate(size => { document.documentElement.style.fontSize = size + 'px'; }, initialRootSize * scale);
            const data = await root.evaluate(el => {
              const find = name => {
                const node = el.querySelector('#qa-native-support-' + name);
                if (!node) throw new Error('missing native fixture: ' + name);
                return node;
              };
              const read = node => {
                const s = getComputedStyle(node);
                return { color: s.color, font: parseFloat(s.fontSize), line: parseFloat(s.lineHeight),
                  tracking: parseFloat(s.letterSpacing), margin: parseFloat(s.marginTop), wrap: s.overflowWrap,
                  fits: node.scrollWidth <= node.clientWidth + 1, background: s.backgroundColor };
              };
              const list = find('list');
              const first = list.firstElementChild;
              const nested = first.querySelector('ul > li');
              const after = find('after');
              return {
                rootSize: parseFloat(getComputedStyle(document.documentElement).fontSize),
                plain: read(find('plain')), color: read(find('color')), background: read(find('background')), after: read(after),
                list: read(first), next: read(list.lastElementChild), nested: read(nested),
                marker: getComputedStyle(first, '::marker').color,
                start: list.getAttribute('start'),
                localGap: after.getBoundingClientRect().top - list.getBoundingClientRect().bottom,
              };
            });
            if (scale === 1 && [375, 1380].includes(width)) {
              await root.screenshot({ path: `${output}/native-support-${mode}-${engineName}-${width}.png` });
            }
            assert.ok(near(data.rootSize, initialRootSize * scale));
            if (mode !== 'list') {
              for (const [name, ratio, color] of [['plain', 1, 'rgb(51, 51, 51)'], ['color', 1.25, 'rgb(24, 90, 145)'], ['background', 0.75, 'rgb(255, 255, 255)'], ['after', 1, 'rgb(51, 51, 51)']]) {
                const p = data[name];
                assert.equal(p.color, color, name);
                assert.ok(near(p.font, data.rootSize * ratio) && near(p.line, p.font * 1.6) && near(p.tracking, p.font * 0.05), JSON.stringify({name, p}));
                assert.ok(p.fits && p.wrap === 'anywhere', JSON.stringify({name, p}));
              }
              assert.equal(data.background.background, 'rgb(36, 54, 74)');
              assert.ok(near(data.localGap, data.rootSize), JSON.stringify(data));
            }
            if (mode !== 'paragraph') {
              assert.equal(data.start, '10');
              assert.equal(data.list.color, 'rgb(24, 90, 145)');
              assert.equal(data.next.color, 'rgb(24, 90, 145)');
              assert.equal(data.nested.color, 'rgb(128, 60, 113)');
              assert.equal(data.marker, data.list.color);
              assert.equal(data.after.color, 'rgb(51, 51, 51)');
              assert.ok([data.list, data.next, data.nested].every(item => item.fits), JSON.stringify(data));
            }
            assert.deepEqual(pageErrors, []);
            console.log(JSON.stringify({ nativeTextListSupport: 'PASS', mode, engineName, width, scale, data }));
          } catch (error) {
            const failure = { mode, engineName, width, scale, message: String(error) };
            failures.push(failure);
            console.error(JSON.stringify({ nativeTextListSupport: 'FAIL', ...failure }));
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
assert.equal(cases, 36, 'All engine/width/scale cases must execute');
assert.deepEqual(failures, [], 'Actual native support regression');
