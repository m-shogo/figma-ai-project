<?php get_header(); ?>
<main id="global_contents" class="global_contents jwsnj_fixedPageMain" itemscope itemprop="mainContentOfPage">
  <section class="jwsnj_fixedPage">
    <?php
    get_template_part('template-parts/_fixed-page-visual', null, [
      'title' => 'お探しのページは見つかりませんでした',
      'english' => '404',
      'image_id' => function_exists('get_field') ? (int) get_field('page_img-other', 'option') : 0,
    ]);
    ?>
    <div class="global_inner jwsnj_fixedPage_inner">
      <div class="gc_main">
        <div class="block-editor_wrap">
          <p>
            いつも当サイトをご覧頂きありがとうございます。<br>
            申し訳ございませんが、あなたがアクセスしようとしたページは削除されたかURLが変更されています。
          </p>
          <div class="wp-block-buttons is-content-justification-center is-layout-flex wp-block-buttons-is-layout-flex">
            <div class="wp-block-button">
              <a href="<?php echo esc_url(home_url('/')); ?>" class="wp-block-button__link has-text-align-left wp-element-button">TOPへ戻る</a>
            </div>
          </div>
        </div>
      </div>
    </div>
    <?php get_template_part('template-parts/_breadCrumb', null, ['jwsnj_page' => true]); ?>
  </section>
</main>
<?php get_footer(); ?>