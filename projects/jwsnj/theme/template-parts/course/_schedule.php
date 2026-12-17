<?php
/**
 * Course schedule presentation; caller owns the content and images.
 * Figma: GDdZXhlpKbjkcC2uRQjQah PC 685:5614 / SP 836:4524.
 */
defined('ABSPATH') || exit;

$entries = array_values(array_filter(is_array($args['entries'] ?? null) ? $args['entries'] : [], static function ($entry) {
  return is_array($entry)
    && is_string($entry['time'] ?? null) && trim($entry['time']) !== ''
    && ((is_string($entry['title'] ?? null) && trim($entry['title']) !== '')
      || (is_string($entry['text'] ?? null) && trim($entry['text']) !== ''));
}));
$photos = array_values(array_filter(is_array($args['photos'] ?? null) ? $args['photos'] : [], static function ($photo) {
  return is_array($photo) && is_string($photo['src'] ?? null)
    && trim($photo['src']) !== '' && esc_url($photo['src']) !== '';
}));
if (!$entries) {
  return;
}
?>
<?php $heading = is_string($args['heading'] ?? null) ? trim($args['heading']) : ''; ?>
<section class="jwsnj_courseSchedule"<?php echo $heading !== '' ? ' aria-label="' . esc_attr($heading) . '"' : ''; ?>>
  <?php if ($heading !== '') : ?>
    <h2 class="jwsnj_courseSchedule_heading">
      <span><?php echo esc_html($heading); ?></span>
      <span class="jwsnj_courseSchedule_headingEn" lang="en">SCHEDULE</span>
    </h2>
  <?php endif; ?>
  <div class="jwsnj_courseSchedule_inner">
    <ol class="jwsnj_courseSchedule_timeline">
      <?php foreach ($entries as $entry) : ?>
        <li class="jwsnj_courseSchedule_entry">
          <span class="jwsnj_courseSchedule_time"><?php echo esc_html($entry['time']); ?></span>
          <span class="jwsnj_courseSchedule_dot" aria-hidden="true"></span>
          <div class="jwsnj_courseSchedule_entryContent<?php echo ($entry['mobile_type'] ?? null) === 'emphasis' ? ' is-sp-emphasis' : ''; ?>">
            <?php if (is_string($entry['title'] ?? null) && trim($entry['title']) !== '') : ?>
              <p class="jwsnj_courseSchedule_entryTitle"><?php echo esc_html($entry['title']); ?></p>
            <?php endif; ?>
            <?php if (is_string($entry['text'] ?? null) && trim($entry['text']) !== '') : ?>
              <p class="jwsnj_courseSchedule_entryText"><?php echo nl2br(esc_html($entry['text']), false); ?></p>
            <?php endif; ?>
          </div>
        </li>
      <?php endforeach; ?>
    </ol>
    <?php
    $note = is_string($args['note'] ?? null) ? trim($args['note']) : '';
    $note_plain = function_exists('wp_strip_all_tags') ? wp_strip_all_tags($note) : strip_tags($note);
    if ($note !== '' && trim($note_plain) !== '') :
      if (function_exists('wp_kses_post') && preg_match('/<[a-z][\s\S]*>/i', $note)) {
        $note_html = wp_kses_post($note);
      } else {
        $note_html = nl2br(esc_html($note), false);
      }
      ?>
      <div class="jwsnj_courseSchedule_note"><span class="jwsnj_courseSchedule_noteMark" aria-hidden="true">※</span><div class="jwsnj_courseSchedule_noteText"><?php echo $note_html; ?></div></div>
    <?php endif; ?>
    <?php if ($photos) : ?>
      <div class="jwsnj_courseSchedule_photos">
        <?php foreach ($photos as $photo) : ?>
          <figure class="jwsnj_courseSchedule_photo">
            <img src="<?php echo esc_url($photo['src']); ?>" alt="<?php echo esc_attr(is_string($photo['alt'] ?? null) ? $photo['alt'] : ''); ?>" loading="lazy" decoding="async">
          </figure>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>
  </div>
</section>
