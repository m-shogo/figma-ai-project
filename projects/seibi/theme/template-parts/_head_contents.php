<?php
global $post;
?>
<meta content="IE=Edge" http-equiv="X-UA-Compatible">
<meta content="width=device-width" name="viewport">
<meta content="telephone=no, email=no, address=no" name="format-detection">
<link href='//www.google-analytics.com' rel='preconnect dns-prefetch'>
<!-- Google Fonts -->
<!-- fonts -->
<?php $font_base = get_template_directory_uri() . '/fonts/'; ?>
<link rel="preload" as="font" type="font/woff2" crossorigin href="<?php echo $font_base; ?>NotoSansJP-Regular.woff2">
<?php if (false): ?>
    <!-- FVなどで優先的に読み込ませたいフォントがある場合はif文から外してください -->
    <link rel="preload" as="font" type="font/woff2" crossorigin href="<?php echo $font_base; ?>NotoSansJP-Medium.woff2">
    <link rel="preload" as="font" type="font/woff2" crossorigin href="<?php echo $font_base; ?>NotoSansJP-SemiBold.woff2">
    <link rel="preload" as="font" type="font/woff2" crossorigin href="<?php echo $font_base; ?>NotoSansJP-Bold.woff2">
    <link rel="preload" as="font" type="font/woff2" crossorigin href="<?php echo $font_base; ?>NotoSerifJP-Regular.woff2">
    <link rel="preload" as="font" type="font/woff2" crossorigin href="<?php echo $font_base; ?>NotoSerifJP-Medium.woff2">
    <link rel="preload" as="font" type="font/woff2" crossorigin href="<?php echo $font_base; ?>NotoSerifJP-SemiBold.woff2">
    <link rel="preload" as="font" type="font/woff2" crossorigin href="<?php echo $font_base; ?>NotoSerifJP-Bold.woff2">
    <link rel="preload" as="font" type="font/woff2" crossorigin href="<?php echo $font_base; ?>Roboto-Regular.woff2">
    <link rel="preload" as="font" type="font/woff2" crossorigin href="<?php echo $font_base; ?>Roboto-Medium.woff2">
    <link rel="preload" as="font" type="font/woff2" crossorigin href="<?php echo $font_base; ?>Roboto-SemiBold.woff2">
    <link rel="preload" as="font" type="font/woff2" crossorigin href="<?php echo $font_base; ?>Roboto-Bold.woff2">
<?php endif; ?>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@100..900&family=Noto+Serif+JP:wght@200..900&family=Roboto:wght@100..900&display=swap" fetchpriority="high">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@100..900&family=Noto+Serif+JP:wght@200..900&family=Roboto:wght@100..900&display=swap" media="print" onload='this.media="all"'>
<link rel="preload" as="style" href="<?php echo esc_url(get_theme_file_uri('/css/all.min.css?ver=6.7.2')); ?>" fetchpriority="high">
<link rel="stylesheet" href="<?php echo esc_url(get_theme_file_uri('/css/all.min.css?ver=6.7.2')); ?>" media="print" onload='this.media="all"'>
<?php
// ページタイトルと説明文を取得
$page_acf_title = function_exists('get_field') ? get_field('page_title') : null;
$page_acf_description = function_exists('get_field') ? get_field('page_description') : null;

// サイトの基本情報を取得
$site_name = get_bloginfo('name');
$document_title_default = wp_get_document_title();
$site_description_default = get_bloginfo('description');

// 表示するタイトルを決定
if (is_front_page() || is_home()) {
    $display_title = $page_acf_title ? $page_acf_title : $site_name;
} else {
    $display_title = $page_acf_title ? $page_acf_title : $document_title_default;
}

// 表示する説明文を決定
$display_description = $page_acf_description ? $page_acf_description : $site_description_default;

// 投稿ページや固定ページの説明文の設定
if (is_singular() && $post && !$page_acf_description) {
    $excerpt = $post->post_excerpt ?: wp_strip_all_tags($post->post_content, true);
    if (empty($excerpt)) {
        // $excerptが空の場合、サイトの説明文を使用
        $display_description = $site_description_default;
    } else {
        // 抜粋を160文字にトリミング
        $display_description = mb_substr(str_replace(["\r\n", "\n", "\r"], ' ', $excerpt), 0, 160, 'UTF-8') . '...';
    }
}
?>
<title><?php echo esc_html($display_title); ?></title>
<meta name="title" content="<?php echo esc_attr($display_title); ?>">
<meta name="description" content="<?php echo esc_attr($display_description); ?>">
<meta itemprop="name" content="<?php echo esc_attr($display_title); ?>">
<meta itemprop="description" content="<?php echo esc_attr($display_description); ?>">

