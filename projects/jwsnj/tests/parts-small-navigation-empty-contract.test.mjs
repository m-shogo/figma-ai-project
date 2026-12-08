import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
const template = process.env.TEST_TEMPLATE || new URL('../theme/acf/blocks/navigationSmall.php', import.meta.url).pathname;
const stub = String.raw`
$rows = json_decode(base64_decode($argv[1]), true);
$i = -1;
function have_rows($name) { global $rows, $i; return $i + 1 < count($rows); }
function the_row() { global $i; ++$i; }
function get_sub_field($key) { global $rows, $i; return $rows[$i][$key] ?? ''; }
function esc_html($s) { return htmlspecialchars((string) $s, ENT_QUOTES); }
function esc_url($s) { return preg_match('/^javascript:/i', $s) ? '' : esc_html($s); }
function wp_get_attachment_image_url($id, $size) { return in_array($id, [101, 102], true) ? '/fixture.webp' : false; }
function get_theme_file_uri($path) { return '/theme/' . $path; }
function get_template_part($path, $name = null, $args = []) { include dirname($GLOBALS['argv'][2], 3) . '/' . $path . '.php'; }
include $argv[2];
`;
const render = rows => execFileSync('php', ['-r', stub, Buffer.from(JSON.stringify(rows)).toString('base64'), template], { encoding: 'utf8' }).trim();
const blank = { image: 0, title: ' ', text: '\n', url: '#qa-unused', target: ['はい'] };

test('small navigation omits the list for zero or all invalid rows', () => {
  assert.equal(render([]), '');
  assert.equal(render([blank]), '');
  assert.equal(render([blank, { ...blank, image: 999 }]), '');
});

test('small navigation preserves valid cards, long text, disabled links and escaping', () => {
  const first = { image: 101, title: '幼児部', text: '長い文字列'.repeat(40), url: '#qa-target', target: ['はい'] };
  const second = { title: '<初等部>', text: '未設定リンク', url: 'javascript:alert(1)', target: ['はい'] };
  const imageOnly = { image: 101, url: '#qa-unused' };
  const expected = render([first, second, imageOnly]);
  const mixed = render([blank, first, blank, second, imageOnly, { ...blank, image: 999 }]);
  assert.equal(mixed.replace(/>\s+</g, '><'), expected.replace(/>\s+</g, '><'));
  assert.equal((mixed.match(/<ul class="module_navigation --small">/g) || []).length, 1);
  assert.equal((mixed.match(/<li class="navigation">/g) || []).length, 3);
  assert.equal((mixed.match(/<\/ul>/g) || []).length, 1);
  assert.equal((mixed.match(/class="is-disabled"/g) || []).length, 2);
  assert.match(mixed, /href="#qa-target" target="_blank" rel="noopener"/);
  assert.match(mixed, /&lt;初等部&gt;/);
  assert.doesNotMatch(mixed, /javascript:|#qa-unused|href=""/);
});

test('small navigation keeps zero labels and suppresses whitespace-only sibling elements', () => {
  const titleOnly = render([{ title: '0', text: ' \n ', url: '#qa-zero' }]);
  assert.match(titleOnly, /module_navigationCard_dummy/);
  assert.match(titleOnly, /img_njws-logo\.svg/);
  assert.match(titleOnly, /href="#qa-zero"/);
  assert.match(titleOnly, /<h2 class="title">0<\/h2>/);
  assert.doesNotMatch(titleOnly, /class="text"/);
  const bodyOnly = render([{ title: ' \t ', text: '0', url: '#qa-zero' }]);
  assert.match(bodyOnly, /href="#qa-zero"/);
  assert.match(bodyOnly, /<div class="text">0<\/div>/);
  assert.doesNotMatch(bodyOnly, /class="title"/);
  const unlinked = render([{ title: '0', text: '0' }]);
  assert.match(unlinked, /class="is-disabled"/);
  assert.match(unlinked, /<h2 class="title">0<\/h2>/);
  assert.match(unlinked, /<div class="text">0<\/div>/);
  assert.doesNotMatch(unlinked, /href=/);
  const multiline = render([{ title: '  A\nB  ', text: '  C\nD  ' }]);
  assert.match(multiline, /<h2 class="title">A<br\s*\/?>\nB<\/h2>/);
  assert.match(multiline, /<div class="text">C<br\s*\/?>\nD<\/div>/);
});

test('Unicode whitespace-only labels do not create empty cards or alter valid siblings', () => {
  const blanks = ['\u3000', '\u00a0', '\u2003', ' \n\u3000\u00a0'].map(value => ({
    title: value, text: value, url: '#qa-unused'
  }));
  assert.equal(render(blanks), '');
  const valid = [{ title: '0', text: '前　後', url: '#qa-zero' },
    { title: '学校案内', text: '長い文字列'.repeat(40), url: '#qa-normal' }];
  const compact = value => value.replace(/>\s+</g, '><');
  assert.equal(compact(render([blanks[0], valid[0], blanks[1], valid[1]])), compact(render(valid)));
  assert.equal(compact(render([{ title: '\u3000', text: '0', url: '#qa-zero' }])),
    compact(render([{ title: '', text: '0', url: '#qa-zero' }])));
});

test('image-only small card with whitespace-only labels stays noninteractive', () => {
  const output = render([{ image: 102, title: '\u3000', text: '\u00a0', url: '#qa-unused' }]);
  assert.match(output, /<img[^>]+alt=""/);
  assert.doesNotMatch(output, /href=|<h2|class="text"/);
  assert.match(output, /class="is-disabled"/);
});
