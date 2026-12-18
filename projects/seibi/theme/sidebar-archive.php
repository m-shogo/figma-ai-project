<?php if (get_current_post_type() === 'post' || is_category()): ?>
    <nav class="local_navigation" id="local_navigation">
        <ul class="ln_links module_menu">
            <li class="lnl_item-02 mm_item-02">
                <div class="lnl_title-02 mm_title-02">
                    <div class="lnl_link-02 mm_link-02">
                        <span>カテゴリー</span>
                    </div>
                </div>
                <div class="lnl_wrapper-02 mm_wrapper-02">
                    <div class="lnl_inner-02 mm_inner-02">
                        <ul class="lnl_list-02 mm_list-02">
                            <li class="lnl_item-03 mm_item-03 _noChild">
                                <div class="lnl_title-03 mm_title-03">
                                    <a class="lnl_link-03 mm_link-03" href="<?php echo get_permalink(get_option('page_for_posts')); ?>" title="すべての記事を表示する">
                                        <span>すべて</span>
                                    </a>
                                </div>
                            </li>
                            <?php
                            $args = array(
                                'post_type' => 'post', // 投稿タイプの指定
                                'orderby' => 'id',
                                'hide_empty' => false, // 投稿がないカテゴリを出すかどうか
                                'parent' => 0,
                            );
                            $categories = get_categories($args);
                            ?>
                            <?php foreach ($categories as $category) : ?>
                                <?php
                                // カテゴリIDを取得
                                $cat_parent_id = $category->cat_ID;
                                //カテゴリのリンクURLを取得
                                $cat_parent_link = get_category_link($cat_parent_id);
                                //カテゴリの名前を取得
                                $cat_parent_name = $category->name;
                                //カテゴリのタイトルを生成
                                $cat_parent_title = wp_strip_all_tags($cat_parent_name, true) . 'のカテゴリーで絞り込む';
                                //子カテゴリのIDを配列で取得。配列の長さを変数に格納
                                $child_cat_num = count(get_term_children($cat_parent_id, 'category'));
                                //子カテゴリが存在する場合
                                ?>
                                <?php if ($child_cat_num > 0) : ?>
                                    <li class="lnl_item-03 mm_item-03 _hasChild">
                                        <div class="lnl_title-03 mm_title-03">
                                            <a class="lnl_link-03 mm_link-03" href="<?php echo esc_url($cat_parent_link); ?>" title="<?php echo esc_attr($cat_parent_title); ?>">
                                                <span><?php echo esc_html($cat_parent_name); ?></span>
                                            </a>
                                            <button class="lnl_button-03 mm_button-03" type="button" title="コンテンツを開閉する"><span>開閉</span></button>
                                        </div>
                                        <div class="lnl_wrapper-03 mm_wrapper-03">
                                            <div class="lnl_inner-03 mm_inner-03">
                                                <ul class="lnl_list-03 mm_list-03">
                                                    <?php
                                                    //子カテゴリの一覧取得条件
                                                    $category_children_args = array(
                                                        'orderby' => 'id',
                                                        'hide_empty' => 0,
                                                        'parent' => $cat_parent_id,
                                                    );
                                                    //子カテゴリの一覧取得
                                                    $category_children = get_categories($category_children_args);
                                                    //子カテゴリの数だけリスト出力
                                                    ?>
                                                    <?php foreach ($category_children as $child_val) : ?>
                                                        <?php
                                                        //子カテゴリIDを取得
                                                        $cat_child_id = $child_val->cat_ID;
                                                        //子カテゴリのリンクURLを取得
                                                        $cat_child_link = get_category_link($cat_child_id);
                                                        //子カテゴリの名前を取得
                                                        $cat_child_name = $child_val->name;
                                                        //子カテゴリのタイトルを生成
                                                        $cat_child_title = wp_strip_all_tags($cat_child_name, true) . 'のカテゴリーで絞り込む';
                                                        ?>
                                                        <li class="lnl_item-04 mm_item-04 _noChild">
                                                            <div class="lnl_title-04 mm_title-04">
                                                                <a class="lnl_link-04 mm_link-04" href="<?php echo esc_url($cat_child_link); ?>" title="<?php echo esc_attr($cat_child_title); ?>">
                                                                    <span><?php echo esc_html($cat_child_name); ?></span>
                                                                </a>
                                                            </div>
                                                        </li>
                                                    <?php endforeach; ?>
                                                </ul>
                                            </div>
                                        </div>
                                    </li>
                                <?php else: ?>
                                    <li class="lnl_item-03 mm_item-03 _noChild">
                                        <div class="lnl_title-03 mm_title-03">
                                            <a class="lnl_link-03 mm_link-03" href="<?php echo esc_url($cat_parent_link); ?>" title="<?php echo esc_attr($cat_parent_title); ?>">
                                                <span><?php echo esc_html($cat_parent_name); ?></span>
                                            </a>
                                        </div>
                                    </li>
                                <?php endif; ?>
                            <?php endforeach; ?>
                        </ul>
                    </div>
                </div>
            </li>
        </ul>
        <ul class="ln_links module_menu">
            <li class="lnl_item-02 mm_item-02">
                <div class="lnl_title-02 mm_title-02">
                    <div class="lnl_link-02 mm_link-02">
                        <span>アーカイブ</span>
                    </div>
                </div>
                <div class="lnl_wrapper-02 mm_wrapper-02">
                    <div class="lnl_inner-02 mm_inner-02">
                        <ul class="lnl_list-02 mm_list-02">
                            <?php if (in_array('post', get_fiscal_year_post_types(), true)): ?>
                                <?php
                                $archives = get_archives_by_fiscal_year();
                                ?>
                                <?php foreach ($archives as $archive): ?>
                                    <li class="lnl_item-03 mm_item-03 _noChild">
                                        <div class="lnl_title-03 mm_title-03">
                                            <a class="lnl_link-03 mm_link-03" href="<?php echo esc_url(get_year_link($archive->year)); ?>" title="<?php echo esc_attr($archive->year); ?>年度のアーカイブを表示する">
                                                <span><?php echo esc_html($archive->year) ?>年度</span>
                                            </a>
                                        </div>
                                    </li>
                                <?php endforeach; ?>
                            <?php else: ?>
                                <?php
                                $year_query = new WP_Query(array(
                                    'post_type' => 'post',
                                    'orderby' => 'date',
                                    'order' => 'DESC',
                                    'posts_per_page' => -1,
                                    'ignore_sticky_posts' => true,
                                ));
                                $displayed_year = null;
                                ?>
                                <?php while ($year_query->have_posts()) : $year_query->the_post(); ?>
                                    <?php
                                    $current_year = get_the_date('Y');
                                    ?>
                                    <?php if ($displayed_year !== $current_year): ?>
                                        <?php
                                        $displayed_year = $current_year;
                                        ?>
                                        <li class="lnl_item-03 mm_item-03 _noChild">
                                            <div class="lnl_title-03 mm_title-03">
                                                <a class="lnl_link-03 mm_link-03" href="<?php echo esc_url(get_year_link($current_year)); ?>" title="<?php echo esc_attr($current_year); ?>年度のアーカイブを表示する">
                                                    <span><?php echo esc_html($current_year) ?>年</span>
                                                </a>
                                            </div>
                                        </li>
                                    <?php endif; ?>
                                <?php endwhile; ?>
                                <?php wp_reset_postdata(); ?>
                            <?php endif; ?>
                        </ul>
                    </div>
                </div>
            </li>
        </ul>
    </nav>
