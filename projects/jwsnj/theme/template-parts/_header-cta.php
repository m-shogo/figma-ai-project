<?php
// Figma fixed presentation; destination URLs remain unconfirmed.
// Keep registered WordPress menus separate from these three display-only CTAs.
$header_ctas = [
  ['admission', '入学案内', 26],
  ['parents', '保護者専用', 26],
  ['recruit', '採用情報', 27],
];
?>
<div class="gn_cta">
  <?php foreach ($header_ctas as [$type, $label, $size]) : ?>
    <a class="gn_cta-link gn_cta-<?php echo esc_attr($type); ?>">
      <span class="gn_cta-icon"><img src="<?php echo esc_url(get_template_directory_uri() . '/images/common/ico_' . $type . '.svg'); ?>" alt="" width="<?php echo esc_attr($size); ?>" height="<?php echo esc_attr($size); ?>" decoding="async"></span>
      <span class="gn_cta-label"><?php echo esc_html($label); ?></span>
    </a>
  <?php endforeach; ?>
</div>
