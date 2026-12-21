<?php

/**
 * 各学校のお知らせ。取得先は NEWS_AND_RSS.md の6本だけ。
 * 小学校の2本は同じ表示名なので、日付順の1つの並びにまとめる。
 */

function seibi_school_news_sources()
{
    return array(
        array(
            'label' => 'サレジアン国際学園中学校高等学校',
            'url' => 'https://www.salesian.international.seibi.ac.jp/feed/',
        ),
        array(
            'label' => 'サレジアン国際学園世田谷中学高等学校',
            'url' => 'https://salesian-setagaya.ed.jp/feed/',
        ),
        array(
            'label' => 'サレジアン国際学園小学校',
            'url' => 'https://www.el.seibi.ac.jp/seibi/feed/',
        ),
        array(
            'label' => 'サレジアン国際学園小学校',
            'url' => 'https://www.el.seibi.ac.jp/international/feed/',
        ),
        array(
            'label' => 'サレジアン国際学園目黒星美小学校',
            'url' => 'https://www.meguroseibisho.ed.jp/feed/',
        ),
        array(
            'label' => 'サレジアン国際学園幼稚園',
            'url' => 'https://salesian-intlkinder-seibi.ed.jp/feed/',
        ),
    );
}

function seibi_school_news_items()
{
    $cached = get_transient('seibi_school_news_items');
    if (is_array($cached)) {
        return $cached;
    }

    if (!function_exists('fetch_feed')) {
        require_once ABSPATH . WPINC . '/feed.php';
    }

    $items = array();
    foreach (seibi_school_news_sources() as $source) {
        $feed = fetch_feed($source['url']);
        if (is_wp_error($feed)) {
            continue;
        }
        $count = $feed->get_item_quantity(10);
        foreach ($feed->get_items(0, $count) as $item) {
            $title = trim(wp_strip_all_tags($item->get_title()));
            $url = $item->get_permalink();
            $timestamp = (int) $item->get_date('U');
            if ($title === '' || $url === '' || $timestamp <= 0) {
                continue;
            }
            $items[] = array(
                'title' => $title,
                'url' => $url,
                'timestamp' => $timestamp,
                'label' => $source['label'],
            );
        }
    }

    usort($items, function ($a, $b) {
        return $b['timestamp'] <=> $a['timestamp'];
    });

    set_transient('seibi_school_news_items', $items, 30 * MINUTE_IN_SECONDS);
    return $items;
}
