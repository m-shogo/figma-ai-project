<?php

/**
 * --------------------------------------------------------------------------------
 * 
 * フロントのスタイル・JS設定
 * 
 * --------------------------------------------------------------------------------
 */
// jQueryのバージョン指定
function replace_default_jquery() {
  // デフォルトの jQuery を登録解除
  wp_deregister_script('jquery');

  // カスタム jQuery を登録
  wp_register_script('jquery', get_stylesheet_directory_uri() . '/js/jquery-3.7.1.min.js', [], null, true);

  // カスタム jQuery をキューに追加
  wp_enqueue_script('jquery');
}
add_action('wp_enqueue_scripts', 'replace_default_jquery');

// ==========================================================================
// JavaScript、CSSの読み込み
// ==========================================================================
function my_enqueue_scripts() {
    // JavaScript
    wp_enqueue_script('swiper-script', get_theme_file_uri('/js/swiper-bundle.min.js'), array(), '14.0.1', ['strategy' => 'defer','in_footer' => false]);
    wp_enqueue_script('modaal-script', get_theme_file_uri('/js/modaal.min.js'), array('jquery'), '0.4.4', ['strategy' => 'defer','in_footer' => false]);
    // wp_enqueue_script('scroll-hint-script', get_theme_file_uri('/js/scroll-hint.min.js'), array(), '1.2.8', ['strategy' => 'defer','in_footer' => false]);
    wp_enqueue_script(
      'common-script',
      get_theme_file_uri('/js/common.js'),
      array(
        'jquery',
        'swiper-script',
        'modaal-script',
        // 'scroll-hint-script'
        ),
      filemtime(get_theme_file_path('/js/common.js')),
      ['strategy' => 'defer','in_footer' => false]
    );

    if(is_front_page()){
        wp_enqueue_script('home-script', get_theme_file_uri('/js/home.js'), array('common-script'), filemtime(get_theme_file_path('/js/home.js')), ['strategy' => 'defer','in_footer' => false]);
    }

    if (is_page_template('templates/template-form.php')) {
        wp_enqueue_script('formidable-script', get_theme_file_uri('/js/form.js'), array('jquery'), filemtime(get_theme_file_path('/js/form.js')), ['strategy' => 'defer', 'in_footer' => false]);

        // コンテンツ内に郵便番号フィールド（p-postal-code）がある場合のみ yubinbango を読み込む
        $content = apply_filters('the_content', get_the_content());
        if (str_contains($content, 'p-postal-code')) {
            wp_enqueue_script('yubinbango-script', get_theme_file_uri('/js/yubinbango.js'), array(), null, ['strategy' => 'defer', 'in_footer' => false]);
        }
    }

    // CSS
    wp_enqueue_style('css-style', get_stylesheet_uri(), array(), null);
    wp_enqueue_style('swiper-style', get_theme_file_uri('/css/swiper-bundle.min.css'), array(), '14.0.1', 'all');
    wp_enqueue_style('modaal-style', get_theme_file_uri('/css/modaal.min.css'), array(), '0.4.4', 'all');
    // wp_enqueue_style('scroll-hint-style', get_theme_file_uri('/css/scroll-hint.min.css'), array(), '1.2.8', 'all');
    wp_enqueue_style('flexible-table-block'); // プラグインで登録済みのスタイルをenqueue（テンプレートでテーブルクラスを直接使用しているため必要）
    wp_enqueue_style('common-style', get_theme_file_uri('/css/style.css'), array(), filemtime(get_theme_file_path('/css/style.css')), 'all');
}
add_action('wp_enqueue_scripts', 'my_enqueue_scripts');

