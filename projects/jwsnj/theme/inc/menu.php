<?php
add_action('after_setup_theme', function () {
  register_nav_menus(array(
    // 例 'メニューの位置を示す固有名称' => 'このメニューの位置の名称'
    'global-nav' => 'グローバルメニュー',
    'sp-nav' => 'SPハンバーガーメニュー',
    'sp-lower-nav' => 'SPハンバーガー下部',
    'sub-nav' => 'サブメニュー',
    'footer-nav' => 'フッターメニュー',
    'sidebar-nav' => 'サイドバーメニュー',
    'dropdown-nav' => 'ドロップダウンメニュー'
  ));
});

/**
 * メニューリンクで新タブを開くべきか判定
 * （target="_blank"指定・空URL・指定拡張子のファイルリンクの場合にtrue）
 *
 * @param WP_Post $item メニューアイテム
 * @return bool
 */
function should_open_menu_link_in_new_tab($item)
{
  $item_target = isset( $item->target ) ? $item->target : '';
  $item_url = isset( $item->url ) ? $item->url : '';
  if ( $item_target === '_blank' || $item_url === '' ) {
    return true;
  }
  $extensions = array('pdf', 'doc', 'docx', 'docm', 'xls', 'xlsx', 'xlsm', 'png', 'jpg', 'jpeg', 'gif', 'webp');
  // Only the final path extension identifies a file, not a hostname, query or fragment.
  $path = wp_parse_url($item_url, PHP_URL_PATH);
  if (!is_string($path)) return false;
  $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));
  return in_array($extension, $extensions, true);
}

/**
 * メニュー項目をリンクにしないか。
 * 空 URL・#・is-nolink、または未公開 object を残した項目。
 *
 * @param WP_Post $item メニューアイテム
 * @return bool
 */
function jwsnj_menu_item_is_nolink($item)
{
  $item_url = isset($item->url) ? trim((string) $item->url) : '';
  $classes = is_array($item->classes) ? $item->classes : array();
  return $item_url === '' || $item_url === '#' || in_array('is-nolink', $classes, true);
}

/**
 * メニュー項目の開始タグ。
 * 見た目用 CSS が `a` 前提のため、リンクなしも `<a>` のまま（href なし）。
 * 下線・色の hover は CSS 側で `[href]` / `a[href]:hover` に限定する。
 * 外部アイコンは target="_blank" か is-external のときだけ付ける。
 *
 * @param WP_Post $item メニューアイテム
 * @param string  $class アンカーの class
 * @return string
 */
function jwsnj_menu_anchor_open($item, $class)
{
  $item_url = isset($item->url) ? trim((string) $item->url) : '';
  $classes = is_array($item->classes) ? $item->classes : array();
  if (jwsnj_menu_item_is_nolink($item)) {
    return '<a class="' . esc_attr($class) . '">';
  }
  $external = (isset($item->target) && $item->target === '_blank') || in_array('is-external', $classes, true);
  if (should_open_menu_link_in_new_tab($item)) {
    $external = true;
  }
  $target_attribute = $external ? ' target="_blank" rel="noopener noreferrer"' : '';
  return '<a class="' . esc_attr($class) . '" href="' . esc_url($item_url) . '"' . $target_attribute . '>';
}

/**
 * jwsnj_menu_anchor_open に対応する閉じタグ。
 *
 * @param WP_Post $item メニューアイテム
 * @return string
 */
function jwsnj_menu_anchor_close($item)
{
  return '</a>';
}

/**
 * draft / private / pending / future の object でもメニュー階層を崩さない。
 *
 * 古い WP は閲覧不可 object を _invalid にして外し、親喪失で配下が最上位へ繰り上がる。
 * 現行 WP 7 系は trash / 欠落以外を外さないが、下書きでも permalink 付きのまま残る。
 * どちらでも: 閲覧者が読めない未公開はタイトルを残し URL を空・非リンクにする。
 * ログイン中で読める場合はリンク付きのまま（確認はログアウト）。
 *
 * @see docs/wordpress-menu-unpublished-items.md
 *
 * @param object $item メニューアイテム
 * @return object
 */