<script>
    (function() {
        // スマホ判定。これ以下は端末幅のままレスポンシブ表示する
        const mobileBreakpoint = 768;
        // PCレイアウトの基準幅。タブレットでこの幅に満たないときは、この幅が画面に収まるよう縮小する
        const designWidth = 1280;

        function getOrCreateViewportMeta() {
            let meta = document.querySelector("meta[name='viewport']");
            if (!meta) {
                meta = document.createElement('meta');
                meta.setAttribute('name', 'viewport');
                document.head.appendChild(meta);
            }
            return meta;
        }

        // ビューポート指定の影響を受けない、現在の向きでの画面幅（CSSピクセル）を返す。
        // window.innerWidth は width=1280 を入れると 1280 に固定され、
        // 「1280以上ならそのまま」と「1280未満なら縮小」が交互に切り替わってしまう。
        // iOS では screen.width / screen.height が回転しても入れ替わらないことがあるため、
        // orientation を見て横向きは長い辺、縦向きは短い辺を幅として使う。
        function getScreenCssWidth() {
            const screenWidth = window.screen.width;
            const screenHeight = window.screen.height;
            const isLandscape = window.matchMedia('(orientation: landscape)').matches;

            if (isLandscape) {
                return Math.max(screenWidth, screenHeight);
            }
            return Math.min(screenWidth, screenHeight);
        }

        function setViewport() {
            const meta = getOrCreateViewportMeta();
            const screenCssWidth = getScreenCssWidth();

            if (screenCssWidth <= mobileBreakpoint) {
                // スマホ → デバイス幅にフィット（レスポンシブ）
                meta.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover');
            } else if (screenCssWidth >= designWidth) {
                // 1280px以上 → 拡大・縮小せず、端末幅のまま表示する
                meta.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover');
            } else {
                // 768px超かつ1280px未満のタブレット → 1280pxを基準に縮小して画面へ収める
                meta.setAttribute('content', 'width=' + designWidth);
            }
        }

        // リサイズ連打対策（デバウンス）
        let timer = null;

        function onResize() {
            clearTimeout(timer);
            timer = setTimeout(setViewport, 150);
        }

        // head 内で即実行し、初回描画前にビューポートを確定する
        setViewport();
        window.addEventListener('DOMContentLoaded', setViewport, false);
        window.addEventListener('resize', onResize, false);
        // 回転直後は screen の寸法反映が遅れるため、デバウンスしてから再判定する
        window.addEventListener('orientationchange', onResize, false);
    })();
</script>

<!-- OGP指定 -->
<?php get_template_part('template-parts/_ogp-meta'); ?>

<!-- favicon指定 -->
<link rel="icon" type="image/png" href="<?php echo get_template_directory_uri(); ?>/images/favicon/favicon-96x96.png" sizes="96x96" />
<link rel="icon" type="image/svg+xml" href="<?php echo get_template_directory_uri(); ?>/images/favicon/favicon.svg">
<link rel="shortcut icon" href="<?php echo get_template_directory_uri(); ?>/images/favicon/favicon.ico">
<link rel="apple-touch-icon" sizes="180x180" href="<?php echo get_template_directory_uri(); ?>/images/favicon/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="サンプルサイト" />
<link rel="manifest" href="<?php echo get_template_directory_uri(); ?>/images/favicon/site.webmanifest">

<meta name="theme-color" content="#ffffff">
<style>
    <?php if (is_front_page()) : ?>
        <?php include_inline_css('/css/project/top_module.css'); ?>
        <?php include_inline_css('/css/project/top_mainVisual.css'); ?>
    <?php endif; ?>
    <?php include_inline_css('/css/add.css'); ?>
    <?php include_inline_css('/css/print.css'); ?>
</style>
<?php if (function_exists('wp_get_environment_type') && wp_get_environment_type() === 'local') : ?>
    <script type="module" src="http://localhost:5173/@vite/client"></script>
<?php endif; ?>