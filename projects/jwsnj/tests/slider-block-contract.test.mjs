// Figma parts slider PC 344:1139 / SP 442:3073. Human 2026-12-04: ACF block, image + caption only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const phpPath = fileURLToPath(new URL('../theme/acf/blocks/slider.php', import.meta.url));
const css = readFileSync(new URL('../theme/css/blocks/wp-block-slider-style.css', import.meta.url), 'utf8');
const js = readFileSync(new URL('../theme/js/common.js', import.meta.url), 'utf8');
const field = readFileSync(new URL('../theme/inc/field.php', import.meta.url), 'utf8');
const group = JSON.parse(readFileSync(new URL('../theme/acf/json/group_custom_block_slider.json', import.meta.url), 'utf8'));
const sliderJs = js.slice(js.indexOf('const initContentSliders'), js.indexOf('initContentSliders();'));

const render = rows => execFileSync('php', ['-r', `
  $GLOBALS["jwsnj_slider_fixture"] = json_decode(${JSON.stringify(JSON.stringify(rows))}, true);
  $GLOBALS["jwsnj_slider_index"] = -1;
  function have_rows($name) {
    return $name === "jwsnj_slider" && ($GLOBALS["jwsnj_slider_index"] + 1) < count($GLOBALS["jwsnj_slider_fixture"]);
  }
  function the_row() { $GLOBALS["jwsnj_slider_index"]++; }
  function get_sub_field($name) {
    $row = $GLOBALS["jwsnj_slider_fixture"][$GLOBALS["jwsnj_slider_index"]] ?? array();
    return $row[$name] ?? "";
  }
  function absint($value) { return abs((int) $value); }
  function esc_attr($value) { return htmlspecialchars((string) $value, ENT_QUOTES, "UTF-8"); }
  function esc_html($value) { return htmlspecialchars((string) $value, ENT_QUOTES, "UTF-8"); }
  function wp_get_attachment_image($id, $size, $icon, $attr) {
    if ((int) $id === 99) return "";
    $class = htmlspecialchars((string) ($attr["class"] ?? ""), ENT_QUOTES, "UTF-8");
    return "<img src=\\"image-" . (int) $id . ".webp\\" class=\\"" . $class . "\\" alt=\\"写真\\">";
  }
  include ${JSON.stringify(phpPath)};
`], {encoding: 'utf8'});

test('slider block repeats only an image and a caption', () => {
  const repeater = group.fields[0];
  assert.equal(repeater.name, 'jwsnj_slider');
  assert.deepEqual(repeater.sub_fields.map(field => field.name), ['image', 'caption']);
  assert.equal(repeater.sub_fields[0].type, 'image');
  assert.equal(repeater.sub_fields[0].return_format, 'id');
  assert.equal(repeater.sub_fields[1].type, 'textarea');
  assert.equal(group.location[0][0].value, 'acf/slider');
  assert.match(field, /'name'\s*=>\s*'slider'/);
  assert.match(field, /acf\/blocks\/slider\.php/);
  assert.match(field, /'name'\s*=>\s*'slider'[\s\S]*?'mode'\s*=>\s*'edit'/);
  assert.match(field, /function custom_allowed_block_types_all[\s\S]+?'acf\/slider',/);
  assert.doesNotMatch(css, /figma\.com/);
});

test('zero or invalid images render nothing, and one image stays still', () => {
  assert.equal(render([]).trim(), '');
  assert.equal(render([{image: 0, caption: '空'}]).trim(), '');
  assert.equal(render([{image: 99, caption: '欠番'}]).trim(), '');
  const one = render([{image: 7, caption: '　'}]);
  assert.match(one, /class="jwsnj_slider_image"/);
  assert.doesNotMatch(one, /figcaption|jwsnj_slider_controls|data-jwsnj-slider/);
  const caption = render([{image: 7, caption: '1行目\n2行目'}]);
  assert.match(caption, /<figcaption class="jwsnj_slider_caption">1行目<br>\s*2行目<\/figcaption>/);
  assert.doesNotMatch(caption, /<button/);
});

test('two images get previous and next controls and skip a blank row', () => {
  const markup = render([
    {image: 1, caption: '一枚目'},
    {image: '', caption: '画像なし'},
    {image: 2, caption: ''},
  ]);
  assert.equal(markup.match(/<img /g).length, 2);
  assert.equal(markup.match(/<figcaption/g).length, 2);
  assert.match(markup, /<figcaption class="jwsnj_slider_caption" aria-hidden="true"><\/figcaption>/);
  assert.match(markup, /data-jwsnj-slider-controls hidden/);
  assert.match(markup, /aria-label="前の画像"/);
  assert.match(markup, /aria-label="次の画像"/);
  assert.match(markup, /aria-controls="jwsnj_slider_list-1"/);
  assert.doesNotMatch(markup, /autoplay|href=/);
});

test('slider frame follows the parts catalog and the arrows follow TOP', () => {
  assert.match(css, /aspect-ratio: 335 \/ 223/);
  assert.match(css, /aspect-ratio: 660 \/ 439/);
  assert.match(css, /border-radius: calc\(10 \* var\(--to-rem-func\)\)/);
  assert.match(css, /\.jwsnj_slider_figure \{[\s\S]*gap: calc\(20 \* var\(--to-rem-func\)\)/);
  assert.match(css, /font-size: calc\(12 \* var\(--to-rem-func\)\)/);
  assert.match(css, /line-height: 1\.6/);
  assert.match(css, /font-size: calc\(14 \* var\(--to-rem-func\)\)/);
  assert.match(css, /line-height: 1\.5/);
  assert.match(css, /letter-spacing: 0\.05em/);
  assert.match(css, /width: calc\(40 \* var\(--to-rem-func\)\)/);
  assert.match(css, /background: var\(--color-accent\)/);
  assert.match(css, /content: '\\f061'/);
  assert.match(css, /\.jwsnj_slider_prev::before \{ transform: rotate\(180deg\); \}/);
  assert.match(css, /&\[hidden\] \{ display: none; \}/);
  assert.match(css, /border: 1px solid var\(--color-accent\)/);
  assert.match(css, /&:hover:not\(:disabled, \[aria-disabled='true'\]\) \{\s*color: var\(--color-accent\);\s*background: var\(--color-secondary\);\s*border-color: var\(--color-accent\);/);
  assert.doesNotMatch(css, /opacity: 0\.72/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /> \.jwsnj_slider \{/);
  assert.match(css, /\.jwsnj_slider_prev \{ transform: translateX\(-50%\); \}/);
  assert.match(css, /\.jwsnj_slider_next \{ transform: translateX\(50%\); \}/);
  assert.match(sliderJs, /loop: true/);
  assert.doesNotMatch(sliderJs, /rewind/);
  assert.match(sliderJs, /slidesPerView: 1/);
  assert.match(sliderJs, /fitCaptions/);
  assert.match(sliderJs, /speed: reduced\.matches \? 0 : 300/);
  assert.doesNotMatch(sliderJs, /autoplay|autoHeight/);
});
