<?php
/**
 * Map Human-approved preschool ACF fields onto the course presentation data.
 * Empty ACF values stay empty. Do not restore Figma copy, dummy text, or theme images.
 */
defined('ABSPATH') || exit;

function jwsnj_preschool_acf_text($value) {
  return is_string($value) ? trim($value) : '';
}

function jwsnj_preschool_acf_image_url($value) {
  if (is_numeric($value)) {
    $id = (int) $value;
    if ($id > 0 && function_exists('wp_get_attachment_image_url')) {
      $url = wp_get_attachment_image_url($id, 'full');
      return is_string($url) ? $url : '';
    }
  }
  if (is_array($value) && is_string($value['url'] ?? null)) {
    return trim($value['url']);
  }
  return is_string($value) ? trim($value) : '';
}

function jwsnj_preschool_acf_rows($value) {
  return is_array($value) ? $value : [];
}

function jwsnj_preschool_acf_visible($name) {
  if (!function_exists('get_field')) {
    return true;
  }
  $value = get_field($name);
  if ($value === null || $value === '') {
    return true;
  }
  return (bool) (int) $value;
}

function jwsnj_preschool_section_flags() {
  return [
    'intro' => jwsnj_preschool_acf_visible('course_preschool_mv_visible'),
    'features' => jwsnj_preschool_acf_visible('course_preschool_features_visible'),
    'schedule' => jwsnj_preschool_acf_visible('course_preschool_schedule_visible'),
    'annual' => jwsnj_preschool_acf_visible('course_preschool_annual_visible'),
    'editor' => jwsnj_preschool_acf_visible('course_preschool_editor_visible'),
    'faq' => jwsnj_preschool_acf_visible('course_preschool_faq_visible'),
    'cta' => jwsnj_preschool_acf_visible('course_preschool_cta_visible'),
  ];
}

function jwsnj_preschool_has_editor_content() {
  if (!function_exists('get_post')) {
    return false;
  }
  $post = get_post();
  $raw = is_object($post) && is_string($post->post_content ?? null) ? $post->post_content : '';
  if (trim($raw) === '') {
    return false;
  }
  $plain = function_exists('wp_strip_all_tags') ? wp_strip_all_tags($raw) : strip_tags($raw);
  if (trim(html_entity_decode($plain, ENT_QUOTES, 'UTF-8')) !== '') {
    return true;
  }
  return (bool) preg_match('~<(?:img|iframe|video|audio|figure|table|svg|picture)\b~i', $raw);
}

function jwsnj_preschool_filled_text($value) {
  return is_string($value) && trim($value) !== '';
}

function jwsnj_preschool_annual_has_content(array $annual) {
  if (jwsnj_preschool_filled_text($annual['heading'] ?? null)
    || jwsnj_preschool_filled_text($annual['heading_en'] ?? null)
    || jwsnj_preschool_filled_text($annual['intro'] ?? null)) {
    return true;
  }
  foreach (is_array($annual['events'] ?? null) ? $annual['events'] : [] as $event) {
    if (is_array($event)
      && jwsnj_preschool_filled_text($event['title'] ?? null)
      && jwsnj_preschool_filled_text($event['text'] ?? null)) {
      return true;
    }
  }
  return false;
}

function jwsnj_preschool_empty_acf_slots(array $course) {
  $course['intro']['heading'] = '';
  $course['intro']['heading_en'] = '';
  $course['intro']['lead'] = '';
  $course['intro']['description'] = '';
  $course['intro']['grades'] = [];
  $course['intro']['links'] = [];
  $course['intro']['photo'] = '';
  $course['features']['heading'] = '';
  $course['features']['cards'] = [];
  $course['schedule']['heading'] = '';
  $course['schedule']['entries'] = [];
  $course['schedule']['photos'] = [];
  $course['schedule']['note'] = '';
  $course['annual']['heading'] = '';
  $course['annual']['heading_en'] = '';
  $course['annual']['intro'] = '';
  $course['annual']['events'] = [];
  $course['faq']['items'] = [];
  $course['cta']['heading'] = '';
  return $course;
}

function jwsnj_preschool_design_flag(array $rows, $index, $key) {
  $row = $rows[$index] ?? null;
  return is_array($row) && is_string($row[$key] ?? null) ? $row[$key] : '';
}

