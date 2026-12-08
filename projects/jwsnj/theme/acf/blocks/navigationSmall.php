<?php if (have_rows('navigation-small')) : ?>
  <?php $has_navigation_cards = false; ?>
  <?php while (have_rows('navigation-small')) : the_row(); ?>
    <?php
    $image = get_sub_field('image');
    $image_thumb = '';
    if ($image) {
      $image_thumb = wp_get_attachment_image_url($image, 'large');
    }
    $title = trim((string) get_sub_field('title'));
    $text = trim((string) get_sub_field('text'));
    // trim() does not remove all Unicode whitespace (e.g. full-width spaces).
    $title = preg_match('/\A[\s\p{Z}]+\z/u', $title) === 1 ? '' : $title;
    $text = preg_match('/\A[\s\p{Z}]+\z/u', $text) === 1 ? '' : $text;
    $url = esc_url((string) get_sub_field('url'));
    $target = get_sub_field('target');
    $has_text = $title !== '' || $text !== '';
    if (!$image_thumb && !$has_text) {
      continue;
    }
    $has_link = $url !== '' && $has_text;
    if (!$has_navigation_cards) {
      echo '<ul class="module_navigation --small">';
      $has_navigation_cards = true;
    }
    ?>
    <li class="navigation">
      <a<?php if ($has_link) : ?> href="<?php echo $url; ?>"<?php if ($target) : ?> target="_blank" rel="noopener"<?php endif; ?><?php else : ?> class="is-disabled"<?php endif; ?>>
        <div class="image">
          <?php if ($image_thumb) : ?>
            <img src="<?php echo esc_url($image_thumb); ?>" alt="" width="120" height="120">
          <?php else : ?>
            <?php get_template_part('template-parts/_image-dummy', null, []); ?>
          <?php endif; ?>
        </div>
        <?php if ($has_text) : ?>
        <div class="content">
          <?php if ($title !== '') : ?>
            <h2 class="title"><?php echo nl2br(esc_html($title)); ?></h2>
          <?php endif; ?>
          <?php if ($text !== '') : ?>
            <div class="text"><?php echo nl2br(esc_html($text)); ?></div>
          <?php endif; ?>
        </div>
        <?php endif; ?>
      </a>
    </li>
  <?php endwhile; ?>
  <?php if ($has_navigation_cards) : ?>
    </ul>
  <?php endif; ?>
<?php endif; ?>