<?php else: ?>
    <?php
    // その他カスタム投稿
    ?>
    <nav class="archive_navigation" id="archive_navigation">
        <ul class="an_links module_menu">
            <li class="anl_item-02 mm_item-02">
                <div class="anl_title-02 mm_title-02">
                    <div class="anl_link-02 mm_link-02">
                        <span>カテゴリー</span>
                    </div>
                </div>
                <div class="anl_wrapper-02 mm_wrapper-02">
                    <div class="anl_inner-02 mm_inner-02">
                        <ul class="anl_list-02 mm_list-02">
                            <li class="anl_item-03 mm_item-03 _noChild">
                                <div class="anl_title-03 mm_title-03">
                                    <a class="anl_link-03 mm_link-03" href="<?php echo esc_url(get_post_type_archive_link(get_current_post_type())); ?>" title="すべての記事を表示する">
                                        <span>すべて</span>
                                    </a>
                                </div>
                            </li>
                            <?php
                            // カスタムタクソノミーが存在するか確認
                            if (is_tax()) {
                                $taxonomy = get_query_var('taxonomy');
                                $taxonomyObject = get_taxonomy($taxonomy);

                                if ($taxonomyObject && isset($taxonomyObject->object_type[0])) {
                                    $postType = $taxonomyObject->object_type[0];
                                    $postType_cat = $postType . '_cat';
                                } else {
                                    // デフォルト値を設定
                                    $postType = '';
                                    $postType_cat = '';
                                }
                            } elseif (is_post_type_archive() || is_single()) {
                                $postTypeObject = get_post_type_object(get_post_type());

                                if ($postTypeObject) {
                                    $postType = esc_html($postTypeObject->name);
                                    $postType_cat = $postType . '_cat';
                                } else {
                                    // デフォルト値を設定
                                    $postType = '';
                                    $postType_cat = '';
                                }
                            }
                            ?>
                            <?php if (isset($postType_cat)) : ?>
                                <?php
                                $taxonomies = $postType_cat;
                                $args = array(
                                    'orderby' => 'id',
                                    'hide_empty' => false, // 投稿がないカテゴリを出すかどうか
                                    'parent' => 0,
                                );
                                $terms = get_terms($taxonomies, $args);
                                ?>
                                <?php if (!empty($terms) && !is_wp_error($terms)) : ?>
                                    <?php foreach ($terms as $term) : ?>
                                        <?php
                                        // カテゴリIDを取得
                                        $term_parent_id = $term->term_id;
                                        //カテゴリのリンクURLを取得
                                        $term_parent_link = get_term_link($term_parent_id);
                                        // カテゴリの名前を取得
                                        $term_parent_name = $term->name;
                                        // カテゴリのタイトルを生成
                                        $term_parent_title = wp_strip_all_tags($term_parent_name, true) . 'のカテゴリーで絞り込む';
                                        //子カテゴリのIDを配列で取得。配列の長さを変数に格納
                                        $child_term_num = count(get_term_children($term_parent_id, $taxonomies));
                                        //子カテゴリが存在する場合
                                        ?>
                                        <?php if ($child_term_num > 0) : ?>
                                            <li class="anl_item-03 mm_item-03 _hasChild">
                                                <div class="anl_title-03 mm_title-03">
                                                    <a class="anl_link-03 mm_link-03" href="<?php echo esc_url($term_parent_link); ?>" title="<?php echo esc_attr($term_parent_title); ?>">
                                                        <span><?php echo esc_html($term_parent_name); ?></span>
                                                    </a>
                                                    <button class="anl_button-03 mm_button-03" type="button" title="コンテンツを開閉する"><span>開閉</span></button>
                                                </div>
                                                <?php if ($child_term_num > 0) : ?>
                                                    <div class="anl_wrapper-03 mm_wrapper-03">
                                                        <div class="anl_inner-03 mm_inner-03">
                                                            <ul class="anl_list-03 mm_list-03">
                                                                <?php
                                                                //子カテゴリの一覧取得条件
                                                                $term_children_args = array(
                                                                    'orderby' => 'id',
                                                                    'hide_empty' => 0,
                                                                    'parent' => $term_parent_id,
                                                                );
                                                                //子カテゴリの一覧取得
                                                                $term_children = get_terms($taxonomies, $term_children_args);
                                                                //子カテゴリの数だけリスト出力 
                                                                ?>
                                                                <?php foreach ($term_children as $child_val) : ?>
                                                                    <?php
                                                                    //子カテゴリIDを取得
                                                                    $term_child_id = $child_val->term_id;
                                                                    //子カテゴリのリンクURLを取得
                                                                    $term_child_link = get_term_link($term_child_id);
                                                                    //子カテゴリの名前を取得
                                                                    $term_child_name = $child_val->name;
                                                                    //子カテゴリのタイトルを生成
                                                                    $term_child_title = wp_strip_all_tags($term_child_name, true) . 'のカテゴリーで絞り込む';
                                                                    ?>
                                                                    <li class="anl_item-04 mm_item-04 _noChild">
                                                                        <div class="anl_title-04 mm_title-04">
                                                                            <a class="anl_link-04 mm_link-04" href="<?php echo esc_url($term_child_link); ?>" title="<?php echo esc_attr($term_child_title); ?>">
                                                                                <span><?php echo esc_html($term_child_name); ?></span>
                                                                            </a>
                                                                        </div>
                                                                    </li>
                                                                <?php endforeach; ?>
                                                            </ul>
                                                        </div>
                                                    </div>
                                                <?php endif; ?>
                                            </li>
                                        <?php else : ?>
                                            <li class="anl_item-03 mm_item-03 _noChild">
                                                <div class="anl_title-03 mm_title-03">
                                                    <a class="anl_link-03 mm_link-03" href="<?php echo esc_url($term_parent_link); ?>" title="<?php echo esc_attr($term_parent_title); ?>">
                                                        <span><?php echo esc_html($term_parent_name); ?></span>
                                                    </a>
                                                </div>
                                            </li>
                                        <?php endif; ?>
                                    <?php endforeach; ?>
                                <?php endif; ?>
                            <?php endif; ?>
                        </ul>
                    </div>
                </div>
            </li>
        </ul>
        <ul class="an_links module_menu">
            <li class="anl_item-02 mm_item-02">
                <div class="anl_title-02 mm_title-02">
                    <div class="anl_link-02 mm_link-02">
                        <span>アーカイブ</span>
                    </div>
                </div>
                <div class="anl_wrapper-02 mm_wrapper-02">
                    <div class="anl_inner-02 mm_inner-02">
                        <ul class="anl_list-02 mm_list-02">
                            <?php
                            $is_fiscal = in_array($postType, get_fiscal_year_post_types(), true);
                            ?>
                            <?php if ($is_fiscal): ?>
                                <?php
                                $args = array('post_type' => $postType);
                                $archives = get_archives_by_fiscal_year($args);
                                ?>
                                <?php foreach ($archives as $archive): ?>
                                    <li class="anl_item-03 mm_item-03 _noChild">
                                        <div class="anl_title-03 mm_title-03">
                                            <a class="anl_link-03 mm_link-03" href="<?php echo esc_url(get_custom_post_type_year_link($postType, $archive->year)); ?>" title="<?php echo esc_attr($archive->year); ?>年度のアーカイブを表示する">
                                                <span><?php echo esc_html($archive->year) ?>年度</span>
                                            </a>
                                        </div>
                                    </li>
                                <?php endforeach; ?>
                            <?php else: ?>
                                <?php
                                $year_query = new WP_Query(array(
                                    'post_type' => $postType,
                                    'orderby' => 'date',
                                    'order' => 'DESC',
                                    'posts_per_page' => -1,
                                    'ignore_sticky_posts' => true,
                                ));
                                $displayed_year = null;
                                ?>
                                <?php while ($year_query->have_posts()) : $year_query->the_post(); ?>
                                    <?php
                                    $current_year = get_the_date('Y');
                                    ?>
                                    <?php if ($displayed_year !== $current_year): ?>
                                        <?php
                                        $displayed_year = $current_year;
                                        ?>
                                        <li class="anl_item-03 mm_item-03 _noChild">
                                            <div class="anl_title-03 mm_title-03">
                                                <a class="anl_link-03 mm_link-03" href="<?php echo esc_url(get_custom_post_type_year_link($postType, $current_year)); ?>" title="<?php echo esc_attr($current_year); ?>年度のアーカイブを表示する">
                                                    <span><?php echo esc_html($current_year) ?>年</span>
                                                </a>
                                            </div>
                                        </li>
                                    <?php endif; ?>
                                <?php endwhile; ?>
                                <?php wp_reset_postdata(); ?>
                            <?php endif; ?>
                        </ul>
                    </div>
                </div>
            </li>
        </ul>
    </nav>
<?php endif; ?>