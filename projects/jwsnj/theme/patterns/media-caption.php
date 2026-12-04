<?php
/**
 * Title: 画像キャプションと本文
 * Slug: jwsnj/media-caption
 * Categories: text
 * Description: キャプション付き画像と本文。標準のメディアとテキストにはキャプション欄がないため、必要なときだけ使う。
 */
defined('ABSPATH') || exit;
?>
<!-- wp:columns {"className":"is-style-jwsnj-media-caption"} -->
<div class="wp-block-columns is-stacked-on-mobile is-style-jwsnj-media-caption"><!-- wp:column -->
<div class="wp-block-column"><!-- wp:image {"sizeSlug":"large"} -->
<figure class="wp-block-image size-large"><img alt=""/><figcaption class="wp-element-caption">画像キャプション</figcaption></figure>
<!-- /wp:image --></div>
<!-- /wp:column -->

<!-- wp:column -->
<div class="wp-block-column"><!-- wp:paragraph -->
<p>本文</p>
<!-- /wp:paragraph --></div>
<!-- /wp:column --></div>
<!-- /wp:columns -->
