<?php
global $post;
$taxonomy = $args['taxonomy'] ?? '';
if (get_post_type() === 'post'): //通常投稿
?>
  <?php
  if ($taxonomy === '_cat' || empty($taxonomy)) {
    $category = get_the_category();
    $name = 'cat_name';
  } else {
    $category = get_the_tags();
    $name = 'name';
  }
  ?>
  <?php if ($category && !is_wp_error($category)): ?>
    <p class="category <?php echo esc_attr($taxonomy); ?>">
      <?php foreach ($category as $cat) : ?>
        <?php
        // 親が無い、または取得に失敗したときはクラスを足さない
        $parent_slug = '';
        $parent = $cat->parent;
        if ($parent) {
          $parent_term = get_term($parent);
          if (!is_wp_error($parent_term)) {
            $parent_slug = $parent_term->slug;
            $parent_slug = ' _' . $parent_slug;
          }
        }
        $cat_name = $cat->name;
        if ($cat->description && trim($cat->description) !== '') {
          //カテゴリーの説明があればそれを表示
          $cat_name = $cat->description;
        }
        ?>
        <span class="label <?php echo esc_attr($cat->slug); ?><?php echo $parent ? $parent_slug : ''; ?>"><?php echo esc_html($cat_name); ?></span>
      <?php endforeach; ?>
    </p>
  <?php endif; ?>
<?php else: //その他カスタム投稿 
?>
  <?php
  if (empty($taxonomy)) {
    $taxonomy = '_cat';
  }
  $postType = get_post_type_object(get_post_type())->name;
  $postType_cat = $postType . $taxonomy;
  $terms = get_the_terms($post->ID, $postType_cat);
  ?>
  <?php if ($terms && !is_wp_error($terms)): ?>
    <p class="category <?php echo esc_attr($taxonomy); ?>">
      <?php foreach ($terms as $term) : ?>
        <?php
        // 親が無い、または取得に失敗したときはクラスを足さない
        $parent_slug = '';
        $parent = $term->parent;
        if ($parent) {
          $parent_term = get_term($parent);
          if (!is_wp_error($parent_term)) {
            $parent_slug = $parent_term->slug;
            $parent_slug = ' _' . $parent_slug;
          }
        }
        $term_name = $term->name;
        if ($term->description && trim($term->description) !== '') {
          //カテゴリーの説明があればそれを表示
          $term_name = $term->description;
        }
        ?>
        <span class="label <?php echo esc_attr($term->slug); ?><?php echo $parent ? $parent_slug : ''; ?>"><?php echo esc_html($term_name); ?></span>
      <?php endforeach; ?>
    </p>
  <?php endif; ?>
<?php endif; ?>