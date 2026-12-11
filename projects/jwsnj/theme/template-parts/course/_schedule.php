<?php
/**
 * Course schedule presentation; caller owns the content and images.
 * Figma: GDdZXhlpKbjkcC2uRQjQah PC 685:5614 / SP 836:4524.
 */
defined('ABSPATH') || exit;

$entries = array_values(array_filter(is_array($args['entries'] ?? null) ? $args['entries'] : [], static function ($entry) {
  return is_array($entry) && !empty($entry['time']) && (!empty($entry['title']) || !empty($entry['text']));
}));
$photos = array_values(array_filter(is_array($args['photos'] ?? null) ? $args['photos'] : [], static function ($photo) {
  return is_array($photo) && !empty($photo['src']) && esc_url($photo['src']) !== '';
}));
if (!$entries) {
  return;
}
?>
<section class="jwsnj_courseSchedule" aria-label="<?php echo esc_attr($args['heading'] ?? '幼児部の一日'); ?>">
  <h2 class="jwsnj_courseSchedule_heading">
    <span><?php echo esc_html($args['heading'] ?? '幼児部の一日'); ?></span>
    <span class="jwsnj_courseSchedule_headingEn" lang="en">SCHEDULE</span>
  </h2>
  <div class="jwsnj_courseSchedule_inner">
    <ol class="jwsnj_courseSchedule_timeline">
      <?php foreach ($entries as $entry) : ?>
        <li class="jwsnj_courseSchedule_entry">
          <span class="jwsnj_courseSchedule_time"><?php echo esc_html($entry['time']); ?></span>
          <span class="jwsnj_courseSchedule_dot" aria-hidden="true"></span>
          <div class="jwsnj_courseSchedule_entryContent">
            <?php if (!empty($entry['title'])) : ?>
              <p class="jwsnj_courseSchedule_entryTitle"><?php echo esc_html($entry['title']); ?></p>
            <?php endif; ?>
            <?php if (!empty($entry['text'])) : ?>
              <p class="jwsnj_courseSchedule_entryText"><?php echo esc_html($entry['text']); ?></p>
            <?php endif; ?>
          </div>
        </li>
      <?php endforeach; ?>
    </ol>
    <?php if (!empty($args['note'])) : ?>
      <p class="jwsnj_courseSchedule_note"><span aria-hidden="true">※</span><?php echo esc_html($args['note']); ?></p>
    <?php endif; ?>
    <?php if ($photos) : ?>
      <div class="jwsnj_courseSchedule_photos">
        <?php foreach ($photos as $photo) : ?>
          <figure class="jwsnj_courseSchedule_photo">
            <img src="<?php echo esc_url($photo['src']); ?>" alt="<?php echo esc_attr($photo['alt'] ?? ''); ?>" loading="lazy" decoding="async">
          </figure>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
  </div>
</section>
