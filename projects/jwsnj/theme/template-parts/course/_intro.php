<?php
/**
 * Preschool introduction. Figma PC 664:4819 / SP 825:4212.
 */
defined('ABSPATH') || exit;
$photo = is_string($args['photo'] ?? null) ? esc_url($args['photo']) : '';
$links = is_array($args['links'] ?? null) ? $args['links'] : [];
$grades = is_array($args['grades'] ?? null) ? $args['grades'] : [];
$heading = is_string($args['heading'] ?? null) ? trim($args['heading']) : '';
$heading_en = is_string($args['heading_en'] ?? null) ? trim($args['heading_en']) : '';
$lead = is_string($args['lead'] ?? null) ? $args['lead'] : '';
$lead_html = '';
$lead_parts = preg_split('~<span(?:\s+[^<>]*)?>([^<>]*)</span\s*>~i', $lead, -1, PREG_SPLIT_DELIM_CAPTURE);
foreach (is_array($lead_parts) ? $lead_parts : [$lead] as $index => $part) {
  $lead_html .= $index % 2 === 0 ? esc_html($part) : '<span>' . esc_html($part) . '</span>';
}
$description = is_string($args['description'] ?? null) ? $args['description'] : '';
$has_copy = $heading !== '' || $heading_en !== '' || trim($lead) !== '' || trim($description) !== '' || $grades || $links;
?>
<section class="jwsnj_courseIntro block-editor_wrap<?php echo $has_copy || $photo !== '' ? '' : ' is-breadcrumbOnly'; ?>">
  <?php get_template_part('template-parts/_breadCrumb', null, ['jwsnj_page' => true]); ?>
  <?php if ($has_copy || $photo !== '') : ?>
    <div class="jwsnj_courseIntro_inner">
      <?php if ($has_copy) : ?>
        <div class="jwsnj_courseIntro_copy">
          <?php if ($heading !== '' || $heading_en !== '') : ?>
            <h1 class="jwsnj_courseIntro_heading">
              <?php if ($heading !== '') : ?>
                <span><?php echo esc_html($heading); ?></span>
              <?php endif; ?>
              <?php if ($heading_en !== '') : ?>
                <span class="jwsnj_courseIntro_headingEn" lang="en"><?php echo esc_html($heading_en); ?></span>
              <?php endif; ?>
            </h1>
          <?php endif; ?>
          <?php if (trim($lead) !== '') : ?>
            <p class="jwsnj_courseIntro_lead"><?php echo nl2br($lead_html, false); ?></p>
          <?php endif; ?>
          <?php if (trim($description) !== '') : ?>
            <p class="jwsnj_courseIntro_description"><?php echo nl2br(esc_html($description), false); ?></p>
          <?php endif; ?>
          <?php if ($grades) : ?>
            <div class="jwsnj_courseIntro_grades wp-block-group is-style-jwsnj-course-grades">
              <p>対象学年</p>
              <ul class="wp-block-list">
                <?php foreach ($grades as $grade) : ?>
                  <li><?php echo esc_html($grade); ?></li>
                <?php endforeach; ?>
              </ul>
            </div>
          <?php endif; ?>
          <?php if ($links) : ?>
            <div class="jwsnj_courseIntro_links">
              <?php foreach ($links as $link) : ?>
                <?php
                $href = is_string($link['href'] ?? null) && trim($link['href']) !== '' && trim($link['href']) !== '#' ? esc_url($link['href']) : '';
                $icon = is_string($link['icon'] ?? null) ? esc_url($link['icon']) : '';
                $new_tab = !empty($link['new_tab']);
                ?>
                <a class="jwsnj_courseIntro_link"<?php if ($href !== '') : ?> href="<?php echo $href; ?>"<?php endif; ?><?php if ($href !== '' && $new_tab) : ?> target="_blank" rel="noopener noreferrer"<?php endif; ?>>
                  <?php if ($icon !== '') : ?>
                    <img src="<?php echo $icon; ?>" alt="" width="24" height="24">
                  <?php endif; ?>
                  <span class="jwsnj_courseIntro_linkLabel"><?php echo esc_html($link['label']); ?></span>
                  <span class="jwsnj_courseIntro_linkArrow" aria-hidden="true"></span>
                </a>
              <?php endforeach; ?>
            </div>
          <?php endif; ?>
        </div>
      <?php endif; ?>
      <?php if ($photo !== '') : ?>
        <figure class="jwsnj_courseIntro_photo">
          <img src="<?php echo $photo; ?>" alt="<?php echo esc_attr($args['photo_alt'] ?? ''); ?>" fetchpriority="high" decoding="async">
        </figure>
      <?php endif; ?>
    </div>
  <?php endif; ?>
</section>
