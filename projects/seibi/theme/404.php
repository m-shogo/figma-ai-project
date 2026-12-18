<?php get_header(); ?>
<div id="global_contents" class="global_contents">
  <section>
    <?php get_template_part('template-parts/_visual'); ?>
    <div class="global_inner _content">
      <div class="gc_main _oneColumn">
        <div class="block-editor_wrap">
          <p>
            いつも当サイトをご覧頂きありがとうございます。<br>
            申し訳ございませんが、あなたがアクセスしようとしたページは削除されたかURLが変更されています。<br>
            お手数をおかけしますが、下記の検索ボックスからもう一度目的のページをお探しください。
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
      </div>
    </div>
  </section>
</div>
<?php get_footer(); ?>