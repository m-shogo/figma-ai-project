<?php
add_action('after_setup_theme', function () {
    register_nav_menus(array(
        // 例 'メニューの位置を示す固有名称' => 'このメニューの位置の名称'
        'global-nav' => 'グローバルメニュー',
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
    foreach ($extensions as $ext) {
        if (strpos($item_url, '.' . $ext) !== false) {
            return true;
        }
    }
    return false;
}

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
        // ターゲット属性
        $item_target = isset( $item->target ) ? $item->target : '';
        $target_attribute = ( $item_target === '_blank' ) ? ' target="_blank" rel="noopener noreferrer"' : '';
        // メニュータイトル
        $title = isset( $item->title ) ? $item->title : '';
        $item_url = isset( $item->url ) ? $item->url : '';
        // タイトル属性
        $title_suffix = $item->post_excerpt; // タイトル属性に入力した値を取得
        $title_attr = $title_suffix ? ' title="' . esc_attr($title_suffix) . '"' : '';
        // 説明
        // $description = $item->description; // 説明に入力した値を取得
        // URL末尾のパスセグメント（英単語スラッグ）のみを取得
        // $path = parse_url($item->url, PHP_URL_PATH);
        // $slug = $path ? basename(rtrim($path, '/')) : '';
        // 深度に応じた数字（2階層:01, 3階層:02, 4階層:03）。start_el / start_lvl で共通利用
        $depth_number = isset($args->depth_number) ? $args->depth_number : str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);

        // 深度に応じたクラス名（2階層:gn_title-01, 3階層:gn_title-02, 4階層:gn_title-03）
        $li_class = 'gnl_item-' . $depth_number;
        $title_class = 'gnl_title-' . $depth_number;
        $link_class = 'gnl_link-' . $depth_number . ' module_textLink';
        $button_class = 'gnl_button-' . $depth_number;
        $wrapper_class = 'gnl_wrapper-' . $depth_number;
        $inner_class = 'gnl_inner-' . $depth_number;
        $item_classes = (isset($item->classes) && is_array($item->classes)) ? $item->classes : array();

        if ($has_children) {
            // 子要素あり: li._hasChild + button + a + ラッパー開始（start_lvlで続く）
            $li_classes = trim(implode(' ', $item_classes)) . ' ' . $li_class . ' _hasChild';
            $output .= '<li class="' . esc_attr($li_classes) . '">';
            $output .=   '<div class="' . esc_attr($title_class) . '">';
            $output .=     '<a class="' . esc_attr($link_class) . '" href="' . esc_url($item_url) . '"' . $target_attribute . $title_attr . '">';
            $output .=       '<span>' . esc_html($title) . '</span>';
            // $output .=       '<span>' . esc_html($slug) . '</span>'; // スラッグを表示する場合はコメントアウトを解除
            $output .=     '</a>';
            $output .=     '<button class="' . esc_attr($button_class) . '" type="button" title="コンテンツを開閉する"><span>開閉</span></button>';
            $output .=   '</div>';
            $output .=     '<div class="' . esc_attr($wrapper_class) . '">';
            $output .=       '<div class="' . esc_attr($inner_class) . '">';
        } else {
            $li_classes = trim(implode(' ', $item_classes)) . ' ' . $li_class . ' _noChild';
            $output .=  '<li class="' . esc_attr($li_classes) . '">';
            $output .=   '<div class="' . esc_attr($title_class) . '">';
            $output .=     '<a class="' . esc_attr($link_class) . '" href="' . esc_url($item_url) . '"' . $target_attribute . $title_attr . '">';
            $output .=       '<span>' . esc_html($title) . '</span>';
            // $output .=       '<span>' . esc_html($slug) . '</span>'; // スラッグを表示する場合はコメントアウトを解除
            $output .=     '</a>';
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
        $title_suffix = $item->post_excerpt; // タイトル属性に入力した値を取得
        $title_attr = $title_suffix ? ' title="' . esc_attr($title_suffix) . '"' : '';
        $target_attribute = should_open_menu_link_in_new_tab($item) ? ' target="_blank" rel="noopener noreferrer"' : '';
        $output .= '<li class="menu-item">';
        $output .=   '<a class="module_textLink" href="' . esc_url($item->url) . '"' . $target_attribute . $title_attr . '><span>' . esc_html($item->title) . '</span></a>';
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
        // タイトル属性
        $title_suffix = $item->post_excerpt; // タイトル属性に入力した値を取得
        $title_attr = $title_suffix ? ' title="' . esc_attr($title_suffix) . '"' : '';
        // ターゲット属性
        $item_target = isset( $item->target ) ? $item->target : '';
        $target_attribute = ( $item_target === '_blank' ) ? ' target="_blank" rel="noopener noreferrer"' : '';
        // メニュータイトル
        $title = isset( $item->title ) ? $item->title : '';
        $item_url = isset( $item->url ) ? $item->url : '';
        // URL末尾のパスセグメント（英単語スラッグ）のみを取得
        $path = parse_url($item_url, PHP_URL_PATH);
        $slug = $path ? basename(rtrim($path, '/')) : '';
        // 深度に応じた数字（2階層:01, 3階層:02, 4階層:03）。start_el / start_lvl で共通利用
        $depth_number = isset($args->depth_number) ? $args->depth_number : str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);

        // 深度に応じたクラス名（2階層:gn_title-01, 3階層:gn_title-02, 4階層:gn_title-03）
        $li_class = 'gfl_item-' . $depth_number;
        $title_class = 'gfl_title-' . $depth_number;
        $link_class = 'gfl_link-' . $depth_number . ' module_textLink';
        $button_class = 'gfl_button-' . $depth_number;
        $wrapper_class = 'gfl_wrapper-' . $depth_number;
        $inner_class = 'gfl_inner-' . $depth_number;
        // classes は wp_nav_menu が WP_Post に動的に付ける。未設定や配列以外のときは空配列にする
        $item_classes = (isset($item->classes) && is_array($item->classes)) ? $item->classes : array();

        if ($has_children) {
            // 子要素あり: li._hasChild + button + a + ラッパー開始（start_lvlで続く）
            $li_classes = trim(implode(' ', $item_classes)) . ' ' . $li_class . ' _hasChild';
            $output .= '<li class="' . esc_attr($li_classes) . '">';
            $output .=   '<div class="' . esc_attr($title_class) . '">';
            $output .=     '<a class="' . esc_attr($link_class) . '" href="' . esc_url($item_url) . '"' . $target_attribute . $title_attr . '>';
            $output .=       '<span>' . esc_html($title) . '</span>';
            // $output .=       '<span>' . esc_html($slug) . '</span>'; // スラッグを表示する場合はコメントアウトを解除
            $output .=     '</a>';
            $output .=     '<button class="' . esc_attr($button_class) . '" type="button" title="コンテンツを開閉する"><span>開閉</span></button>';
            $output .=   '</div>';
            $output .=     '<div class="' . esc_attr($wrapper_class) . '">';
            $output .=       '<div class="' . esc_attr($inner_class) . '">';
        } else {
            $li_classes = trim(implode(' ', $item_classes)) . ' ' . $li_class . ' _noChild';
            $output .=  '<li class="' . esc_attr($li_classes) . '">';
            $output .=   '<div class="' . esc_attr($title_class) . '">';
            $output .=     '<a class="' . esc_attr($link_class) . '" href="' . esc_url($item_url) . '"' . $target_attribute . $title_attr . '>';
            $output .=       '<span>' . esc_html($title) . '</span>';
            // $output .=       '<span>' . esc_html($slug) . '</span>'; // スラッグを表示する場合はコメントアウトを解除
            $output .=     '</a>';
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
        $title_suffix = $item->post_excerpt; // タイトル属性に入力した値を取得
        $title_attr = $title_suffix ? ' title="' . esc_attr($title_suffix) . '"' : '';
        $target_attribute = should_open_menu_link_in_new_tab($item) ? ' target="_blank" rel="noopener noreferrer"' : '';
        $output .= '<li class="menu-item">';
        $output .=   '<a class="module_textLink" href="' . esc_url($item->url) . '"' . $target_attribute . '><span>' . esc_html($item->title) . '</span></a>';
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
        // タイトル属性
        $title_suffix = $item->post_excerpt; // タイトル属性に入力した値を取得
        $title_attr = $title_suffix ? ' title="' . esc_attr($title_suffix) . '"' : '';
        // ターゲット属性
        $item_target = isset( $item->target ) ? $item->target : '';
        $target_attribute = ( $item_target === '_blank' ) ? ' target="_blank" rel="noopener noreferrer"' : '';
        // メニュータイトル
        $title = isset( $item->title ) ? $item->title : '';
        $item_url = isset( $item->url ) ? $item->url : '';
        // URL末尾のパスセグメント（英単語スラッグ）のみを取得
        $path = parse_url($item_url, PHP_URL_PATH);
        $slug = $path ? basename(rtrim($path, '/')) : '';
        // 深度に応じた数字（2階層:01, 3階層:02, 4階層:03）。start_el / start_lvl で共通利用
        $depth_number = isset($args->depth_number) ? $args->depth_number : str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);

        $li_class = 'lnl_item-' . $depth_number . ' mm_item-' . $depth_number;
        $title_class = 'lnl_title-' . $depth_number . ' mm_title-' . $depth_number;
        $link_class = 'lnl_link-' . $depth_number . ' mm_link-' . $depth_number . ' module_textLink';
        $button_class = 'lnl_button-' . $depth_number . ' mm_button-' . $depth_number;
        $wrapper_class = 'lnl_wrapper-' . $depth_number . ' mm_wrapper-' . $depth_number;
        $inner_class = 'lnl_inner-' . $depth_number . ' mm_inner-' . $depth_number;
        $item_classes = (isset($item->classes) && is_array($item->classes)) ? $item->classes : array();

        if ($has_children) {
            $li_classes = trim(implode(' ', $item_classes)) . ' ' . $li_class . ' _hasChild';
            $output .= '<li class="' . esc_attr($li_classes) . '">';
            $output .=   '<div class="' . esc_attr($title_class) . '">';
            $output .=     '<a class="' . esc_attr($link_class) . '" href="' . esc_url($item_url) . '"' . $target_attribute . $title_attr . '>';
            $output .=       '<span>' . esc_html($title) . '</span>';
            // $output .=       '<span>' . esc_html($slug) . '</span>'; // スラッグを表示する場合はコメントアウトを解除
            $output .=     '</a>';
            $output .=     '<button class="' . esc_attr($button_class) . '" type="button" title="コンテンツを開閉する"><span>開閉</span></button>';
            $output .=   '</div>';
            $output .=     '<div class="' . esc_attr($wrapper_class) . '">';
            $output .=       '<div class="' . esc_attr($inner_class) . '">';
        } else {
            $li_classes = trim(implode(' ', $item_classes)) . ' ' . $li_class . ' _noChild';
            $output .= '<li class="' . esc_attr($li_classes) . '">';
            $output .=   '<div class="' . esc_attr($title_class) . '">';
            $output .=     '<a class="' . esc_attr($link_class) . '" href="' . esc_url($item_url) . '"' . $target_attribute . $title_attr . '>';
            $output .=       '<span>' . esc_html($title) . '</span>';
            // $output .=       '<span>' . esc_html($slug) . '</span>'; // スラッグを表示する場合はコメントアウトを解除
            $output .=     '</a>';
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
        // タイトル属性
        $title_suffix = $item->post_excerpt; // タイトル属性に入力した値を取得
        $title_attr = $title_suffix ? ' title="' . esc_attr($title_suffix) . '"' : '';
        // ターゲット属性
        $item_target = isset( $item->target ) ? $item->target : '';
        $target_attribute = ( $item_target === '_blank' ) ? ' target="_blank" rel="noopener noreferrer"' : '';
        // メニュータイトル
        $title = isset( $item->title ) ? $item->title : '';
        $item_url = isset( $item->url ) ? $item->url : '';
        // URL末尾のパスセグメント（英単語スラッグ）のみを取得
        $path = parse_url($item_url, PHP_URL_PATH);
        $slug = $path ? basename(rtrim($path, '/')) : '';
        // 深度に応じた数字（2階層:01, 3階層:02, 4階層:03）。start_el / start_lvl で共通利用
        $depth_number = isset($args->depth_number) ? $args->depth_number : str_pad((string) $depth + 2, 2, '0', STR_PAD_LEFT);

        $li_class = 'mdd_item-' . $depth_number;
        $title_class = 'mdd_title-' . $depth_number;
        $link_class = 'mdd_link-' . $depth_number . ' module_textLink';
        $button_class = 'mdd_button-' . $depth_number;
        $wrapper_class = 'mdd_wrapper-' . $depth_number;
        $inner_class = 'mdd_inner-' . $depth_number;
        $item_classes = (isset($item->classes) && is_array($item->classes)) ? $item->classes : array();

        if ($has_children) {
            $li_classes = trim(implode(' ', $item_classes)) . ' ' . $li_class . ' _hasChild';
            $output .= '<li class="' . esc_attr($li_classes) . '">';
            $output .=   '<div class="' . esc_attr($title_class) . '">';
            $output .=     '<a class="' . esc_attr($link_class) . '" href="' . esc_url($item_url) . '"' . $target_attribute . $title_attr . '>';
            $output .=       '<span>' . esc_html($title) . '</span>';
            // $output .=       '<span>' . esc_html($slug) . '</span>'; // スラッグを表示する場合はコメントアウトを解除
            $output .=     '</a>';
            $output .=     '<button class="' . esc_attr($button_class) . '" type="button" title="コンテンツを開閉する"><span>開閉</span></button>';
            $output .=   '</div>';
            $output .=     '<div class="' . esc_attr($wrapper_class) . '">';
            $output .=       '<div class="' . esc_attr($inner_class) . '">';
        } else {
            $li_classes = trim(implode(' ', $item_classes)) . ' ' . $li_class . ' _noChild';
            $output .= '<li class="' . esc_attr($li_classes) . '">';
            $output .=   '<div class="' . esc_attr($title_class) . '">';
            $output .=     '<a class="' . esc_attr($link_class) . '" href="' . esc_url($item_url) . '"' . $target_attribute . $title_attr . '>';
            $output .=       '<span>' . esc_html($title) . '</span>';
            // $output .=       '<span>' . esc_html($slug) . '</span>'; // スラッグを表示する場合はコメントアウトを解除
            $output .=     '</a>';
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