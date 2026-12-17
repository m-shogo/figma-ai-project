<?php
/**
 * Annual events, new preschool design.
 * Figma: GDdZXhlpKbjkcC2uRQjQah PC 664:5089 / SP 839:4691.
 * The former timetable slot (PC 696:6037) is the page block-editor body.
 */
defined('ABSPATH') || exit;

$events = array_values(array_filter(is_array($args['events'] ?? null) ? $args['events'] : [], static function ($event) {
  return is_array($event)
    && is_string($event['title'] ?? null) && trim($event['title']) !== ''
    && is_string($event['text'] ?? null) && trim($event['text']) !== '';
}));
$show_editor = !empty($args['show_editor']);
$heading = is_string($args['heading'] ?? null) ? trim($args['heading']) : '';
$heading_en = is_string($args['heading_en'] ?? null) ? trim($args['heading_en']) : '';
$intro = is_string($args['intro'] ?? null) ? trim($args['intro']) : '';
if (!$events && $heading === '' && $heading_en === '' && $intro === '' && !$show_editor) {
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
    <?php if ($show_editor) : ?>
      <div class="jwsnj_courseAnnual_editor">
        <?php the_content(); ?>
      </div>
    <?php endif; ?>
  </div>
</section>