function jwsnj_keep_unpublished_nav_menu_item($item)
{
  if (is_admin()) {
    return $item;
  }
  if (!isset($item->type) || $item->type !== 'post_type' || empty($item->object_id)) {
    return $item;
  }

  $post = get_post((int) $item->object_id);
  if (!$post) {
    return $item;
  }

  $status = get_post_status($post);
  if ($status === false || $status === 'trash') {
    $item->_invalid = true;
    return $item;
  }

  $keep = array('draft', 'pending', 'private', 'future');
  if (!in_array($status, $keep, true)) {
    return $item;
  }

  // 読めるログインユーザーはリンク付きのまま（契約の QA 注記）。
  if (is_user_logged_in() && current_user_can('read_post', $post->ID)) {
    $item->_invalid = false;
    return $item;
  }

  $item->_invalid = false;
  $item->url = '';
  $classes = is_array($item->classes) ? $item->classes : array();
  if (!in_array('is-nolink', $classes, true)) {
    $classes[] = 'is-nolink';
  }
  $item->classes = $classes;

  return $item;
}
add_filter('wp_setup_nav_menu_item', 'jwsnj_keep_unpublished_nav_menu_item', 20);

/**
 * ゴミ箱・削除で親項目が無い配下を最上位へ出さない。
 *
 * @param array    $items メニュー項目
 * @param stdClass $args  wp_nav_menu 引数
 * @return array
 */
function jwsnj_prune_orphaned_nav_menu_items($items, $args)
{
  if (is_admin() || empty($items) || !is_array($items)) {
    return $items;
  }

  $ids = array();
  foreach ($items as $item) {
    $ids[(int) $item->ID] = true;
  }

  $changed = true;
  while ($changed) {
    $changed = false;
    foreach ($items as $key => $item) {
      $parent = isset($item->menu_item_parent) ? (int) $item->menu_item_parent : 0;
      if ($parent > 0 && empty($ids[$parent])) {
        unset($items[$key]);
        unset($ids[(int) $item->ID]);
        $changed = true;
      }
    }
  }

  return array_values($items);
}
add_filter('wp_nav_menu_objects', 'jwsnj_prune_orphaned_nav_menu_items', 10, 2);

/**
 * グローバルナビゲーション用カスタムWalker
 *
 * 出力構造:
 * - 子あり : li._hasChild > div.gnl_title > {a.gnl_link + button.gnl_button} + div.gnl_wrapper > div.gnl_inner > ul.gnl_list
 * - 子なし : li._noChild > div.gnl_title > {a.gnl_link}
 */
class Custom_Global_Walker_Nav_Menu extends Walker_Nav_Menu
{
  /**
   * 子要素の有無を$argsに設定し、親のdisplay_elementに渡す
   * WordPress標準ではhas_childrenが設定されないため、ここで設定
   *
   * @param object $element メニューアイテム
   * @param array  $children_elements 子要素の配列（&は参照渡し。関数内での変更が呼び出し元に反映される）
   * @param int    $max_depth 最大深度
   * @param int    $depth 現在の深度
   * @param array  $args 引数
   * @param string $output 出力文字列（&は参照渡し。$outputへの追記が呼び出し元に反映される）
   * @return object
   * @return void
   */
  /**
   * メニュー項目IDごとの子要素有無。
   * $args はメニュー全体で共有され、子孫の走査で上書きされる。end_el ではこちらを参照する。
   *
   * @var array<int, bool>
   */
  private $has_child_map = array();

  public function display_element($element, &$children_elements, $max_depth, $depth, $args, &$output)
  {
    $id_field = $this->db_fields['id'];
    $has_children = !empty($children_elements[$element->$id_field]);
    // 子孫の操作で $args->has_children が上書きされるため、項目ごとに保持する
    $this->has_child_map[$element->$id_field] = $has_children;

    // 深度に応じた数字（2階層:01, 3階層:02, 4階層:03）。start_el / start_lvl で共通利用
    $depth_number = str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);

    // $argsがオブジェクトまたは配列の場合に対応
    if (isset($args[0]) && is_object($args[0])) {
      $args[0]->has_children = $has_children;
      $args[0]->depth_number = $depth_number;
    } elseif (is_object($args)) {
      $args->has_children = $has_children;
      $args->depth_number = $depth_number;
    }

