<?php
// Non-post archives and singles. The photo is the existing option page_img-{type}.
// The English line is that post type slug. Posts stay on the News visual.
$jwsnj_type_args = isset($args) && is_array($args) ? $args : [];
$jwsnj_type = function_exists('get_current_post_type') ? get_current_post_type() : get_post_type();
if (is_array($jwsnj_type)) {
  $jwsnj_type = (string) reset($jwsnj_type);
}
$jwsnj_type = is_string($jwsnj_type) ? sanitize_key($jwsnj_type) : '';
if ($jwsnj_type === 'post') {
  $jwsnj_type = '';
}
$jwsnj_title = function_exists('get_archive_title') ? get_archive_title() : '';
if (!$jwsnj_title) {
  $jwsnj_posts_page = (int) get_option('page_for_posts');
  $jwsnj_title = $jwsnj_posts_page ? get_the_title($jwsnj_posts_page) : '';
}
$jwsnj_image_id = ($jwsnj_type !== '' && function_exists('get_field')) ? (int) get_field('page_img-' . $jwsnj_type, 'option') : 0;
get_template_part('template-parts/_fixed-page-visual', null, [
  'title' => (string) $jwsnj_title,
  'english' => $jwsnj_type,
  'image_id' => $jwsnj_image_id,
  'heading' => (($jwsnj_type_args['heading'] ?? '') === 'p') ? 'p' : 'h1',
]);
get_template_part('template-parts/_breadCrumb');
