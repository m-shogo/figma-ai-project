<?php
/**
 * Annual events and timetable, new preschool design.
 * Figma: GDdZXhlpKbjkcC2uRQjQah PC 664:5089 / SP 839:4691.
 */
defined('ABSPATH') || exit;

$events = array_values(array_filter(is_array($args['events'] ?? null) ? $args['events'] : [], static function ($event) {
  return is_array($event)
    && is_string($event['title'] ?? null) && trim($event['title']) !== ''
    && is_string($event['text'] ?? null) && trim($event['text']) !== '';
}));
$timetable = array_values(array_filter(is_array($args['timetable'] ?? null) ? $args['timetable'] : [], static function ($row) {
  return is_string($row) && trim($row) !== '';
}));
$photos = array_values(array_filter(is_array($args['photos'] ?? null) ? $args['photos'] : [], static function ($photo) {
  return is_array($photo) && is_string($photo['src'] ?? null) && esc_url($photo['src']) !== '';
}));
if (!$events && !$timetable) {
  return;
}
?>
<section class="jwsnj_courseAnnual block-editor_wrap">
  <div class="jwsnj_courseAnnual_inner">
    <div class="jwsnj_courseAnnual_intro">
      <div class="jwsnj_courseAnnual_heading wp-block-group is-style-jwsnj-course-heading">
        <h2 class="wp-block-heading">年間行事</h2>
        <p lang="en">ANNUAL EVENT</p>
      </div>
      <?php if (is_string($args['intro'] ?? null) && trim($args['intro']) !== '') : ?>
        <p class="jwsnj_courseAnnual_description"><?php echo esc_html($args['intro']); ?></p>
      <?php endif; ?>
    </div>
    <?php if ($events) : ?>
      <div class="jwsnj_courseAnnual_events">
        <?php foreach ($events as $event) : ?>
          <?php $src = is_string($event['src'] ?? null) ? esc_url($event['src']) : ''; ?>
          <article class="jwsnj_courseAnnual_event">
            <div class="jwsnj_courseAnnual_visual<?php echo $src !== '' ? ' has-photo' : ''; ?>">
              <?php if ($src !== '') : ?>
                <img src="<?php echo $src; ?>" alt="<?php echo esc_attr(is_string($event['alt'] ?? null) ? $event['alt'] : ''); ?>" loading="lazy" decoding="async">
              <?php endif; ?>
              <h3 class="jwsnj_courseAnnual_label<?php echo ($event['label_size'] ?? null) === 'large' ? ' is-large' : ''; ?>"><?php echo esc_html($event['title']); ?></h3>
            </div>
            <p class="jwsnj_courseAnnual_eventText"><?php echo nl2br(esc_html($event['text']), false); ?></p>
          </article>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
    <?php if ($timetable) : ?>
      <div class="jwsnj_courseAnnual_timetable">
        <h3 class="jwsnj_courseAnnual_timetableHeading">時間割</h3>
        <div class="jwsnj_courseAnnual_timetableBody">
          <ul class="jwsnj_courseAnnual_rows">
            <?php foreach ($timetable as $row) : ?>
              <li class="jwsnj_courseAnnual_row"><?php echo esc_html($row); ?></li>
            <?php endforeach; ?>
          </ul>
          <?php if ($photos) : ?>
            <div class="jwsnj_courseAnnual_photos">
              <?php foreach ($photos as $photo) : ?>
                <?php
                $crop = $photo['crop'] ?? '';
                $crop_class = $crop === 'start' ? ' is-start' : ($crop === 'end' ? ' is-end' : '');
                ?>
                <img class="jwsnj_courseAnnual_photo<?php echo $crop_class; ?>" src="<?php echo esc_url($photo['src']); ?>" alt="<?php echo esc_attr(is_string($photo['alt'] ?? null) ? $photo['alt'] : ''); ?>" loading="lazy" decoding="async">
              <?php endforeach; ?>
            </div>
          <?php endif; ?>
        </div>
      </div>
    <?php endif; ?>
  </div>
</section>
