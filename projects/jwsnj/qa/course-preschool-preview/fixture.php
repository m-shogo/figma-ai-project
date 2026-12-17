<?php
/**
 * Explicit QA preview data. Never loaded by the normal theme.
 * Only absent images are filled; known official images remain untouched.
 */
function jwsnj_preschool_preview_data(array $course, callable $asset): array {
  $image = static function ($name) use ($asset) {
    return ['src' => $asset($name . '.svg'), 'alt' => ''];
  };
  if (empty($course['intro']['photo'])) {
    $course['intro']['photo'] = $asset('intro.svg');
  }
  if (empty($course['features']['badge'])) {
    $course['features']['badge'] = $asset('badge.svg');
  }
  foreach ($course['features']['cards'] as $i => &$card) {
    if (empty($card['src']) && $i < 3) {
      $card['src'] = $asset('feature-' . ($i + 1) . '.svg');
    }
  }
  unset($card);
  foreach (['bus', 'crafts', 'festival', 'desk'] as $i => $name) {
    if (empty($course['schedule']['photos'][$i]['src'])) {
      $course['schedule']['photos'][$i] = $image('schedule-' . $name);
    }
  }
  ksort($course['schedule']['photos']);
  $names = ['entrance', 'tanabata', 'festival', 'excursion'];
  foreach ($course['annual']['events'] as $i => &$event) {
    if (empty($event['src']) && isset($names[$i])) {
      $event['src'] = $asset('annual-' . $names[$i] . '.svg');
    }
  }
  unset($event);
  if (empty($course['cta']['background'])) {
    $course['cta']['background'] = $asset('cta.svg');
  }
  return $course;
}