    // parent:: は親クラス（Walker_Nav_Menu）の display_element を呼び出す。has_children 設定後に親の処理へ委譲
    parent::display_element($element, $children_elements, $max_depth, $depth, $args, $output);
  }

  /**
   * メニュー項目の開始要素を出力
   *
   * @param string   $output 出力バッファ
   * @param WP_Post  $item メニューアイテム
   * @param int      $depth 深度（0=2階層目, 1=3階層目, 2=4階層目）
   * @param stdClass $args wp_nav_menuの引数
   * @param int      $id アイテムID
   */
  public function start_el(&$output, $item, $depth = 0, $args = null, $id = 0)
  {
    // 引数
    $args = (object) $args;
    // 子要素の有無（項目ごとに保持した値。共有の $args は子孫で上書きされる）
    $id_field = $this->db_fields['id'];
    $has_children = !empty($this->has_child_map[$item->$id_field]);
    // メニュータイトル
    $title = isset( $item->title ) ? $item->title : '';
    // 深度に応じた数字（2階層:01, 3階層:02, 4階層:03）。start_el / start_lvl で共通利用
    $depth_number = isset($args->depth_number) ? $args->depth_number : str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);

    // 深度に応じたクラス名（2階層:gn_title-01, 3階層:gn_title-02, 4階層:gn_title-03）
    $li_class = 'gnl_item-' . $depth_number;
    $title_class = 'gnl_title-' . $depth_number;
    $link_class = 'gnl_link-' . $depth_number . ' module_textLink';
    $button_class = 'gnl_button-' . $depth_number;
    $wrapper_class = 'gnl_wrapper-' . $depth_number;
    $inner_class = 'gnl_inner-' . $depth_number;

    $label = '<span>' . esc_html($title) . '</span>';
    $link_open = jwsnj_menu_anchor_open($item, $link_class);
    $link_close = jwsnj_menu_anchor_close($item);
    if ($has_children) {
      $submenu_id = 'gnl-submenu-' . absint($item->ID);
      // 子要素あり: li._hasChild + button + a/span + ラッパー開始（start_lvlで続く）
      $li_classes = trim(implode(' ', $item->classes)) . ' ' . $li_class . ' _hasChild';
      $output .= '<li class="' . esc_attr($li_classes) . '">';
      $output .=   '<div class="' . esc_attr($title_class) . '">';
      $output .=     $link_open;
      $output .=       $label;
      if ($depth === 0) {
        $output .= '<span class="gnl_arrow" aria-hidden="true"></span>';
      }
      $output .=     $link_close;
      $output .=     '<button class="' . esc_attr($button_class) . '" type="button" aria-expanded="false" aria-controls="' . esc_attr($submenu_id) . '" aria-label="' . esc_attr($title . 'のサブメニューを開閉') . '"><span>開閉</span></button>';
      $output .=   '</div>';
      $output .=     '<div id="' . esc_attr($submenu_id) . '" class="' . esc_attr($wrapper_class) . '">';
      $output .=       '<div class="' . esc_attr($inner_class) . '">';
    } else {
      $li_classes = trim(implode(' ', $item->classes)) . ' ' . $li_class . ' _noChild';
      $output .=  '<li class="' . esc_attr($li_classes) . '">';
      $output .=   '<div class="' . esc_attr($title_class) . '">';
      $output .=     $link_open . $label . $link_close;
      $output .=   '</div>';
    }
  }

  /**
   * サブメニュー階層の開始
   * start_el（子あり）で既にラッパーを出力済みのため、ulのみ出力
   *
   * @param string   $output 出力バッファ
   * @param int      $depth 深度
   * @param stdClass $args 引数
   */
  public function start_lvl(&$output, $depth = 0, $args = null)
  {
    $args = (object) $args;
    $depth_number = isset($args->depth_number) ? $args->depth_number : str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);
    $output .= '<ul class="sub-menu gnl_list-' . $depth_number . '">';
  }

  /**
   * サブメニュー階層の終了
   *
   * @param string   $output 出力バッファ
   * @param int      $depth 深度
   * @param stdClass $args 引数
   */
  public function end_lvl(&$output, $depth = 0, $args = null)
  {
    $output .= '</ul>';
  }

  /**
   * メニュー項目の終了要素を出力
   * 子要素ありの場合はラッパーのdivを閉じる
   *
   * @param string   $output 出力バッファ
   * @param WP_Post  $item メニューアイテム
   * @param int      $depth 深度
   * @param stdClass $args 引数
   */
  public function end_el(&$output, $item, $depth = 0, $args = null)
  {
    $id_field = $this->db_fields['id'];
    $has_children = !empty($this->has_child_map[$item->$id_field]);

    if ($has_children) {
      // 子要素あり: gnl_inner, gnl_wrapper のdivを閉じる
      $output .= '</div></div>';
    }
    $output .= '</li>';
  }
}