// ==========================================================================
// ビジュアルエディタ用CSSの設定
//
// WordPress 6.3 以降、投稿キャンバスは iframe の中にある。
// enqueue_block_editor_assets で読んだ CSS は親画面にだけ出る。
// その CSS が .wp-block か .editor-styles-wrapper を含むと、エディタは互換のため
// iframe へコピーし、次の警告を出す。
// 「was added to the iframe incorrectly. Please use block.json or enqueue_block_assets」
//
// enqueue_block_assets で読むと、同じ id のまま iframe 用アセット（__unstableResolvedAssets）
// に入る。iframe 側に同じ id が既にあるとコピーも警告も起きない。
// ==========================================================================

/**
 * ブロックエディタの iframe に載せるスタイル。
 * 管理画面の enqueue_block_assets と、iframe 用アセット収集の両方で実行される。
 */
function enqueue_block_editor_iframe_styles() {
    // フロントの enqueue_block_assets ではエディタ用 CSS を出さない。
    if (!is_admin()) {
        return;
    }

    $editor_style_path = get_theme_file_path('/css/editor-style.css');
    wp_enqueue_style(
        'editor-style',
        get_theme_file_uri('/css/editor-style.css'),
        array(),
        is_readable($editor_style_path) ? filemtime($editor_style_path) : null
    );

    // サイトエディタは get_block_editor_settings の後にプラグインが enqueue する。
    // そのままだと iframe 用アセットに入らないので、プラグインより先に登録する。
    enqueue_tadv_block_editor_styles_for_iframe();

    // コアは enqueue_block_editor_assets で CSS 変数を出す。inline の二重追加はしない。
    if (wp_style_is('global-styles-css-custom-properties', 'registered')) {
        wp_enqueue_style('global-styles-css-custom-properties');
    } elseif (function_exists('wp_enqueue_global_styles_css_custom_properties')) {
        wp_enqueue_global_styles_css_custom_properties();
    }

    // カラーパレット。editor.php の admin 直出力は iframe 警告になるため、こちらで読む。
    if (function_exists('build_theme_editor_palette_css')) {
        $palette_css = build_theme_editor_palette_css();
        $palette_handle = 'theme-editor-palette-block-editor';
        if ($palette_css !== '' && !wp_style_is($palette_handle, 'registered')) {
            wp_register_style($palette_handle, false);
            wp_add_inline_style($palette_handle, $palette_css);
        }
        if ($palette_css !== '' || wp_style_is($palette_handle, 'registered')) {
            wp_enqueue_style($palette_handle);
        }
    }
}
add_action('enqueue_block_assets', 'enqueue_block_editor_iframe_styles');

// コアの添付先を外し、上の enqueue_block_assets に一本化する。
remove_action('enqueue_block_editor_assets', 'wp_enqueue_global_styles_css_custom_properties');

/**
 * Advanced Editor Tools（tinymce-advanced）のキャンバス用 CSS を iframe に載せる。
 * プラグイン本体は enqueue_block_editor_assets で tadv-block-editor-styles を読む。
 */
function enqueue_tadv_block_editor_styles_for_iframe() {
    $style_handle = 'tadv-block-editor-styles';
    if (wp_style_is($style_handle, 'registered')) {
        wp_enqueue_style($style_handle);
        return;
    }

    if (!function_exists('is_plugin_active')) {
        require_once ABSPATH . 'wp-admin/includes/plugin.php';
    }
    if (!is_plugin_active('tinymce-advanced/tinymce-advanced.php')) {
        return;
    }

    $css_path = WP_PLUGIN_DIR . '/tinymce-advanced/block-editor/tma-block-editor.css';
    if (!is_readable($css_path)) {
        return;
    }

    wp_enqueue_style(
        $style_handle,
        plugins_url('block-editor/tma-block-editor.css', WP_PLUGIN_DIR . '/tinymce-advanced/tinymce-advanced.php'),
        array(),
        filemtime($css_path)
    );
}

// ==========================================================================
// global-stylesのインラインCSS出力を排除する
// ==========================================================================
remove_action( 'wp_enqueue_scripts', 'wp_enqueue_global_styles' );
remove_action( 'wp_footer', 'wp_enqueue_global_styles', 5 );
add_action('wp_footer', function() {
	wp_dequeue_style( 'core-block-supports');
}, 5);

