<?php
// Isolated, disposable WordPress only; never assign a real school page.
if (!defined('WP_CLI') || !WP_CLI || wp_get_environment_type() !== 'local'
  || wp_parse_url(home_url(), PHP_URL_HOST) !== '127.0.0.1'
  || getenv('JWSNJ_COURSE_QA_DISPOSABLE') !== '1') {
  throw new RuntimeException('disposable preschool fixture only');
}
$template = 'templates/template-course-preschool.php';
if (!array_key_exists($template, wp_get_theme()->get_page_templates(null, 'page'))) {
  throw new RuntimeException('preschool template not registered');
}
foreach (['public', 'protected'] as $variant) {
  $option = 'jwsnj_preschool_qa_' . $variant . '_id';
  $marker = '_jwsnj_preschool_qa';
  $id = (int) get_option($option, 0);
  if ($id && (get_post_type($id) !== 'page' || get_post_meta($id, $marker, true) !== $variant)) {
    throw new RuntimeException('refusing to update a non-fixture page');
  }
  $data = [
    'post_type' => 'page',
    'post_status' => 'publish',
    'post_title' => 'JWSNJ Preschool QA ' . $variant,
    'post_content' => '',
    'post_password' => $variant === 'protected' ? 'fixture-password' : '',
    'page_template' => $template,
  ];
  if ($id) {
    $data['ID'] = $id;
    $id = wp_update_post($data, true);
  } else {
    $id = wp_insert_post($data, true);
  }
  if (is_wp_error($id) || !$id) {
    throw new RuntimeException('preschool fixture save failed');
  }
  update_post_meta($id, $marker, $variant);
  update_option($option, $id, false);
  if (get_page_template_slug($id) !== $template) {
    throw new RuntimeException('preschool template assignment failed');
  }
  echo wp_json_encode(['preschoolSeed' => 'PASS', 'variant' => $variant, 'id' => $id]) . PHP_EOL;
}
