import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const theme = p => new URL('../theme/' + p, import.meta.url);
const part = fileURLToPath(theme('template-parts/course/_features.php'));
const css = readFileSync(theme('css/project/course_features.css'), 'utf8');
function render(args) {
  return execFileSync('php', ['-r', [
    'define("ABSPATH", __DIR__);',
    'function esc_html($s){return htmlspecialchars($s, ENT_QUOTES, "UTF-8");}',
    'function esc_attr($s){return esc_html($s);}',
    'function esc_url($s){return preg_match("~^https?://~i", $s) ? esc_html($s) : "";}',
    '$args = json_decode(stream_get_contents(STDIN), true);',
    'include $argv[1];',
  ].join(' '), part], {input: JSON.stringify(args), encoding: 'utf8'});
}
test('features renders only valid cards and uses the supplied official artwork slots', () => {
  execFileSync('php', ['-l', part]);
  const html = render({
    badge: 'https://example.test/qa-badge.svg',
    cards: [
      {title: '遊びを通して、日本語に親しむ', text: '本文', src: 'https://example.test/qa-illustration.svg'},
      {title: '日本の文化や行事を体験できる', text: '本文', src: 'javascript:bad'},
      null,
    ],
  });
  assert.equal([...html.matchAll(/class="jwsnj_courseFeatures_card wp-block-group"/g)].length, 2);
  assert.equal([...html.matchAll(/class="jwsnj_courseFeatures_illustration"/g)].length, 1);
  assert.equal([...html.matchAll(/has-badge/g)].length, 2);
  assert.doesNotMatch(html, /javascript:/);
});
test('features rejects empty data and preserves safe plain text without inventing assets', () => {
  assert.equal(render({cards: [{title: '未確定'}, null]}), '');
  const html = render({cards: [{title: '<b>Q</b>', text: '説明', src: []}]});
  assert.match(html, /&lt;b&gt;Q&lt;\/b&gt;/);
  assert.doesNotMatch(html, /<img |has-badge|<b>Q/);
});
test('features reuses native group grid and covers uploaded photos in the 4:3 frame', () => {
  assert.match(readFileSync(theme('css/style.css'), 'utf8'), /@import '\.\/project\/course_features\.css';/);
  assert.match(readFileSync(theme('css/blocks/wp-block-group-style.css'), 'utf8'), /is-style-jwsnj-course-features/);
  assert.match(css, /aspect-ratio: 4 \/ 3/);
  assert.match(css, /object-fit: cover/);
  assert.match(css, /img\[src\*="\.svg"\]/);
  assert.match(css, /max-width: min\(100%, calc\(200 \* var\(--to-rem-func\)\)\)/);
  assert.match(css, /&\.has-badge\s*\{[\s\S]*transform: translateY\(calc\(3 \* var\(--to-rem-func\)\)\)/);
  assert.doesNotMatch(css, /white-space:\s*nowrap|figma\.com/);
});

test('features title variant is explicit and cannot inject markup or classes', () => {
  const html = render({cards:[{title:'通常',text:'本文'},{title:'大きめ',text:'本文',title_size:'large'},{title:'不正',text:'本文',title_size:'" onclick="bad'}]});
  assert.equal([...html.matchAll(/jwsnj_courseFeatures_title is-large"/g)].length,1);
  assert.doesNotMatch(html,/onclick=/);
  assert.match(css,/min-height: calc\(46 \* var\(--to-rem-func\)\)/);
  assert.match(css,/&\.is-large\s*\{\s*font-size: calc\(18 \* var\(--to-rem-func\)\)/);
});