// WP 6.9.1以降、block-style-variation-styles は未登録の global-styles を依存にすると Notice になる。
// 実体CSSは出さず、空ハンドルだけ先に登録して依存関係を満たす。
add_action('wp_default_styles', function ($wpStyles) {
	if (!isset($wpStyles->registered['global-styles'])) {
		$wpStyles->add('global-styles', false);
	}
});

// ==========================================================================
// コアブロックのスタイルを「分割読み込み」ではなく「結合された外部ファイル」で読み込む
// false = wp-block-library として1つの外部CSSで読み込み（インライン化されにくい）
// true  = ページ内のブロックに応じて必要な分だけ読み込み（WP 6.9+ ではインラインになりやすい）
// 参考: https://developer.wordpress.org/reference/hooks/should_load_separate_core_block_assets/
// ==========================================================================
add_filter('should_load_separate_core_block_assets', '__return_false');

// ==========================================================================
// ビジュアルエディタ用CSSキャッシュクリア
// https://qiita.com/m_t_of/items/22d5227000a9b2602729
// ==========================================================================
// function extend_tiny_mce_before_init($mce_init)
// {
//   $mce_init['cache_suffix'] = 'v=' . time();
//   return $mce_init;
// }
//add_filter( 'tiny_mce_before_init', 'extend_tiny_mce_before_init' );

// ==========================================================================
// 絵文字用スクリプト・スタイルの削除
// ==========================================================================
function disable_emoji()
{
  remove_action('wp_head', 'print_emoji_detection_script', 7);
  remove_action('admin_print_scripts', 'print_emoji_detection_script');
  remove_action('wp_print_styles', 'print_emoji_styles');
  remove_action('admin_print_styles', 'print_emoji_styles');
  remove_filter('the_content_feed', 'wp_staticize_emoji');
  remove_filter('comment_text_rss', 'wp_staticize_emoji');
  remove_filter('wp_mail', 'wp_staticize_emoji_for_email');
}

add_action('init', 'disable_emoji');

// ==========================================================================
// WordPressヘッダーの不要なdns-prefetchを削除する
// https://on-ze.com/archives/6018
// ==========================================================================
remove_action('wp_head', 'wp_resource_hints', 2);


// ==========================================================================
// headに出力される不要なコードの削除
// https://cocorograph.co/knowledge/how-to-delete-wordpress-unnecessary-tags/
// ==========================================================================
// generatorを非表示にする
remove_action('wp_head', 'wp_generator');
// EditURIを非表示にする
remove_action('wp_head', 'rsd_link');
// wlwmanifestを非表示にする
remove_action('wp_head', 'wlwmanifest_link');
// 短縮URLを非表示にする
remove_action('wp_head', 'wp_shortlink_wp_head');
// 投稿の RSS フィードリンクを非表示にする
remove_action('wp_head', 'feed_links', 2);
// コメントフィードを非表示にする
remove_action('wp_head', 'feed_links_extra', 3);

// ==========================================================================
// パスワード保護ページを一覧から除外
// ==========================================================================
function not_password_output($query)
{
  if (!is_admin() && $query->is_main_query()) {
    if ($query->is_archive() || $query->is_category() || $query->is_home()) {
      $query->set('has_password', false);
    }
  }
}
add_action('pre_get_posts', 'not_password_output');

// ==========================================================================
// カテゴリスラッグクラスをbodyクラスに含める
// ==========================================================================
function add_page_slug_class_name($classes)
{
  if (is_page()) {
    $page      = get_post(get_the_ID());
    $classes[] = $page->post_name;

    $parent_id = $page->post_parent;
    if (0 == $parent_id) {
      $classes[] = get_post($parent_id)->post_name;
    } else {
      $progenitor_detail = get_ancestors($page->ID, 'page', 'post_type');
      $progenitor_id = array_pop($progenitor_detail);
      $classes[]     = get_post($progenitor_id)->post_name . '-child';
    }
  }

  return $classes;
}
add_filter('body_class', 'add_page_slug_class_name');

