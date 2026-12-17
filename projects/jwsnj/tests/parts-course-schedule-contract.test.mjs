import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const template = fileURLToPath(new URL('../theme/template-parts/course/_schedule.php', import.meta.url));
const css = readFileSync(new URL('../theme/css/project/course_schedule.css', import.meta.url), 'utf8');
const imports = readFileSync(new URL('../theme/css/style.css', import.meta.url), 'utf8');

const render = args => execFileSync('php', ['-r', [
  'define("ABSPATH", __DIR__);',
  'function esc_html($s){return htmlspecialchars($s, ENT_QUOTES, "UTF-8");}',
  'function esc_attr($s){return esc_html($s);}',
  'function esc_url($s){return preg_match("~^https?://~i", $s) ? esc_html($s) : "";}',
  'function wp_kses_post($s){return strip_tags($s, "<p><br><strong><em><a><ul><ol><li>");}',
  'function wp_strip_all_tags($s){return trim(strip_tags($s));}',
  '$args = json_decode(base64_decode($argv[1]), true);',
  'include $argv[2];',
].join(' '), Buffer.from(JSON.stringify(args)).toString('base64'), template], {encoding: 'utf8'});

const entries = [
  {time: '8:50', title: '登園', text: '朝の支度　自由遊び'},
  {time: '9:30', title: '朝の会', text: '朝の歌、ダンス、お当番の紹介、絵本の貸し出し'},
  {time: '10：00', text: '歌、ダンス、絵本の読み聞かせ'},
  {time: '10：30', title: '活動', text: '季節の製作や運動遊び、リズム遊び等'},
  {time: '11：45', title: '昼食', text: '自由遊び'},
  {time: '13：00', title: '縦割り活動', text: '外遊び、行事の集会、誕生会等', mobile_type: 'emphasis'},
  {time: '14：00', title: '帰りのしたく', text: '紙芝居、言葉遊び、文字指導'},
  {time: '14：30', title: '下校', text: '帰りの歌、ご挨拶'},
];

test('course schedule preserves chronological DOM order and optional content', () => {
  execFileSync('php', ['-l', template]);
  const html = render({entries, note: '年中クラスは若干の違いがございます。'});
  assert.equal([...html.matchAll(/class="jwsnj_courseSchedule_entry"/g)].length, 8);
  assert.equal([...html.matchAll(/class="jwsnj_courseSchedule_entryTitle"/g)].length, 7);
  let cursor = 0;
  for (const entry of entries) {
    const index = html.indexOf(entry.time, cursor);
    assert.ok(index >= cursor);
    cursor = index + entry.time.length;
  }
  assert.match(html, /<ol class="jwsnj_courseSchedule_timeline">/);
  assert.equal([...html.matchAll(/class="jwsnj_courseSchedule_entryContent is-sp-emphasis"/g)].length, 1);
  assert.match(html, /class="jwsnj_courseSchedule_entryContent is-sp-emphasis">\s*<p class="jwsnj_courseSchedule_entryTitle">縦割り活動/);
  assert.doesNotMatch(render({entries:[{time:'8:50',title:'登園',mobile_type:'invalid'}]}), /is-sp-emphasis/);
  assert.match(html, /class="jwsnj_courseSchedule_noteMark" aria-hidden="true">※<\/span>/);
  assert.match(html, /class="jwsnj_courseSchedule_noteText">年中クラスは若干の違いがございます。<\/div>/);
  const rich = render({entries, note: '<p>上記は<strong>年長クラス</strong>のスケジュールです。</p>'});
  assert.match(rich, /class="jwsnj_courseSchedule_noteText"><p>上記は<strong>年長クラス<\/strong>のスケジュールです。<\/p><\/div>/);
  assert.doesNotMatch(render({entries, note: '<p>   </p>'}), /jwsnj_courseSchedule_note/);
  assert.doesNotMatch(html, /<img|jwsnj_courseSchedule_photos/);
});

test('course schedule does not render empty rows, invalid URLs or unescaped data', () => {
  assert.equal(render({entries: []}), '');
  assert.doesNotMatch(render({entries, note: []}), /jwsnj_courseSchedule_note/);
  assert.doesNotMatch(render({entries, note: '   '}), /jwsnj_courseSchedule_note/);
  const html = render({
    entries: [null, {time: '12:00'}, {time: '8:50', title: '<script>test</script>'}],
    photos: [null, {src: 'javascript:alert(1)'}, {src: 'https://example.test/qa-photo.png', alt: '"QA"'}],
  });
  assert.equal([...html.matchAll(/class="jwsnj_courseSchedule_entry"/g)].length, 1);
  assert.match(html, /&lt;script&gt;test&lt;\/script&gt;/);
  assert.doesNotMatch(html, /javascript:|<script>/);
  assert.match(html, /alt="&quot;QA&quot;"/);
  assert.equal([...html.matchAll(/<img /g)].length, 1);
});

test('schedule uses flow layout and owner-local responsive rules', () => {
  assert.match(imports, /@import '\.\/project\/course_schedule\.css';/);
  assert.match(css, /minmax\(0, 5fr\) minmax\(0, 6fr\)/);
  assert.match(css, /repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /nth-child\(4n \+ 3\)/);
  assert.match(css, /&:not\(:last-child\)::before/);
  assert.match(css, /list-style:\s*disc/);
  assert.match(css, /a\[href\]/);
  assert.doesNotMatch(css, /white-space:\s*nowrap|figma\.com/);
});
