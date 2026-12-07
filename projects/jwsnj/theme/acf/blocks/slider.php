<?php
if (!function_exists('have_rows')) {
  return;
}
$jwsnj_slider_rows = array();
while (have_rows('jwsnj_slider')) {
  the_row();
  $image_id = absint(get_sub_field('image'));
  if ($image_id < 1) {
    continue;
  }
  $image = wp_get_attachment_image($image_id, 'large', false, array(
    'class' => 'jwsnj_slider_image',
    'sizes' => '(min-width: 67.5rem) 660px, 100vw',
  ));
  if (!is_string($image) || $image === '') {
    continue;
  }
  $caption = trim((string) get_sub_field('caption'));
  if (preg_match('/\A[\s\p{Z}]+\z/u', $caption) === 1) {
    $caption = '';
  }
  $jwsnj_slider_rows[] = array(
    'image' => $image,
    'caption' => $caption,
  );
}
if (!$jwsnj_slider_rows) {
  return;
}
static $jwsnj_slider_seq = 0;
$jwsnj_slider_seq++;
$list_id = 'jwsnj_slider_list-' . $jwsnj_slider_seq;
$multiple = count($jwsnj_slider_rows) > 1;
?>
<div class="jwsnj_slider"<?php if ($multiple) : ?> data-jwsnj-slider<?php endif; ?>>
  <div class="jwsnj_slider_viewport"<?php if ($multiple) : ?> data-jwsnj-slider-viewport<?php endif; ?>>
    <ul class="jwsnj_slider_list" id="<?php echo esc_attr($list_id); ?>"<?php if ($multiple) : ?> data-jwsnj-slider-list<?php endif; ?>>
      <?php foreach ($jwsnj_slider_rows as $row) : ?>
        <li class="jwsnj_slider_item"<?php if ($multiple) : ?> data-jwsnj-slider-item<?php endif; ?>>
          <figure class="jwsnj_slider_figure">
            <div class="jwsnj_slider_photo"><?php echo $row['image']; ?></div>
            <?php if ($row['caption'] !== '' || $multiple) : ?>
              <figcaption class="jwsnj_slider_caption"<?php if ($row['caption'] === '') : ?> aria-hidden="true"<?php endif; ?>><?php echo $row['caption'] !== '' ? nl2br(esc_html($row['caption']), false) : ''; ?></figcaption>
            <?php endif; ?>
          </figure>
        </li>
      <?php endforeach; ?>
    </ul>
  </div>
  <?php if ($multiple) : ?>
    <div class="jwsnj_slider_controls" data-jwsnj-slider-controls hidden>
      <button type="button" class="jwsnj_slider_prev" data-jwsnj-slider-prev aria-controls="<?php echo esc_attr($list_id); ?>" aria-label="前の画像"></button>
      <button type="button" class="jwsnj_slider_next" data-jwsnj-slider-next aria-controls="<?php echo esc_attr($list_id); ?>" aria-label="次の画像"></button>
    </div>
  <?php endif; ?>
</div>
