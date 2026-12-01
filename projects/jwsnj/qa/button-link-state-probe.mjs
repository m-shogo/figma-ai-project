// P06: actual checked-in Theme CSS, native button markup. Not actual WP acceptance.
import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(process.env.CSS_QA_MODULE_ROOT + '/package.json');
const { chromium, firefox, webkit } = require('playwright');
const root = resolve('projects/jwsnj/theme');
const out = resolve('css-qa-results');
mkdirSync(out, { recursive: true });
const groups = [false, true].flatMap(small => [false, true].map(outline => {
  const name = (small ? 'small' : 'large') + '-' + (outline ? 'outline' : 'fill');
  return '<div class="wp-block-buttons' + (small ? ' small' : '') + '">' +
    [false, true].map(linked => '<div class="wp-block-button' +
      (outline ? ' is-style-outline' : '') + '"><a id="' + name + '-' + linked +
      '" class="wp-block-button__link wp-element-button"' + (linked ? ' href="#end"' : '') +
      '>長いボタンのテキスト LongEditableLabelWithoutSpaces1234567890</a></div>').join('') + '</div>';
})).join('');
const html = '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/css/all.min.css"><link rel="stylesheet" href="/css/style.css"><body><main class="global_contents"><div class="global_inner block-editor_wrap"><button id="before">前</button>' + groups + '<button id="end">次</button></div></main></body></html>';
const types = { '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const server = createServer((req, res) => {
  try {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (pathname === '/') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(html);
      return;
    }
    const file = resolve(root, '.' + decodeURIComponent(pathname));
    if (!file.startsWith(root + sep)) throw Error('path');
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
    res.end(readFileSync(file));
  } catch {
    res.statusCode = 404;
    res.end();
  }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = 'http://127.0.0.1:' + server.address().port;
