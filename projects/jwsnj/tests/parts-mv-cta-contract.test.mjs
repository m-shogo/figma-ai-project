// Figma PC 134:823 / SP 279:2177 and PC hover 294:1142 / 294:1083.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const path = fileURLToPath(new URL('../theme/template-parts/_top-mv-grid.php', import.meta.url));
const css = readFileSync(new URL('../theme/css/project/top_mainVisual.css', import.meta.url), 'utf8');
const section = (start, end) => {
  const a = css.indexOf('  ' + start + ' {');
  const b = css.indexOf('  ' + end + ' {', a + 1);
  assert.ok(a >= 0 && b > a);
  return css.slice(a, b);
};
const visit = section('.jwsnj_topMv_visit', '.jwsnj_topMv_visitFace');
const face = section('.jwsnj_topMv_visitFace', '.jwsnj_topMv_visitLabel');
const arrow = css.slice(css.indexOf('  .jwsnj_topMv_visitArrow {'));

test('unassigned visit CTA is an anchor placeholder, not a link or keyboard trap', () => {
  const markup = execFileSync('php', ['-r',
    'function get_theme_file_uri($s){return "/".ltrim($s,"/");} function esc_url($s){return htmlspecialchars($s,ENT_QUOTES,"UTF-8");} function esc_attr($s){return htmlspecialchars($s,ENT_QUOTES,"UTF-8");} function esc_html($s){return htmlspecialchars($s,ENT_QUOTES,"UTF-8");} include ' + JSON.stringify(path) + ';'
  ], {encoding:'utf8'});
  const cta = markup.match(/<a class="jwsnj_topMv_visit">[\s\S]*?<\/a>/g);
  assert.equal(cta?.length, 1);
  assert.doesNotMatch(cta[0], /\b(?:href|tabindex|role)=/i);
  assert.match(cta[0], /images\/common\/ico_school\.svg/);
  assert.match(cta[0], /編入・学校見学は<br>こちら/);
  assert.match(cta[0], /class="jwsnj_topMv_visitArrow" aria-hidden="true"/);
});

test('visit CTA states preserve normal and hover geometry and reduce-motion', () => {
  assert.match(visit, /--_face-inset: calc\(10 \* var\(--to-rem-func\)\)/);
  assert.match(visit, /--_face-hover-inset: calc\(8 \* var\(--to-rem-func\)\)/);
  assert.match(visit, /--_face-inset: calc\(20 \* var\(--to-rem-func\)\)/);
  assert.match(visit, /--_face-hover-inset: calc\(10 \* var\(--to-rem-func\)\)/);
  assert.match(visit, /--_face-paint-inset: var\(--_face-inset\)/);
  assert.match(visit, /@media \(any-hover: hover\) \{\s*&:hover \{\s*--_face-paint-inset: var\(--_face-hover-inset\);\s*--_face-color: var\(--color-primary\)/);
  assert.match(visit, /&:focus-visible \{\s*--_face-paint-inset: var\(--_face-hover-inset\);\s*--_face-color: var\(--color-primary\)/);
  assert.doesNotMatch(visit, /&:hover \{\s*--_face-inset:/);
  assert.match(visit, /text-decoration: none/);
  assert.match(face, /width: calc\(100% - var\(--_face-inset\)\)/);
  assert.match(face, /color: var\(--_face-color\)/);
  assert.match(face, /transition: color var\(--transition-duration\)/);
  assert.match(face, /&::before \{[\s\S]*?width: calc\(100% \+ var\(--_face-inset\) - var\(--_face-paint-inset\)\)/);
  assert.match(face, /&::before \{[\s\S]*?transition: width var\(--transition-duration\)/);
  assert.match(face, /@media \(prefers-reduced-motion: reduce\) \{\s*transition: none;\s*&::before \{\s*transition: none;\s*\}/);
  assert.match(face, /gap: calc\(8 \* var\(--to-rem-func\)\)/);
});

test('visit CTA arrow follows PC/SP icon and gap geometry', () => {
  assert.match(arrow, /margin-block-start: calc\(2 \* var\(--to-rem-func\)\)/);
  assert.match(arrow, /width: calc\(20 \* var\(--to-rem-func\)\)/);
  assert.match(arrow, /font: 400 calc\(10 \* var\(--to-rem-func\)\)\/1 var\(--font-awesome\)/);
  assert.match(arrow, /width: calc\(24 \* var\(--to-rem-func\)\)/);
  assert.match(arrow, /font-size: calc\(12 \* var\(--to-rem-func\)\)/);
  assert.doesNotMatch(visit + face + arrow, /white-space:\s*nowrap|transition:\s*all|figma\.com\/api\/mcp\/asset/);
});