// ==========================================================================
// 自動で設定されるファビコンを削除 WordPress5.4以降
// ==========================================================================
function wp_favicon_delete()
{
  exit;
}
add_action("do_faviconico", "wp_favicon_delete");

// ==========================================================================
// body id取得
// ==========================================================================
function my_body_id()
{
  $post_obj =  $GLOBALS['wp_the_query']->get_queried_object();
  $slug = '';
  if (is_front_page()) {
    $slug = 'top';
    if (is_page() && get_post(get_the_ID())->post_name) {
      $slug = $post_obj->post_name;
    }
  } elseif (is_category()) {
    $slug = $post_obj->taxonomy . '-' . $post_obj->category_nicename;
  } elseif (is_tax()) {
    $slug = $post_obj->taxonomy . '-' . $post_obj->slug;
  } elseif (is_tag()) {
    $slug = $post_obj->slug;
  } elseif (is_year()) {
    $nendo = preg_replace('/[^0-9a-zA-Z]/', '', get_archive_title());
    $slug = 'archive-' . $nendo;
  } elseif (is_singular()) {
    $slug = $post_obj->post_name;
  } elseif (is_home()) {
    $slug = 'archive-' . $post_obj->post_name;
  } elseif (is_archive()) {
    $slug = 'archive-' . get_post_type();
  } elseif (is_search()) {
    $slug  = $GLOBALS['wp_the_query']->posts ? 'search-results' : 'search-no-results';
  } elseif (is_404()) {
    $slug = 'error404';
  }
  $body_id = esc_attr($slug);
  echo ($body_id) ? 'id="' . $body_id . '"' : '';
}

// ==========================================================================
// echo get_archive_title(); 余計な文字を削除
// https://wemo.tech/1161
// ==========================================================================
function get_archive_title()
{
  if (is_tag()) {
    return single_tag_title("", false);
  }
  if (get_post_type() === 'post' && is_home()) { //投稿トップ
    return single_post_title('', false);
  } elseif (get_post_type() === 'post' && is_single() && is_singular('post') && !is_date()) { // シングルタイトル
    $postType_name = esc_html(get_post_type_object(get_post_type())->labels->singular_name);
    return $postType_name;
  } elseif (get_post_type() === 'post' && is_category()) { // カテゴリトップのタイトル
    return single_term_title('', false);
  }
  if (get_post_type() && !is_date() && !is_tax()) { // カスタム投稿まとめ
    $postType_name = esc_html(get_post_type_object(get_post_type())->label);
    return $postType_name;
  } elseif (get_post_type() && is_tax()) { // カテゴリトップのタイトル
    return single_term_title('', false);
  }
  //アーカイブページじゃない場合、 false を返す
  //if (!is_archive()) return false;
  //日付アーカイブページなら
  if (is_date()) {
    $post_type = get_post_type() ?: 'post';
    $is_fiscal = in_array($post_type, get_fiscal_year_post_types(), true);
    $year_suffix = $is_fiscal ? '年度' : '年';

    // 年度アーカイブは year が空になるので、共通関数から年を取る
    $year_val = get_current_archive_year();

    if (is_year()) {
      $date_name = $year_val . $year_suffix . single_term_title('', false);
    } elseif (is_month()) {
      $date_name = $year_val . $year_suffix . get_query_var('monthnum') . '月';
    } else {
      $date_name = $year_val . $year_suffix . get_query_var('monthnum') . '月' . get_query_var('day') . '日';
    }
    //日付アーカイブページかつ、投稿タイプアーカイブページでもある場合
    //    if (is_post_type_archive()) {
    //      return $date_name."".post_type_archive_title('',false);
    //    }
    return $date_name;
  }
  //投稿タイプのアーカイブページなら
  if (is_post_type_archive()) {
    return post_type_archive_title('', false);
  }
  //投稿者アーカイブページなら
  if (is_author()) {
    return "投稿者" . get_queried_object()->data->display_name;
  }
  //それ以外(カテゴリ・タグ・タクソノミーアーカイブページ)
  return single_term_title('', false);
}

