<?php
/**
 * Preschool timetable. Figma: PC 696:6037 / SP 839:4726.
 * Empty title, texts, and photos omit the matching piece. All empty omits the block.
 */
defined('ABSPATH') || exit;

$heading = is_string($args['heading'] ?? null) ? trim($args['heading']) : '';
$items = array_values(array_filter(is_array($args['items'] ?? null) ? $args['items'] : [], static function ($item) {
  return is_string($item) && trim($item) !== '';
}));
$photos = [];
foreach (is_array($args['photos'] ?? null) ? $args['photos'] : [] as $photo) {
  $src = is_array($photo) && is_string($photo['src'] ?? null) ? trim($photo['src']) : '';
  if ($src === '') {
    continue;
  }
  $photos[] = [
    'src' => $src,
    'alt' => is_array($photo) && is_string($photo['alt'] ?? null) ? $photo['alt'] : '',
  ];
  if (count($photos) === 2) {
    break;
  }
}
if ($heading === '' && !$items && !$photos) {
  return;
}
$standalone = !empty($args['standalone']);
$photo_count = count($photos);
?>
<?php if ($standalone) : ?>
<section class="jwsnj_courseAnnual jwsnj_courseAnnual--timetableOnly block-editor_wrap">
  <div class="jwsnj_courseAnnual_inner">
<?php endif; ?>
    <div class="jwsnj_courseTimetable">
      <?php if ($heading !== '') : ?>
        <h2 class="jwsnj_courseTimetable_title"><?php echo esc_html($heading); ?></h2>
      <?php endif; ?>
      <?php if ($items || $photos) : ?>
        <div class="jwsnj_courseTimetable_body<?php echo $photo_count === 0 ? ' is-textOnly' : ''; ?><?php echo $photo_count === 1 ? ' is-onePhoto' : ''; ?>">
          <?php if ($items) : ?>
            <ul class="jwsnj_courseTimetable_list">
              <?php foreach ($items as $item) : ?>
                <li class="jwsnj_courseTimetable_item"><?php echo esc_html($item); ?></li>
              <?php endforeach; ?>
            </ul>
          <?php endif; ?>
          <?php if ($photos) : ?>
            <div class="jwsnj_courseTimetable_photos" data-count="<?php echo esc_attr((string) $photo_count); ?>">
              <?php foreach ($photos as $photo) : ?>
                <img src="<?php echo esc_url($photo['src']); ?>" alt="<?php echo esc_attr($photo['alt']); ?>" loading="lazy" decoding="async">
              <?php endforeach; ?>
            </div>
          <?php endif; ?>
        </div>
      <?php endif; ?>
    </div>
<?php if ($standalone) : ?>
  </div>
</section>
<?php endif; ?>
