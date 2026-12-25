<?php

/**
 * サイドバーナビゲーション
 *
 * 専用の sidebar-nav があればそれを使い、未割当なら既に入れてある global-nav を使う。
 * 表示範囲は Custom_Sidebar_Walker_Nav_Menu が現在ページの親系統だけに絞る。
 */
$jwsnj_sidebar_location = has_nav_menu('sidebar-nav') ? 'sidebar-nav' : 'global-nav';
$sidebar_menu = wp_nav_menu(array(
  'echo' => false,
  'menu_class' => 'ln_links module_menu',
  'menu_id' => 'ln_links',
  'container' => 'div',
  'container_class' => 'ln_container-01',
  'container_id' => 'ln_container-01',
  'fallback_cb' => false,
  'theme_location' => $jwsnj_sidebar_location,
  'walker' => new Custom_Sidebar_Walker_Nav_Menu(),
));
if (!$sidebar_menu || !preg_match('/\blnl_item-03\b/i', $sidebar_menu)) {
  return;
}
?>
<nav class="local_navigation" id="local_navigation" aria-label="ローカルナビゲーション">
  <?php echo $sidebar_menu; ?>
</nav>
