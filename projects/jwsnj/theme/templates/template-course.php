<?php
/**
 * Template Name: コース紹介テンプレート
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
    require_once get_theme_file_path('template-parts/course/preschool-acf.php');
    $course = jwsnj_preschool_apply_acf($course);
    $course = apply_filters('jwsnj_preschool_content', $course);
    $visible = jwsnj_preschool_section_flags();
    $has_timetable = $visible['timetable'] && jwsnj_preschool_timetable_has_content($course['timetable'] ?? []);
    ?>
    <div class="jwsnj_coursePreschool_content">
      <?php if ($visible['intro']) : ?>
        <?php get_template_part('template-parts/course/_intro', null, $course['intro']); ?>
      <?php else : ?>
        <section class="jwsnj_courseIntro is-breadcrumbOnly block-editor_wrap">
          <?php get_template_part('template-parts/_breadCrumb', null, ['jwsnj_page' => true]); ?>
        </section>
      <?php endif; ?>
      <?php if ($visible['features']) : ?>
        <?php get_template_part('template-parts/course/_features', null, $course['features']); ?>
      <?php endif; ?>
      <?php if ($visible['schedule']) : ?>
        <?php get_template_part('template-parts/course/_schedule', null, $course['schedule']); ?>
      <?php endif; ?>
      <?php if ($visible['annual'] && jwsnj_preschool_annual_has_content($course['annual'])) : ?>
        <?php
        $course['annual']['show_timetable'] = $has_timetable;
        $course['annual']['timetable'] = $course['timetable'] ?? [];
        get_template_part('template-parts/course/_annual', null, $course['annual']);
        ?>
      <?php elseif ($has_timetable) : ?>
        <?php
        $course['timetable']['standalone'] = true;
        get_template_part('template-parts/course/_timetable', null, $course['timetable']);
        ?>
      <?php endif; ?>
      <?php if ($visible['faq']) : ?>
        <?php get_template_part('template-parts/course/_faq', null, $course['faq']); ?>
      <?php endif; ?>
      <?php if ($visible['cta']) : ?>
        <?php get_template_part('template-parts/course/_cta', null, $course['cta']); ?>
      <?php endif; ?>
    </div>
  <?php endif; ?>
</main>
<?php get_footer(); ?>
