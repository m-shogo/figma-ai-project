<?php
// Disposable test-only shortcode. No real address or external request.
if (wp_get_environment_type() !== 'local' || !str_contains(home_url(), '127.0.0.1:')) return;
add_shortcode('jwsnj_qa_render_count', function () {
  static $calls = 0;
  return '<span id="qa-render-count" data-count="' . (++$calls) . '"></span>';
});
add_shortcode('jwsnj_qa_postal', function () {
  return '<div class="h-adr"><span class="p-country-name" hidden>Japan</span><label>Postal QA<input class="p-postal-code" type="text"></label></div>';
});


// Explicit QA-only route for the existing presentation fixture. This file is
// installed as an MU plugin only by the disposable runtime workflow.
add_action('get_template_part_template-parts/_top-about-cards', static function ($slug, $name, $args) {
  if (!is_front_page() || ($_GET['jwsnj_about_qa'] ?? null) !== '1' ||
    !empty($args['items'])) {
    return;
  }
  $fixture_home = (int) get_option('jwsnj_top_news_qa_home', 0);
  if (!$fixture_home || get_queried_object_id() !== $fixture_home ||
    get_post_meta($fixture_home, '_jwsnj_top_news_qa', true) !== '1') {
    return;
  }
  // Render the actual template with the existing QA data; the original
  // empty-args call then returns without output. No database or CMS writes.
  $items = require '/project/tests/fixtures/top-about.php';
  load_template(get_theme_file_path('template-parts/_top-about-cards.php'), false, ['items' => $items]);
}, 10, 3);
