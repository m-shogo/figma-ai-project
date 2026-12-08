<?php if (have_rows('navigation-large')) : ?>
  <?php $has_navigation_cards = false; ?>
  <?php while (have_rows('navigation-large')) : the_row(); ?>
    <?php
    $image = get_sub_field('image');
    $title = (string) get_sub_field('title');
    $text = (string) get_sub_field('text');
    // trim() does not remove all Unicode whitespace (e.g. full-width spaces).
    $title = preg_match('/\A[\s\p{Z}]+\z/u', $title) === 1 ? '' : $title;
    $text = preg_match('/\A[\s\p{Z}]+\z/u', $text) === 1 ? '' : $text;
    $url = (string) get_sub_field('url');
    $target = get_sub_field('target');
    $image_alt = $image ? trim((string) get_post_meta($image, '_wp_attachment_image_alt', true)) : '';
    $image_alt = preg_match('/\A[\s\p{Z}]+\z/u', $image_alt) === 1 ? '' : $image_alt;
    $image_html = $image ? wp_get_attachment_image($image, 'full', false, ['alt' => $image_alt]) : '';
    if (!$image_html && trim($title) === '' && trim($text) === '') {
      continue;
    }
    if (!$image_html) {
      ob_start();
      get_template_part('template-parts/_image-dummy', null, []);
      $image_html = ob_get_clean();
    }
    if (!$has_navigation_cards) {
      echo '<ul class="module_navigation --large">';
      $has_navigation_cards = true;
    }
    ?>
    <li class="navigation">
      <?php get_template_part('template-parts/_navigation-large-card', null, [
        'heading' => 'h2',
        'item' => [
          'title' => $title,
          'text' => $text,
          'image_html' => $image_html,
          'image_alt' => $image_alt,
          'url' => $url,
          'new_tab' => (bool) $target,
        ],
      ]); ?>
    </li>
  <?php endwhile; ?>
  <?php if ($has_navigation_cards) : ?>
    </ul>
  <?php endif; ?>
<?php endif; ?>
