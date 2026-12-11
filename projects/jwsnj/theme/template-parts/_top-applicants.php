<?php
$applicant_rows = function_exists('get_field') ? get_field('top_applicants_topics') : [];
$applicant_items = [];
foreach (is_array($applicant_rows) ? $applicant_rows : [] as $applicant_row) {
  if (!is_array($applicant_row)) {
    continue;
  }
  $title = is_string($applicant_row['title'] ?? null) ? trim($applicant_row['title']) : '';
  if ($title === '') {
    continue;
  }
  $raw_id = $applicant_row['icon'] ?? 0;
  $image_id = (is_int($raw_id) || is_string($raw_id))
    ? filter_var($raw_id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]])
    : 0;
  $icon = ($image_id && function_exists('wp_attachment_is_image') && wp_attachment_is_image($image_id))
    ? wp_get_attachment_image($image_id, 'full', false, ['alt' => '', 'decoding' => 'async'])
    : '';
  $url = is_string($applicant_row['url'] ?? null) ? trim($applicant_row['url']) : '';
  $href = '';
  if ($url !== '' && $url !== '#') {
    $href = esc_url($url);
  }
  $applicant_items[] = [
    'title' => $title,
    'subtitle' => is_string($applicant_row['subtitle'] ?? null) ? trim($applicant_row['subtitle']) : '',
    'icon' => $icon,
    'href' => is_string($href) ? $href : '',
    'new_tab' => in_array('はい', (array) ($applicant_row['target'] ?? []), true),
  ];
}
if (!$applicant_items && !function_exists('get_field')) {
  $applicant_items = [
    [
      'title' => '入学・編入手続きの流れ',
      'subtitle' => '',
      'icon' => '<img src="' . esc_url(get_theme_file_uri('images/top/ico_flow.svg')) . '" width="56" height="56" alt="">',
      'href' => '',
      'new_tab' => false,
    ],
    [
      'title' => '学費',
      'subtitle' => '',
      'icon' => '<img src="' . esc_url(get_theme_file_uri('images/top/ico_fee.svg')) . '" width="56" height="51" alt="">',
      'href' => '',
      'new_tab' => false,
    ],
    [
      'title' => '学校見学のお問い合わせ',
      'subtitle' => 'お気軽にお問い合わせください',
      'icon' => '<img src="' . esc_url(get_theme_file_uri('images/top/ico_visit.svg')) . '" width="56" height="52" alt="">',
      'href' => '',
      'new_tab' => false,
    ],
  ];
}
$photo_id = function_exists('get_field') ? get_field('top_applicants_photo') : 0;
$photo_id = (is_int($photo_id) || is_string($photo_id))
  ? filter_var($photo_id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]])
  : 0;
$photo = ($photo_id && function_exists('wp_attachment_is_image') && wp_attachment_is_image($photo_id))
  ? wp_get_attachment_image($photo_id, 'full', false, ['loading' => 'lazy', 'decoding' => 'async'])
  : '';
?>
<section class="jwsnj_topApplicants" aria-labelledby="jwsnj_topApplicants_heading">
  <div class="global_inner jwsnj_topApplicants_inner">
    <div class="jwsnj_topApplicants_content">
      <div class="jwsnj_topApplicants_intro">
        <h2 id="jwsnj_topApplicants_heading" class="jwsnj_topApplicants_title">
          <span class="jwsnj_topApplicants_en" lang="en">For Applicants</span>
          <span class="jwsnj_topApplicants_ja"><span class="jwsnj_topApplicants_blossom" aria-hidden="true"></span>入学をご検討されている方</span>
        </h2>
        <p>入学までの流れや、お手続きについてご案内しています。</p>
      </div>
      <?php if ($applicant_items) : ?>
      <ul class="jwsnj_topApplicants_topics">
        <?php foreach ($applicant_items as $item) : ?>
          <li>
            <a class="jwsnj_topApplicants_link"<?php if ($item['href'] !== '') : ?> href="<?php echo $item['href']; ?>"<?php echo $item['new_tab'] ? ' target="_blank" rel="noopener noreferrer"' : ''; ?><?php endif; ?>>
              <?php echo $item['icon']; // Theme icon or a WordPress attachment. ?>
              <?php if ($item['subtitle'] !== '') : ?>
                <span class="jwsnj_topApplicants_topicCopy">
                  <span class="jwsnj_topApplicants_badge"><?php echo esc_html($item['subtitle']); ?></span>
                  <span><?php echo esc_html($item['title']); ?></span>
                </span>
              <?php else : ?>
                <span><?php echo esc_html($item['title']); ?></span>
              <?php endif; ?>
              <span class="jwsnj_topApplicants_arrow" aria-hidden="true"></span>
            </a>
          </li>
        <?php endforeach; ?>
      </ul>
      <?php endif; ?>
    </div>
    <?php if ($photo !== '' || !function_exists('get_field')) : ?>
    <div class="jwsnj_topApplicants_photo">
      <?php if ($photo !== '') : ?>
        <?php echo $photo; // WordPress-generated image markup. ?>
      <?php else : ?>
        <img src="<?php echo esc_url(get_theme_file_uri('images/top/img_applicants.webp')); ?>" alt="" loading="lazy" decoding="async" width="400" height="500">
      <?php endif; ?>
    </div>
    <?php endif; ?>
  </div>
</section>
