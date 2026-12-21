<?php get_header(); ?>
<div class="top_mainVisual">
    <div class="swiper tm_swiper-container">
        <ul class="swiper-wrapper">
            <?php if (have_rows('top_slider-01')): ?>
                <?php $slide_index = 0; ?>
                <?php while (have_rows('top_slider-01')): the_row(); ?>
                    <?php
                    $img_pc = get_sub_field('img_pc');
                    $thumb_pc = wp_get_attachment_image_src($img_pc, 'top_main_pc');
                    $alt_pc = isset(get_post($img_pc)->ID) ? get_post_meta(get_post($img_pc)->ID, '_wp_attachment_image_alt', true) : "";
                    $img_sp = get_sub_field('img_sp');
                    $thumb_sp = wp_get_attachment_image_src($img_sp, 'top_main_sp');
                    $alt_sp = isset(get_post($img_sp)->ID) ? get_post_meta(get_post($img_sp)->ID, '_wp_attachment_image_alt', true) : "";
                    $text = get_sub_field('text');
                    $caption = $text;
                    if (!$caption && $slide_index === 0) {
                        $caption = 'サレジアン国際学園世田谷中学高等学校';
                    }
                    $slide_index++;
                    ?>
                    <li class="swiper-slide">
                        <p class="tm_background">
                            <picture>
                                <source srcset="<?php echo  esc_url($thumb_pc[0]); ?>" width="1380" height="600" media="(min-width: 768px)">
                                <source srcset="<?php echo  esc_url($thumb_sp[0]); ?>" width="375" height="375" media="(max-width: 767px)">
                                <img src="<?php echo  esc_url($thumb_sp[0]); ?>" alt="<?php echo $alt_sp; ?>" width="1380" height="600" fetchpriority="high">
                            </picture>
                        </p>
                        <?php if ($caption): ?>
                            <div class="tm_inner">
                                <p class="tm_title"><?php echo $caption; ?></p>
                                <p class="tm_star" aria-hidden="true"></p>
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
    <section class="top_origin">
        <div class="top_origin_photo">
            <img src="<?php echo esc_url(get_template_directory_uri()); ?>/images/top/origin.webp" alt="" width="1820" height="845">
        </div>
        <div class="top_origin_layout">
            <h2 class="top_heading">
                <span class="top_heading_ja">教育の原点</span>
                <span class="top_heading_en">origin</span>
            </h2>
            <div class="top_origin_main">
                <p class="top_origin_lead">創立者が実践した「予防教育法による全人間教育」を受け継ぎ、理性・宗教・慈愛を土台に、尊敬と信頼に満ちた環境の中で、一人ひとりが主体的に善を選び取れるよう導く教育を実践しています。</p>
                <ol class="top_origin_cards">
                    <li class="top_origin_card">
                        <h3 class="top_origin_name">理性・宗教・慈愛</h3>
                        <p class="top_origin_body">建学の精神の基底を成す三つの柱。</p>
                        <span class="top_origin_num">01</span>
                    </li>
                    <li class="top_origin_card">
                        <h3 class="top_origin_name">予防教育法</h3>
                        <p class="top_origin_body">尊敬と信頼あふれる教育環境の中で行う全人間教育。</p>
                        <span class="top_origin_num">02</span>
                    </li>
                    <li class="top_origin_card">
                        <h3 class="top_origin_name">アシステンツァ</h3>
                        <p class="top_origin_body">愛情と信頼による人間関係を土台に、教育者が子ども・生徒と共にいる姿勢。</p>
                        <span class="top_origin_num">03</span>
                    </li>
                </ol>
                <div class="top_origin_button block-editor_wrap">
                    <div class="wp-block-buttons">
                        <div class="wp-block-button">
                            <a class="wp-block-button__link" href="<?php echo esc_url(home_url('/education/')); ?>">学園の教育</a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>
    <section class="top_history">
        <div class="top_history_layout">
            <h2 class="top_heading">
                <span class="top_heading_ja">学園の歩み</span>
                <span class="top_heading_en">history</span>
            </h2>
            <div class="top_history_main">
                <div class="top_history_head">
                    <p class="top_history_lead">星美学園は、ドン・ボスコの教育の源流と扶助者聖母会の精神を受け継ぎ、その歩みを重ねてきました。1929年のシスター来日、1940年の三河島星美学園園舎の落成、戦後の再建を経て、小学校・中学校・高等学校・幼稚園・短期大学へと教育の場を広げながら、今日まで歴史を紡いでいます。</p>
                    <div class="top_history_button block-editor_wrap">
                        <div class="wp-block-buttons">
                            <div class="wp-block-button">
                                <a class="wp-block-button__link" href="<?php echo esc_url(home_url('/about_us/history/')); ?>">沿革</a>
                            </div>
                        </div>
                    </div>
                </div>
                <ol class="top_history_list">
                    <li><span class="top_history_year">1872<span>年</span></span><p>サレジアン・シスターズ（扶助者聖母会）創立</p></li>
                    <li><span class="top_history_year">1929<span>年</span></span><p>Sr.レティツィア・ベリアッティ他5名来日</p></li>
                    <li><span class="top_history_year">1940<span>年</span></span><p>東京三河島 星美学園園舎落成</p></li>
                    <li><span class="top_history_year">1947~1960<span>年</span></span><p>小学校・中学校・高等学校設置認可、学校法人設立、幼稚園・短期大学へ発展</p></li>
                </ol>
            </div>
        </div>
        <div class="top_history_photos">
            <p class="top_history_photo"><img src="<?php echo esc_url(get_template_directory_uri()); ?>/images/top/history-class.webp" alt="" width="1820" height="780"></p>
            <p class="top_history_photo"><img src="<?php echo esc_url(get_template_directory_uri()); ?>/images/top/history-hall.webp" alt="" width="1820" height="780"></p>
        </div>
    </section>
    <section class="top_school">
        <div class="top_school_layout">
            <h2 class="top_heading">
                <span class="top_heading_ja">星美学園設置校</span>
                <span class="top_heading_en">school-list</span>
            </h2>
            <div class="top_school_main">
                <p class="top_school_lead">学校法人星美学園では、中学校・高等学校2校、小学校2校、幼稚園1園を設置しています。<br>それぞれの特色ある教育については、各校の公式サイトをご覧ください。</p>
                <ul class="top_school_list">
                    <li><a class="top_school_card" href="https://www.salesian.international.seibi.ac.jp/" target="_blank" rel="noreferrer">
                        <span class="top_school_photo"><img src="<?php echo esc_url(get_template_directory_uri()); ?>/images/top/school-jsh.webp" alt="" width="1120" height="560"></span>
                        <span class="top_school_body"><span class="top_school_tag">中学校・高等学校</span><span class="top_school_name">サレジアン国際学園中学校高等学校</span><span class="top_school_text">「世界市民」の育成を目指し、5つの教育重点項目とPBL型授業を軸に学びを育んでいます。</span></span>
                        <span class="top_school_go">Go website</span>
                    </a></li>
                    <li><a class="top_school_card" href="https://salesian-setagaya.ed.jp/" target="_blank" rel="noreferrer">
                        <span class="top_school_photo"><img src="<?php echo esc_url(get_template_directory_uri()); ?>/images/top/school-setagaya.webp" alt="" width="1120" height="560"></span>
                        <span class="top_school_body"><span class="top_school_tag">中学校・高等学校</span><span class="top_school_name">サレジアン国際学園世田谷中学高等学校</span><span class="top_school_text">「世界市民力」の育成を目指し、PBL型授業、心の教育、英語による学びを実践しています。</span></span>
                        <span class="top_school_go">Go website</span>
                    </a></li>
                    <li><a class="top_school_card" href="https://www.el.seibi.ac.jp/" target="_blank" rel="noreferrer">
                        <span class="top_school_photo"><img src="<?php echo esc_url(get_template_directory_uri()); ?>/images/top/school-el.webp" alt="" width="1120" height="560"></span>
                        <span class="top_school_body"><span class="top_school_tag">小学校</span><span class="top_school_name">サレジアン国際学園小学校</span><span class="top_school_text">予防教育法を土台に、宗教教育・英語教育・総合的な学習・宿泊学習を通して、一人ひとりを大切にする教育を実践しています。</span></span>
                        <span class="top_school_go">Go website</span>
                    </a></li>
                    <li><a class="top_school_card" href="https://www.meguroseibisho.ed.jp/" target="_blank" rel="noreferrer">
                        <span class="top_school_photo"><img src="<?php echo esc_url(get_template_directory_uri()); ?>/images/top/school-meguro.webp" alt="" width="1120" height="560"></span>
                        <span class="top_school_body"><span class="top_school_tag">小学校</span><span class="top_school_name">サレジアン国際学園目黒星美小学校</span><span class="top_school_text">「Walk with Children」を教育理念に掲げ、4つの喜びを大切にし、国際教育やフィールドワークを実践しています。</span></span>
                        <span class="top_school_go">Go website</span>
                    </a></li>
                    <li><a class="top_school_card" href="https://salesian-intlkinder-seibi.ed.jp/" target="_blank" rel="noreferrer">
                        <span class="top_school_photo"><img src="<?php echo esc_url(get_template_directory_uri()); ?>/images/top/school-kinder.webp" alt="" width="1120" height="560"></span>
                        <span class="top_school_body"><span class="top_school_tag">幼稚園</span><span class="top_school_name">サレジアン国際学園幼稚園</span><span class="top_school_text">全人間教育を土台に、関わりの教育と英語に親しむ環境を大切にし、一人ひとりの成長を育んでいます。</span></span>
                        <span class="top_school_go">Go website</span>
                    </a></li>
                    <li><a class="top_school_card _page" href="<?php echo esc_url(home_url('/college/')); ?>">
                        <span class="top_school_photo"><img src="<?php echo esc_url(get_template_directory_uri()); ?>/images/top/school-college.webp" alt="" width="1120" height="560"></span>
                        <span class="top_school_body"><span class="top_school_tag">短期大学</span><span class="top_school_name">星美学園短期大学</span><span class="top_school_text">2027年３月をもちまして閉学いたしました。各種証明書発行などをご案内しています。</span></span>
                        <span class="top_school_go">Go page</span>
                    </a></li>
                </ul>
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
    <section class="top_links">
        <div class="top_links_rows">
            <div class="top_links_row">
                <a class="top_links_card" href="<?php echo esc_url(home_url('/fat/')); ?>">
                    <span class="top_links_icon _file" aria-hidden="true"></span>
                    <span class="top_links_body">
                        <span class="top_links_name">情報公開</span>
                        <span class="top_links_text">財務状況・行動計画・学園規程を公開しています。</span>
                    </span>
                </a>
                <a class="top_links_card" href="<?php echo esc_url(home_url('/salesian_donation/')); ?>">
                    <span class="top_links_icon _heart" aria-hidden="true"></span>
                    <span class="top_links_body">
                        <span class="top_links_name">サレジアン募金</span>
                        <span class="top_links_text">教育環境を支えるための寄付についてご案内しています。</span>
                    </span>
                </a>
            </div>
            <div class="top_links_row">
                <a class="top_links_card" href="<?php echo esc_url(home_url('/contact/')); ?>">
                    <span class="top_links_icon _mail" aria-hidden="true"></span>
                    <span class="top_links_body">
                        <span class="top_links_name">お問い合わせ</span>
                    </span>
                </a>
                <a class="top_links_card" href="<?php echo esc_url(home_url('/access/')); ?>">
                    <span class="top_links_icon _pin" aria-hidden="true"></span>
                    <span class="top_links_body">
                        <span class="top_links_name">アクセス</span>
                    </span>
                </a>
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