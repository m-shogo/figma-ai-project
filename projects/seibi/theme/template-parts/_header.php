<header id="global_header" class="global_header" itemscope itemtype="https://schema.org/WPHeader">
  <div class="gh_inner">
    <?php
    $logo_tags = (is_front_page()) ? 'h1' : 'p';
    ?>
    <<?php echo $logo_tags; ?> class="gh_logo">
      <a href="<?php echo esc_url('/'); ?>" title="ホームに移動する">
        <img class="gh_logo_mark" src="<?php echo get_template_directory_uri(); ?>/images/common/logo-mark.webp" alt="" width="65" height="72">
        <span class="gh_logo_words">
          <span class="gh_logo_label">学校法人</span>
          <span class="gh_logo_name">星美学園</span>
        </span>
      </a>
    </<?php echo $logo_tags; ?>>
    <button type="button" class="gh_button" id="gh_button" title="メニューを開閉する">
      <span class="icon"></span>
      <span class="text">menu</span>
    </button>
    <div id="global_navigation" class="global_navigation" itemscope itemtype="https://schema.org/SiteNavigationElement">
      <div class="gn_container">
        <div class="gn_inner">
          <div class="gn_menu">
            <?php
            wp_nav_menu(array(
              'menu' => 'global-nav',
              'menu_class' => 'menu gn_links-01',
              'menu_id' => 'gn_links-01',
              'container' => 'div',
              'container_class' => 'gn_container-01',
              'container_id' => 'gn_container-01',
              // 'container_aria_label' => '',
              'fallback_cb' => false,
              // 'before' => '',
              // 'after' => '',
              // 'link_before' => '',
              // 'link_after' => '',
              // 'echo' => true,
              // 'depth' => 0,
              'theme_location' => 'global-nav',
              // 'item_spacing' => 'preserve'
              // 'items_wrap' => '<ul id="%1$s" class="%2$s">%3$s</ul
              'walker' => new Custom_Global_Walker_Nav_Menu(),
            ));
            ?>
          </div>
        </div>
      </div>
      <div class="gn_subMenu">
        <?php
        wp_nav_menu(array(
          'menu' => 'sub-nav',
          'menu_class' => 'menu gn_links-02',
          'menu_id' => 'gn_links-02',
          'container' => 'div',
          'container_class' => 'gn_container-02',
          'container_id' => 'gn_container-02',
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
          'walker' => new Custom_Header_Sub_Walker_Nav_Menu(),
        ));
        ?>
      </div>
      <div class="gn_search">
        <div class="gns_form module_search-01">
          <form class="ms_from" role="search" aria-label="サイト内検索（ヘッダー）" method="get" action="/">
            <input class="ms_input" type="search" value="" name="s" id="s" placeholder="サイト内検索">
            <button class="ms_button" type="submit" title="入力したテキストでサイト内検索をする"><span class="icon"></span></button>
          </form>
        </div>
        <button type="button" class="gn_close" id="gn_close"><span>閉じる</span></button>
      </div>
      <div class="overlay" id="overlay"></div>
    </div>
  </div>
</header>