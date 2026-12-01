<?php
// WordPress selects front-page.php even when Reading settings show latest posts.
// Reuse the posts-index owner rather than rendering the static TOP at that URL.
if (is_home()) {
  get_template_part('index');
  return;
}
get_header();
?>
<div class="top_mainVisual">
  <?php get_template_part('template-parts/_top-catchphrase'); ?>
  <?php get_template_part('template-parts/_top-mv-grid'); ?>
  <?php get_template_part('template-parts/_top-notice'); ?>
</div>
<main id="global_contents" class="global_contents" itemscope itemprop="mainContentOfPage">
  <?php
  // Fixed About cards. DESIGN_FOUNDATION maps these four files to PC 220:57 / SP 279:2241.
  // Destinations are still unapproved, so the card view keeps them non-navigating.
  $jwsnj_about_cards = [
    ['学校概要', 'img_about-overview.webp'],
    ['教育環境', 'img_mv-05.webp'],
    ['教育内容', 'img_about-education.webp'],
    ['交通アクセス', 'img_mv-06.webp'],
  ];
  get_template_part('template-parts/_top-about-intro', null, [
    'items' => array_map(static function ($card) {
      return [
        'title' => $card[0],
        'image_html' => '<img src="' . esc_url(get_theme_file_uri('images/top/' . $card[1])) . '" alt="">',
      ];
    }, $jwsnj_about_cards),
  ]);
  ?>
  <?php get_template_part('template-parts/_top-course'); ?>
  <?php get_template_part('template-parts/_top-applicants'); ?>
  <?php get_template_part('template-parts/_top-news'); ?>
  <?php get_template_part('template-parts/_top-banner'); ?>
</main>
<?php get_footer(); ?>