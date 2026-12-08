<?php
$jwsnj_fiscal_year = (bool) get_query_var('is_fiscal_year');
$jwsnj_news_archive = is_home() || is_category() || is_tag() || is_author() || (is_date() && !$jwsnj_fiscal_year);
?>
<?php get_header(); ?>
<main id="global_contents" class="global_contents" itemscope itemprop="mainContentOfPage">
  <?php if ($jwsnj_news_archive) : ?>
    <?php get_template_part('template-parts/_news-archive'); ?>
  <?php elseif ($jwsnj_fiscal_year) : ?>
    <section>
      <?php get_template_part('template-parts/_visual'); ?>
      <div class="global_inner _column">
        <div class="gc_main">
          <?php get_template_part('template-parts/_list-news'); ?>
        </div>
        <aside class="gc_sub">
          <?php get_sidebar('archive'); ?>
        </aside>
      </div>
    </section>
  <?php else : ?>
    <section>
      <?php get_template_part('template-parts/_type-archive-visual'); ?>
      <div class="global_inner _column">
        <div class="gc_main">
          <?php get_template_part('template-parts/_list-news'); ?>
        </div>
        <aside class="gc_sub">
          <?php get_sidebar('archive'); ?>
        </aside>
      </div>
    </section>
  <?php endif; ?>
</main>
<?php get_footer(); ?>
