<header id="global_header" class="global_header" itemscope itemtype="https://schema.org/WPHeader">
  <div class="gh_inner">
    <?php if (is_front_page()) : ?>
      <h1 class="gh_logo">
        <a href="<?php echo esc_url(home_url('/')); ?>">
          <img src="<?php echo esc_url(get_template_directory_uri() . '/images/common/img_njws-logo-header.svg'); ?>" alt="" width="60" height="57" loading="eager" decoding="async">
          <span class="gh_logo-copy">
            <span class="gh_logo-en" lang="en">Japanese Weekend School of NJ</span>
            <span class="gh_logo-name"><?php echo esc_html(get_bloginfo('name')); ?></span>
          </span>
        </a>
      </h1>
    <?php else: ?>
      <p class="gh_logo">
        <a href="<?php echo esc_url(home_url('/')); ?>">
          <img src="<?php echo esc_url(get_template_directory_uri() . '/images/common/img_njws-logo-header.svg'); ?>" alt="" width="60" height="57" loading="eager" decoding="async">
          <span class="gh_logo-copy">
            <span class="gh_logo-en" lang="en">Japanese Weekend School of NJ</span>
            <span class="gh_logo-name"><?php echo esc_html(get_bloginfo('name')); ?></span>
          </span>
        </a>
      </p>
    <?php endif; ?>
    <button type="button" class="gh_menu" id="gh_menu" aria-controls="global_navigation" aria-expanded="false" aria-label="メニューを開く">
      <span class="icon"></span>
      <span class="text">menu</span>
    </button>
    <nav id="global_navigation" class="global_navigation" aria-label="グローバルナビゲーション" itemscope itemtype="https://schema.org/SiteNavigationElement">
      <?php get_template_part('template-parts/_header-cta'); ?>
      <div class="gn_menu">
        <div class="gn_menu-pc">
          <?php
          wp_nav_menu(array(
            'menu_class' => 'menu gn_links-01',
            'menu_id' => 'gn_links-01',
            'container' => 'div',
            'container_class' => 'gn_container-01',
            'container_id' => 'gn_container-01',
            'fallback_cb' => false,
            'theme_location' => 'global-nav',
            'walker' => new Custom_Global_Walker_Nav_Menu(),
          ));
          ?>
        </div>
        <div class="gn_menu-sp">
          <?php
          wp_nav_menu(array(
            'menu_class' => 'menu gn_links-01',
            'menu_id' => 'gn_links-sp',
            'container' => 'div',
            'container_class' => 'gn_container-01',
            'container_id' => 'gn_container-sp',
            'fallback_cb' => false,
            'theme_location' => 'sp-nav',
            'walker' => new Custom_Global_Walker_Nav_Menu(),
          ));
          ?>
        </div>
      </div>
      <div class="gn_subMenu">
        <?php
        wp_nav_menu(array(
          'menu_class' => 'menu gn_links-02',
          'menu_id' => 'gn_links-02',
          'container' => 'div',
          'container_class' => 'gn_container-02',
          'container_id' => 'gn_container-02',
          'fallback_cb' => false,
          'theme_location' => 'sub-nav',
          'walker' => new Custom_Header_Sub_Walker_Nav_Menu(),
        ));
        ?>
      </div>
      <div class="gn_lower">
        <?php
        // Figma menu_sp 512:2520. Editor-owned links, hidden on the desktop header row.
        $jwsnj_lower_menu = wp_nav_menu(array(
          'menu_class' => 'menu gn_links-02',
          'menu_id' => 'gn_links-lower',
          'container' => 'div',
          'container_class' => 'gn_container-lower',
          'container_id' => 'gn_container-lower',
          'fallback_cb' => false,
          'theme_location' => 'sp-lower-nav',
          'walker' => new Custom_Header_Sub_Walker_Nav_Menu(),
          'echo' => false,
        ));
        if (is_string($jwsnj_lower_menu) && trim($jwsnj_lower_menu) !== '') {
          echo $jwsnj_lower_menu; // WordPress generates and filters this menu markup.
        }
        ?>
        <div class="gn_sns">
          <p>SNSでも最新情報を発信しています</p>
          <!-- Destination is not confirmed. Keep the approved visual without a dummy URL. -->
          <a class="gn_sns-link"><span class="gn_sns-icon" aria-hidden="true"></span><span class="gn_sns-name">Instagram</span></a>
        </div>
      </div>
      <div class="gn_search">
        <button type="button" class="gn_close" id="gn_close" tabindex="-1" aria-hidden="true"><span>閉じる</span></button>
      </div>
    </nav>
  </div>
</header>
<?php get_template_part('template-parts/_sp-fixed-cta'); ?>
<div class="overlay" id="overlay" aria-hidden="true"></div>