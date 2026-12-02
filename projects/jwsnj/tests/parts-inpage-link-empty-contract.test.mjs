import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

// Exercise the actual PHP template; only the ACF and WP APIs are doubled.
const template = new URL('../theme/acf/blocks/inPageLink.php', import.meta.url).pathname;
const stub = String.raw`
$rows = json_decode(base64_decode($argv[1]), true);
$i = -1;
function have_rows($name) { global $rows, $i; return $i + 1 < count($rows); }
function the_row() { global $i; ++$i; }
function get_sub_field($key) { global $rows, $i; return $rows[$i][$key] ?? ''; }
function esc_html($s) { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }
function esc_attr($s) { return esc_html($s); }
include $argv[2];
`;
const render = rows => execFileSync('php', ['-r', stub, Buffer.from(JSON.stringify(rows)).toString('base64'), template], { encoding: 'utf8' }).trim();
const row = (title, id) => ({ inPageLink_title: title, inPageLink_id: id });
const blankRows = ['', ' \t\n', '\u3000', '\u00a0', '\u2003', ' \u3000\u00a0\n'].map(title => row(title, 'qa-unused'));

test('page links do not render a keyboard-focusable card for whitespace-only labels', () => {
  assert.equal(render([]), '');
  assert.equal(render(blankRows), '');
});

test('omitted labels do not affect valid link count, Japanese fragments, or text escaping', () => {
  const valid = [row('0', '#qa-zero'), row('学校案内\n<詳細>', '学校:案内.1'), row('前　後', 'qa-long')];
  const output = render(valid);
  assert.equal(render([blankRows[2], valid[0], blankRows[3], valid[1], blankRows[4], valid[2], blankRows[5]]), output);
  assert.match(output, /data-column="3"/);
  assert.match(output, /href="#qa-zero"/);
  assert.match(output, /class="title">0<\/div>/);
  assert.match(output, new RegExp('href="#' + encodeURIComponent('学校:案内.1').replace(/\./g, '\\.') + '"'));
  assert.match(output, /学校案内<br\s*\/?>\n&lt;詳細&gt;/);
  assert.match(output, /前　後/);
  assert.doesNotMatch(output, /qa-unused/);
});
