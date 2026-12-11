<?php
$about_lead = function_exists('get_field') ? get_field('top_about_lead') : '';
$about_lead = is_string($about_lead) ? trim($about_lead) : '';
$about_description = function_exists('get_field') ? get_field('top_about_description') : '';
$about_description = is_string($about_description) ? trim($about_description) : '';
$about_rows = function_exists('get_field') ? get_field('top_about_cards') : [];
$about_items = [];
foreach (is_array($about_rows) ? $about_rows : [] as $about_row) {
  if (!is_array($about_row)) {
    continue;
  }
  $title = is_string($about_row['title'] ?? null) ? trim($about_row['title']) : '';
  if ($title === '') {
    continue;
  }
  $raw_id = $about_row['img'] ?? 0;
  $image_id = (is_int($raw_id) || is_string($raw_id))
    ? filter_var($raw_id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]])
    : 0;
  $image = ($image_id && function_exists('wp_attachment_is_image') && wp_attachment_is_image($image_id))
    ? wp_get_attachment_image($image_id, 'large', false, ['loading' => 'lazy', 'decoding' => 'async'])
    : '';
  $url = is_string($about_row['url'] ?? null) ? trim($about_row['url']) : '';
  $about_items[] = [
    'title' => $title,
    'image_html' => $image,
    'url' => $url,
    'new_tab' => in_array('はい', (array) ($about_row['target'] ?? []), true),
  ];
}
if (!$about_items && !function_exists('get_field')) {
  // DESIGN_FOUNDATION maps these four files to PC 220:57 / SP 279:2241.
  $about_defaults = [
    ['学校概要', 'img_about-overview.webp'],
    ['教育環境', 'img_mv-05.webp'],
    ['教育内容', 'img_about-education.webp'],
    ['交通アクセス', 'img_mv-06.webp'],
  ];
  foreach ($about_defaults as $card) {
    $about_items[] = [
      'title' => $card[0],
      'image_html' => '<img src="' . esc_url(get_theme_file_uri('images/top/' . $card[1])) . '" alt="">',
      'url' => '',
      'new_tab' => false,
    ];
  }
}
if (isset($args['items']) && is_array($args['items'])) {
  $about_items = $args['items'];
}
?>
<section class="jwsnj_topAbout" aria-labelledby="jwsnj_topAbout_heading">
  <div class="jwsnj_topAbout_scene" aria-hidden="true">
    <span class="jwsnj_topAbout_scenePhoto"><img src="<?php echo esc_url(get_theme_file_uri('images/top/img_about-bg-03.webp')); ?>" alt=""></span>
    <span class="jwsnj_topAbout_haze is-top"></span>
    <span class="jwsnj_topAbout_haze is-copy"></span>
    <span class="jwsnj_topAbout_haze is-bottom"></span>
  </div>
  <div class="global_inner jwsnj_topAbout_inner">
    <div class="jwsnj_topAbout_copy">
      <h2 id="jwsnj_topAbout_heading" class="jwsnj_topAbout_title">
        <span class="jwsnj_topAbout_en" lang="en">About us</span>
        <span class="jwsnj_topAbout_ja"><img src="<?php echo esc_url(get_theme_file_uri('images/common/ico_blossom.svg')); ?>" width="12" height="12" alt="">ニュージャージー補習授業校とは</span>
      </h2>
      <?php if ($about_lead === '' && !function_exists('get_field')) : ?>
        <p class="jwsnj_topAbout_lead"><span class="jwsnj_topAbout_first">すべての生徒が、</span>自分らしく輝けるように</p>
      <?php elseif ($about_lead !== '') : ?>
        <p class="jwsnj_topAbout_lead"><?php
          $lead_parts = preg_split('~<span(?:\s+[^<>]*)?>([^<>]*)</span\s*>~i', $about_lead, -1, PREG_SPLIT_DELIM_CAPTURE);
          $lead_html = '';
          foreach ($lead_parts as $index => $part) {
            if ($index % 2 === 0) {
              $lead_html .= esc_html($part);
              continue;
            }
            $characters = preg_replace_callback('/\X/u', static function ($match) {
              $text = esc_html($match[0]);
              return preg_match('/^\s+$/u', $match[0])
                ? $text
                : '<span class="jwsnj_topAbout_accentChar">' . $text . '</span>';
            }, html_entity_decode($part, ENT_QUOTES | ENT_HTML5, 'UTF-8'));
            $lead_html .= '<span class="jwsnj_topAbout_accent">' . ($characters ?? esc_html($part)) . '</span>';
          }
          if (str_starts_with($about_lead, 'すべての生徒が、')) {
            $lead_html = preg_replace('/^すべての生徒が、/u', '<span class="jwsnj_topAbout_first">すべての生徒が、</span>', $lead_html, 1);
          }
          echo nl2br($lead_html, false);
        ?></p>
      <?php endif; ?>
      <?php if ($about_description === '' && !function_exists('get_field')) : ?>
        <p class="jwsnj_topAbout_description">ニュージャージー補習授業校は、子どもたちが週末に日本の教育を学ぶ補習授業校です。<br>幼児部から高等部、国際学級まで、日本のことばや文化に触れ、<br>友だちとの交流や学校行事を通して成長できる、もうひとつの学びの場を提供しています。</p>
      <?php elseif ($about_description !== '') : ?>
        <p class="jwsnj_topAbout_description"><?php echo nl2br(esc_html($about_description), false); ?></p>
      <?php endif; ?>
    </div>
    <div class="jwsnj_topAbout_map" aria-hidden="true">
      <img class="jwsnj_topAbout_shape" src="<?php echo esc_url(get_theme_file_uri('images/top/img_map.svg')); ?>" width="280" height="534" alt="">
      <img class="jwsnj_topAbout_pin01" src="<?php echo esc_url(get_theme_file_uri('images/top/img_map-pin-01.svg')); ?>" width="78" height="95" alt="">
      <img class="jwsnj_topAbout_pin02" src="<?php echo esc_url(get_theme_file_uri('images/top/img_map-pin-02.svg')); ?>" width="77" height="102" alt="">
    </div>
    <?php get_template_part('template-parts/_top-about-cards', null, ['items' => $about_items]); ?>
  </div>
</section>
