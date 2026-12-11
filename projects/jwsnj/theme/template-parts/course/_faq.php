<?php
/**
 * New course FAQ section, independent of the eventual ACF data source.
 * Figma: GDdZXhlpKbjkcC2uRQjQah PC 664:5123 / SP 839:4753.
 */
defined('ABSPATH') || exit;

$items = array_values(array_filter(is_array($args['items'] ?? null) ? $args['items'] : [], static function ($item) {
  return is_array($item)
    && is_string($item['question'] ?? null) && trim($item['question']) !== ''
    && is_string($item['answer'] ?? null) && trim($item['answer']) !== '';
}));
if (!$items) {
  return;
}
?>
<section class="jwsnj_courseFaq block-editor_wrap">
  <div class="jwsnj_courseFaq_inner wp-block-group is-style-jwsnj-course-faq-section">
    <div class="jwsnj_courseFaq_heading wp-block-group is-style-jwsnj-course-heading">
      <h2 class="wp-block-heading">よくあるご質問</h2>
      <p lang="en">FAQ</p>
    </div>
    <?php foreach ($items as $item) : ?>
      <?php
      $markup = '<details class="wp-block-details is-style-jwsnj-course-faq"'
        . (!empty($item['open']) ? ' open' : '') . '><summary>'
        . esc_html($item['question']) . '</summary><p class="jwsnj_courseFaq_answer">'
        . nl2br(esc_html($item['answer']), false) . '</p></details>';
      echo custom_render_details_block($markup, ['blockName' => 'core/details']);
      ?>
    <?php endforeach; ?>
  </div>
</section>