class Custom_Header_Sub_Walker_Nav_Menu extends Walker_Nav_Menu
{
  public function start_el(&$output, $item, $depth = 0, $args = null, $id = 0)
  {
    $output .= '<li class="menu-item">';
    $output .=   jwsnj_menu_anchor_open($item, 'module_textLink') . '<span>' . esc_html($item->title) . '</span>' . jwsnj_menu_anchor_close($item);
  }
}

class Custom_Footer_Walker_Nav_Menu extends Walker_Nav_Menu
{
  /**
   * 子要素の有無を$argsに設定し、親のdisplay_elementに渡す
   * WordPress標準ではhas_childrenが設定されないため、ここで設定
   *
   * @param object $element メニューアイテム
   * @param array  $children_elements 子要素の配列（&は参照渡し。関数内での変更が呼び出し元に反映される）
   * @param int    $max_depth 最大深度
   * @param int    $depth 現在の深度
   * @param array  $args 引数
   * @param string $output 出力文字列（&は参照渡し。$outputへの追記が呼び出し元に反映される）
   * @return object
   * @return void
   */
  /**
   * メニュー項目IDごとの子要素有無。
   * $args はメニュー全体で共有され、子孫の走査で上書きされる。end_el ではこちらを参照する。
   *
   * @var array<int, bool>
   */
  private $has_child_map = array();

  public function display_element($element, &$children_elements, $max_depth, $depth, $args, &$output)
  {
    $id_field = $this->db_fields['id'];
    $has_children = !empty($children_elements[$element->$id_field]);
    // 子孫の操作で $args->has_children が上書きされるため、項目ごとに保持する
    $this->has_child_map[$element->$id_field] = $has_children;

    // 深度に応じた数字（2階層:01, 3階層:02, 4階層:03）。start_el / start_lvl で共通利用
    $depth_number = str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);

    // $argsがオブジェクトまたは配列の場合に対応
    if (isset($args[0]) && is_object($args[0])) {
      $args[0]->has_children = $has_children;
      $args[0]->depth_number = $depth_number;
    } elseif (is_object($args)) {
      $args->has_children = $has_children;
      $args->depth_number = $depth_number;
    }

