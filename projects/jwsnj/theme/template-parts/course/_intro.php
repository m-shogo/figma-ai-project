<?php
/**
 * Preschool introduction. Figma PC 664:4819 / SP 825:4212.
 */
defined('ABSPATH') || exit;
$photo = is_string($args['photo'] ?? null) ? esc_url($args['photo']) : '';
$links = is_array($args['links'] ?? null) ? $args['links'] : [];
?>
<section class="jwsnj_courseIntro block-editor_wrap">
  <?php get_template_part('template-parts/_breadCrumb', null, ['jwsnj_page' => true]); ?>
  <div class="jwsnj_courseIntro_inner">
    <div class="jwsnj_courseIntro_copy">
      <h1 class="jwsnj_courseIntro_heading">
        <span><?php echo esc_html($args['heading']); ?></span>
        <span class="jwsnj_courseIntro_headingEn" lang="en">PRESCHOOL</span>
      </h1>
      <p class="jwsnj_courseIntro_lead"><?php echo esc_html($args['lead_start']); ?><br><strong><?php echo esc_html($args['lead_accent']); ?></strong><?php echo esc_html($args['lead_end']); ?></p>
      <p class="jwsnj_courseIntro_description"><?php echo nl2br(esc_html($args['description']), false); ?><?php if (is_string($args['description_pc_tail'] ?? null) && trim($args['description_pc_tail']) !== '') : ?><br class="jwsnj_courseIntro_descriptionBreak"><?php echo esc_html($args['description_pc_tail']); ?><?php endif; ?></p>
      <div class="jwsnj_courseIntro_grades wp-block-group is-style-jwsnj-course-grades">
        <p>対象学年</p>
        <ul class="wp-block-list">
          <?php foreach ($args['grades'] as $grade) : ?>
            <li><?php echo esc_html($grade); ?></li>
          <?php endforeach; ?>
        </ul>
      </div>
      <div class="jwsnj_courseIntro_links">
        <?php foreach ($links as $link) : ?>
          <?php
          $href = is_string($link['href'] ?? null) && trim($link['href']) !== '#' ? esc_url($link['href']) : '';
          $icon = is_string($link['icon'] ?? null) ? esc_url($link['icon']) : '';
          ?>
          <a class="jwsnj_courseIntro_link"<?php if ($href !== '') : ?> href="<?php echo $href; ?>"<?php endif; ?>>
            <?php if ($icon !== '') : ?>
              <img src="<?php echo $icon; ?>" alt="" width="24" height="24">
            <?php endif; ?>
            <span class="jwsnj_courseIntro_linkLabel"><?php echo esc_html($link['label']); ?></span>
            <span class="jwsnj_courseIntro_linkArrow" aria-hidden="true"></span>
          </a>
        <?php endforeach; ?>
      </div>
    </div>
    <?php if ($photo !== '') : ?>
      <figure class="jwsnj_courseIntro_photo">
        <img src="<?php echo $photo; ?>" alt="<?php echo esc_attr($args['photo_alt'] ?? ''); ?>" fetchpriority="high" decoding="async">
      </figure>
    <?php endif; ?>
  </div>
</section>
