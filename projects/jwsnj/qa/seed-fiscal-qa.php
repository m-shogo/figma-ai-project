<?php
// Only disposable QA. Posts straddle the existing fiscal-year boundaries.
if (wp_get_environment_type() !== 'local' || !str_contains(home_url(), '127.0.0.1:')) throw new RuntimeException('local fixture only');
// Dedicated categories for the two existing inside-year posts. Never touch
// an unrelated term with a matching slug, or add production category data.
$category_ids = [];
foreach ([
  'FiscalQAInsideMarch' => ['jwsnj-fiscal-qa-march', '年度QA・三月'],
  'FiscalQAInsideApril' => ['jwsnj-fiscal-qa-april', '年度QA・四月 LongEditableCategoryWithoutSpaces1234567890LongEditableCategoryWithoutSpaces1234567890'],
] as $title => [$slug, $name]) {
  $term = get_term_by('slug', $slug, 'category');
  if ($term && get_term_meta($term->term_id, '_jwsnj_fiscal_qa', true) !== '1') {
    throw new RuntimeException('refusing to reuse a non-fixture category');
  }
  if (!$term) {
    $created = wp_insert_term($name, 'category', ['slug' => $slug]);
    if (is_wp_error($created)) throw new RuntimeException('fiscal category fixture failed');
    $term = get_term($created['term_id'], 'category');
    if (!$term instanceof WP_Term) throw new RuntimeException('fiscal category missing');
    update_term_meta($term->term_id, '_jwsnj_fiscal_qa', '1');
  }
  $category_ids[$title] = (int) $term->term_id;
}
foreach ([
  'FiscalQAOutsideBefore' => '2024-03-31 12:00:00',
  'FiscalQAInsideApril' => '2024-04-01 12:00:00',
  'FiscalQAInsideMarch' => '2025-03-31 12:00:00',
  'FiscalQAOutsideAfter' => '2025-04-01 12:00:00',
] as $title => $date) {
  $data = ['post_title' => $title, 'post_content' => 'Local QA', 'post_status' => 'publish', 'post_type' => 'post', 'post_date' => $date];
  if (isset($category_ids[$title])) $data['post_category'] = [$category_ids[$title]];
  $id = wp_insert_post($data, true);
  if (is_wp_error($id) || !$id) throw new RuntimeException('fiscal fixture failed');
}
update_option('posts_per_page', 1);
