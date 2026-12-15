<?php

/**
 * Template Name: フォームテンプレート
 *
 * Shell matches page.php: MV → content → breadcrumb (footer-side).
 * When page.php shell changes, update search.php / 404.php / this file the same way.
 */
?>
<?php get_header(); ?>
<main id="global_contents" class="global_contents jwsnj_fixedPageMain" itemscope itemprop="mainContentOfPage">
  <section class="jwsnj_fixedPage">
    <?php get_template_part('template-parts/_fixed-page-visual'); ?>
    <?php if (post_password_required()) : ?>
      <div class="global_inner jwsnj_fixedPage_inner">
        <div class="module_password"><?php echo get_the_password_form(); ?></div>
      </div>
    <?php else : ?>
      <div class="global_inner jwsnj_fixedPage_inner">
        <div class="gc_main">
          <div class="block-editor_wrap">
            <?php jwsnj_form_content(); ?>
          </div>
        </div>
      </div>
    <?php endif; ?>
    <?php get_template_part('template-parts/_breadCrumb', null, ['jwsnj_page' => true]); ?>
  </section>
</main>
<?php get_footer(); ?>
