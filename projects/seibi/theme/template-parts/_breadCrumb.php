<?php

/**
 * パンくずナビゲーション コンポーネント
 */

// 基本クラス
class BreadcrumbTrail
{
  private $items = [];
  private $position = 1;

  public function __construct()
  {
    // トップページへのリンクを常に最初に追加
    $this->addItem('TOP', home_url('/'));
  }

  /**
   * パンくずの項目を末尾に追加する
   *
   * 表示名は必須。現在地などリンクにしない項目では URL を省略する。
   * 呼び出し側で連続追加できるよう、自身を返す。
   *
   * @param string $name パンくずに表示する名称
   * @param string|null $url 遷移先 URL。リンクにしない場合は null
   * @return self
   */
  public function addItem(string $name, ?string $url = null): self
  {
    $this->items[] = [
      'name' => $name,
      'url' => $url,
      'position' => $this->position++
    ];
    return $this;
  }

  public function render()
  {
    $html = '<ul class="module_breadCrumb-01" itemprop="Breadcrumb" itemscope itemtype="https://schema.org/BreadcrumbList">';

    foreach ($this->items as $item) {
      $html .= '<li class="mb_item" itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">';

      if ($item['url']) {
        $html .= '<a class="mb_link" itemscope itemtype="https://schema.org/Thing" itemprop="item" itemid="' . esc_url($item['url']) . '" href="' . esc_url($item['url']) . '" title="' . esc_attr(wp_strip_all_tags($item['name'], true)) . 'に移動する">';
        $html .= '<span class="mb_text" itemprop="name">' . esc_html($item['name']) . '</span>';
        $html .= '</a>';
      } else {
        $html .= '<span class="mb_text mb_current" itemprop="name">' . esc_html($item['name']) . '</span>';
      }

      $html .= '<meta itemprop="position" content="' . $item['position'] . '" />';
      $html .= '</li>';
    }

    $html .= '</ul>';
    return $html;
  }
}

