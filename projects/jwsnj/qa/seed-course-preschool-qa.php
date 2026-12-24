<?php
// Isolated, disposable WordPress only; never assign a real school page.
if (!defined('WP_CLI') || !WP_CLI || wp_get_environment_type() !== 'local'
  || wp_parse_url(home_url(), PHP_URL_HOST) !== '127.0.0.1'
  || getenv('JWSNJ_COURSE_QA_DISPOSABLE') !== '1') {
  throw new RuntimeException('disposable preschool fixture only');
}
if (!function_exists('update_field')) {
  throw new RuntimeException('preschool ACF fields required');
}
$template = 'templates/template-course.php';
if (!array_key_exists($template, wp_get_theme()->get_page_templates(null, 'page'))) {
  throw new RuntimeException('preschool template not registered');
}

require_once ABSPATH . 'wp-admin/includes/file.php';
require_once ABSPATH . 'wp-admin/includes/media.php';
require_once ABSPATH . 'wp-admin/includes/image.php';

$sideload = static function ($relative, $option) {
  $filename = basename($relative);
  $attachment = (int) get_option($option, 0);
  if ($attachment && (!wp_attachment_is_image($attachment) ||
    get_post_meta($attachment, '_jwsnj_preschool_qa_media', true) !== '1')) {
    throw new RuntimeException('refusing to reuse non-fixture preschool media');
  }
  if (!$attachment) {
    $source = get_theme_file_path($relative);
    $tmp = wp_tempnam($filename);
    if (!$tmp || !is_readable($source) || !copy($source, $tmp)) {
      throw new RuntimeException('existing preschool fixture media unavailable');
    }
    $attachment = media_handle_sideload(['name' => $filename, 'tmp_name' => $tmp], 0, 'Preschool QA ' . $filename);
    if (is_wp_error($attachment)) {
      @unlink($tmp);
      throw new RuntimeException($attachment->get_error_message());
    }
    update_post_meta($attachment, '_jwsnj_preschool_qa_media', '1');
    update_option($option, $attachment, false);
  }
  if (!wp_attachment_is_image($attachment)) {
    throw new RuntimeException('preschool fixture attachment image unavailable');
  }
  return $attachment;
};

$sample = require get_theme_file_path('template-parts/course/preschool-content.php');
$media = [];
foreach ([
  'flow' => 'images/top/ico_flow.svg',
  'fee' => 'images/top/ico_fee.svg',
  'intro' => 'images/course/img_preschool-intro.webp',
  'feature_01' => 'images/course/img_preschool-feature-01.svg',
  'feature_02' => 'images/course/img_preschool-feature-02.svg',
  'feature_03' => 'images/course/img_preschool-feature-03.svg',
  'schedule_bus' => 'images/course/img_preschool-schedule-bus.webp',
  'schedule_crafts' => 'images/course/img_preschool-schedule-crafts.webp',
  'schedule_festival' => 'images/course/img_preschool-schedule-festival.webp',
  'schedule_desk' => 'images/course/img_preschool-schedule-desk.webp',
  'annual_entrance' => 'images/course/img_preschool-annual-entrance.webp',
  'annual_tanabata' => 'images/course/img_preschool-annual-tanabata.webp',
  'annual_festival' => 'images/course/img_preschool-annual-festival.webp',
  'annual_excursion' => 'images/course/img_preschool-annual-excursion.webp',
  'timetable_outdoors' => 'images/course/img_preschool-timetable-outdoors.webp',
  'timetable_classroom' => 'images/course/img_preschool-timetable-classroom.webp',
] as $key => $relative) {
  $media[$key] = $sideload($relative, 'jwsnj_preschool_qa_media_' . $key);
}