    // parent:: は親クラス（Walker_Nav_Menu）の display_element を呼び出す。has_children 設定後に親の処理へ委譲
    parent::display_element($element, $children_elements, $max_depth, $depth, $args, $output);
  }

  /**
   * メニュー項目の開始要素を出力
   *
   * @param string   $output 出力バッファ
   * @param WP_Post  $item メニューアイテム
   * @param int      $depth 深度（0=2階層目, 1=3階層目, 2=4階層目）
   * @param stdClass $args wp_nav_menuの引数
   * @param int      $id アイテムID
   */
  public function start_el(&$output, $item, $depth = 0, $args = null, $id = 0)
  {
    // 引数
    $args = (object) $args;
    // 子要素の有無（項目ごとに保持した値。共有の $args は子孫で上書きされる）
    $id_field = $this->db_fields['id'];
    $has_children = !empty($this->has_child_map[$item->$id_field]);
    // メニュータイトル
    $title = isset( $item->title ) ? $item->title : '';
    // 深度に応じた数字（2階層:01, 3階層:02, 4階層:03）。start_el / start_lvl で共通利用
    $depth_number = isset($args->depth_number) ? $args->depth_number : str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);

    // 深度に応じたクラス名（2階層:gn_title-01, 3階層:gn_title-02, 4階層:gn_title-03）
    $li_class = 'gfl_item-' . $depth_number;
    $title_class = 'gfl_title-' . $depth_number;
    $link_class = 'gfl_link-' . $depth_number . ' module_textLink';
    $button_class = 'gfl_button-' . $depth_number;
    $wrapper_class = 'gfl_wrapper-' . $depth_number;
    $inner_class = 'gfl_inner-' . $depth_number;

    if ($has_children) {
      $submenu_id = 'gfl-submenu-' . absint($item->ID);
      // 子要素あり: li._hasChild + button + a/span + ラッパー開始（start_lvlで続く）
      $li_classes = trim(implode(' ', $item->classes)) . ' ' . $li_class . ' _hasChild';
      $output .= '<li class="' . esc_attr($li_classes) . '">';
      $output .=   '<div class="' . esc_attr($title_class) . '">';
      $output .=     jwsnj_menu_anchor_open($item, $link_class);
      $output .=       '<span>' . esc_html($title) . '</span>';
      $output .=     jwsnj_menu_anchor_close($item);
      $output .=     '<button class="' . esc_attr($button_class) . '" type="button" aria-expanded="false" aria-controls="' . esc_attr($submenu_id) . '" aria-label="' . esc_attr($title . 'のサブメニューを開閉') . '"><span>開閉</span></button>';
      $output .=   '</div>';
      $output .=     '<div id="' . esc_attr($submenu_id) . '" class="' . esc_attr($wrapper_class) . '">';
      $output .=       '<div class="' . esc_attr($inner_class) . '">';
    } else {
      $li_classes = trim(implode(' ', $item->classes)) . ' ' . $li_class . ' _noChild';
      $output .=  '<li class="' . esc_attr($li_classes) . '">';
      $output .=   '<div class="' . esc_attr($title_class) . '">';
      $output .=     jwsnj_menu_anchor_open($item, $link_class);
      $output .=       '<span>' . esc_html($title) . '</span>';
      $output .=     jwsnj_menu_anchor_close($item);
      $output .=   '</div>';
    }
  }

  /**
   * サブメニュー階層の開始
   * start_el（子あり）で既にラッパーを出力済みのため、ulのみ出力
   *
   * @param string   $output 出力バッファ
   * @param int      $depth 深度
   * @param stdClass $args 引数
   */
  public function start_lvl(&$output, $depth = 0, $args = null)
  {
    $args = (object) $args;
    $depth_number = isset($args->depth_number) ? $args->depth_number : str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);
    $output .= '<ul class="sub-menu gfl_list-' . $depth_number . '">';
  }

  /**
   * サブメニュー階層の終了
   *
   * @param string   $output 出力バッファ
   * @param int      $depth 深度
   * @param stdClass $args 引数
   */
  public function end_lvl(&$output, $depth = 0, $args = null)
  {
    $output .= '</ul>';
  }

  /**
   * メニュー項目の終了要素を出力
   * 子要素ありの場合はラッパーのdivを閉じる
   *
   * @param string   $output 出力バッファ
   * @param WP_Post  $item メニューアイテム
   * @param int      $depth 深度
   * @param stdClass $args 引数
   */
  public function end_el(&$output, $item, $depth = 0, $args = null)
  {
    $id_field = $this->db_fields['id'];
    $has_children = !empty($this->has_child_map[$item->$id_field]);

    if ($has_children) {
      // 子要素あり: gfl_inner, gfl_wrapper のdivを閉じる
      $output .= '</div></div>';
    }
    $output .= '</li>';
  }
}

class Custom_Footer_Sub_Walker_Nav_Menu extends Walker_Nav_Menu
{
  public function start_el(&$output, $item, $depth = 0, $args = null, $id = 0)
  {
    $output .= '<li class="menu-item">';
    $output .=   jwsnj_menu_anchor_open($item, 'module_textLink') . '<span>' . esc_html($item->title) . '</span>' . jwsnj_menu_anchor_close($item);
  }
}

/**
 * サイドバーナビゲーション用カスタムWalker
 * 現在のページの配下（子孫ページ）にあるメニューのみを出力
 * sidebar.php の ln_links / lnl_title 構造に合わせたHTMLを出力
 */
class Custom_Sidebar_Walker_Nav_Menu extends Walker_Nav_Menu
{
  /**
   * 子要素の有無を$argsに設定し、親のdisplay_elementに渡す
   * WordPress標準ではhas_childrenが設定されないため、ここで設定
   *
   * @param object $element メニューアイテム
   * @param array  $children_elements 子要素の配列（&は参照渡し。関数内での変更が呼び出し元に反映される）
   * @param int    $max_depth 最大深度
   * @param int    $depth 現在の深度
   * @param array  $args 引数
   * @param string $output 出力文字列（&は参照渡し。$outputへの追記が呼び出し元に反映される）
   * @return object
   * @return void
   */
  /**
   * メニュー項目IDごとの子要素有無。
   * $args はメニュー全体で共有され、子孫の走査で上書きされる。end_el ではこちらを参照する。
   *
   * @var array<int, bool>
   */
  private $has_child_map = array();

