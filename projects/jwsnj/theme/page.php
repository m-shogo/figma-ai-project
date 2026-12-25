<?php
/**
 * Fixed-page shell baseline: MV → content → breadcrumb (footer-side).
 * Keep search.php / 404.php / templates/template-form.php in the same order
 * when this shell changes. Course and other original templates stay separate.
 * Pages that need the local sidebar use templates/template-sidebar.php.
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
          <div class="block-editor_wrap"><?php the_content(); ?></div>
        </div>
      </div>
    <?php endif; ?>
    <?php get_template_part('template-parts/_breadCrumb', null, ['jwsnj_page' => true]); ?>
  </section>
</main>
<?php get_footer(); ?>
