<?php
// Adapter for the SPEC course fields. Presentation stays in _top-course-view.php.
// Field group: acf/json/group_jwsnj_top_course.json (Human-Approved: acf-json, 2026-11-27).
$rows = function_exists('get_field') ? get_field('top_course-01') : [];
$items = [];
foreach (is_array($rows) ? $rows : [] as $row) {
  if (!is_array($row)) {
    continue;
  }
  $title = is_string($row['title'] ?? null) ? trim($row['title']) : '';
  if ($title === '') {
    continue;
  }
  $raw_id = $row['img'] ?? 0;
  $image_id = (is_int($raw_id) || is_string($raw_id))
    ? filter_var($raw_id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]])
    : 0;
  $image = ($image_id && function_exists('wp_attachment_is_image') && wp_attachment_is_image($image_id))
    ? wp_get_attachment_image($image_id, 'large', false, [
      'loading' => 'lazy',
      'decoding' => 'async',
      'sizes' => '(min-width: 67.5rem) 293px, 251px',
    ])
    : '';
  $items[] = [
    'title' => $title,
    'text' => is_string($row['text'] ?? null) ? trim($row['text']) : '',
    'url' => is_string($row['url'] ?? null) ? trim($row['url']) : '',
    'new_tab' => in_array('はい', (array) ($row['target'] ?? []), true),
    'image_html' => $image,
  ];
}
if (!$items && !function_exists('get_field')) {
  // Figma sample copy and the five stored course photos. Editor rows replace them.
  $samples = [
    ['img_course-preschool.webp', '幼児部', '行事や活動を通して、日本語や日本の文化に親しみます。'],
    ['img_course-elementary.webp', '初等部', '日本の学習指導要領に基づき、日本の文化や伝統行事も体験します。'],
    ['img_course-junior.webp', '中等部', '日本の学習指導要領に基づき学習し、日本文化への理解を深めます。'],
    ['img_course-high.webp', '高等部', '日本の教科書を活用し、国際社会で生かせる学びを広げます。'],
    ['img_course-international.webp', '国際学級', '日本語を学びながら、日本の文化や生活習慣への知識を深めます。'],
  ];
  foreach ($samples as $sample) {
    $items[] = [
      'title' => $sample[1],
      'text' => $sample[2],
      'url' => '',
      'new_tab' => false,
      'image_html' => '<img src="' . esc_url(get_theme_file_uri('images/top/' . $sample[0])) . '" alt="">',
    ];
  }
}
get_template_part('template-parts/_top-course-view', null, ['items' => $items]);
