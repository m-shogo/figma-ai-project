<?php
// Fixed-page visual PC 384:717 / SP 507:2724.
// The English line is the page slug. The photo is the existing ACF visual image.
// 404 and search pass a title, an English label, and page_img-other.
$jwsnj_visual_args = isset($args) && is_array($args) ? $args : [];
$jwsnj_visual_title = array_key_exists('title', $jwsnj_visual_args) ? (string) $jwsnj_visual_args['title'] : (string) get_the_title();
if (array_key_exists('english', $jwsnj_visual_args)) {
  $jwsnj_visual_english = (string) $jwsnj_visual_args['english'];
} else {
  $jwsnj_visual_english = rawurldecode((string) get_post_field('post_name', get_the_ID()));
}
$jwsnj_visual_english = trim($jwsnj_visual_english);
$jwsnj_visual_heading = (($jwsnj_visual_args['heading'] ?? '') === 'p') ? 'p' : 'h1';
if (array_key_exists('image_id', $jwsnj_visual_args)) {
  $jwsnj_visual_image_id = (int) $jwsnj_visual_args['image_id'];
} else {
  $jwsnj_visual_image_id = function_exists('get_field') ? (int) get_field('page_img', get_the_ID()) : 0;
}
$image = $jwsnj_visual_image_id ? wp_get_attachment_image($jwsnj_visual_image_id, 'full', false, [
  'class' => 'jwsnj_newsArchive_heroPhoto',
  'loading' => 'eager',
  'decoding' => 'async',
  'sizes' => '(min-width: 768px) 67vw, 100vw',
]) : '';
if (!$image) {
  $image = '<img class="jwsnj_newsArchive_heroPhoto is-dummy" src="' . esc_url(get_theme_file_uri('images/common/img_hero-dummy-logo.svg')) . '" alt="" width="64" height="60" loading="eager" decoding="async">';
}
?>
<header class="jwsnj_newsArchive_hero jwsnj_fixedPage_hero<?php if ($image) : ?> has-image<?php endif; ?>">
  <div class="jwsnj_newsArchive_heroTitle">
    <<?php echo $jwsnj_visual_heading; ?><?php if ($jwsnj_visual_heading === 'p') : ?> class="jwsnj_newsArchive_sectionTitle"<?php endif; ?>><?php echo esc_html($jwsnj_visual_title); ?></<?php echo $jwsnj_visual_heading; ?>>
    <?php if ($jwsnj_visual_english !== '') : ?>
      <p class="jwsnj_newsArchive_heroEnglish" lang="en"><?php echo esc_html($jwsnj_visual_english); ?><?php if ($image) : ?><img class="jwsnj_newsArchive_heroBubble" src="<?php echo esc_url(get_theme_file_uri('images/common/img_hero-bubble.svg')); ?>" width="16" height="14" alt=""><?php endif; ?></p>
    <?php endif; ?>
    <?php if ($image) : ?>
      <div class="jwsnj_newsArchive_heroArt" aria-hidden="true">
        <img class="jwsnj_newsArchive_heroFigure" src="<?php echo esc_url(get_theme_file_uri('images/common/img_hero-figure.svg')); ?>" width="20.0485" height="74.6642" alt="">
        <img class="jwsnj_newsArchive_heroFigureB" src="<?php echo esc_url(get_theme_file_uri('images/common/img_hero-figure-02.svg')); ?>" width="21.6551" height="84" alt="">
      </div>
    <?php endif; ?>
  </div>
  <?php if ($image) : ?>
    <div class="jwsnj_newsArchive_heroImage"><?php echo $image; ?></div>
  <?php endif; ?>
</header>
