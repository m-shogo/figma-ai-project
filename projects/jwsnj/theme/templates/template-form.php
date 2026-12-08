<?php

/**
 * Template Name: フォームテンプレート
 */
global $post;
?>
<?php get_header(); ?>
<main id="global_contents" class="global_contents" itemscope itemprop="mainContentOfPage">
  <?php if (!post_password_required($post->ID)) :  ?>
    <section>
      <?php get_template_part('template-parts/_fixed-page-visual'); ?>
      <?php get_template_part('template-parts/_breadCrumb', null, ['jwsnj_page' => true]); ?>
      <div class="global_inner _content">
        <div class="gc_main _oneColumn">
          <div class="block-editor_wrap">
            <?php jwsnj_form_content(); ?>
          </div>
        </div>
      </div>
    </section>
  <?php else: ?>
    <section>
      <?php get_template_part('template-parts/_fixed-page-visual'); ?>
      <?php get_template_part('template-parts/_breadCrumb', null, ['jwsnj_page' => true]); ?>
      <div class="global_inner _content">
        <div class="module_password">
          <?php echo get_the_password_form(); ?>
        </div>
      </div>
    </section>
  <?php endif; ?>
</main>
<?php get_footer(); ?>