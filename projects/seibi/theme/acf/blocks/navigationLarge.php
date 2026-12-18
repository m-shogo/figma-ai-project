<?php if (have_rows('navigation-large')) : ?>
    <ul class="module_navigation --large">
        <?php while (have_rows('navigation-large')) : the_row(); ?>
            <?php
            $image = get_sub_field('image');
            $image_thumb = '';
            if ($image) {
                $image_thumb = wp_get_attachment_image_url($image, 'full');
            }
            $title = get_sub_field('title');
            $text = get_sub_field('text');
            $url = get_sub_field('url');
            $target = get_sub_field('target');
            $target_attrs = $target ? ' target="_blank" rel="noreferrer external"' : '';
            $html_tag = $url ? 'a' : 'div';
            $html_attrs = $url ? 'href="' . esc_url($url) . '" ' . $target_attrs : '';
            $title_suffix = $title && $target ? wp_strip_all_tags($title, true) . 'のリンクを別タブで開く' : wp_strip_all_tags($title, true) . 'のページに移動する';
            $title_attr = $title && $url ? ' title="' . esc_attr($title_suffix) . '"' : '';
            ?>
            <li class="navigation">
                <<?php echo $html_tag; ?> class="item" <?php echo $html_attrs; ?> <?php echo $title_attr; ?>>
                    <?php if ($image_thumb) : ?>
                        <div class="image">
                            <img src="<?php echo esc_url($image_thumb); ?>" alt="<?php echo $title ? esc_attr($title) : ''; ?>" width="335" height="219">
                        </div>
                    <?php else : ?>
                        <div class="image">
                            <img src="<?php echo get_template_directory_uri(); ?>/images/common/noimage.webp" alt="<?php echo $title ? esc_attr($title) : ''; ?>" width="335" height="219">
                        </div>
                    <?php endif; ?>
                    <div class="content">
                        <?php if ($title) : ?>
                            <h2 class="title"><?php echo nl2br(esc_html($title)); ?></h2>
                        <?php endif; ?>
                        <?php if ($text) : ?>
                            <div class="text"><?php echo nl2br(esc_html($text)); ?></div>
                        <?php endif; ?>
                    </div>
                </<?php echo $html_tag; ?>>
            </li>
        <?php endwhile; ?>
    </ul>
<?php endif; ?>