import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

// Actual presentation templates, with ACF/WP API doubles only.
// Live ACF Pro editor and front-end acceptance remain separate.
const theme = new URL('../theme/', import.meta.url).pathname;
const stub = String.raw`
$rows = json_decode(base64_decode($argv[1]), true);
$i = -1;
$theme = $argv[2];
function have_rows($name) { global $rows, $i; return $i + 1 < count($rows); }
function the_row() { global $i; ++$i; }
function get_sub_field($key) { global $rows, $i; return $rows[$i][$key] ?? ''; }
function esc_html($s) { return htmlspecialchars((string) $s, ENT_QUOTES); }
function esc_url($s) { return preg_match('/^javascript:/i', $s) ? '' : esc_html($s); }
function get_theme_file_uri($path) { return '/theme/' . $path; }
function wp_kses_post($s) { return strip_tags($s, '<img>'); }
function get_post_meta($id, $key, $single) { return $id === 101 ? 'QA image' : ($id === 102 ? "\u{3000}\u{00a0}" : ''); }
function wp_get_attachment_image($id, $size, $icon, $attrs) {
  return in_array($id, [101, 102], true) ? '<img src="/fixture.webp" alt="' . esc_html($attrs['alt']) . '">' : '';
}
function get_template_part($path, $name, $args) { global $theme; include $theme . $path . '.php'; }
include $theme . 'acf/blocks/navigationLarge.php';
`;
const render = rows => execFileSync('php', ['-r', stub, Buffer.from(JSON.stringify(rows)).toString('base64'), theme], { encoding: 'utf8' }).trim();
const blank = { image: 0, title: ' ', text: '\n', url: '#qa-unused', target: ['はい'] };

test('large navigation renders no list for zero rows or entirely blank/unresolvable rows', () => {
  assert.equal(render([]), '');
  assert.equal(render([blank]), '');
  assert.equal(render([blank, { ...blank, image: 999 }]), '');
});

test('blank rows do not change surrounding valid card output or native link semantics', () => {
  const first = { image: 101, title: '幼児部', text: '長い文字列'.repeat(40), url: '#qa-target', target: ['はい'] };
  const second = { title: '<初等部>', text: '未設定リンク', url: 'javascript:alert(1)', target: ['はい'] };
  const expected = render([first, second]);
  const mixed = render([blank, first, blank, second, { ...blank, image: 999 }]);
  assert.equal(mixed.replace(/>\s+</g, '><'), expected.replace(/>\s+</g, '><'));
  assert.equal((mixed.match(/<ul class="module_navigation --large">/g) || []).length, 1);
  assert.equal((mixed.match(/<li class="navigation">/g) || []).length, 2);
  assert.equal((mixed.match(/<\/ul>/g) || []).length, 1);
  assert.match(mixed, /href="#qa-target" target="_blank" rel="noopener noreferrer"/);
  assert.match(mixed, /<a class="module_navigationCard">/);
  assert.match(mixed, /&lt;初等部&gt;/);
  assert.match(mixed, /module_navigationCard_dummy/);
  assert.match(mixed, /img_njws-logo\.svg/);
  assert.doesNotMatch(render([{ image: 101, url: '#qa-image' }]), /module_navigationCard_dummy/);
  assert.doesNotMatch(mixed, /javascript:|#qa-unused|href=""/);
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

test('image-only large card with whitespace-only alt stays noninteractive', () => {
  const output = render([{ image: 102, title: '\u3000', text: '\u00a0', url: '#qa-unused' }]);
  assert.match(output, /<img[^>]+alt=""/);
  assert.doesNotMatch(output, /href=|<h2|module_navigationCard_text/);
  assert.match(render([{ image: 101, url: '#qa-image' }]), /href="#qa-image"/);
});
