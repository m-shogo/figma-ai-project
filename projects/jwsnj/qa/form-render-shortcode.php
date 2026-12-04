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


// Notice presentation fixture only. Do not override an enabled CMS section,
// change ACF values, or install this helper outside the disposable runtime.
add_action('get_template_part_template-parts/_top-notice', static function ($slug, $name, $args) {
  $mode = $_GET['jwsnj_notice_qa'] ?? null;
  if (!is_front_page() || !in_array($mode, ['single', 'multiple'], true) ||
    isset($args['notice_rows']) || (function_exists('get_field') && get_field('top_notice_select'))) {
    return;
  }
  $fixture_home = (int) get_option('jwsnj_top_news_qa_home', 0);
  $fixture_archive = (int) get_option('jwsnj_top_news_qa_archive', 0);
  if (!$fixture_home || get_queried_object_id() !== $fixture_home ||
    get_post_meta($fixture_home, '_jwsnj_top_news_qa', true) !== '1' ||
    !$fixture_archive || (int) get_option('page_for_posts') !== $fixture_archive ||
    get_post_meta($fixture_archive, '_jwsnj_top_news_qa', true) !== '1') {
    return;
  }
  $sample = [
    'date' => '20260127',
    'textarea' => '<a href="' . esc_url(get_permalink($fixture_archive)) . '">急募！現在教員の欠員に伴い、担任をしていただける方を募集します</a>',
  ];
  $notice_rows = [$sample];
  if ($mode === 'multiple') {
    $notice_rows[] = ['date' => '20260231', 'textarea' => '長いお知らせ LongEditableNoticeWithoutSpaces1234567890LongEditableNoticeWithoutSpaces1234567890<br>次の行'];
    $notice_rows[] = ['date' => '', 'textarea' => '日付のないお知らせ'];
    $notice_rows[] = ['none' => ['_hide'], 'textarea' => 'Hidden row'];
    $notice_rows[] = ['textarea' => '<br>'];
  }
  load_template(get_theme_file_path('template-parts/_top-notice.php'), false, ['notice_rows' => $notice_rows]);
}, 10, 3);

// Only constrain the real TOP secondary query for explicit sparse fixture
// requests. No post mutation, no ACF override, no global production filter.
add_action('get_template_part_template-parts/_top-news', static function () {
  $mode = $_GET['jwsnj_news_qa'] ?? null;
  if (!is_front_page() || !in_array($mode, ['empty', 'single'], true)) {
    return;
  }
  $fixture_home = (int) get_option('jwsnj_top_news_qa_home', 0);
  if (!$fixture_home || get_queried_object_id() !== $fixture_home ||
    get_post_meta($fixture_home, '_jwsnj_top_news_qa', true) !== '1') {
    return;
  }
  $fixture_post = (int) get_option('jwsnj_top_news_qa_post_5', 0);
  if (!$fixture_post || get_post_type($fixture_post) !== 'post' ||
    get_post_status($fixture_post) !== 'publish' ||
    get_post_meta($fixture_post, '_jwsnj_top_news_qa', true) !== '1') {
    throw new RuntimeException('missing marked TOP News fixture post');
  }
  $filter = null;
  $filter = static function (WP_Query $query) use ($mode, $fixture_post, &$filter) {
    if ($query->is_main_query() || $query->get('post_type') !== 'post' ||
      $query->get('post_status') !== 'publish' ||
      (int) $query->get('posts_per_page') !== 5 ||
      !$query->get('ignore_sticky_posts') || !$query->get('no_found_rows')) {
      return;
    }
    remove_action('pre_get_posts', $filter);
    // An empty post__in array would select all posts in WordPress.
    $query->set('post__in', $mode === 'single' ? [$fixture_post] : [0]);
  };
  add_action('pre_get_posts', $filter);
});


// Feed the existing Course adapter only in the explicitly marked disposable
// request. The ordinary fallback remains untouched; no ACF data is saved.
add_action('get_template_part_template-parts/_top-course', static function () {
  if (!is_front_page() || ($_GET['jwsnj_course_qa'] ?? null) !== '1') {
    return;
  }
  $fixture_home = (int) get_option('jwsnj_top_news_qa_home', 0);
  $fixture_archive = (int) get_option('jwsnj_top_news_qa_archive', 0);
  if (!$fixture_home || get_queried_object_id() !== $fixture_home ||
    get_post_meta($fixture_home, '_jwsnj_top_news_qa', true) !== '1' ||
    !$fixture_archive || (int) get_option('page_for_posts') !== $fixture_archive ||
    get_post_meta($fixture_archive, '_jwsnj_top_news_qa', true) !== '1' ||
    !empty(get_post_meta($fixture_home, 'top_course-01', true))) {
    return;
  }
  $items = require '/project/tests/fixtures/top-course.php';
  $names = ['preschool', 'elementary', 'junior', 'high', 'international'];
  $rows = [];
  foreach ($names as $i => $name) {
    $id = (int) get_option('jwsnj_top_course_qa_media_' . $name, 0);
    if (!$id || !wp_attachment_is_image($id) || get_post_meta($id, '_jwsnj_top_course_qa_media', true) !== '1') {
      throw new RuntimeException('missing marked Course fixture attachment');
    }
    $rows[] = ['title' => $items[$i]['title'], 'text' => $items[$i]['text'], 'img' => $id,
      'url' => get_permalink($fixture_archive), 'target' => []];
  }
  $matches = static function ($post_id, $field) use ($fixture_home) {
    return (string) $post_id === (string) $fixture_home && ($field['name'] ?? '') === 'top_course-01';
  };
  // The disposable free ACF runtime does not provide an editable Pro repeater.
  // Supply formatted fixture rows to the real adapter, not a second rendered view.
  add_filter('acf/pre_load_value', static function ($value, $post_id, $field) use ($matches, $rows) {
    return $value === null && $matches($post_id, $field) ? $rows : $value;
  }, 10, 3);
  add_filter('acf/pre_format_value', static function ($check, $value, $post_id, $field) use ($matches, $rows) {
    return $check === null && $matches($post_id, $field) && $value === $rows ? $rows : $check;
  }, 10, 4);
});
