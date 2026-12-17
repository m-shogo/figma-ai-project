<?php
/**
 * New preschool feature cards; callers supply official image sources.
 * Figma: GDdZXhlpKbjkcC2uRQjQah PC 664:4889 / SP 825:4227.
 */
defined('ABSPATH') || exit;

$cards = array_values(array_filter(is_array($args['cards'] ?? null) ? $args['cards'] : [], static function ($card) {
  return is_array($card)
    && is_string($card['title'] ?? null) && trim($card['title']) !== ''
    && is_string($card['text'] ?? null) && trim($card['text']) !== '';
}));
if (!$cards) {
  return;
}
$badge = is_string($args['badge'] ?? null) ? esc_url($args['badge']) : '';
$heading = is_string($args['heading'] ?? null) ? trim($args['heading']) : '';
?>
<section class="jwsnj_courseFeatures block-editor_wrap">
  <div class="jwsnj_courseFeatures_inner">
    <?php if ($heading !== '') : ?>
      <div class="jwsnj_courseFeatures_heading wp-block-group is-style-jwsnj-course-heading">
        <h2 class="wp-block-heading"><?php echo esc_html($heading); ?></h2>
        <p lang="en">FEATURES</p>
      </div>
    <?php endif; ?>
    <div class="jwsnj_courseFeatures_cards wp-block-group is-style-jwsnj-course-features">
      <?php foreach ($cards as $index => $card) : ?>
        <?php $src = is_string($card['src'] ?? null) ? esc_url($card['src']) : ''; ?>
        <div class="jwsnj_courseFeatures_card wp-block-group">
          <?php if ($src !== '') : ?>
            <figure class="jwsnj_courseFeatures_illustration">
              <img src="<?php echo $src; ?>" alt="<?php echo esc_attr(is_string($card['alt'] ?? null) ? $card['alt'] : ''); ?>" loading="lazy" decoding="async">
            </figure>
          <?php endif; ?>
          <h3 class="wp-block-heading jwsnj_courseFeatures_title<?php echo ($card['title_size'] ?? null) === 'large' ? ' is-large' : ''; ?>">
            <span class="jwsnj_courseFeatures_number<?php echo $badge !== '' ? ' has-badge' : ''; ?>" aria-hidden="true">
              <?php if ($badge !== '') : ?>
                <img src="<?php echo $badge; ?>" width="32" height="30" alt="">
              <?php endif; ?>
              <span><?php echo esc_html((string) ($index + 1)); ?></span>
            </span>
            <span class="jwsnj_courseFeatures_titleText"><?php echo esc_html($card['title']); ?></span>
          </h3>
          <p class="jwsnj_courseFeatures_text"><?php echo nl2br(esc_html($card['text']), false); ?></p>
        </div>
      <?php endforeach; ?>
    </div>
  </div>
</section>
