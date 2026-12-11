import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const theme = p => new URL('../theme/' + p, import.meta.url);
const part = fileURLToPath(theme('template-parts/course/_faq.php'));
const php = readFileSync(theme('inc/field.php'), 'utf8');
const callback = php.slice(php.indexOf('function custom_render_details_block('), php.indexOf("add_filter('render_block', 'custom_render_details_block'"));
const css = readFileSync(theme('css/project/course_faq.css'), 'utf8');

function render(items) {
  return execFileSync('php', ['-r', callback + '\ndefine("ABSPATH", __DIR__); function esc_html($s){return htmlspecialchars($s, ENT_QUOTES, "UTF-8");} $args = json_decode(stream_get_contents(STDIN), true); include $argv[1];', part], {
    input: JSON.stringify({items}), encoding: 'utf8'
  });
}
test('course FAQ reuses the actual native disclosure callback, including open state', () => {
  execFileSync('php', ['-l', part]);
  const html = render([
    {question: '質問1', answer: '回答1'},
    {question: '質問2', answer: '回答2', open: true},
  ]);
  assert.equal([...html.matchAll(/<details class="wp-block-details is-style-jwsnj-course-faq"/g)].length, 2);
  assert.equal([...html.matchAll(/ open>/g)].length, 1);
  assert.equal([...html.matchAll(/<summary class="wp-block-details__summary">/g)].length, 2);
  assert.equal([...html.matchAll(/class="wp-block-details__button" aria-hidden="true"/g)].length, 2);
  assert.match(html, /block-editor_wrap/);
  assert.match(html, /class="wp-block-heading">よくあるご質問/);
});
test('course FAQ does not invent answers, expose invalid rows or output unsafe markup', () => {
  assert.equal(render([{question: '未確定'}, null]), '');
  const html = render([{question: '<script>Q</script>', answer: 'A\n<b>unsafe</b>'}]);
  assert.match(html, /&lt;script&gt;Q&lt;\/script&gt;/);
  assert.match(html, /A<br>\n&lt;b&gt;unsafe&lt;\/b&gt;/);
  assert.doesNotMatch(html, /<script>|<b>unsafe/);
});
test('course FAQ uses scoped spacing and existing motion, not an independent controller', () => {
  assert.match(css, /padding-inline-start: min\(calc\(32 \* var\(--to-rem-func\)\), 12%\)/);
  assert.match(css, /background-color: var\(--jwsnj-color-base-lightgreen\)/);
  assert.doesNotMatch(css, /white-space:\s*nowrap|transition: all|figma\.com/);
  assert.match(readFileSync(theme('css/style.css'), 'utf8'), /@import '\.\/project\/course_faq\.css';/);
  assert.match(readFileSync(theme('js/common.js'), 'utf8'), /\.block-editor_wrap details\.wp-block-details/);
});
