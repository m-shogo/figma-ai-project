<?php
// Dedicated disposable fixture; never rewrite the parts catalogue or school pages.
if (
  !defined('WP_CLI') || !WP_CLI || wp_get_environment_type() !== 'local' ||
  wp_parse_url(home_url(), PHP_URL_HOST) !== '127.0.0.1' ||
  getenv('JWSNJ_PARTS_QA_DISPOSABLE') !== '1'
) {
  throw new RuntimeException('disposable heading fixture only');
}

$variants = [
  'plain' => [[], '', ''],
  'color' => [['style' => ['color' => ['text' => '#185a91']]], 'has-text-color', 'color:#185a91'],
  'background' => [['style' => ['color' => ['background' => '#e5f2f5']]], 'has-background', 'background-color:#e5f2f5'],
  'small' => [['fontSize' => 'small'], 'has-small-font-size', ''],
  'medium' => [['fontSize' => 'medium'], 'has-medium-font-size', ''],
  'large' => [['fontSize' => 'large'], 'has-large-font-size', ''],
  'x-large' => [['fontSize' => 'x-large'], 'has-x-large-font-size', ''],
  'explicit-margin' => [['style' => ['spacing' => ['margin' => ['top' => '48px']]]], '', 'margin-top:48px'],
];
$content = '';
foreach ([2, 3, 4] as $level) {
  foreach ($variants as $name => [$attributes, $class, $style]) {
    $anchor = "qa-heading-{$level}-{$name}";
    $heading = ['level' => $level, 'anchor' => $anchor];
    $content .= '<!-- wp:heading ' . wp_json_encode($heading) . " -->\n";
    $content .= "<h{$level} class=\"wp-block-heading\" id=\"{$anchor}\">見出し H{$level} {$name} 長い見出しの折り返し確認</h{$level}>\n<!-- /wp:heading -->\n\n";
    $content .= '<!-- wp:paragraph' . ($attributes ? ' ' . wp_json_encode($attributes) : '') . " -->\n<p";
    if ($class !== '') $content .= ' class="' . esc_attr($class) . '"';
    if ($style !== '') $content .= ' style="' . esc_attr($style) . '"';
    $content .= ">本文 LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890</p>\n<!-- /wp:paragraph -->\n\n";
  }
}
$blocks = array_values(array_filter(parse_blocks($content), function ($block) {
  if ($block['blockName'] !== null) return true;
  if (trim($block['innerHTML']) !== '') throw new RuntimeException('unexpected freeform');
  return false;
}));
$registry = WP_Block_Type_Registry::get_instance();
if (count($blocks) !== 48) throw new RuntimeException('unexpected block count');
foreach ($blocks as $i => $block) {
  $expected = $i % 2 === 0 ? 'core/heading' : 'core/paragraph';
  if ($block['blockName'] !== $expected || !$registry->is_registered($expected)) {
    throw new RuntimeException('unexpected block type');
  }
}
$option = 'jwsnj_native_heading_support_qa_page_id';
$marker = '_jwsnj_native_heading_support_qa';
$page = (int) get_option($option, 0);
if ($page && (get_post_type($page) !== 'page' || get_post_meta($page, $marker, true) !== '1')) {
  throw new RuntimeException('refusing to overwrite a non-fixture page');
}
$data = ['post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'JWSNJ Native Heading Support QA', 'post_content' => wp_slash($content)];
if ($page) {
  $data['ID'] = $page;
  $page = wp_update_post($data, true);
} else {
  $page = wp_insert_post($data, true);
}
if (is_wp_error($page) || !$page) throw new RuntimeException('fixture save failed');
update_post_meta($page, $marker, '1');
update_option($option, $page, false);
if (get_post_field('post_content', $page, 'raw') !== $content) throw new RuntimeException('fixture content changed');
echo wp_json_encode(['nativeHeadingSupportSeed' => 'PASS', 'page' => $page, 'pairs' => 24]) . PHP_EOL;
