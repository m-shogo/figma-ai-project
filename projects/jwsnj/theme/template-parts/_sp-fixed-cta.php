<?php
// Phone-only bottom bar, Figma 510:2300. Desktop keeps the separate header CTAs.
// Destinations are still unconfirmed, so these are not links.
// Footer padding-bottom reserves the in-flow space under the fixed bar.
$sp_fixed_ctas = [
  ['admission', '入学案内'],
  ['parents', '保護者専用'],
  ['recruit', '採用情報'],
];
?>
<div class="jwsnj_spCta">
  <?php foreach ($sp_fixed_ctas as [$type, $label]) : ?>
    <a class="jwsnj_spCta-link is-<?php echo esc_attr($type); ?>">
      <span class="jwsnj_spCta-icon"><img src="<?php echo esc_url(get_template_directory_uri() . '/images/common/ico_' . $type . '.svg'); ?>" alt="" width="20" height="20" decoding="async"></span>
      <span class="jwsnj_spCta-label"><?php echo esc_html($label); ?></span>
    </a>
  <?php endforeach; ?>
</div>