// ==========================================================================
// <title>変更 年度表示
// https://wp-doctor.jp/blog/2019/09/03/%E3%83%AF%E3%83%BC%E3%83%89%E3%83%97%E3%83%AC%E3%82%B9%E3%81%AEtitle%E3%82%BF%E3%82%B0%E3%81%AE%E4%B8%AD%E8%BA%AB%E3%82%92%E7%89%B9%E5%AE%9A%E3%81%AE%E6%9D%A1%E4%BB%B6%E4%B8%8B%E3%81%A7/
// ==========================================================================
function wp_custom_title_output($title)
{
  if (is_year()) {
    $post_type = get_post_type() ?: 'post';
    $is_fiscal = in_array($post_type, get_fiscal_year_post_types(), true);
    $year_suffix = $is_fiscal ? '年度' : '年';

    // 投稿タイプのラベルを取得
    if ($post_type === 'post') {
      $post_type_label = get_the_title(get_option('page_for_posts'));
    } else {
      $post_type_label = get_post_type_object($post_type)->label;
    }

    $year_val = get_current_archive_year();
    $title['title'] = $post_type_label . ' ' . $year_val . $year_suffix;
  }
  return $title;
}
add_filter('document_title_parts', 'wp_custom_title_output');

// ==========================================================================
// カスタム投稿タイプの年別アーカイブURLを取得
// パーマリンク構造に応じて /date/ の有無を自動判定
// ==========================================================================
function get_custom_post_type_year_link($post_type, $year)
{
  $permalink_structure = get_option('permalink_structure');
  $base = home_url('/' . $post_type . '/');

  // %post_id% を含む場合、数字のみのURLは投稿IDと競合するため /date/ を付与
  if (strpos($permalink_structure, '%post_id%') !== false) {
    return $base . 'date/' . $year . '/';
  }
  return $base . $year . '/';
}

// ==========================================================================
// 表示中のアーカイブ年
// 年度アーカイブはクエリの year を空にするため、消す前の年を fiscal_year に残す。
// クエリに年が無いときだけ、URL パスの4桁から補う。
// ==========================================================================
function get_current_archive_year()
{
  $year = (int) get_query_var('year');
  if ($year > 0) {
    return $year;
  }

  // 年度アーカイブ用に控えた年
  $fiscal_year = (int) get_query_var('fiscal_year');
  if ($fiscal_year > 0) {
    return $fiscal_year;
  }

  if (!isset($_SERVER['REQUEST_URI'])) {
    return 0;
  }

  $request_path = (string) parse_url(wp_unslash($_SERVER['REQUEST_URI']), PHP_URL_PATH);
  $path_segments = explode('/', trim($request_path, '/'));
  foreach ($path_segments as $path_segment) {
    if (preg_match('/^\d{4}$/', $path_segment)) {
      return (int) $path_segment;
    }
  }

  return 0;
}

// ==========================================================================
// 年度別アーカイブを使用する投稿タイプ
// ==========================================================================
function get_fiscal_year_post_types()
{
  return [
    'post',
    'event',
  ];
}