  public function display_element($element, &$children_elements, $max_depth, $depth, $args, &$output)
  {
    // current_page_item（現在のページ）または current_page_parent（先祖）の項目を出力。
    // 子要素は親出力時に再帰で全て出力され、孫が現在ページの場合は最上位の親まで遡って出力。
    // 互換のため current-menu-item / current-menu-ancestor も判定
    $elementClasses = isset($element->classes) ? (array) $element->classes : array();
    $isCurrentPage = in_array('current_page_item', $elementClasses, true) || in_array('current-menu-item', $elementClasses, true);
    $isAncestor = in_array('current_page_parent', $elementClasses, true) || in_array('current-menu-ancestor', $elementClasses, true);

    $currentPageId = get_the_ID();
    if ($currentPageId) {
      // 最上位(depth 0)では current_page_item / current_page_parent のときのみ出力
      // 子要素(depth > 0)は親が出力された時点でパス上にあるので全件出力
      if ($depth === 0 && !$isCurrentPage && !$isAncestor) {
        return;
      }
    }

    $id_field = $this->db_fields['id'];
    $has_children = !empty($children_elements[$element->$id_field]);
    // 子孫の操作で $args->has_children が上書きされるため、項目ごとに保持する
    $this->has_child_map[$element->$id_field] = $has_children;

    // 深度に応じた数字（2階層:01, 3階層:02, 4階層:03）。start_el / start_lvl で共通利用
    $depth_number = str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);

    // $argsがオブジェクトまたは配列の場合に対応
    if (isset($args[0]) && is_object($args[0])) {
      $args[0]->has_children = $has_children;
      $args[0]->depth_number = $depth_number;
    } elseif (is_object($args)) {
      $args->has_children = $has_children;
      $args->depth_number = $depth_number;
    }

    // parent:: は親クラス（Walker_Nav_Menu）の display_element を呼び出す。has_children 設定後に親の処理へ委譲
    parent::display_element($element, $children_elements, $max_depth, $depth, $args, $output);
  }

  /**
   * メニュー項目の開始要素を出力（sidebarのln_*構造に準拠）
   *
   * @param string   $output 出力バッファ
   * @param WP_Post  $item メニューアイテム
   * @param int      $depth 深度（0=1階層目, 1=2階層目, 2=3階層目）
   * @param stdClass $args wp_nav_menuの引数
   * @param int      $id アイテムID
   */
  public function start_el(&$output, $item, $depth = 0, $args = null, $id = 0)
  {
    // 引数
    $args = (object) $args;
    // 子要素の有無（項目ごとに保持した値。共有の $args は子孫で上書きされる）
    $id_field = $this->db_fields['id'];
    $has_children = !empty($this->has_child_map[$item->$id_field]);
    // メニュータイトル
    $title = isset( $item->title ) ? $item->title : '';
    // 深度に応じた数字（2階層:01, 3階層:02, 4階層:03）。start_el / start_lvl で共通利用
    $depth_number = isset($args->depth_number) ? $args->depth_number : str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);

    $li_class = 'lnl_item-' . $depth_number . ' mm_item-' . $depth_number;
    $title_class = 'lnl_title-' . $depth_number . ' mm_title-' . $depth_number;
    $link_class = 'lnl_link-' . $depth_number . ' mm_link-' . $depth_number . ' module_textLink';
    $button_class = 'lnl_button-' . $depth_number . ' mm_button-' . $depth_number;
    $wrapper_class = 'lnl_wrapper-' . $depth_number . ' mm_wrapper-' . $depth_number;
    $inner_class = 'lnl_inner-' . $depth_number . ' mm_inner-' . $depth_number;

    if ($has_children) {
      $li_classes = trim(implode(' ', $item->classes)) . ' ' . $li_class . ' _hasChild';
      $output .= '<li class="' . esc_attr($li_classes) . '">';
      $output .=   '<div class="' . esc_attr($title_class) . '">';
      $output .=     jwsnj_menu_anchor_open($item, $link_class);
      $output .=       '<span>' . esc_html($title) . '</span>';
      $output .=     jwsnj_menu_anchor_close($item);
      $output .=     '<button class="' . esc_attr($button_class) . '" type="button"><span>開閉</span></button>';
      $output .=   '</div>';
      $output .=     '<div class="' . esc_attr($wrapper_class) . '">';
      $output .=       '<div class="' . esc_attr($inner_class) . '">';
    } else {
      $li_classes = trim(implode(' ', $item->classes)) . ' ' . $li_class . ' _noChild';
      $output .= '<li class="' . esc_attr($li_classes) . '">';
      $output .=   '<div class="' . esc_attr($title_class) . '">';
      $output .=     jwsnj_menu_anchor_open($item, $link_class);
      $output .=       '<span>' . esc_html($title) . '</span>';
      $output .=     jwsnj_menu_anchor_close($item);
      $output .=   '</div>';
    }
  }

  /**
   * サブメニュー階層の開始
   *
   * @param string   $output 出力バッファ
   * @param int      $depth 深度
   * @param stdClass $args 引数
   */
  public function start_lvl(&$output, $depth = 0, $args = null)
  {
    $args = (object) $args;
    $depth_number = isset($args->depth_number) ? $args->depth_number : str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);
    $output .= '<ul class="sub-menu lnl_list-' . $depth_number . ' mm_list-' . $depth_number . '">';
  }

  /**
   * サブメニュー階層の終了
   * 
   * @param string   $output 出力バッファ
   * @param int      $depth 深度
   * @param stdClass $args 引数
   */
  public function end_lvl(&$output, $depth = 0, $args = null)
  {
    $output .= '</ul>';
  }

  /**
   * メニュー項目の終了要素を出力
   * 子要素ありの場合はラッパーのdivを閉じる
   *
   * @param string   $output 出力バッファ
   * @param WP_Post  $item メニューアイテム
   * @param int      $depth 深度
   * @param stdClass $args 引数
   */
  public function end_el(&$output, $item, $depth = 0, $args = null)
  {
    $id_field = $this->db_fields['id'];
    $has_children = !empty($this->has_child_map[$item->$id_field]);

    if ($has_children) {
      $output .= '</div></div>';
    }
    $output .= '</li>';
  }
}

