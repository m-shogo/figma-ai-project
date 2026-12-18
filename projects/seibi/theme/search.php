<?php
global $post, $wp_query;
?>
<?php get_header(); ?>
<div id="global_contents" class="global_contents">
  <section>
    <?php get_template_part('template-parts/_visual'); ?>
    <div class="global_inner _content">
      <div class="gc_main _oneColumn">
        <?php if (empty(get_search_query())) : //検索キーワードが入っているか 
        ?>
          <div class="block-editor_wrap">
            <h2 class="wp-block-heading"><span>お探しのページは見つかりませんでした</span></h2>
            <p>
              いつも当サイトをご覧頂きありがとうございます。<br>
              申し訳ございませんが、あなたがアクセスしようとしたページは削除されたかURLが変更されています。<br>
              お手数をおかけしますが、下記の検索ボックスからもう一度目的のページをお探し下さい。
            </p>
            <div class="wp-block-spacer"></div>
            <div class="module_search-01" style="max-width: 320px;margin-inline: auto;">
              <form class="ms_from" role="search" aria-label="サイト内検索（本文）" method="get" action="<?php echo esc_url(home_url('/')); ?>">
                <input class="ms_input" type="search" value="" name="s" id="s" placeholder="サイト内検索">
                <button class="ms_button" type="submit" title="入力したテキストでサイト内検索をする"><span class="icon"></span></button>
              </form>
            </div>
            <div class="wp-block-spacer"></div>
            <div class="wp-block-buttons is-content-justification-center is-layout-flex wp-block-buttons-is-layout-flex" style="max-width: 260px;margin-inline: auto;">
              <div class="wp-block-button">
                <a href="<?php echo esc_url(home_url('/')); ?>" class="wp-block-button__link has-text-align-left wp-element-button">ホームページに戻る</a>
              </div>
            </div>
          </div>
        <?php else: ?>
          <div class="block-editor_wrap">
            <h2 class="wp-block-heading"><span><?php the_search_query(); ?>の検索結果 : <?php echo $wp_query->found_posts; ?>件</span></h2>
          </div>
          <?php if (have_posts()) : ?>
            <ul class="module_searchList-01">
              <?php while (have_posts()) : the_post(); ?>
                <?php
                // post_typeによるリンクや属性を取得
                $link_attrs = get_post_link_attributes();
                $url = $link_attrs['url'];
                $target_attr = $link_attrs['target_attr'];
                $title_attr = $link_attrs['title_attr'];
                ?>
                <li class="row">
                  <?php if (!empty($url)): ?>
                    <a class="item" href="<?php echo esc_url($url); ?>" <?php echo $target_attr; ?> title="<?php echo esc_attr($title_attr); ?>">
                      <div class="inner">
                        <p class="title"><?php the_title(); ?></p>
                      </div>
                    </a>
                  <?php else: ?>
                    <div class="item">
                      <div class="inner">
                        <p class="title"><?php the_title(); ?></p>
                      </div>
                    </div>
                  <?php endif; ?>
                </li>
              <?php endwhile; ?>
            </ul>
            <?php get_template_part('template-parts/_pagination'); ?>
          <?php else: ?>
            <div class="block-editor_wrap">
              <h4 class="wp-block-heading"><span>お探しのページは見つかりませんでした</span></h4>
              <p>
                いつも当サイトをご覧頂きありがとうございます。<br>
                申し訳ございませんが、あなたがアクセスしようとしたページは削除されたかURLが変更されています。<br>
                お手数をおかけしますが、下記の検索ボックスからもう一度目的のページをお探し下さい。
              </p>
              <div class="wp-block-spacer"></div>
              <div class="module_search-01" style="max-width: 320px;margin-inline: auto;">
                <form class="ms_from" role="search" aria-label="サイト内検索（本文）" method="get" action="<?php echo esc_url(home_url('/')); ?>">
                  <input class="ms_input" type="search" value="" name="s" id="s" placeholder="サイト内検索">
                  <button class="ms_button" type="submit" title="入力したテキストでサイト内検索をする"><span class="icon"></span></button>
                </form>
              </div>
              <div class="wp-block-spacer"></div>
              <div class="wp-block-buttons is-content-justification-center is-layout-flex wp-block-buttons-is-layout-flex" style="max-width: 260px;margin-inline: auto;">
                <div class="wp-block-button">
                  <a href="<?php echo esc_url(home_url('/')); ?>" class="wp-block-button__link has-text-align-left wp-element-button">ホームページに戻る</a>
                </div>
              </div>
            </div>
          <?php endif; ?>
        <?php endif; ?>
      </div>
    </div>
  </section>
</div>
<?php get_footer(); ?>