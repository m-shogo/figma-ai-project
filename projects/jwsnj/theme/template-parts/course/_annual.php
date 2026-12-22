<?php
/**
 * Annual events, new preschool design.
 * Figma: GDdZXhlpKbjkcC2uRQjQah PC 664:5089 / SP 839:4691.
 * The timetable slot (PC 696:6037 / SP 839:4726) is ACF title, texts, and photos.
 */
defined('ABSPATH') || exit;

$events = array_values(array_filter(is_array($args['events'] ?? null) ? $args['events'] : [], static function ($event) {
  return is_array($event)
    && is_string($event['title'] ?? null) && trim($event['title']) !== ''
    && is_string($event['text'] ?? null) && trim($event['text']) !== '';
}));
$heading = is_string($args['heading'] ?? null) ? trim($args['heading']) : '';
$heading_en = is_string($args['heading_en'] ?? null) ? trim($args['heading_en']) : '';
$intro = is_string($args['intro'] ?? null) ? trim($args['intro']) : '';
$timetable = is_array($args['timetable'] ?? null) ? $args['timetable'] : [];
$has_timetable = !empty($args['show_timetable']);
if (!$events && $heading === '' && $heading_en === '' && $intro === '' && !$has_timetable) {
  return;
}
?>
<section class="jwsnj_courseAnnual block-editor_wrap">
  <div class="jwsnj_courseAnnual_inner">
    <?php if ($heading !== '' || $heading_en !== '' || $intro !== '') : ?>
      <div class="jwsnj_courseAnnual_intro">
        <?php if ($heading !== '' || $heading_en !== '') : ?>
          <div class="jwsnj_courseAnnual_heading wp-block-group is-style-jwsnj-course-heading">
            <?php if ($heading !== '') : ?>
              <h2 class="wp-block-heading"><?php echo esc_html($heading); ?></h2>
            <?php endif; ?>
            <?php if ($heading_en !== '') : ?>
              <p lang="en"><?php echo esc_html($heading_en); ?></p>
            <?php endif; ?>
          </div>
        <?php endif; ?>
        <?php if ($intro !== '') : ?>
          <p class="jwsnj_courseAnnual_description"><?php echo nl2br(esc_html($intro), false); ?></p>
        <?php endif; ?>
      </div>
    <?php endif; ?>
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
    <?php if ($has_timetable) : ?>
      <?php get_template_part('template-parts/course/_timetable', null, $timetable); ?>
    <?php endif; ?>
  </div>
</section>
