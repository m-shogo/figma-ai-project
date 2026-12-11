<?php
/**
 * Preschool applicants CTA. Figma PC 689:5796 / SP 839:4904.
 */
defined('ABSPATH') || exit;
$background = is_string($args['background'] ?? null) ? esc_url($args['background']) : '';
?>
<section class="jwsnj_courseApplicants block-editor_wrap">
  <?php if ($background !== '') : ?>
    <div class="jwsnj_courseApplicants_background" aria-hidden="true">
      <img src="<?php echo $background; ?>" alt="" loading="lazy" decoding="async">
    </div>
  <?php endif; ?>
  <div class="jwsnj_courseApplicants_inner">
    <h2 class="jwsnj_courseApplicants_heading">
      <span><?php echo str_replace("\n", '<br class="jwsnj_courseApplicants_headingBreak">', esc_html($args['heading'])); ?></span>
      <span class="jwsnj_courseApplicants_headingEn" lang="en">FOR APPLICANTS</span>
    </h2>
    <p class="jwsnj_courseApplicants_description"><?php echo nl2br(esc_html($args['description']), false); ?></p>
    <div class="jwsnj_courseApplicants_buttons wp-block-buttons">
      <?php foreach ($args['links'] as $index => $link) : ?>
        <?php $href = is_string($link['href'] ?? null) && trim($link['href']) !== '#' ? esc_url($link['href']) : ''; ?>
        <div class="wp-block-button has-custom-width jwsnj_courseApplicants_button<?php echo $index === 0 ? ' is-contact' : ' is-admission'; ?>">
          <a class="wp-block-button__link has-text-align-center"<?php if ($href !== '') : ?> href="<?php echo $href; ?>"<?php endif; ?>><?php echo esc_html($link['label']); ?></a>
        </div>
      <?php endforeach; ?>
    </div>
  </div>
</section>
