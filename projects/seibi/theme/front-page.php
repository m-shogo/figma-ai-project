<?php get_header(); ?>
<div class="top_mainVisual">
    <div class="swiper tm_swiper-container">
        <ul class="swiper-wrapper">
            <?php if (have_rows('top_slider-01')): ?>
                <?php while (have_rows('top_slider-01')): the_row(); ?>
                    <?php
                    $img_pc = get_sub_field('img_pc');
                    $thumb_pc = wp_get_attachment_image_src($img_pc, 'top_main_pc');
                    $alt_pc = isset(get_post($img_pc)->ID) ? get_post_meta(get_post($img_pc)->ID, '_wp_attachment_image_alt', true) : "";
                    $img_sp = get_sub_field('img_sp');
                    $thumb_sp = wp_get_attachment_image_src($img_sp, 'top_main_sp');
                    $alt_sp = isset(get_post($img_sp)->ID) ? get_post_meta(get_post($img_sp)->ID, '_wp_attachment_image_alt', true) : "";
                    $text = get_sub_field('text');
                    ?>
                    <li class="swiper-slide">
                        <p class="tm_background">
                            <picture>
                                <source srcset="<?php echo  esc_url($thumb_pc[0]); ?>" width="1380" height="600" media="(min-width: 768px)">
                                <source srcset="<?php echo  esc_url($thumb_sp[0]); ?>" width="375" height="375" media="(max-width: 767px)">
                                <img src="<?php echo  esc_url($thumb_sp[0]); ?>" alt="<?php echo $alt_sp; ?>" width="1380" height="600" fetchpriority="high">
                            </picture>
                        </p>
                        <?php if ($text): ?>
                            <div class="tm_inner">
                                <p class="tm_title"><span><?php echo $text; ?></span></p>
                            </div>
                        <?php endif; ?>
                    </li>
                <?php endwhile; ?>
            <?php endif; ?>
        </ul>
        <div class="swiper-pagination"></div>
    </div>
    <?php if (get_field('top_notice_select')): ?>
        <section id="top_notice-01" class="top_notice-01">
            <div class="global_inner">
                <div class="notice">
                    <div class="head">
                        <h2 class="title">重要なお知らせ</h2>
                    </div>
                    <div class="body">
                        <?php if (have_rows('top_notice-01')): ?>
                            <ul class="list">
                                <?php while (have_rows('top_notice-01')): the_row(); ?>
                                    <?php
                                    $date = get_sub_field('date', false);
                                    $date = new DateTime($date);
                                    $textarea = get_sub_field('textarea');
                                    $none = get_sub_field('none');
                                    ?>
                                    <?php if (!$none): ?>
                                        <li class="item">
                                            <p class="date"><time datetime="<?php echo $date->format('Y-m-d'); ?>"><?php echo $date->format('Y.n.j'); ?></time></p>
                                            <div class="text">
                                                <?php echo $textarea; ?>
                                            </div>
                                        </li>
                                    <?php endif; ?>
                                <?php endwhile; ?>
                            </ul>
                        <?php endif; ?>
                    </div>
                </div>
            </div>
        </section>
    <?php endif; ?>
