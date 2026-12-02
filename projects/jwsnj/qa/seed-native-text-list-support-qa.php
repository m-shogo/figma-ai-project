<?php
// Separate opt-in fixture; never update the existing parts catalogue or school data.
if (
  !defined('WP_CLI') || !WP_CLI || wp_get_environment_type() !== 'local' ||
  wp_parse_url(home_url(), PHP_URL_HOST) !== '127.0.0.1' ||
  getenv('JWSNJ_PARTS_QA_DISPOSABLE') !== '1'
) {
  throw new RuntimeException('disposable parts fixture only');
}

$content = <<<'HTML'
<!-- wp:paragraph {"anchor":"qa-native-support-plain"} -->
<p id="qa-native-support-plain">通常本文 LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890</p>
<!-- /wp:paragraph -->

<!-- wp:paragraph {"anchor":"qa-native-support-color","style":{"color":{"text":"#185a91"}},"fontSize":"large"} -->
<p id="qa-native-support-color" class="has-text-color has-large-font-size" style="color:#185a91">文字色とサイズ LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890</p>
<!-- /wp:paragraph -->

<!-- wp:paragraph {"anchor":"qa-native-support-background","style":{"color":{"text":"#ffffff","background":"#24364a"}},"fontSize":"small"} -->
<p id="qa-native-support-background" class="has-text-color has-background has-small-font-size" style="color:#ffffff;background-color:#24364a">背景と文字色 LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890</p>
<!-- /wp:paragraph -->

<!-- wp:list {"anchor":"qa-native-support-list","ordered":true,"start":10,"style":{"color":{"text":"#185a91"}}} -->
<ol id="qa-native-support-list" start="10" class="wp-block-list has-text-color" style="color:#185a91"><!-- wp:list-item -->
<li>色付き番号リスト LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890<!-- wp:list {"style":{"color":{"text":"#803c71"}}} -->
<ul class="wp-block-list has-text-color" style="color:#803c71"><!-- wp:list-item -->
<li>入れ子独自色 LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890</li>
<!-- /wp:list-item --></ul>
<!-- /wp:list --></li>
<!-- /wp:list-item -->

<!-- wp:list-item -->
<li>次の番号項目</li>
<!-- /wp:list-item --></ol>
<!-- /wp:list -->

<!-- wp:paragraph {"anchor":"qa-native-support-after"} -->
<p id="qa-native-support-after">通常色に戻る本文 LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890</p>
<!-- /wp:paragraph -->
HTML;

$registry = WP_Block_Type_Registry::get_instance();
$names = [];
$check = function ($blocks) use (&$check, &$names, $registry) {
  foreach ($blocks as $block) {
    $name = $block['blockName'];
    if ($name === null) {
      if (trim($block['innerHTML']) !== '') {
        throw new RuntimeException('unexpected freeform content');
      }
    } else {
      if (!in_array($name, ['core/paragraph', 'core/list', 'core/list-item'], true) || !$registry->is_registered($name)) {
        throw new RuntimeException('unexpected or unregistered block: ' . $name);
      }
      $names[$name] = ($names[$name] ?? 0) + 1;
    }
    $check($block['innerBlocks']);
  }
};
$check(parse_blocks($content));
if ($names !== ['core/paragraph' => 4, 'core/list' => 2, 'core/list-item' => 3]) {
  throw new RuntimeException('unexpected fixture block counts');
}

$option = 'jwsnj_native_text_list_support_qa_page_id';
$marker = '_jwsnj_native_text_list_support_qa';
$page = (int) get_option($option, 0);
if ($page && (get_post_type($page) !== 'page' || get_post_meta($page, $marker, true) !== '1')) {
  throw new RuntimeException('refusing to overwrite a non-fixture page');
}
$data = [
  'post_type' => 'page',
  'post_status' => 'publish',
  'post_title' => 'JWSNJ Native Text List Support QA',
  'post_content' => wp_slash($content),
];
if ($page) {
  $data['ID'] = $page;
  $page = wp_update_post($data, true);
} else {
  $page = wp_insert_post($data, true);
}
if (is_wp_error($page) || !$page) {
  throw new RuntimeException('fixture save failed');
}
update_post_meta($page, $marker, '1');
update_option($option, $page, false);
if (get_post_field('post_content', $page, 'raw') !== $content) {
  throw new RuntimeException('fixture content changed on save');
}
echo wp_json_encode(['nativeTextListSupportSeed' => 'PASS', 'page' => $page, 'registeredBlocks' => $names]) . PHP_EOL;
