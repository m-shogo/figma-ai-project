<?php
// One repeater row is one block: four required phone images and three required PC images.
$mv_rows = function_exists('get_field') ? get_field('top_slider-01') : [];
$mv_field_empty = !is_array($mv_rows) || $mv_rows === [];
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
$mv_blocks = [];
foreach (is_array($mv_rows) ? $mv_rows : [] as $mv_row) {
  if (!is_array($mv_row)) {
    continue;
  }
  $sp_ids = $mv_ids($mv_row, 'img_sp_', 4);
  $pc_ids = $mv_ids($mv_row, 'img_pc_', 3);
  if (!$sp_ids || !$pc_ids) {
    continue;
  }
  $mv_blocks[] = ['sp' => $sp_ids, 'pc' => $pc_ids, 'still' => false];
}
if (!$mv_blocks && $mv_field_empty && !function_exists('get_field')) {
  $mv_blocks = [
    [
      'sp' => ['img_mv-01.webp', 'img_mv-02.webp', 'img_mv-03.webp', 'img_mv-06.webp'],
      'pc' => ['img_mv-01.webp', 'img_mv-02.webp', 'img_mv-03.webp'],
      'still' => true,
    ],
    [
      'sp' => ['img_mv-02.webp', 'img_mv-03.webp', 'img_mv-04.webp', 'img_mv-05.webp'],
      'pc' => ['img_mv-04.webp', 'img_mv-05.webp', 'img_mv-06.webp'],
      'still' => true,
    ],
  ];
}
$visit_visible = true;
if (function_exists('get_field')) {
  $visit_flag = get_field('top_visit_visible');
  if ($visit_flag === false || $visit_flag === 0 || $visit_flag === '0') {
    $visit_visible = false;
  }
}
if (!$mv_blocks && !$visit_visible) {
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
        <?php foreach ($mv_blocks as $block_index => $block) : ?>
          <?php $layout = $block_index % 2 === 0 ? 'a' : 'b'; ?>
          <ul class="jwsnj_topMv_grid is-layout-<?php echo esc_attr($layout); ?>">
            <?php foreach ($block['sp'] as $slot => $source) : ?>
              <?php
              $eager = $block_index === 0 && $slot === 0;
              $image = $block['still']
                ? $mv_still($source, $eager, $mv_sizes['sp'][$slot])
                : $mv_attachment($source, $eager, $mv_sizes['sp'][$slot]);
              if ($image === '') {
                continue;
              }
              ?>
              <li class="jwsnj_topMv_item is-sp is-sp-<?php echo esc_attr((string) ($slot + 1)); ?>"><?php echo $image; // WordPress-generated or theme still markup. ?></li>
            <?php endforeach; ?>
            <?php foreach ($block['pc'] as $slot => $source) : ?>
              <?php
              $sizes = $mv_sizes['pc'][$slot];
              if ($slot === 2 && $layout === 'b') {
                $sizes = '680px';
              }
              $image = $block['still']
                ? $mv_still($source, false, $sizes)
                : $mv_attachment($source, false, $sizes);
              if ($image === '') {
                continue;
              }
              ?>
              <li class="jwsnj_topMv_item is-pc is-pc-<?php echo esc_attr((string) ($slot + 1)); ?>"><?php echo $image; // WordPress-generated or theme still markup. ?></li>
            <?php endforeach; ?>
          </ul>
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