</div>
<div id="global_contents" class="global_contents">
    <section class="top_intro">
        <h2 class="top_intro_title">一人ひとりを大切にする教育の土台</h2>
        <p class="top_intro_text">星美学園では、理性・宗教・慈愛に基づく「予防教育法による全人間教育」を建学の精神とし、<br>一人ひとりをかけがえのない存在として大切にする教育を実践しています。<br>青少年・保護者・教育者が一つになって教育共同体を築くことも、学園の教育理念として大切にしています。</p>
        <div class="top_intro_button block-editor_wrap">
            <div class="wp-block-buttons">
                <div class="wp-block-button">
                    <a class="wp-block-button__link" href="<?php echo esc_url(home_url('/about_us/policy/')); ?>">建学の精神・教育理念</a>
                </div>
            </div>
        </div>
    </section>
    <section id="top_news-01" class="top_news-01">
        <div class="top_news_layout">
            <h2 class="top_heading">
                <span class="top_heading_ja">お知らせ</span>
                <span class="top_heading_en">SEIBI-news</span>
            </h2>
            <div class="top_news_main">
                <div class="top_news_tabs">
                    <a class="top_news_tab" href="<?php echo esc_url(home_url('/school_news/')); ?>">各学校のお知らせ</a>
                    <a class="top_news_tab is-current" href="<?php echo esc_url(home_url('/news/')); ?>" aria-current="true">学園からのお知らせ</a>
                </div>
                <?php
                $arg = array(
                    'posts_per_page' => 5,
                    'orderby' => 'date',
                    'order' => 'DESC'
                );
                $posts = get_posts($arg);
                if ($posts): ?>
                    <?php get_template_part('template-parts/_list-news'); ?>
                <?php else: ?>
                    <p>お知らせはありません。</p>
                <?php endif; ?>
                <div class="top_news_buttons block-editor_wrap">
                    <div class="wp-block-buttons">
                        <div class="wp-block-button"><a class="wp-block-button__link" href="<?php echo esc_url(home_url('/school_news/')); ?>">各学校のお知らせ一覧</a></div>
                        <div class="wp-block-button"><a class="wp-block-button__link" href="<?php echo esc_url(get_post_type_archive_link('post')); ?>">学園からのお知らせ一覧</a></div>
                    </div>
                </div>
            </div>
        </div>
    </section>
    <section id="top_news-02" class="top_news-02 _bg_color-gray-01">
        <div class="global_inner">
            <h2 class="top_title-01"><span class="title-main">［カスタム投稿名］</span><span class="title-sub">Sub title</span></h2>
            <?php
            $arg = array(
                'posts_per_page' => 6,
                'has_password' => false,
                'post_type' => 'event',
                'orderby' => 'date',
                'order' => 'DESC'
            );
            $posts = get_posts($arg);
            if ($posts): ?>
                <?php get_template_part('template-parts/_list-card'); ?>
            <?php else: ?>
                <p>記事はありません。</p>
            <?php endif; ?>
            <div class="top_button">
                <div class="block-editor_wrap">
                    <div class="wp-block-buttons">
                        <div class="wp-block-button is-style-outline">
                            <a class="wp-block-button__link has-text-align-center" href="<?php echo get_post_type_archive_link('event'); ?>">［カスタム投稿名］一覧へ</a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>
    <div id="top_banner-01" class="top_banner-01">
        <div class="global_inner">
            <?php if (have_rows('top_banner-01')): ?>
                <ul class="list">
                    <?php while (have_rows('top_banner-01')): the_row(); ?>
                        <?php
                        $img = get_sub_field('img');
                        $thumb = wp_get_attachment_image_src($img, 'top_banner');
                        $title = get_sub_field('title');
                        $alt = isset(get_post($img)->ID) ? get_post_meta(get_post($img)->ID, '_wp_attachment_image_alt', true) : "";
                        $url = get_sub_field('url');
                        $target = get_sub_field('target');
                        $target_attrs = $target ? ' target="_blank" rel="noreferrer external"' : '';
                        $html_tag = $url ? 'a' : 'div';
                        $html_attrs = $url ? 'href="' . esc_url($url) . '" ' . $target_attrs : '';
                        $title_suffix = $title && $target ? wp_strip_all_tags($title, true) . 'のリンクを別タブで開く' : wp_strip_all_tags($title, true) . 'のページに移動する';
                        $title_attr = $title && $url ? ' title="' . esc_attr($title_suffix) . '"' : '';
                        ?>
                        <li class="row<?php if (empty($img)): ?> _noImage<?php endif; ?>">
                            <<?php echo $html_tag; ?> class="item" <?php echo $html_attrs; ?> <?php echo $title_attr; ?>>
                                <?php if ($img): ?><p class="image"><img src="<?php echo $thumb[0]; ?>" alt="<?php echo $alt; ?>" width="335" height="101" loading="lazy"></p><?php endif; ?>
                                <?php if ($title): ?><p class="title"><?php echo $title; ?></p><?php endif; ?>
                            </<?php echo $html_tag; ?>>
                        </li>
                    <?php endwhile; ?>
                </ul>
            <?php endif; ?>
        </div>
    </div>
</div>
<?php get_footer(); ?>