// ==========================================================================
// 年度別アーカイブ作成
// ==========================================================================
function custom__pre_get_posts($query)
{
  if (is_admin() || ! $query->is_main_query()) {
    return $query;
  }

  if (is_year()) {
    $fiscal_year_types = get_fiscal_year_post_types();
    $post_type = get_query_var('post_type') ?: 'post';

    if (in_array($post_type, $fiscal_year_types, true)) {
      $y = get_query_var('year');
      $date_from = $y . '-04-01';
      $date_to = ($y + 1) . '-03-31 23:59:59';
      $query->set('date_query', array(
        array(
          'after' => $date_from,
          'before' => $date_to,
          'inclusive' => true,
        ),
      ));
      // 暦年の絞り込みを外す前に、表示中の年度として残す
      $query->set('fiscal_year', (int) $y);
      $query->set('year', ''); //元々あった年指定を削除
      $query->set('is_fiscal_year', true); // 年度別アーカイブフラグ
    }
  }
  return $query;
}
add_action('pre_get_posts', 'custom__pre_get_posts');

// ==========================================================================
// 年度別アーカイブリスト作成
// ==========================================================================
function get_archives_by_fiscal_year($args = '')
{
  global $wpdb;

  $defaults = array(
    'post_type' => 'post',
    'post_status' => 'publish',
    'limit' => '',
  );

  $r = wp_parse_args($args, $defaults);

  $post_type = isset($r['post_type']) ? $r['post_type'] : 'post';
  $limit = isset($r['limit']) ? absint($r['limit']) : '';

  if (!empty($limit)) {
    $limit = 'LIMIT ' . $limit;
  } else {
    $limit = '';
  }

  $sql = $wpdb->prepare(
    "SELECT YEAR(ADDDATE(post_date, INTERVAL -3 MONTH)) AS `year`, COUNT(ID) AS `posts`
          FROM $wpdb->posts
          WHERE post_type = %s AND post_status = 'publish'
          GROUP BY YEAR(ADDDATE(post_date, INTERVAL -3 MONTH))
          ORDER BY post_date DESC
          $limit",
    $post_type
  );

  $arcresults = (array) $wpdb->get_results($sql);
  return $arcresults;
}

// ==========================================================================
// 年別アーカイブリストを表示（年度を使用しない場合は下記使用）
// ==========================================================================
function get_archives_by_year($post_type = 'post')
{
  $cat = get_the_category();
  $cat_id = '';
  $cat_slug = '';
  if (isset($cat[0]->cat_ID)) {
    $cat_id = $cat[0]->cat_ID;
  }
  if (isset($cat[0]->slug)) {
    $cat_slug = $cat[0]->slug;
  }
  $year = NULL; // 年の初期化
  $args = array( // クエリの作成
    'post_type' => $post_type, // 投稿タイプの指定
    'orderby' => 'date', // 日付順で表示
    'posts_per_page' => -1 // すべての投稿を表示
  );
  $the_query = new WP_Query($args);
  if ($the_query->have_posts()) { // 投稿があれば表示
    while ($the_query->have_posts()) : $the_query->the_post(); // ループの開始
      if ($year != get_the_date('Y')) { // 同じ年でなければ表示
        $year = get_the_date('Y'); // 年の取得
        $postTopId = get_option('page_for_posts');
        echo '<li><a class="lnl_title mm_title-01" href="' . esc_url(get_permalink($postTopId) . $year . '/') . '" title="' . esc_attr($year . '年のアーカイブを表示する') . '"><span>' . $year . '年</span></a></li>'; // 年別アーカイブリストの表示
      }
    endwhile; // ループの終了
    wp_reset_postdata(); // クエリのリセット
  }
}

// ==========================================================================
// 指定したスラッグのページが親かどうか判定
// ==========================================================================
function is_parent($slug)
{
  global $post;
  $result = false;

  if (!empty($post->post_parent)) {
    $post_data = get_post($post->post_parent);
    if ($slug == $post_data->post_name) {
      $result = true;
    }
  }

  return $result;
}

// ==========================================================================
// メールアドレスっぽい文字列を検出してエンティティ化
// ==========================================================================
function obfuscate_emails_in_content($content)
{
  // メールアドレスっぽい文字列を検出してエンティティ化
  return preg_replace_callback(
    '/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/',
    function ($matches) {
      return antispambot($matches[0]);
    },
    $content
  );
}
add_filter('the_content', 'obfuscate_emails_in_content');