/**
 * ドロップダウンナビゲーション用カスタムWalker
 * 現在のページの配下（子孫ページ）にあるメニューのみを出力
 * template-parts/_dropdown-navigation.php の dd_links / dd_title 構造に合わせたHTMLを出力
 */
class Custom_Dropdown_Walker_Nav_Menu extends Walker_Nav_Menu
{
  /**
   * 子要素の有無を$argsに設定し、親のdisplay_elementに渡す
   * WordPress標準ではhas_childrenが設定されないため、ここで設定
   *
   * @param object $element メニューアイテム
   * @param array  $children_elements 子要素の配列（&は参照渡し。関数内での変更が呼び出し元に反映される）
   * @param int    $max_depth 最大深度
   * @param int    $depth 現在の深度
   * @param array  $args 引数
   * @param string $output 出力文字列（&は参照渡し。$outputへの追記が呼び出し元に反映される）
   * @return object
   * @return void
   */
  /**
   * メニュー項目IDごとの子要素有無。
   * $args はメニュー全体で共有され、子孫の走査で上書きされる。end_el ではこちらを参照する。
   *
   * @var array<int, bool>
   */
  private $has_child_map = array();

  public function display_element($element, &$children_elements, $max_depth, $depth, $args, &$output)
  {
    // current_page_item（現在のページ）または current_page_parent（先祖）の項目を出力。
    // 子要素は親出力時に再帰で全て出力され、孫が現在ページの場合は最上位の親まで遡って出力。
    // 互換のため current-menu-item / current-menu-ancestor も判定
    $elementClasses = isset($element->classes) ? (array) $element->classes : array();
    $isCurrentPage = in_array('current_page_item', $elementClasses, true) || in_array('current-menu-item', $elementClasses, true);
    $isAncestor = in_array('current_page_parent', $elementClasses, true) || in_array('current-menu-ancestor', $elementClasses, true);

    $currentPageId = get_the_ID();
    if ($currentPageId) {
      // 最上位(depth 0)では current_page_item / current_page_parent のときのみ出力
      // 子要素(depth > 0)は親が出力された時点でパス上にあるので全件出力
      if ($depth === 0 && !$isCurrentPage && !$isAncestor) {
        return;
      }
    }

    $id_field = $this->db_fields['id'];
    $has_children = !empty($children_elements[$element->$id_field]);
    // 子孫の操作で $args->has_children が上書きされるため、項目ごとに保持する
    $this->has_child_map[$element->$id_field] = $has_children;

    // 深度に応じた数字（2階層:01, 3階層:02, 4階層:03）。start_el / start_lvl で共通利用
    $depth_number = str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);