// パンくず作成用関数
function get_breadcrumb_trail()
{
  global $post;
  $trail = new BreadcrumbTrail();

  if (is_front_page()) {
    // フロントページの場合はTOPのみ
    return $trail;
  }

  if (is_home()) {
    // 投稿一覧ページ
    $post_top_id = get_option('page_for_posts');
    $trail->addItem(get_the_title($post_top_id));
    return $trail;
  }

  // ===========================================
  // 個別指定（必要であれば追加）
  // ===========================================
  // ---------- テンプレートが「XXX.php」の場合 ----------
  // if (is_page_template('XXX.php')) {

  // Case1：特定のアーカイブ一覧が親の場合
  //$link = get_post_type_archive_link('hoge'); // 一覧のリンク先
  //$trail->addItem('タイトル', $link); // タイトル

  // Case2：特定の固定ページが親の場合
  //$page = get_page_by_path('hoge_page'); // スラッグから固定ページのIDを取得
  //$link = get_permalink($page->ID);

  // パンくず末尾に追加・固定ページタイトルの場合
  //$trail->addItem(get_the_title());

  // パンくず末尾に追加・アーカイブタイトルの場合
  //$trail->addItem(post_type_archive_title('', false));

  //return $trail;
  // }

  // ---------- 投稿タイプ「hoge」のアーカイブページの場合 ----------
  // if (is_post_type_archive('hoge')) {
  // }

  // ---------- タクソノミー「hoge_cat」のシングルページの場合 ----------
  // if (is_tax('hoge_cat', 'hoge')) {
  // }

  // ---------- 親ページが「hoge」の場合 ----------
  // if (is_parent('hoge')) {
  // }

  // ---------- 投稿タイプ「hoge」のシングルページの場合 ----------
  // if (is_singular('hoge')) {
  // }

  // ---------- 投稿タイプ「hoge」のシングルページ かつ タクソノミー「hoge_cat」のターム「fuga」が付与されている場合 ----------
  // if (is_singular('news') && has_term('fuga', 'hoge_cat')) {
  // }

  // ===========================================
  // デフォルト設定
  // ===========================================
  if (is_page() && !get_post()->post_parent) {
    // 親なし固定ページ
    $trail->addItem(get_the_title());
    return $trail;
  }

  if (is_page()) {
    // 親ありの固定ページ - 親階層も表示
    $ancestors = array_reverse(get_post_ancestors($post->ID));
    foreach ($ancestors as $ancestor) {
      $trail->addItem(get_the_title($ancestor), get_permalink($ancestor));
    }
    $trail->addItem(get_the_title());
    return $trail;
  }

  if (is_singular('post')) {
    // 投稿詳細ページ
    $post_top_id = get_option('page_for_posts');
    $trail->addItem(get_the_title($post_top_id), get_permalink($post_top_id));

    // カテゴリがある場合は最初のカテゴリを表示
    // $categories = get_the_category();
    // if (!empty($categories)) {
    //   $category = $categories[0];

    //   // 親カテゴリがある場合
    //   $parents = get_category_parents($category->term_id, false, '|', true);
    //   if ($parents && !is_wp_error($parents)) {
    //     $parent_categories = explode('|', $parents);
    //     $parent_categories = array_filter($parent_categories);

    //     foreach ($parent_categories as $parent_category) {
    //       $cat_obj = get_term_by('name', $parent_category, 'category');
    //       if ($cat_obj) {
    //         $trail->addItem($cat_obj->name, get_term_link($cat_obj));
    //       }
    //     }
    //   } else {
    //     // 親カテゴリがない場合
    //     $trail->addItem($category->name, get_term_link($category));
    //   }
    // }

    $trail->addItem(get_the_title());
    return $trail;
  }

  if (is_singular()) {
    // その他の投稿タイプ
    $post_type = get_post_type();
    $post_type_obj = get_post_type_object($post_type);
    $trail->addItem($post_type_obj->label, get_post_type_archive_link($post_type));

    // タクソノミーがあれば、先頭のタクソノミーに属するタームを表示する。
    // 'names' はタクソノミー名（文字列）の配列を返す。
    // reset() は配列が空のとき false になるため、オブジェクトのプロパティとしては扱わない。
    $taxonomy_names = get_object_taxonomies($post_type, 'names');
    if (!empty($taxonomy_names)) {
      $taxonomy_name = reset($taxonomy_names);
      if (is_string($taxonomy_name) && $taxonomy_name !== '') {
        $terms = get_the_terms($post->ID, $taxonomy_name);

        // get_the_terms() は失敗時に false または WP_Error を返す
        if (!empty($terms) && !is_wp_error($terms)) {
          $term = reset($terms);
          if ($term instanceof WP_Term) {
            // 失敗時は WP_Error になるため、URL が文字列のときだけリンクにする
            $term_link = get_term_link($term);
            if (is_string($term_link)) {
              $trail->addItem($term->name, $term_link);
            }
          }
        }
      }
    }

    $trail->addItem(get_the_title());
    return $trail;
  }

  if (is_category()) {
    // カテゴリアーカイブ
    $post_top_id = get_option('page_for_posts');
    $trail->addItem(get_the_title($post_top_id), get_permalink($post_top_id));

    $category = get_queried_object();

    // 親カテゴリがある場合
    if ($category->parent) {
      $parents = get_category_parents($category->term_id, false, '|', true);
      if ($parents && !is_wp_error($parents)) {
        $parent_categories = explode('|', $parents);
        $parent_categories = array_filter($parent_categories);
        array_pop($parent_categories); // 現在のカテゴリを除外

        foreach ($parent_categories as $parent_category) {
          $cat_obj = get_term_by('name', $parent_category, 'category');
          if ($cat_obj) {
            $trail->addItem($cat_obj->name, get_term_link($cat_obj));
          }
        }
      }
    }

    $trail->addItem(single_cat_title('', false));
    return $trail;
  }

  if (is_tax()) {
    // タクソノミーアーカイブ
    $term = get_queried_object();
    $taxonomy = get_taxonomy($term->taxonomy);
    $post_type = $taxonomy->object_type[0];
    $post_type_obj = get_post_type_object($post_type);

    $trail->addItem($post_type_obj->label, get_post_type_archive_link($post_type));

    // 親タームがある場合
    if ($term->parent) {
      $ancestors = get_ancestors($term->term_id, $term->taxonomy);
      $ancestors = array_reverse($ancestors);

      foreach ($ancestors as $ancestor_id) {
        $ancestor = get_term($ancestor_id, $term->taxonomy);
        $trail->addItem($ancestor->name, get_term_link($ancestor));
      }
    }

    $trail->addItem(single_term_title('', false));
    return $trail;
  }

  if (is_search()) {
    // 検索結果ページ
    $trail->addItem(get_search_query() ? '"' . get_search_query() . '"の検索結果' : '検索キーワードが未入力です');
    return $trail;
  }

  if (is_404()) {
    // 404ページ
    $trail->addItem('404');
    return $trail;
  }

  if (is_date()) {
    // 日付アーカイブ
    $post_type = get_post_type() ?: 'post';

    if ($post_type === 'post') {
      $post_top_id = get_option('page_for_posts');
      $trail->addItem(get_the_title($post_top_id), get_permalink($post_top_id));
    } else {
      $post_type_obj = get_post_type_object($post_type);
      $trail->addItem($post_type_obj->label, get_post_type_archive_link($post_type));
    }

    // 年度アーカイブで空になる year は共通関数が返す
    $year = get_current_archive_year();
    $month = get_query_var('monthnum');
    $day = get_query_var('day');
    $is_fiscal_year = get_query_var('is_fiscal_year');

    if ($year) {
      $year_url = $post_type === 'post'
        ? get_year_link($year)
        : get_custom_post_type_year_link($post_type, $year);

      $year_label = $is_fiscal_year ? $year . '年度' : $year . '年';
      $trail->addItem($year_label, $month || $day ? $year_url : null);

      if ($month) {
        $month_url = $post_type === 'post'
          ? get_month_link($year, $month)
          : $year_url . $month . '/';

        $trail->addItem($month . '月', $day ? $month_url : null);

        if ($day) {
          $trail->addItem($day . '日');
        }
      }
    }

    return $trail;
  }

  if (is_post_type_archive()) {
    // カスタム投稿タイプのアーカイブ
    $trail->addItem(post_type_archive_title('', false));
    return $trail;
  }

  // 何にも当てはまらない場合
  $trail->addItem(wp_get_document_title());
  return $trail;
}

// 実行
$breadcrumb = get_breadcrumb_trail();
echo '<nav class="module_breadCrumb" aria-label="パンくずリスト"><div class="mb_inner global_inner">' . $breadcrumb->render() . '</div></nav>';
