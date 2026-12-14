<?php
/**
 * Template Name: 幼児部（オリジナル）
 * Template Post Type: page
 */
defined('ABSPATH') || exit;
get_header();
?>
<main id="global_contents" class="global_contents jwsnj_coursePreschool" itemscope itemprop="mainContentOfPage">
  <?php if (post_password_required()) : ?>
    <section>
      <div class="global_inner _content">
        <h1><?php echo esc_html(get_the_title()); ?></h1>
        <div class="module_password"><?php echo get_the_password_form(); ?></div>
      </div>
    </section>
  <?php else : ?>
    <?php
    $course = require get_theme_file_path('template-parts/course/preschool-content.php');
    $course = apply_filters('jwsnj_preschool_content', $course);
    ?>
    <div class="jwsnj_coursePreschool_content">
      <?php foreach (['intro', 'features', 'schedule', 'annual', 'faq', 'cta'] as $section) : ?>
        <?php get_template_part('template-parts/course/_' . $section, null, $course[$section]); ?>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>
</main>
<?php get_footer(); ?>