    // $argsがオブジェクトまたは配列の場合に対応
    if (isset($args[0]) && is_object($args[0])) {
      $args[0]->has_children = $has_children;
      $args[0]->depth_number = $depth_number;
    } elseif (is_object($args)) {
      $args->has_children = $has_children;
      $args->depth_number = $depth_number;
    }

    // parent:: は親クラス（Walker_Nav_Menu）の display_element を呼び出す。has_children 設定後に親の処理へ委譲
    parent::display_element($element, $children_elements, $max_depth, $depth, $args, $output);
  }

  /**
   * メニュー項目の開始要素を出力（sidebarのln_*構造に準拠）
   *
   * @param string   $output 出力バッファ
   * @param WP_Post  $item メニューアイテム
   * @param int      $depth 深度（0=1階層目, 1=2階層目, 2=3階層目）
   * @param stdClass $args wp_nav_menuの引数
   * @param int      $id アイテムID
   */
  public function start_el(&$output, $item, $depth = 0, $args = null, $id = 0)
  {
    // 引数
    $args = (object) $args;
    // 子要素の有無（項目ごとに保持した値。共有の $args は子孫で上書きされる）
    $id_field = $this->db_fields['id'];
    $has_children = !empty($this->has_child_map[$item->$id_field]);
    // メニュータイトル
    $title = isset( $item->title ) ? $item->title : '';
    // 深度に応じた数字（2階層:01, 3階層:02, 4階層:03）。start_el / start_lvl で共通利用
    $depth_number = isset($args->depth_number) ? $args->depth_number : str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);

    $li_class = 'mdd_item-' . $depth_number;
    $title_class = 'mdd_title-' . $depth_number;
    $link_class = 'mdd_link-' . $depth_number . ' module_textLink';
    $button_class = 'mdd_button-' . $depth_number;
    $wrapper_class = 'mdd_wrapper-' . $depth_number;
    $inner_class = 'mdd_inner-' . $depth_number;

    if ($has_children) {
      $li_classes = trim(implode(' ', $item->classes)) . ' ' . $li_class . ' _hasChild';
      $output .= '<li class="' . esc_attr($li_classes) . '">';
      $output .=   '<div class="' . esc_attr($title_class) . '">';
      $output .=     jwsnj_menu_anchor_open($item, $link_class);
      $output .=       '<span>' . esc_html($title) . '</span>';
      $output .=     jwsnj_menu_anchor_close($item);
      $output .=     '<button class="' . esc_attr($button_class) . '" type="button"><span>開閉</span></button>';
      $output .=   '</div>';
      $output .=     '<div class="' . esc_attr($wrapper_class) . '">';
      $output .=       '<div class="' . esc_attr($inner_class) . '">';
    } else {
      $li_classes = trim(implode(' ', $item->classes)) . ' ' . $li_class . ' _noChild';
      $output .= '<li class="' . esc_attr($li_classes) . '">';
      $output .=   '<div class="' . esc_attr($title_class) . '">';
      $output .=     jwsnj_menu_anchor_open($item, $link_class);
      $output .=       '<span>' . esc_html($title) . '</span>';
      $output .=     jwsnj_menu_anchor_close($item);
      $output .=   '</div>';
    }
  }

  /**
   * サブメニュー階層の開始
   *
   * @param string   $output 出力バッファ
   * @param int      $depth 深度
   * @param stdClass $args 引数
   */
  public function start_lvl(&$output, $depth = 0, $args = null)
  {
    $args = (object) $args;
    $depth_number = isset($args->depth_number) ? $args->depth_number : str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);
    $output .= '<ul class="sub-menu mdd_list-' . $depth_number . '">';
  }

  /**
   * サブメニュー階層の終了
   * 
   * @param string   $output 出力バッファ
   * @param int      $depth 深度
   * @param stdClass $args 引数
   */
  public function end_lvl(&$output, $depth = 0, $args = null)
  {
    $output .= '</ul>';
  }

  /**
   * メニュー項目の終了要素を出力
   * 子要素ありの場合はラッパーのdivを閉じる
   *
   * @param string   $output 出力バッファ
   * @param WP_Post  $item メニューアイテム
   * @param int      $depth 深度
   * @param stdClass $args 引数
   */
  public function end_el(&$output, $item, $depth = 0, $args = null)
  {
    $id_field = $this->db_fields['id'];
    $has_children = !empty($this->has_child_map[$item->$id_field]);

    if ($has_children) {
      $output .= '</div></div>';
    }
    $output .= '</li>';
  }
}