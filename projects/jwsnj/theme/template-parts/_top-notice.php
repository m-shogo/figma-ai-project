<?php
// Normalize the existing row contract once, regardless of the data provider.
// Explicit template arguments support reuse; the ordinary TOP keeps its ACF owner.
$notices = [];
$append_notice = static function ($row) use (&$notices) {
  if (!is_array($row) || !empty($row['none'])) {
    return;
  }
  $body = wp_kses_post((string) ($row['textarea'] ?? ''));
  if (trim(wp_strip_all_tags($body)) === '') {
    return;
  }
  $raw_date = $row['date'] ?? null;
  $date = is_string($raw_date) && preg_match('/^\d{8}$/D', $raw_date)
    ? DateTimeImmutable::createFromFormat('!Ymd', $raw_date) : false;
  if ($date && $date->format('Ymd') !== $raw_date) {
    $date = false;
  }
  $notices[] = ['body' => $body, 'date' => $date];
};
if (isset($args['notice_rows']) && is_array($args['notice_rows'])) {
  foreach ($args['notice_rows'] as $notice_row) {
    $append_notice($notice_row);
  }
} else {
  if (!function_exists('get_field') || !function_exists('have_rows') || !get_field('top_notice_select')) {
    return;
  }
  while (have_rows('top_notice-01')) {
    the_row();
    if (get_sub_field('none')) {
      continue;
    }
    $append_notice([
      'textarea' => get_sub_field('textarea'),
      'date' => get_sub_field('date', false),
    ]);
  }
}
if (!$notices) {
  return;
}
$jwsnj_notice_slider = count($notices) >= 2;
?>
<section id="top_notice-01" class="top_notice-01" aria-labelledby="top-notice-heading">
  <div class="global_inner jwsnj_topNotice_inner">
    <div class="jwsnj_topNotice_box">
      <h2 id="top-notice-heading" class="jwsnj_topNotice_title"><span class="jwsnj_topNotice_bell" aria-hidden="true"></span><span class="jwsnj_topNotice_label">重要なお知らせ</span></h2>
      <?php if ($jwsnj_notice_slider) : ?>
        <div class="jwsnj_topNotice_viewport" data-notice-viewport>
      <?php endif; ?>
      <ul class="jwsnj_topNotice_list"<?php echo $jwsnj_notice_slider ? ' id="jwsnj_topNotice_list" data-notice-list' : ''; ?>>
        <?php foreach ($notices as $notice) : ?>
          <li<?php echo $jwsnj_notice_slider ? ' class="jwsnj_topNotice_item" data-notice-item' : ''; ?>>
            <?php if ($notice['date']) : ?>
              <time datetime="<?php echo esc_attr($notice['date']->format('Y-m-d')); ?>"><?php echo esc_html($notice['date']->format('Y.m.d')); ?></time>
            <?php endif; ?>
            <div class="jwsnj_topNotice_text"><?php echo $notice['body']; ?></div>
          </li>
        <?php endforeach; ?>
      </ul>
      <?php if ($jwsnj_notice_slider) : ?>
        </div>
        <div class="jwsnj_topNotice_controls" data-notice-controls hidden>
          <button type="button" class="jwsnj_topNotice_prev" data-notice-prev aria-controls="jwsnj_topNotice_list" aria-label="前のお知らせ"></button>
          <button type="button" class="jwsnj_topNotice_next" data-notice-next aria-controls="jwsnj_topNotice_list" aria-label="次のお知らせ"></button>
        </div>
      <?php endif; ?>
    </div>
  </div>
</section>
