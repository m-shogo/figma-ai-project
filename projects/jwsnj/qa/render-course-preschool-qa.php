<?php
/**
 * Isolated PHP CLI presentation fixture. Never installed into the theme or WP.
 * Only the CMS boundary is doubled; actual page, parts and Details renderer run.
 */
if (PHP_SAPI !== 'cli' || defined('ABSPATH')) {
  exit(1);
}
define('ABSPATH', __DIR__);
define('COURSE_QA_THEME', dirname(__DIR__) . '/theme');
function esc_html($s) { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }
function esc_attr($s) { return esc_html($s); }
function esc_url($s) {
  return is_string($s) && preg_match('~^(?:https?://|/(?!/))~i', $s) ? esc_attr($s) : '';
}
function get_theme_file_path($path) { return COURSE_QA_THEME . '/' . $path; }
function get_theme_file_uri($path) { return '/' . $path; }
function apply_filters($hook, $value) {
  if ($hook === 'jwsnj_preschool_content' && !in_array('--official-only', $_SERVER['argv'], true)) {
    require_once __DIR__ . '/course-preschool-preview/fixture.php';
    return jwsnj_preschool_preview_data($value, static function ($name) {
      return '/__course-qa-image/' . $name;
    });
  }
  return $value;
}
function get_header() {
  echo '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/css/all.min.css"><link rel="stylesheet" href="/css/style.css"></head><body class="page"><div id="global_wrapper" class="global_wrapper">';
}
function get_footer() { echo '</div></body></html>'; }
function post_password_required() { return in_array('--password', $_SERVER['argv'], true); }
function get_the_password_form() { return '<form><label>パスワード<input type="password"></label></form>'; }
function get_the_title($id = null) { return $id === 1 ? 'コース紹介' : '幼児部'; }
function home_url($path) { return $path; }
function is_front_page() { return false; }
function is_home() { return false; }
function is_page() { return true; }
function get_post() {
  $content = in_array('--editor', $_SERVER['argv'], true)
    ? '<p>ブロックエディタ確認本文</p>'
    : '';
  return (object) ['post_parent' => 1, 'post_content' => $content];
}
function the_content() {
  echo apply_filters('the_content', get_post()->post_content);
}
function get_post_ancestors($id) { return [1]; }
function get_the_ID() { return 2; }
function get_permalink($id) { return '/qa/course-parent'; }

function get_template_part($name, $variant = null, $args = []) {
  if (!in_array('--official-only', $_SERVER['argv'], true)) {
    if ($name === 'template-parts/course/_intro') {
      $args['links'][0]['href'] = '/qa/admission';
    } elseif ($name === 'template-parts/course/_faq') {
      foreach ($args['items'] as &$item) {
        if (!isset($item['answer'])) {
          $item['answer'] = '【表示検証専用】回答の折り返し、開閉、フォーカスの確認用。正式な回答ではありません。';
        }
      }
      unset($item);
    } elseif ($name === 'template-parts/course/_cta') {
      $args['links'][0]['href'] = '/qa/contact';
      $args['links'][1]['href'] = '/qa/admission';
    }
    if ($name === 'template-parts/course/_timetable' || $name === 'template-parts/course/_annual') {
      $target = $name === 'template-parts/course/_annual' ? ($args['timetable'] ?? null) : $args;
      if (is_array($target)) {
        if (in_array('--photos0', $_SERVER['argv'], true)) {
          $target['photos'] = [];
        } elseif (in_array('--photos1', $_SERVER['argv'], true)) {
          $target['photos'] = array_slice(is_array($target['photos'] ?? null) ? $target['photos'] : [], 0, 1);
        }
        if ($name === 'template-parts/course/_annual') {
          $args['timetable'] = $target;
        } else {
          $args = $target;
        }
      }
    }
    if (in_array('--long', $_SERVER['argv'], true)) {
      $long = str_repeat('長文確認 LongEditableTextWithoutSpaces1234567890 ', 3);
      if ($name === 'template-parts/course/_features') {
        $args['cards'][0]['title'] .= $long;
      } elseif ($name === 'template-parts/course/_schedule') {
        $args['entries'][0]['text'] .= $long;
      } elseif ($name === 'template-parts/course/_faq') {
        $args['items'][0]['question'] .= $long;
        $args['items'][0]['answer'] .= $long;
      } elseif ($name === 'template-parts/course/_cta') {
        $args['heading'] .= $long;
        $args['description'] .= $long;
        $args['links'][1]['label'] .= $long;
      } elseif ($name === 'template-parts/course/_timetable') {
        $args['heading'] .= $long;
        $args['items'][0] .= $long;
      } elseif ($name === 'template-parts/course/_annual' && !empty($args['timetable']['items'][0])) {
        $args['timetable']['heading'] .= $long;
        $args['timetable']['items'][0] .= $long;
      }
    }
  }
  include get_theme_file_path($name . '.php');
}
// Extract only the actual shared callback, without loading ACF hooks.
$field = file_get_contents(get_theme_file_path('inc/field.php'));
$start = strpos($field, 'function custom_render_details_block(');
$end = strpos($field, "add_filter('render_block', 'custom_render_details_block'", $start);
if ($start === false || $end === false) {
  throw new RuntimeException('Details renderer missing');
}
eval(substr($field, $start, $end - $start));
require get_theme_file_path('templates/template-course-preschool.php');