const state = el => {
  const style = getComputedStyle(el);
  const circle = getComputedStyle(el, '::before');
  const glyph = getComputedStyle(el, '::after');
  return [style.backgroundColor, style.color, circle.backgroundColor, glyph.color];
};
const failures = [];
try {
  for (const [name, engine] of Object.entries({ chromium, firefox, webkit })) {
    const browser = await engine.launch();
    try {
      for (const width of [320, 375, 768, 1080, 1380]) {
        const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: 'no-preference' });
        try {
          await page.route('**/*', route => new URL(route.request().url()).origin === url ? route.continue() : route.abort());
          await page.goto(url);
          await page.evaluate(() => document.fonts.ready);
          assert.equal(await page.evaluate(() => matchMedia('(any-hover: hover)').matches), true);
          const anchors = page.locator('.wp-block-button__link');
          assert.equal(await anchors.count(), 8);
          for (const link of await anchors.all()) {
            const id = await link.getAttribute('id');
            const linked = await link.getAttribute('href') !== null;
            await page.mouse.move(0, 0);
            const rest = await link.evaluate(state);
            const initial = await link.boundingBox();
            assert.ok(initial && initial.width > 0 && initial.height > 0, id);
            assert.ok(await link.evaluate(el => el.scrollWidth <= el.clientWidth + 1), id + ' text overflow');
            assert.equal(await link.evaluate(el => getComputedStyle(el).transitionDuration), '0.3s, 0.3s');
            const isSmall = id.startsWith('small-');
            assert.equal(await link.evaluate(el => getComputedStyle(el, '::after').transitionDuration), isSmall ? '0.3s' : '0s');
            const checkLargeSync = async phase => {
              if (isSmall) return;
              const samples = await link.evaluate(async el => {
                const values = [];
                for (let i = 0; i < 5; i++) {
                  await new Promise(resolve => requestAnimationFrame(resolve));
                  values.push([getComputedStyle(el).color, getComputedStyle(el, '::after').color]);
                }
                return values;
              });
              assert.ok(samples.every(([label, glyph]) => label === glyph), JSON.stringify({ id, phase, samples }));
            };
            await link.hover();
            assert.equal(await link.evaluate(el => el.matches(':hover')), true, id + ' pointer target');
            await checkLargeSync('enter');
            if (linked) {
              const fill = await page.locator('#large-fill-false').evaluate(state);
              const expected = isSmall
                ? [rest[0], rest[1], rest[3], rest[2]]
                : id.includes('-outline-')
                  ? [fill[0], fill[1], rest[2], fill[1]]
                  : [fill[1], fill[0], rest[2], fill[0]];
              await page.waitForFunction(({ el, expected }) => {
                const actual = [getComputedStyle(el).backgroundColor, getComputedStyle(el).color,
                  getComputedStyle(el, '::before').backgroundColor, getComputedStyle(el, '::after').color];
                return actual.every((value, index) => value === expected[index]);
              }, { el: await link.elementHandle(), expected }, { timeout: 1500 });
            } else {
              // Observe the full transition duration even for a neutral anchor.
              await page.waitForTimeout(350);
            }
            const hovered = await link.evaluate(state);
            if (linked) {
              assert.notDeepEqual(hovered, rest, id + ' active hover');
              if (id.startsWith('small-')) {
                assert.equal(hovered[2], rest[3], id + ' circle inversion');
                assert.equal(hovered[3], rest[2], id + ' glyph inversion');
              }
            } else assert.deepEqual(hovered, rest, id + ' unlinked hover');
            if ((width === 375 || width === 1380) && (id === 'large-fill-true' || id === 'small-fill-true')) {
              await link.screenshot({ path: out + '/button-link-hover-' + id + '-' + name + '-' + width + '.png' });
            }
            const end = await link.boundingBox();
            assert.ok(Math.abs(initial.width - end.width) < 1 && Math.abs(initial.height - end.height) < 1, id + ' stable geometry');
            await page.mouse.move(0, 0);
            await checkLargeSync('leave');
            await page.waitForFunction(({ el, rest }) => {
              const actual = [getComputedStyle(el).backgroundColor, getComputedStyle(el).color,
                getComputedStyle(el, '::before').backgroundColor, getComputedStyle(el, '::after').color];
              return !el.matches(':hover') && actual.every((value, index) => value === rest[index]);
            }, { el: await link.elementHandle(), rest }, { timeout: 1500 });
            assert.deepEqual(await link.evaluate(state), rest, id + ' leave');
            await page.locator('#before').focus();
            await link.focus();
            assert.equal(await link.evaluate(el => el === document.activeElement), linked, id + ' native focus');
            await page.emulateMedia({ reducedMotion: 'reduce' });
            assert.equal(await link.evaluate(el => getComputedStyle(el).transitionDuration), '0s');
            assert.equal(await link.evaluate(el => getComputedStyle(el, '::after').transitionDuration), '0s');
            await page.emulateMedia({ reducedMotion: 'no-preference' });
          }
          await page.locator('#before').focus();
          for (const id of ['large-fill-true', 'large-outline-true', 'small-fill-true', 'small-outline-true', 'end']) {
            await page.keyboard.press('Tab');
            assert.equal(await page.evaluate(() => document.activeElement.id), id);
            if (id !== 'end') {
              const focus = await page.locator('#' + id).evaluate(el => ({
                visible: el.matches(':focus-visible'),
                outline: getComputedStyle(el).outlineStyle,
                width: parseFloat(getComputedStyle(el).outlineWidth)
              }));
              assert.ok(focus.visible && focus.outline === 'solid' && focus.width >= 2, JSON.stringify({ id, focus }));
            }
          }
          await page.evaluate(() => document.activeElement.blur());
          // The previous probe covered long labels at the normal root size.
          // Exercise actual text ranges and reserved icon geometry at 150/200%.
          if (width === 375 || width === 1380) {
            try {
              for (const scale of [1.5, 2]) {
                await page.evaluate(scale => { document.documentElement.style.fontSize = (16 * scale) + 'px'; }, scale);
                const rows = await anchors.evaluateAll(links => links.map(el => {
                  const style = getComputedStyle(el);
                  const group = el.closest('.wp-block-buttons');
                  const small = group.classList.contains('small');
                  const glyph = getComputedStyle(el, '::after');
                  const circle = getComputedStyle(el, '::before');
                  const rect = el.getBoundingClientRect();
                  const groupRect = group.getBoundingClientRect();
                  const range = document.createRange();
                  range.selectNodeContents(el);
                  const lines = [...range.getClientRects()].filter(r => r.width && r.height);
                  const left = small
                    ? rect.left + parseFloat(style.borderLeftWidth) + parseFloat(circle.width) + parseFloat(style.gap)
                    : rect.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
                  const right = small
                    ? rect.right - parseFloat(style.paddingRight)
                    : rect.right - parseFloat(style.borderRightWidth) - parseFloat(glyph.right) - parseFloat(glyph.width);
                  return {
                    id: el.id, font: parseFloat(style.fontSize), lines: lines.length,
                    fits: rect.left >= groupRect.left - 1.5 && rect.right <= groupRect.right + 1.5 &&
                      el.scrollWidth <= el.clientWidth + 1 &&
                      lines.length > 0 && lines.every(r => r.left >= left - 1.5 && r.right <= right + 1.5)
                  };
                }));
                console.log(JSON.stringify({ buttonLinkTextStress: 'MEASURED', engine: name, width, scale, rows }));
                assert.equal(rows.length, 8);
                assert.ok(rows.every(row => row.fits && Math.abs(row.font - 16 * scale) < 1), JSON.stringify(rows));
                await page.locator('.block-editor_wrap').screenshot({ path: out + '/button-link-stress-' + name + '-' + width + '-' + scale + '.png' });
                console.log(JSON.stringify({ buttonLinkTextStress: 'PASS', engine: name, width, scale, cases: 8 }));
              }
            } finally {
              await page.evaluate(() => document.documentElement.style.removeProperty('font-size'));
            }
          }
          if (width === 375 || width === 1380) {
            await page.locator('.block-editor_wrap').screenshot({ path: out + '/button-link-state-' + name + '-' + width + '.png' });
          }
          console.log(JSON.stringify({ buttonLinkState: 'PASS', engine: name, width, cases: 8 }));
        } catch (error) {
          failures.push({ engine: name, width, error: String(error.stack || error) });
          console.log(JSON.stringify({ buttonLinkState: 'FAIL', engine: name, width, error: String(error.stack || error) }));
        } finally {
          await page.close();
        }
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}
assert.deepEqual(failures, []);
