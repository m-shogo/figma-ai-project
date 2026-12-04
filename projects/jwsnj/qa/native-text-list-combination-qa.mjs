// Isolated CSS regression, not actual WordPress or Figma visual acceptance.
// Run from repo root with a Playwright installation (CSS_QA_MODULE_ROOT):
// node projects/jwsnj/qa/native-text-list-combination-qa.mjs <paragraph.css> <list.css>
// Both paths are explicit so candidates on separate PRs can be tested together.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const [paragraphPath, listPath] = process.argv.slice(2);
assert.ok(paragraphPath && listPath && process.argv.length === 4, 'Provide paragraph and list CSS paths');
assert.ok(process.env.CSS_QA_MODULE_ROOT, 'Set CSS_QA_MODULE_ROOT to the Playwright installation directory');
const require = createRequire(resolve(process.env.CSS_QA_MODULE_ROOT, 'package.json'));
const { chromium } = require('playwright');
const paragraph = readFileSync(paragraphPath);
const list = readFileSync(listPath);
const blobSha = bytes => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
console.log(JSON.stringify({ paragraphBlob: blobSha(paragraph), listBlob: blobSha(list) }));

// Representative base and palette declarations; not a substitute for the live theme.
const base = `*{box-sizing:border-box}body{margin:0;font:16px/1.8 sans-serif;color:#333}p,ul,ol{margin:0}
p,li{overflow-wrap:anywhere;word-break:normal;line-break:strict}
:root{--color-text:#333;--color-accent:#ec6b61;--wp-block-margin:1.5rem;--wp-block-margin-small:1rem;--wp-block-margin-large:3rem;--font-jwsnj-ja:serif;--font-sansSerif-ja:sans-serif}
.fixture{max-width:960px;margin:0 auto;padding:10px}section{display:flow-root}
.has-white-color{color:#fff!important}.has-green-color{color:#28ac5f!important}.has-dark-background-color{background:#222}
:root :where(.wp-block-list.has-background){padding:1.25em 2.375em}`;
const long = '長い日本語の説明文。' + 'LongEditableLabelWithoutSpaces1234567890'.repeat(5);
const lists = [
  ['ul', '', 'rgb(51, 51, 51)', 16],
  ['ol', 'has-text-color has-green-color', 'rgb(40, 172, 95)', 16],
  ['ul', 'annotation-list has-text-color has-green-color', 'rgb(40, 172, 95)', 20],
];
const paragraphs = [
  ['', 16, 'rgb(51, 51, 51)'],
  ['has-text-color has-green-color has-large-font-size', 20, 'rgb(40, 172, 95)'],
  ['has-background has-dark-background-color has-text-color has-white-color has-small-font-size', 12, 'rgb(255, 255, 255)'],
];
const rows = [];
const expected = [];
for (const [tag, listClass, color, gap] of lists) {
  for (const [paragraphClass, size, paragraphColor] of paragraphs) {
    const attr = paragraphClass ? ` class="${paragraphClass}"` : '';
    rows.push(`<section><p${attr}>${long}</p><${tag} class="wp-block-list ${listClass}"><li>${long}<ul class="wp-block-list"><li>nested</li></ul></li><li>次の項目</li></${tag}><p${attr}>${long}</p><p>plain ${long}</p></section>`);
    expected.push({ tag, color, gap, size, paragraphColor });
  }
}
const options = process.env.CSS_QA_CHROMIUM_PATH ? { executablePath: process.env.CSS_QA_CHROMIUM_PATH } : {};
const browser = await chromium.launch(options);
let total = 0;
const failures = [];
try {
  for (const width of [320, 375, 768, 1380]) {
    for (const scale of [1, 1.5, 2]) {
      for (const scope of ['block-editor_wrap', 'editor-styles-wrapper']) {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        try {
          await page.setContent(`<style>${base}\n:root{--to-rem-func:${scale}px;font-size:${16 * scale}px}\n${list}\n${paragraph}</style><main class="fixture ${scope}">${rows.join('')}</main>`);
          const measured = await page.locator('section').evaluateAll(elements => elements.map(element => {
            const [first, list, after, plain] = element.children;
            const item = list.firstElementChild;
            const nested = item.querySelector('li');
            const style = getComputedStyle(after);
            return {
              list: getComputedStyle(item).color,
              nested: getComputedStyle(nested).color,
              marker: getComputedStyle(item, '::marker').color,
              first: getComputedStyle(first).color,
              after: style.color,
              font: parseFloat(style.fontSize),
              line: parseFloat(style.lineHeight),
              margin: parseFloat(style.marginTop),
              plain: getComputedStyle(plain).color,
              fits: [first, item, after, plain].every(el => el.scrollWidth <= el.clientWidth + 1),
            };
          }));
          assert.equal(measured.length, expected.length);
          for (const [index, d] of measured.entries()) {
            const e = expected[index];
            total++;
            const near = (actual, target) => Math.abs(actual - target) < 0.1;
            if (!(d.list === e.color && d.nested === e.color && d.first === e.paragraphColor && d.after === e.paragraphColor &&
              near(d.font, e.size * scale) && near(d.line, e.size * scale * 1.6) && near(d.margin, e.gap * scale) &&
              d.plain === 'rgb(51, 51, 51)' && d.fits && (e.tag !== 'ol' || d.marker === e.color))) {
              failures.push({ width, scale, scope, index, expected: e, actual: d });
            }
          }
        } finally {
          await page.close();
        }
      }
    }
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify({ passed: total - failures.length, total, failures: failures.slice(0, 4) }));
assert.equal(total, 216, 'All cases must execute');
assert.equal(failures.length, 0, 'Native text/list CSS combination regression');
