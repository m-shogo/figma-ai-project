<?php
/**
 * Plugin Name: JWSNJ Preschool local preview (QA only)
 * Install only in a local disposable environment, never in production.
 */
defined('ABSPATH') || exit;
if (wp_get_environment_type() !== 'local' ||
  !in_array(wp_parse_url(home_url(), PHP_URL_HOST), ['127.0.0.1', 'localhost'], true)) {
  return;
}
add_filter('jwsnj_preschool_content', static function (array $course): array {
  if (($_GET['jwsnj_preschool_preview'] ?? null) !== '1' ||
    !is_page_template('templates/template-course-preschool.php') || post_password_required()) {
    return $course;
  }
  require_once __DIR__ . '/jwsnj-preschool-preview/fixture.php';
  return jwsnj_preschool_preview_data($course, static function ($name) {
    return content_url('mu-plugins/jwsnj-preschool-preview/assets/' . $name);
  });
});
