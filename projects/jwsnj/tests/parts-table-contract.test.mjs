// Figma PC 357:970, SP 442:2890 — table visual contract.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../theme/css/blocks/wp-block-table-style.css', import.meta.url), 'utf8');

test('table uses 15px Zen Kaku typography, pale header and visible cell borders', () => {
  assert.match(css, /\.wp-block-table,\s*\.wp-block-flexible-table-block-table/);
  assert.match(css, /font-family:\s*var\(--font-jwsnj-ja\)/);
  assert.match(css, /font-size:\s*calc\(15 \* var\(--to-rem-func\)\)/);
  assert.match(css, /line-height:\s*1\.6/);
  assert.match(css, /letter-spacing:\s*0\.05em/);
  assert.match(css, /thead th\s*\{\s*background-color:\s*var\(--jwsnj-color-separator-light\)/);
  assert.match(css, /border:\s*calc\(1 \* var\(--to-rem-func\)\) solid var\(--jwsnj-color-separator\)/);
  assert.match(css, /font-weight:\s*400/);
  assert.match(css, /text-align:\s*left/);
  assert.match(css, /has-text-align-center/);
  assert.match(css, /--_stripe-color:\s*#f7fdf9/);
  assert.doesNotMatch(css, /background-color:\s*var\(--color-primary\)\s*!important/);
});

test('table maintains 960px horizontal scroll on small viewports and wraps content', () => {
  assert.match(css, /&\.is-scroll-on-mobile\s*\{[^{}]*@media \(width < calc\(768 \* \(1 \/ 16 \* 1rem\)\)\)\s*\{\s*overflow-x:\s*auto/);
  assert.match(css, /min-width:\s*calc\(960 \* var\(--to-rem-func\)\)/);
  assert.match(css, /overflow-wrap:\s*anywhere/);
  assert.match(css, /word-break:\s*normal/);
  assert.match(css, /scrollbar-color:\s*var\(--jwsnj-color-sec\)/);
  assert.match(css, /jwsnj-table-scroll/);
  assert.match(css, /height:\s*calc\(8 \* var\(--to-rem-func\)\)/);
  assert.match(css, /background:\s*var\(--jwsnj-color-sec\)/);
  assert.match(css, /top:\s*calc\(50% - 45px\)/);
  assert.match(readFileSync(new URL('../theme/js/table-scroll-hint.js', import.meta.url), 'utf8'), /jwsnj-table-scroll/);
  assert.doesNotMatch(css, /white-space:\s*nowrap|figma\.com\/api\/mcp\/asset/);
});

test('mobile table uses existing hint assets, keeps keyboard focus visible and hides its hint on desktop', () => {
  const php = readFileSync(new URL('../theme/inc/front.php', import.meta.url), 'utf8');
  assert.match(php, /wp_enqueue_script\('jwsnj-scroll-hint'.*scroll-hint\.min\.js/);
  assert.match(php, /wp_enqueue_script\('jwsnj-table-scroll-hint'.*array\('jwsnj-scroll-hint'\)/);
  assert.match(php, /wp_enqueue_style\('jwsnj-scroll-hint'.*scroll-hint\.css/);
  assert.match(css, /&:focus-visible\s*\{\s*outline:/);
  assert.match(css, /&\[data-jwsnj-table-hint\] > \.scroll-hint-icon-wrap\s*\{\s*display:\s*none/);
  assert.match(css, /&\[data-jwsnj-table-hint\]:focus-within > \.scroll-hint-icon-wrap/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test('theme defaults outrank Flexible Table Block duplicated-class rules without important padding', () => {
  assert.match(css, /\.wp-block-flexible-table-block-table\.wp-block-flexible-table-block-table\s*\{/);
  assert.doesNotMatch(css, /padding-(?:block|inline):[^;]*!important/);
});