function jwsnj_preschool_apply_acf(array $course) {
  if (!function_exists('get_field')) {
    return $course;
  }

  $design = $course;
  $course = jwsnj_preschool_empty_acf_slots($course);

  $course['intro']['heading'] = jwsnj_preschool_acf_text(get_field('course_preschool_mv_heading'));
  $course['intro']['heading_en'] = jwsnj_preschool_acf_text(get_field('course_preschool_mv_heading_en'));
  $course['intro']['lead'] = jwsnj_preschool_acf_text(get_field('course_preschool_mv_lead'));
  $course['intro']['description'] = jwsnj_preschool_acf_text(get_field('course_preschool_mv_description'));

  $grades = [];
  foreach (jwsnj_preschool_acf_rows(get_field('course_preschool_mv_grades')) as $row) {
    $text = is_array($row) ? jwsnj_preschool_acf_text($row['text'] ?? '') : '';
    if ($text !== '') {
      $grades[] = $text;
    }
  }
  $course['intro']['grades'] = $grades;

  $links = [];
  foreach (jwsnj_preschool_acf_rows(get_field('course_preschool_mv_links')) as $row) {
    if (!is_array($row)) {
      continue;
    }
    $label = jwsnj_preschool_acf_text($row['title'] ?? '');
    if ($label === '') {
      continue;
    }
    $links[] = [
      'label' => $label,
      'icon' => jwsnj_preschool_acf_image_url($row['icon'] ?? ''),
      'href' => jwsnj_preschool_acf_text($row['url'] ?? ''),
      'new_tab' => in_array('はい', (array) ($row['target'] ?? []), true),
    ];
  }
  $course['intro']['links'] = $links;
  $course['intro']['photo'] = jwsnj_preschool_acf_image_url(get_field('course_preschool_mv_photo'));

  $course['features']['heading'] = jwsnj_preschool_acf_text(get_field('course_preschool_features_title'));
  $cards = [];
  foreach (jwsnj_preschool_acf_rows(get_field('course_preschool_features_cards')) as $index => $row) {
    if (!is_array($row)) {
      continue;
    }
    $title = jwsnj_preschool_acf_text($row['title'] ?? '');
    $text = jwsnj_preschool_acf_text($row['text'] ?? '');
    if ($title === '' || $text === '') {
      continue;
    }
    $card = [
      'src' => jwsnj_preschool_acf_image_url($row['img'] ?? ''),
      'title' => $title,
      'text' => $text,
    ];
    $title_size = jwsnj_preschool_design_flag($design['features']['cards'] ?? [], $index, 'title_size');
    if ($title_size !== '') {
      $card['title_size'] = $title_size;
    }
    $cards[] = $card;
  }
  $course['features']['cards'] = $cards;

  $course['schedule']['heading'] = jwsnj_preschool_acf_text(get_field('course_preschool_schedule_title'));
  $entries = [];
  foreach (jwsnj_preschool_acf_rows(get_field('course_preschool_schedule_entries')) as $index => $row) {
    if (!is_array($row)) {
      continue;
    }
    $time = jwsnj_preschool_acf_text($row['time'] ?? '');
    $title = jwsnj_preschool_acf_text($row['title'] ?? '');
    $text = jwsnj_preschool_acf_text($row['text'] ?? '');
    if ($time === '' || ($title === '' && $text === '')) {
      continue;
    }
    $entry = ['time' => $time, 'text' => $text];
    if ($title !== '') {
      $entry['title'] = $title;
    }
    $mobile_type = jwsnj_preschool_design_flag($design['schedule']['entries'] ?? [], $index, 'mobile_type');
    if ($mobile_type !== '') {
      $entry['mobile_type'] = $mobile_type;
    }
    $entries[] = $entry;
  }
  $course['schedule']['entries'] = $entries;
  $photos = [];
  foreach (jwsnj_preschool_acf_rows(get_field('course_preschool_schedule_photos')) as $row) {
    $src = is_array($row) ? jwsnj_preschool_acf_image_url($row['img'] ?? '') : '';
    if ($src !== '') {
      $photos[] = ['src' => $src];
    }
  }
  $course['schedule']['photos'] = $photos;
  $schedule_note = get_field('course_preschool_schedule_note');
  $schedule_note = is_string($schedule_note) ? trim($schedule_note) : '';
  $schedule_note_plain = function_exists('wp_strip_all_tags') ? wp_strip_all_tags($schedule_note) : strip_tags($schedule_note);
  $course['schedule']['note'] = ($schedule_note !== '' && trim($schedule_note_plain) !== '') ? $schedule_note : '';

  $course['annual']['heading'] = jwsnj_preschool_acf_text(get_field('course_preschool_annual_title'));
  $course['annual']['heading_en'] = jwsnj_preschool_acf_text(get_field('course_preschool_annual_title_en'));
  $course['annual']['intro'] = jwsnj_preschool_acf_text(get_field('course_preschool_annual_description'));
  $events = [];
  foreach (jwsnj_preschool_acf_rows(get_field('course_preschool_annual_cards')) as $index => $row) {
    if (!is_array($row)) {
      continue;
    }
    $label = jwsnj_preschool_acf_text($row['label'] ?? '');
    $text = jwsnj_preschool_acf_text($row['text'] ?? '');
    if ($label === '' || $text === '') {
      continue;
    }
    $event = [
      'title' => $label,
      'text' => $text,
      'src' => jwsnj_preschool_acf_image_url($row['img'] ?? ''),
    ];
    $label_size = jwsnj_preschool_design_flag($design['annual']['events'] ?? [], $index, 'label_size');
    if ($label_size !== '') {
      $event['label_size'] = $label_size;
    }
    $events[] = $event;
  }
  $course['annual']['events'] = $events;

  $faq = [];
  foreach (jwsnj_preschool_acf_rows(get_field('course_preschool_faq_items')) as $row) {
    if (!is_array($row)) {
      continue;
    }
    $question = jwsnj_preschool_acf_text($row['question'] ?? '');
    $answer = is_string($row['answer'] ?? null) ? trim($row['answer']) : '';
    $plain = function_exists('wp_strip_all_tags') ? wp_strip_all_tags($answer) : strip_tags($answer);
    if ($question === '' || $answer === '' || trim($plain) === '') {
      continue;
    }
    $item = ['question' => $question, 'answer' => $answer];
    if (!$faq) {
      $item['open'] = true;
    }
    $faq[] = $item;
  }
  $course['faq']['items'] = $faq;

  $course['cta']['heading'] = jwsnj_preschool_acf_text(get_field('course_preschool_cta_title'));

  return $course;
}
