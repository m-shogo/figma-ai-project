<?php
// Presentation-only: approved card data must be supplied by the caller.
$cards = [];
foreach (is_array($args['items'] ?? null) ? $args['items'] : [] as $row) {
  if (!is_array($row) || !is_string($row['title'] ?? null) || trim($row['title']) === '') {
    continue;
  }
  $url = is_string($row['url'] ?? null) ? trim($row['url']) : '';
  $href = '';
  if ($url !== '' && $url !== '#') {
    $href = esc_url($url);
  }
  $cards[] = [
    'title' => trim($row['title']),
    'image' => is_string($row['image_html'] ?? null) ? wp_kses_post($row['image_html']) : '',
    'href' => is_string($href) ? $href : '',
    'new_tab' => ($row['new_tab'] ?? false) === true,
  ];
}
if (!$cards) {
  return;
}
?>
<ul class="jwsnj_topAbout_cards<?php echo count($cards) === 4 ? ' is-four' : ''; ?>" role="list" data-about-cards>
  <?php foreach ($cards as $card) : ?>
    <li class="jwsnj_topAbout_card" data-about-card>
      <?php if ($card['href'] !== '') : ?>
        <a class="jwsnj_topAbout_cardButton" href="<?php echo $card['href']; ?>"<?php echo $card['new_tab'] ? ' target="_blank" rel="noopener noreferrer"' : ''; ?>>
      <?php else : ?>
        <button type="button" class="jwsnj_topAbout_cardButton" data-about-select aria-pressed="false" disabled>
      <?php endif; ?>
        <?php if ($card['image'] !== '') : ?>
          <span class="jwsnj_topAbout_cardPhoto"><?php echo $card['image']; ?></span>
        <?php endif; ?>
        <span class="jwsnj_topAbout_cardLabel">
          <span><?php echo esc_html($card['title']); ?></span>
          <span class="jwsnj_topAbout_cardArrow" aria-hidden="true"></span>
        </span>
      <?php echo $card['href'] !== '' ? '</a>' : '</button>'; ?>
    </li>
  <?php endforeach; ?>
</ul>