// ==========================================================================
// ファイルリンクは別タブで開き、本文中のリンクへ表示テキストから title を付与する
// ==========================================================================
function add_blank_target_to_file_links($content)
{
  // 外部リンクとして開く拡張子の一覧
  $extensions = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'xlsm', 'ppt', 'pptx', 'zip', 'docm', 'png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif', 'mp4', 'mp3', 'webm', 'mov', 'avi'];
  $pattern = '/\.(' . implode('|', $extensions) . ')$/i';

  return preg_replace_callback(
    // 開始タグだけでなく、ボタンに入力した表示テキスト（</a> まで）も取る
    '/<a\s([^>]*)href=["\']([^"\']*)["\']([^>]*)>(.*?)<\/a>/is',
    function ($matches) use ($pattern) {
      $href = $matches[2];
      $path = parse_url($href, PHP_URL_PATH);
      $before = $matches[1];
      $after  = $matches[3];
      // ボタン（リンク）内に入力されたテキスト。タグと改行は除く
      $label = trim(html_entity_decode(wp_strip_all_tags($matches[4], true), ENT_QUOTES, 'UTF-8'));

      // 対象拡張子のファイルは別タブ、それ以外のリンクは通常遷移
      $is_file_link = $path && preg_match($pattern, $path);

      // ファイルリンクで target が無ければ別タブで開く
      if ($is_file_link && stripos($before . $after, 'target=') === false) {
        $after .= ' target="_blank" rel="noreferrer external"';
      }

      // エディタで title が付いていなければ、入力テキストから付ける
      // target="_blank" があるリンク（ファイルで付与した場合を含む）は「を別タブで開く」
      // それ以外は「に移動する」
      $title_attr = '';
      if ($label !== '' && stripos($before . $after, 'title=') === false) {
        $opens_in_new_tab = preg_match('/target\s*=\s*([\'"])_blank\1/i', $before . $after);
        $title_suffix = $opens_in_new_tab ? 'を別タブで開く' : 'に移動する';
        $title_attr = ' title="' . esc_attr($label . $title_suffix) . '"';
      }

      // ファイルでもなく、付ける title も無い場合は元のタグのまま返す
      if (!$is_file_link && $title_attr === '') {
        return $matches[0];
      }

      return '<a ' . $before . 'href="' . esc_url($href) . '"' . $after . $title_attr . '>' . $matches[4] . '</a>';
    },
    $content
  );
}
add_filter('the_content', 'add_blank_target_to_file_links');

// ==========================================================================
// head内ページタイトル自動出力制限
// ==========================================================================
add_filter('document_title_separator', function() {
  return '|';
});
remove_theme_support('title-tag');
remove_action('wp_head', '_wp_render_title_tag', 1);
remove_action('wp_head', 'wp_title', 1);

// ==========================================================================
// テーマ内の CSS を読み、<style> へ埋め込む用に先頭の @charset だけ除いて出力する。
// ==========================================================================
function include_inline_css($relative_path)
{
  $file_path = get_theme_file_path($relative_path);
  if (!is_readable($file_path)) {
    return;
  }

  $css = file_get_contents($file_path);
  // HTML の style 要素内では @charset は使えないため、先頭の宣言だけ取り除く
  $css = preg_replace('/^\s*@charset\s+["\'][^"\']+["\'];\s*/i', '', $css);

  echo $css;
}

// ==========================================================================
// 日付のフォーマットから曜日を返す
// ==========================================================================
/**
 * Y-m-d の日付文字列から、サイトのタイムゾーンでの曜日（日〜土）を返す
 *
 * WordPress は PHP のタイムゾーンを UTC に固定する。
 * strtotime() と date() だと、日付だけの文字列が UTC の 0 時として扱われる。
 * 引数は日付文字列。date('w') の 0〜6 を渡すと strtotime が失敗し、
 * 失敗値 0（1970-01-01、木曜日）の曜日になる。
 *
 * @param string $date ACF の日付。return_format は Y-m-d
 * @return string 日・月・火・水・木・金・土。解釈できないときは空文字
 */
