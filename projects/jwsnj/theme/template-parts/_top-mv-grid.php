<?php
$valid_mv_id = static function ($value) {
  if (!is_int($value) && !is_string($value)) {
    return 0;
  }
  return filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) ?: 0;
};
$mv_attachment = static function ($id, $eager, $sizes) {
  return wp_get_attachment_image($id, 'full', false, [
    'class' => 'jwsnj_topMv_image',
    'loading' => $eager ? 'eager' : 'lazy',
    'decoding' => 'async',
    'fetchpriority' => $eager ? 'high' : 'auto',
    'sizes' => $sizes,
  ]);
};
$mv_still = static function ($file, $eager, $sizes) {
  $bus = $file === 'img_mv-06.webp' ? ' is-still-bus' : '';
  return '<img class="jwsnj_topMv_image' . $bus . '" src="' . esc_url(get_theme_file_uri('images/top/' . $file)) . '" alt="" decoding="async" fetchpriority="' . esc_attr($eager ? 'high' : 'auto') . '" sizes="' . esc_attr($sizes) . '">';
};
$mv_ids = static function ($row, $name, $count) use ($valid_mv_id) {
  $ids = [];
  for ($index = 1; $index <= $count; $index++) {
    $id = $valid_mv_id($row[$name . $index] ?? 0);
    if (!$id || !wp_attachment_is_image($id)) {
      return [];
    }
    $ids[] = $id;
  }
  return $ids;
};
$mv_blocks = ['sp' => [], 'pc' => []];
$mv_still_only = !function_exists('get_field');
if ($mv_still_only) {
  $mv_blocks = [
    'sp' => [
      ['img_mv-01.webp', 'img_mv-02.webp', 'img_mv-03.webp', 'img_mv-06.webp'],
      ['img_mv-02.webp', 'img_mv-03.webp', 'img_mv-04.webp', 'img_mv-05.webp'],
    ],
    'pc' => [
      ['img_mv-01.webp', 'img_mv-02.webp', 'img_mv-03.webp'],
      ['img_mv-04.webp', 'img_mv-05.webp', 'img_mv-06.webp'],
    ],
  ];
} else {
  $mv_post_id = get_queried_object_id();
  if (!$mv_post_id && function_exists('is_front_page') && is_front_page()) {
    $mv_post_id = (int) get_option('page_on_front');
  }
  if (!$mv_post_id) {
    $mv_post_id = get_the_ID();
  }
  foreach (['sp' => 4, 'pc' => 3] as $device => $count) {
    $rows = get_field('top_slider_' . $device, $mv_post_id);
    foreach (is_array($rows) ? $rows : [] as $row) {
      $ids = is_array($row) ? $mv_ids($row, 'img_' . $device . '_', $count) : [];
      if ($ids) {
        $mv_blocks[$device][] = $ids;
      }
    }
  }
}
$visit_visible = true;
if (function_exists('get_field')) {
  $visit_flag = get_field('top_visit_visible');
  if ($visit_flag === false || $visit_flag === 0 || $visit_flag === '0') {
    $visit_visible = false;
  }
}
if (!$mv_blocks['sp'] && !$mv_blocks['pc'] && !$visit_visible) {
  return;
}
$mv_sizes = [
  'sp' => ['182px', '182px', '182px', '375px'],
  'pc' => ['330px', '330px', '330px'],
];
?>
<div class="jwsnj_topMv">
  <div class="jwsnj_topMv_stage">
    <div class="jwsnj_topMv_viewport">
      <div class="jwsnj_topMv_track" id="jwsnj_topMv_track">
        <?php foreach ($mv_blocks as $device => $blocks) : ?>
          <?php foreach ($blocks as $block_index => $sources) : ?>
            <?php $layout = $block_index % 2 === 0 ? 'a' : 'b'; ?>
            <ul class="jwsnj_topMv_grid is-layout-<?php echo esc_attr($layout); ?> is-device-<?php echo esc_attr($device); ?>">
              <?php foreach ($sources as $slot => $source) : ?>
                <?php
                $eager = $device === 'sp' && $block_index === 0 && $slot === 0;
                $sizes = $device === 'pc' && $slot === 2 && $layout === 'b' ? '680px' : $mv_sizes[$device][$slot];
                $image = $mv_still_only ? $mv_still($source, $eager, $sizes) : $mv_attachment($source, $eager, $sizes);
                if ($image === '') {
                  continue;
                }
                ?>
                <li class="jwsnj_topMv_item is-<?php echo esc_attr($device); ?> is-<?php echo esc_attr($device . '-' . ($slot + 1)); ?>"><?php echo $image; // WordPress-generated or theme still markup. ?></li>
              <?php endforeach; ?>
            </ul>
          <?php endforeach; ?>
        <?php endforeach; ?>
      </div>
    </div>
    <?php
    if ($visit_visible) :
      $visit_text = function_exists('get_field') ? get_field('top_visit_text') : null;
      if (!is_string($visit_text) || trim($visit_text) === '') {
        $visit_text = function_exists('get_field') ? '' : "編入・学校見学は\nこちら";
      }
      $visit_url = function_exists('get_field') ? get_field('top_visit_url') : '';
      $visit_href = '';
      if (is_string($visit_url)) {
        $visit_url = trim($visit_url);
        if ($visit_url !== '' && $visit_url !== '#') {
          $visit_href = esc_url($visit_url);
        }
      }
      $visit_external = function_exists('get_field') && in_array('はい', (array) get_field('top_visit_target'), true);
      $visit_icon_id = function_exists('get_field') ? get_field('top_visit_icon') : 0;
      $visit_icon_id = (is_int($visit_icon_id) || is_string($visit_icon_id))
        ? filter_var($visit_icon_id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]])
        : 0;
      $visit_icon = ($visit_icon_id && function_exists('wp_attachment_is_image') && wp_attachment_is_image($visit_icon_id))
        ? wp_get_attachment_image($visit_icon_id, 'full', false, ['alt' => '', 'decoding' => 'async'])
        : '';
      if ($visit_icon === '' && !function_exists('get_field')) {
        $visit_icon = '<img src="' . esc_url(get_theme_file_uri('images/common/ico_school.svg')) . '" width="40" height="37" alt="">';
      }
      $visit_text_empty = trim((string) $visit_text) === '';
      if ($visit_text_empty && $visit_icon === '' && function_exists('get_field')) {
        $visit_visible = false;
      }
    ?>
    <?php if ($visit_visible) : ?>
    <a class="jwsnj_topMv_visit"<?php if ($visit_href !== '') : ?> href="<?php echo $visit_href; ?>"<?php echo $visit_external ? ' target="_blank" rel="noopener noreferrer"' : ''; ?><?php endif; ?>>
      <span class="jwsnj_topMv_visitFace">
        <?php echo $visit_icon; // Theme icon or a WordPress attachment. ?>
        <span class="jwsnj_topMv_visitLabel"><?php echo str_replace(["\r\n", "\r", "\n"], '<br>', esc_html($visit_text)); ?></span>
        <span class="jwsnj_topMv_visitArrow" aria-hidden="true"></span>
      </span>
    </a>
    <?php endif; ?>
    <?php endif; ?>
  </div>
</div>