$fill = static function ($id) use ($sample, $media) {
  update_field('field_jwsnj_course_preschool_mv_visible', 1, $id);
  update_field('field_jwsnj_course_preschool_mv_heading', $sample['intro']['heading'], $id);
  update_field('field_jwsnj_course_preschool_mv_heading_en', $sample['intro']['heading_en'], $id);
  update_field('field_jwsnj_course_preschool_mv_lead', $sample['intro']['lead'], $id);
  update_field('field_jwsnj_course_preschool_mv_description', $sample['intro']['description'], $id);
  update_field('field_jwsnj_course_preschool_mv_grades', array_map(static function ($text) {
    return ['text' => $text];
  }, $sample['intro']['grades']), $id);
  update_field('field_jwsnj_course_preschool_mv_links', [
    ['icon' => $media['flow'], 'title' => $sample['intro']['links'][0]['label'], 'url' => '', 'target' => []],
    ['icon' => $media['fee'], 'title' => $sample['intro']['links'][1]['label'], 'url' => '', 'target' => []],
  ], $id);
  update_field('field_jwsnj_course_preschool_mv_photo', $media['intro'], $id);
  update_field('field_jwsnj_course_preschool_features_visible', 1, $id);
  update_field('field_jwsnj_course_preschool_features_title', $sample['features']['heading'], $id);
  $feature_media = [$media['feature_01'], $media['feature_02'], $media['feature_03']];
  update_field('field_jwsnj_course_preschool_features_cards', array_map(static function ($card, $index) use ($feature_media) {
    return ['img' => $feature_media[$index], 'title' => $card['title'], 'text' => $card['text']];
  }, $sample['features']['cards'], array_keys($sample['features']['cards'])), $id);
  update_field('field_jwsnj_course_preschool_schedule_visible', 1, $id);
  update_field('field_jwsnj_course_preschool_schedule_title', $sample['schedule']['heading'], $id);
  update_field('field_jwsnj_course_preschool_schedule_entries', array_map(static function ($entry) {
    return [
      'time' => $entry['time'],
      'title' => $entry['title'] ?? '',
      'text' => $entry['text'],
    ];
  }, $sample['schedule']['entries']), $id);
  update_field('field_jwsnj_course_preschool_schedule_photos', [
    ['img' => $media['schedule_bus']],
    ['img' => $media['schedule_crafts']],
    ['img' => $media['schedule_festival']],
    ['img' => $media['schedule_desk']],
  ], $id);
  update_field('field_jwsnj_course_preschool_schedule_note', $sample['schedule']['note'], $id);
  update_field('field_jwsnj_course_preschool_annual_visible', 1, $id);
  update_field('field_jwsnj_course_preschool_annual_title', $sample['annual']['heading'], $id);
  update_field('field_jwsnj_course_preschool_annual_title_en', $sample['annual']['heading_en'], $id);
  update_field('field_jwsnj_course_preschool_annual_description', $sample['annual']['intro'], $id);
  $annual_media = [$media['annual_entrance'], $media['annual_tanabata'], $media['annual_festival'], $media['annual_excursion']];
  update_field('field_jwsnj_course_preschool_annual_cards', array_map(static function ($event, $index) use ($annual_media) {
    return ['img' => $annual_media[$index], 'label' => $event['title'], 'text' => $event['text']];
  }, $sample['annual']['events'], array_keys($sample['annual']['events'])), $id);
  update_field('field_jwsnj_course_preschool_timetable_visible', 1, $id);
  update_field('field_jwsnj_course_preschool_timetable_title', $sample['timetable']['heading'], $id);
  update_field('field_jwsnj_course_preschool_timetable_items', array_map(static function ($text) {
    return ['text' => $text];
  }, $sample['timetable']['items']), $id);
  update_field('field_jwsnj_course_preschool_timetable_photos', [
    ['img' => $media['timetable_outdoors']],
    ['img' => $media['timetable_classroom']],
  ], $id);
  update_field('field_jwsnj_course_preschool_faq_visible', 1, $id);
  $faq = [];
  foreach ($sample['faq']['items'] as $item) {
    $faq[] = [
      'question' => $item['question'],
      'answer' => $item['answer'] ?? '',
    ];
  }
  update_field('field_jwsnj_course_preschool_faq_items', $faq, $id);
  update_field('field_jwsnj_course_preschool_cta_visible', 1, $id);
  update_field('field_jwsnj_course_preschool_cta_title', $sample['cta']['heading'], $id);
  update_field('field_jwsnj_course_preschool_cta_buttons', array_map(static function ($link) {
    return [
      'title' => $link['label'],
      'url' => '',
      'target' => [],
      'color' => $link['color'] ?? 'contact',
    ];
  }, $sample['cta']['links']), $id);
};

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
  $fill($id);
  echo wp_json_encode(['preschoolSeed' => 'PASS', 'variant' => $variant, 'id' => $id]) . PHP_EOL;
}