function get_weekday_from_date($date)
{
  $weekdays = ['日', '月', '火', '水', '木', '金', '土'];
  $event_date_time = parse_event_date($date);
  if (!$event_date_time) {
    return '';
  }

  return $weekdays[(int) $event_date_time->format('w')];
}

/**
 * ACF の日付文字列を、サイトのタイムゾーンの日付として解釈する
 *
 * 先頭の ! は、解釈しなかった時分秒を「今」ではなく 0 時にリセットするため。
 *
 * @param string $date Y-m-d
 * @return DateTimeImmutable|null
 */
function parse_event_date($date)
{
  if (!is_string($date) || $date === '') {
    return null;
  }

  $timezone = function_exists('wp_timezone') ? wp_timezone() : new DateTimeZone('Asia/Tokyo');
  $event_date_time = DateTimeImmutable::createFromFormat('!Y-m-d', $date, $timezone);

  // 余剰文字があると createFromFormat は警告付きでオブジェクトを返すことがある
  $parse_errors = DateTimeImmutable::getLastErrors();
  if (!$event_date_time || ($parse_errors && ($parse_errors['warning_count'] > 0 || $parse_errors['error_count'] > 0))) {
    return null;
  }

  return $event_date_time;
}

// ==========================================================================
// ページネーションのリンクへ title を付ける
// ==========================================================================
/**
 * paginate_links() が出力する a 要素へ title を付ける
 *
 * paginate_links() に title 用の引数はない。
 * paginate_links フィルターが受け取るのは各リンクの URL だけで、戻り値は直後に esc_url() される。
 * HTML 全体を書き換えられるのは paginate_links_output（WordPress 5.7.0 以降）の方。
 * type が array のときはこのフィルターを通らずに配列が返る。このテーマのページャーは plain なので対象になる。
 *
 * 前へ・次へは中身が空の span なので、title がそのリンクの名前になる。
 * ページ番号は表示中の数字が名前になり、title はマウスオーバー時の補足になる。
 *
 * @param string $output paginate_links() の HTML
 * @return string
 */
function add_title_to_paginate_links($output)
{
  if (!is_string($output) || $output === '') {
    return $output;
  }

  // 各 a 要素の class と中身から title を決める。既存の title は上書きしない
  $output = preg_replace_callback(
    '/<a\b([^>]*)>(.*?)<\/a>/is',
    function ($matches) {
      $attributes = $matches[1];
      $inner_html = $matches[2];

      if (preg_match('/\btitle\s*=/i', $attributes)) {
        return $matches[0];
      }

      $title = '';
      if (preg_match('/\bclass\s*=\s*(["\'])([^"\']*)\1/i', $attributes, $class_match)) {
        $class_name = $class_match[2];
        // class="prev page-numbers" のように、単語として prev / next があるときだけ付ける
        if (preg_match('/(?:^|\s)prev(?:\s|$)/', $class_name)) {
          $title = '前のページへ';
        } elseif (preg_match('/(?:^|\s)next(?:\s|$)/', $class_name)) {
          $title = '次のページへ';
        }
      }

      if ($title === '') {
        $page_label = trim(wp_strip_all_tags($inner_html));
        // number_format_i18n() の桁区切り（1,000 など）を除いて、ページ番号かどうかを判定する
        $page_number = str_replace([',', '，', ' '], '', $page_label);
        if ($page_number !== '' && ctype_digit($page_number)) {
          $title = $page_label . 'ページ目へ';
        }
      }

      if ($title === '') {
        return $matches[0];
      }

      return '<a' . $attributes . ' title="' . esc_attr($title) . '">' . $inner_html . '</a>';
    },
    $output
  );

  return is_string($output) ? $output : '';
}
add_filter('paginate_links_output', 'add_title_to_paginate_links');