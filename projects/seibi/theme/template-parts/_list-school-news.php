<?php
$context = isset($args['context']) ? $args['context'] : 'page';
$items = seibi_school_news_items();
$per_page = $context === 'top' ? 5 : (int) get_option('posts_per_page');
if ($per_page < 1) {
  $per_page = 10;
}
$paged = 1;
$total_pages = 1;
if ($context !== 'top') {
  $paged = max(1, (int) get_query_var('paged'), (int) get_query_var('page'));
  $total_pages = max(1, (int) ceil(count($items) / $per_page));
  if ($paged > $total_pages) {
    $paged = $total_pages;
  }
}
$slice = array_slice($items, ($paged - 1) * $per_page, $per_page);
$title_tag = $context === 'top' ? 'h3' : 'h2';
?>
<?php if ($context !== 'top') : ?>
  <div class="block-editor_wrap">
    <div class="newsList_switch wp-block-buttons">
      <div class="wp-block-button"><a class="wp-block-button__link" href="<?php echo esc_url(home_url('/school_news/')); ?>">各学校のお知らせ一覧</a></div>
      <div class="wp-block-button"><a class="wp-block-button__link" href="<?php echo esc_url(home_url('/news/')); ?>">学園からのお知らせ一覧</a></div>
    </div>
  </div>
  <label class="newsList_sort">
    <span class="screen-reader-text">お知らせの種類</span>
    <select onchange="if (this.value) location.href = this.value;">
      <option value="<?php echo esc_url(home_url('/school_news/')); ?>" selected>各学校のお知らせ</option>
      <option value="<?php echo esc_url(home_url('/news/')); ?>">学園からのお知らせ</option>
    </select>
  </label>
<?php endif; ?>
<?php if ($slice) : ?>
  <div class="module_newsList-01">
    <?php foreach ($slice as $item) : ?>
      <article class="mnl-01_article">
        <a class="link" href="<?php echo esc_url($item['url']); ?>" target="_blank" rel="noopener noreferrer">
          <div class="head">
            <p class="date">
              <time datetime="<?php echo esc_attr(wp_date('Y-m-d', $item['timestamp'])); ?>"><?php echo esc_html(wp_date('Y.m.d', $item['timestamp'])); ?></time>
            </p>
            <p class="category _cat">
              <span class="label"><?php echo esc_html($item['label']); ?></span>
            </p>
          </div>
          <div class="body">
            <<?php echo $title_tag; ?> class="title"><?php echo esc_html($item['title']); ?></<?php echo $title_tag; ?>>
          </div>
        </a>
      </article>
    <?php endforeach; ?>
  </div>
  <?php if ($context !== 'top' && $total_pages > 1) : ?>
    <div class="module_pager-01">
      <?php if ($paged <= 1) : ?>
        <span class="prev page-numbers" aria-hidden="true"><span></span></span>
      <?php endif; ?>
      <?php
      echo paginate_links(array(
        'base' => trailingslashit(get_permalink()) . '%_%',
        'format' => 'page/%#%/',
        'total' => $total_pages,
        'current' => $paged,
        'end_size' => 1,
        'mid_size' => 1,
        'prev_text' => '<span></span>',
        'next_text' => '<span></span>',
        'type' => 'plain',
      ));
      ?>
      <?php if ($paged >= $total_pages) : ?>
        <span class="next page-numbers" aria-hidden="true"><span></span></span>
      <?php endif; ?>
    </div>
  <?php endif; ?>
<?php else : ?>
  <p class="module_empty">お知らせはありません。</p>
<?php endif; ?>
