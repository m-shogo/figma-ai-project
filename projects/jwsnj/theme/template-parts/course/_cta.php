<?php
/**
 * Preschool applicants CTA. Figma PC 689:5796 / SP 839:4904.
 */
defined('ABSPATH') || exit;
$background = is_string($args['background'] ?? null) ? esc_url($args['background']) : '';
$heading = is_string($args['heading'] ?? null) ? trim($args['heading']) : '';
$description = is_string($args['description'] ?? null) ? $args['description'] : '';
$links = array_values(array_filter(is_array($args['links'] ?? null) ? $args['links'] : [], static function ($link) {
  return is_array($link) && is_string($link['label'] ?? null) && trim($link['label']) !== '';
}));
?>
<section class="jwsnj_courseApplicants block-editor_wrap">
  <?php if ($background !== '') : ?>
    <div class="jwsnj_courseApplicants_background" aria-hidden="true">
      <img src="<?php echo $background; ?>" alt="" loading="lazy" decoding="async">
    </div>
  <?php endif; ?>
  <div class="jwsnj_courseApplicants_inner">
    <?php if ($heading !== '') : ?>
      <h2 class="jwsnj_courseApplicants_heading">
        <span><?php echo str_replace("\n", '<br class="jwsnj_courseApplicants_headingBreak">', esc_html($heading)); ?></span>
        <span class="jwsnj_courseApplicants_headingEn" lang="en">FOR APPLICANTS</span>
      </h2>
    <?php endif; ?>
    <?php if (trim($description) !== '') : ?>
      <p class="jwsnj_courseApplicants_description"><?php echo nl2br(esc_html($description), false); ?></p>
    <?php endif; ?>
    <?php if ($links) : ?>
      <div class="jwsnj_courseApplicants_buttons wp-block-buttons">
        <?php foreach ($links as $index => $link) : ?>
          <?php
          $href = is_string($link['href'] ?? null) && trim($link['href']) !== '' && trim($link['href']) !== '#' ? esc_url($link['href']) : '';
          $new_tab = !empty($link['new_tab']);
          $color = is_string($link['color'] ?? null) ? $link['color'] : '';
          $tone = $color === 'admission' || ($color === '' && $index !== 0) ? ' is-admission' : ' is-contact';
          ?>
          <div class="wp-block-button has-custom-width jwsnj_courseApplicants_button<?php echo $tone; ?>">
            <a class="wp-block-button__link has-text-align-center"<?php if ($href !== '') : ?> href="<?php echo $href; ?>"<?php endif; ?><?php if ($href !== '' && $new_tab) : ?> target="_blank" rel="noopener noreferrer"<?php endif; ?>><?php echo esc_html($link['label']); ?></a>
          </div>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
  </div>
</section>
