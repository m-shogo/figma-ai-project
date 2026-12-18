<footer id="global_footer" class="global_footer" itemscope itemtype="https://schema.org/WPFooter">
    <div class="gf_links-wrap">
        <div class="gf_menu">
            <?php
            wp_nav_menu(array(
                'menu' => 'footer-nav',
                'menu_class' => 'menu gf_links-01',
                'menu_id' => 'gf_links-01',
                'container' => 'div',
                'container_class' => 'gf_container-01',
                'container_id' => 'gf_container-01',
                // 'container_aria_label' => '',
                'fallback_cb' => false,
                // 'before' => '',
                // 'after' => '',
                // 'link_before' => '',
                // 'link_after' => '',
                // 'echo' => true,
                // 'depth' => 0,
                'theme_location' => 'footer-nav',
                // 'item_spacing' => 'preserve'
                // 'items_wrap' => '<ul id="%1$s" class="%2$s">%3$s</ul
                'walker' => new Custom_Footer_Walker_Nav_Menu(),
            ));
            ?>
        </div>
        <div class="gf_subMenu">
            <?php
            wp_nav_menu(array(
                'menu' => 'footer-nav',
                'menu_class' => 'menu gf_links-02',
                'menu_id' => 'gf_links-02',
                'container' => 'div',
                'container_class' => 'gf_container-02',
                'container_id' => 'gf_container-02',
                // 'container_aria_label' => '',
                'fallback_cb' => false,
                // 'before' => '',
                // 'after' => '',
                // 'link_before' => '',
                // 'link_after' => '',
                // 'echo' => true,
                // 'depth' => 0,
                'theme_location' => 'sub-nav',
                // 'items_wrap' => '<ul id="%1$s" class="%2$s">%3$s</ul>',
                // 'item_spacing' => 'preserve'
                'walker' => new Custom_Footer_Sub_Walker_Nav_Menu(),
            ));
            ?>
        </div>
    </div>
    <div class="gf_information">
        <div class="global_inner">
            <p class="gf_logo">
                <a href="<?php echo esc_url(home_url('/')); ?>" title="ホームに移動する">
                    <img class="gf_logo_mark" src="<?php echo get_template_directory_uri(); ?>/images/common/logo-mark.webp" alt="" width="65" height="72">
                    <span class="gf_logo_words">
                        <span class="gf_logo_label">学校法人</span>
                        <span class="gf_logo_name">星美学園</span>
                    </span>
                </a>
            </p>
            <div class="gf_contact">
                <p class="gf_address">〒115-8524 東京都北区赤羽台4-2-14<br>TEL: <a href="tel:0339067448" title="03-3906-7448に電話をかける">03-3906-7448</a></p>
            </div>
        </div>
    </div>
    <p id="js_gf_pageTop" class="gf_pageTop">
        <a href="#"><span>ページトップへ戻る</span></a>
    </p>
    <p class="gf_copyright"><span>Copyright © Seibi Gakuen. All Rights Reserved.</span></p>
</footer>