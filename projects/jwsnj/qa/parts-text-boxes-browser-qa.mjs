import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(process.env.CSS_QA_MODULE_ROOT + '/package.json');
const { chromium, firefox, webkit } = require('playwright');
const url = new URL(process.argv[2]);
assert.equal(url.hostname, '127.0.0.1');
mkdirSync('form-qa-results', { recursive: true });
const near = (actual, expected, message) => assert.ok(Math.abs(actual - expected) <= 1, message + ': ' + actual + ' vs ' + expected);

for (const [engineName, engine] of Object.entries({ chromium, firefox, webkit })) {
  const browser = await engine.launch();
  try {
    for (const width of [320, 375, 767, 768, 781, 782, 1380]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      try {
        await page.route('**/*', route => new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort());
        assert.equal((await page.goto(url.href, { waitUntil: 'load' })).status(), 200);
        await page.evaluate(() => document.fonts.ready);
        const pairs = page.locator('.block-editor_wrap .wp-block-columns.is-style-jwsnj-background-boxes');
        assert.equal(await pairs.count(), 2);
        const metrics = await pairs.evaluateAll(elements => {
          const rect = el => {
            const r = el.getBoundingClientRect();
            return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
          };
          return elements.map(pair => ({
            pair: rect(pair),
            display: getComputedStyle(pair).display,
            wrap: getComputedStyle(pair).flexWrap,
            gap: parseFloat(getComputedStyle(pair).gap),
            boxes: [...pair.children].map(column => {
              const box = column.querySelector('.is-style-jwsnj-background-box');
              const title = box.querySelector('h4');
              const body = box.querySelector('p');
              const r = rect(box);
              const h = rect(title);
              const p = rect(body);
              const style = getComputedStyle(box);
              return {
                column: rect(column), box: r, title: h, body: p,
                padding: parseFloat(style.paddingTop), radius: parseFloat(style.borderRadius),
                background: style.backgroundColor, titleFont: getComputedStyle(title).fontSize,
                blossom: getComputedStyle(title).backgroundImage,
                gap: p.y - h.bottom,
                fits: h.x >= r.x && h.right <= r.right + 1 && p.x >= r.x && p.right <= r.right + 1 &&
                  title.scrollWidth <= title.clientWidth + 1 && body.scrollWidth <= body.clientWidth + 1 &&
                  p.bottom <= r.bottom + 1
              };
            })
          }));
        });
        // Core 7.0.2 Columns stack <=781, independent of Theme 768 spacing.
        const stacked = width < 782;
        const gap = width < 768 ? 24 : 40;
        const padding = width < 768 ? 32 : 40;
        for (const m of metrics) {
          const detail = JSON.stringify({ engineName, width, m });
          assert.equal(m.display, 'flex', detail);
          assert.equal(m.wrap, stacked ? 'wrap' : 'nowrap', detail);
          near(m.gap, gap, detail);
          assert.equal(m.boxes.length, 2, detail);
          const [a, b] = m.boxes;
          for (const item of m.boxes) {
            near(item.padding, padding, detail);
            near(item.radius, 5, detail);
            near(item.gap, 20, detail);
            assert.equal(item.background, 'rgb(245, 253, 235)', detail);
            assert.equal(item.titleFont, '18px', detail);
            assert.match(item.blossom, /ico_blossom\.svg/);
            assert.ok(item.fits, detail);
            near(item.column.width, item.box.width, detail);
            near(item.column.height, item.box.height, detail);
            assert.ok(item.box.x >= m.pair.x - 1 && item.box.right <= m.pair.right + 1, detail);
          }
          if (stacked) {
            near(a.box.width, m.pair.width, detail);
            near(b.box.width, m.pair.width, detail);
            near(b.box.y - a.box.bottom, gap, detail);
          } else {
            near(a.box.width, b.box.width, detail);
            near(a.box.y, b.box.y, detail);
            near(b.box.x - a.box.right, gap, detail);
            near(a.box.height, b.box.height, detail);
            near(a.box.width + b.box.width + gap, m.pair.width, detail);
          }
        }
        if (width === 375 || width === 1380) {
          for (let i = 0; i < 2; i++) {
            await pairs.nth(i).screenshot({ path: 'form-qa-results/native-text-boxes-' + engineName + '-' + width + '-' + i + '.png' });
          }
        }
        console.log(JSON.stringify({ nativeTextBoxes: 'PASS', engine: engineName, width, metrics }));

        // Measure the saved WP structure first, then a separate direct-child
        // compatibility probe derived from its real list using the loaded Theme.
        const listBoxes = page.locator('.block-editor_wrap .wp-block-group:is(.qa-box-list-unordered, .qa-box-list-ordered, .qa-box-list-annotation, .qa-box-list-authored)');
        assert.equal(await listBoxes.count(), 8);
        const oldRoot = await page.evaluate(() => document.documentElement.style.fontSize);
        const rootSize = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
        let listChecks = 0;
        try {
          for (const scale of ([375, 1380].includes(width) ? [1, 1.5, 2] : [1])) {
            await page.evaluate(size => { document.documentElement.style.fontSize = size + 'px'; }, rootSize * scale);
            const boxes = await listBoxes.evaluateAll(elements => {
              const measure = (box, origin) => {
                const first = box.firstElementChild;
                const wrapped = first?.matches('.wp-block-group__inner-container') ?? false;
                const list = wrapped ? first.firstElementChild : first;
                if (!list?.matches('ul.wp-block-list, ol.wp-block-list') || box.children.length !== 1 || (wrapped && first.children.length !== 1)) {
                  throw new Error('Unexpected box/list structure: ' + box.outerHTML.slice(0, 1800));
                }
                const style = getComputedStyle(box);
                const ls = getComputedStyle(list);
                const b = box.getBoundingClientRect();
                const l = list.getBoundingClientRect();
                const rows = [...list.children];
                return {
                  type: ['unordered', 'ordered', 'annotation', 'authored'].find(type => box.classList.contains('qa-box-list-' + type)),
                  bordered: box.classList.contains('is-style-jwsnj-bordered-box'),
                  origin,
                  structure: wrapped ? 'wrapped' : 'direct',
                  wrapperClass: wrapped ? first.className : null,
                  validParent: list.parentElement === (wrapped ? first : box),
                  tag: list.tagName,
                  start: list.getAttribute('start'),
                  margin: parseFloat(ls.marginTop),
                  padding: parseFloat(style.paddingTop),
                  border: parseFloat(style.borderTopWidth),
                  edge: l.top - b.top,
                  marginBottom: parseFloat(ls.marginBottom),
                  root: parseFloat(getComputedStyle(document.documentElement).fontSize),
                  desktop: matchMedia('(min-width: 48rem)').matches,
                  authored: list.style.marginTop,
                  count: rows.length,
                  fits: l.left >= b.left - 1 && l.right <= b.right + 1 &&
                    rows.every(row => row.scrollWidth <= row.clientWidth + 1)
                };
              };
              return elements.flatMap(box => {
                const saved = measure(box, 'saved');
                const clone = box.cloneNode(true);
                const first = clone.firstElementChild;
                if (first.matches('.wp-block-group__inner-container')) first.replaceWith(first.firstElementChild);
                box.after(clone);
                try {
                  return [saved, measure(clone, 'direct-probe')];
                } finally {
                  clone.remove();
                }
              });
            });
            console.log(JSON.stringify({ nativeBoxListEdge: 'MEASURED', engine: engineName, width, scale, boxes }));
            for (const box of boxes) {
              const detail = JSON.stringify({ engineName, width, scale, box });
              assert.ok(box.validParent, detail);
              assert.ok(['wrapped', 'direct'].includes(box.structure), detail);
              if (box.origin === 'direct-probe') assert.equal(box.structure, 'direct', detail);
              assert.equal(box.count, 2, detail);
              assert.equal(box.desktop, width >= 768, detail);
              near(box.root, rootSize * scale, detail);
              near(box.padding, (box.desktop ? 40 : 32) * scale, detail);
              near(box.margin, box.type === 'authored' ? 28 : 0, detail);
              near(box.edge, box.border + box.padding + box.margin, detail);
              assert.equal(box.tag, box.type === 'ordered' ? 'OL' : 'UL', detail);
              if (box.type === 'ordered') assert.equal(box.start, '12', detail);
              if (box.type === 'annotation') near(box.marginBottom, 0, detail);
              if (box.type === 'authored') assert.equal(box.authored, '28px', detail);
              assert.ok(box.fits, detail);
              listChecks++;
            }
            assert.equal(boxes.length, 16);
            for (const origin of ['saved', 'direct-probe']) {
              const subset = boxes.filter(box => box.origin === origin);
              assert.equal(subset.length, 8);
              assert.equal(new Set(subset.map(box => box.bordered + ':' + box.type)).size, 8);
            }
            if (scale === 1 && [375, 1380].includes(width)) {
              for (const type of ['unordered', 'ordered', 'annotation', 'authored']) {
                const pair = listBoxes.filter({ has: page.locator('.wp-block-list') }).and(page.locator('.qa-box-list-' + type));
                assert.equal(await pair.count(), 2);
                for (let index = 0; index < 2; index++) {
                  const box = pair.nth(index);
                  const path = 'form-qa-results/native-box-list-' + engineName + '-' + width + '-' + type + '-' + index;
                  // Preserve the unmodified page capture. A second image isolates the
                  // Box from unrelated fixed chrome for design comparison only.
                  // The fixed CTA's in-flow reserve must remain in the layout.
                  await box.screenshot({ path: path + '.png' });
                  await box.screenshot({
                    path: path + '-component-only.png',
                    style: '#global_header, .jwsnj_spCta:not(.is-space) { visibility: hidden !important; }'
                  });
                }
              }
            }
            console.log(JSON.stringify({ nativeBoxListEdge: 'PASS', engine: engineName, width, scale, boxes }));
          }
          assert.equal(listChecks, [375, 1380].includes(width) ? 48 : 16);
        } finally {
          await page.evaluate(value => { document.documentElement.style.fontSize = value; }, oldRoot);
        }

      } catch (error) {
        await page.screenshot({ path: 'form-qa-results/native-text-boxes-failure-' + engineName + '-' + width + '.png' }).catch(() => {});
        throw error;
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
