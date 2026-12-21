<?php
global $post, $posts, $wp_query;
$props = isset($args) && isset($args['props']) ? $args['props'] : '';
?>
<?php if (is_front_page() || is_page()) : ?>
  <div class="module_newsList-01">
    <?php foreach ($posts as $post): setup_postdata($post); ?>
      <?php get_template_part('template-parts/_list-news_article'); ?>
    <?php endforeach;
    wp_reset_postdata(); ?>
  </div>
<?php else: ?>
  <div class="block-editor_wrap">
  <div class="newsList_switch wp-block-buttons">
    <div class="wp-block-button"><a class="wp-block-button__link" href="<?php echo esc_url(home_url('/school_news/')); ?>">各学校のお知らせ一覧</a></div>
    <div class="wp-block-button"><a class="wp-block-button__link" href="<?php echo esc_url(home_url('/news/')); ?>">学園からのお知らせ一覧</a></div>
  </div>
  </div>
  <label class="newsList_sort">
    <span class="screen-reader-text">お知らせの種類</span>
    <select onchange="if (this.value) location.href = this.value;">
      <option value="<?php echo esc_url(home_url('/news/')); ?>" selected>学園からのお知らせ</option>
      <option value="<?php echo esc_url(home_url('/school_news/')); ?>">各学校のお知らせ</option>
    </select>
  </label>
  <?php if (have_posts()): ?>
    <div class="module_newsList-01">
      <?php while (have_posts()) : the_post(); ?>
        <?php get_template_part('template-parts/_list-news_article'); ?>
      <?php endwhile; ?>
    </div>
    <?php if ($props !== 'customPostList') : ?>
      <?php get_template_part('template-parts/_pagination'); ?>
    <?php endif; ?>
  <?php else: ?>
    <p class="module_empty">お知らせはありません。</p>
  <?php endif; ?>
<?php endif; ?>