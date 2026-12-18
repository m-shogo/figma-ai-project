'use strict';
// ==========================================================================
// OSやブラウザを判定してbodyにclassを付与
// ==========================================================================
const ua = navigator.userAgent.toLowerCase(),
  ver = navigator.appVersion.toLowerCase(),
  rootClass = document.documentElement.classList;
//ブラウザ判定
const isMSIE = ua.indexOf('msie') > -1 && ua.indexOf('opera') === -1, // IE(11以外)
  isIE6 = isMSIE && ver.indexOf('msie 6.') > -1, // IE6
  isIE7 = isMSIE && ver.indexOf('msie 7.') > -1, // IE7
  isIE8 = isMSIE && ver.indexOf('msie 8.') > -1, // IE8
  isIE9 = isMSIE && ver.indexOf('msie 9.') > -1, // IE9
  isIE10 = isMSIE && ver.indexOf('msie 10.') > -1, // IE10
  isIE11 = ua.indexOf('trident/7') > -1, // IE11
  isIE = isMSIE || isIE11, // IE
  isEdge = ua.indexOf('edge') > -1, // Edge
  isChrome = ua.indexOf('chrome') > -1 && ua.indexOf('edge') === -1, // Google Chrome
  isFirefox = ua.indexOf('firefox') > -1, // Firefox
  isSafari = ua.indexOf('safari') > -1 && ua.indexOf('chrome') === -1, // Safari
  isOpera = ua.indexOf('opera') > -1; // Opera
{
  //デバイス判定
  const _ua = (function (u) {
    return {
      Tablet:
        (u.indexOf('windows') !== -1 &&
          u.indexOf('touch') !== -1 &&
          u.indexOf('tablet pc') === -1) ||
        u.indexOf('ipad') !== -1 ||
        (u.indexOf('android') !== -1 && u.indexOf('mobile') === -1) ||
        (u.indexOf('firefox') !== -1 && u.indexOf('tablet') !== -1) ||
        u.indexOf('kindle') !== -1 ||
        u.indexOf('silk') !== -1 ||
        u.indexOf('playbook') !== -1,
      Mobile:
        (u.indexOf('windows') !== -1 && u.indexOf('phone') !== -1) ||
        u.indexOf('iphone') !== -1 ||
        u.indexOf('ipod') !== -1 ||
        (u.indexOf('android') !== -1 && u.indexOf('mobile') !== -1) ||
        (u.indexOf('firefox') !== -1 && u.indexOf('mobile') !== -1) ||
        u.indexOf('blackberry') !== -1,
    };
  })(window.navigator.userAgent.toLowerCase());

  if (_ua.Mobile) {
    rootClass.add('_device-mobile'); //スマホならつけるクラス
  } else if (_ua.Tablet) {
    rootClass.add('_device-tablet'); //タブレットならつけるクラス
  } else {
    rootClass.add('_device-pc'); //スマホ・タブレット以外ならつけるクラス
  }
  if (navigator.platform.indexOf('Win') !== -1) {
    rootClass.add('_os-win'); //Windowsならつけるクラス
  } else if (navigator.platform.toLowerCase().indexOf('mac') > -1) {
    rootClass.add('_os-mac'); //Windows以外ならつけるクラス
  }
  if (ua.indexOf('iPhone') > 0) {
    rootClass.add('_mobile-iphone'); //iPhoneならつけるクラス
  } else if (ua.indexOf('Android') > 0 && ua.indexOf('Mobile') > 0) {
    rootClass.add('_mobile-android'); //Androidのスマホならつけるクラス
  } else if (ua.indexOf('iPad') > 0) {
    rootClass.add('_mobile-ipad'); //iPadならつけるクラス
  }
  if (isOpera) {
    rootClass.add('_browser-opera'); //オペラならつけるクラス
  } else if (isIE) {
    rootClass.add('_browser-ie'); //IEならつけるクラス
  } else if (isChrome) {
    rootClass.add('_browser-chrome'); //Chromeならつけるクラス
  } else if (isSafari) {
    rootClass.add('_browser-safari'); //Safariならつけるクラス
  } else if (isEdge) {
    rootClass.add('_browser-edge'); //Edgeならつけるクラス
  } else if (isFirefox) {
    rootClass.add('_browser-firefox'); //Firefoxならつけるクラス
  }
}

// ==========================================================================
// CSS遅延読み込み（class="async"をrel="stylesheet"に置換）
// ==========================================================================
// {
//   const webFonts = document.querySelectorAll('.async');
//   for (let i = 0, l = webFonts.length; i < l; i++) {
//     webFonts[i].rel = 'stylesheet';
//   }
// }

// ==========================================================================
//【CSS】カスタムプロパティvw https://www.6666666.jp/html/20220127/
// ==========================================================================
const setVw = function () {
  const vw = document.documentElement.clientWidth / 100;
  document.documentElement.style.setProperty('--vw', `${vw}px`);
};
window.addEventListener('DOMContentLoaded', setVw);
window.addEventListener('resize', setVw);

(function ($) {
  // ==========================================================================
  // ターゲットが特定位置を過ぎたらclass付与（ヘッダー追従）https://terkel.jp/archives/2011/05/jquery-floating-widget-plugin/
  // ==========================================================================
  $.fn.floatingWidget = function () {
    return this.each(function () {
      const $this = $(this),
        $parent = $this.offsetParent(),
        $body = $('body'),
        $window = $(window),
        top =
          $this.offset().top -
          parseFloat($this.css('marginTop').replace(/auto/, 0)),
        // bottom = $parent.offset().top + $parent.height() - $this.outerHeight(true),
        floatingClass = '_fixed';
      // pinnedBottomClass = '_bottom';
      if ($parent.height() > $this.outerHeight(true)) {
        $window.on('load scroll', function () {
          let y = $window.scrollTop();
          if (y > top) {
            $body.addClass(floatingClass);
          } else {
            $body.removeClass(floatingClass);
          }
        });
      }
    });
  };


  // 閉じている子リストをフォーカス順から外す。開いているときだけ戻す
  const setChildMenuInert = function (menuItem, wrapperSelector, isOpen) {
    const menuWrapper = menuItem.querySelector(wrapperSelector);
    if (!menuWrapper) {
      return;
    }
    if (isOpen) {
      menuWrapper.removeAttribute('inert');
      return;
    }
    // inert にする前にフォーカスを開閉ボタンへ戻す
    if (menuWrapper.contains(document.activeElement)) {
      const itemButton = menuItem.querySelector(':scope > [class*="title"] button');
      if (itemButton) {
        itemButton.focus();
      }
    }
    menuWrapper.setAttribute('inert', '');
  };

  // ==========================================================================
  // モジュールナビゲーション開閉制御
  // ==========================================================================
  const moduleNavToggle = function () {
    const moduleNavItems = document.querySelectorAll('[class*="mm_item"]._hasChild');
    moduleNavItems.forEach(item => {
        // 自分の開閉ボタンだけ見る。子孫のボタンを拾うと下の階層の開閉が親に付く
        const itemButton = item.querySelector(':scope > [class*="mm_title"] [class*="mm_button"]');
        if (!itemButton) return;
        // 2階層（mm_item-02）はボタン非表示で、子リストを常時表示している
        // module_menu.css の .mm_button-02 { display: none } と .mm_wrapper-02 { grid-template-rows: 1fr }
        // data-open が無い項目を「閉」とみなすと、見えている第1階層のリンクまで inert になる
        const isAlwaysOpen = item.classList.contains('mm_item-02');
        // 見えている子リストだけ inert を外す。閉じている子リストはフォーカスとクリックの対象外
        const syncChildInert = () => {
            const isOpen = isAlwaysOpen || item.getAttribute('data-open') === 'true';
            setChildMenuInert(item, ':scope > [class*="mm_wrapper"]', isOpen);
        };
        syncChildInert();
        // 常時表示の第1階層に開閉を付けると、data-open="false" で見た目まで閉じてしまう
        if (isAlwaysOpen) {
            return;
        }
        itemButton.addEventListener('click', function () {
            const isOpen = item.getAttribute('data-open') === 'true';
            item.setAttribute('data-open', isOpen ? 'false' : 'true');
            syncChildInert();
        });
    });
  };

  // ==========================================================================
  // ドロップダウンナビゲーション開閉制御
  // ==========================================================================
  const dropdownNavToggle = function () {
    const dropdownNavItems = document.querySelectorAll('[class*="mdd_item"]._hasChild');
    dropdownNavItems.forEach(item => {
        const itemButton = item.querySelector('[class*="mdd_button"]');
        if (!itemButton) return;
        // 初期状態は閉じているので、子リストをフォーカス対象から外す
        setChildMenuInert(item, ':scope > [class*="mdd_wrapper"]', item.getAttribute('data-open') === 'true');
        itemButton.addEventListener('click', function () {
            const isOpen = item.getAttribute('data-open') === 'true';
            item.setAttribute('data-open', isOpen ? 'false' : 'true');
            setChildMenuInert(item, ':scope > [class*="mdd_wrapper"]', !isOpen);
        });
    });
  };

  // ==========================================================================
  // フッターナビゲーション開閉制御
  // ==========================================================================
  const footerNavToggle = function () {
    const footerNavItems = document.querySelectorAll('[class*="gfl_item"]._hasChild');
    // 768px未満だけアコーディオン。以上ではボタンを隠し、子リストを全階層常時表示する
    // global_footer.css の @media (48rem <= width) にある .gfl_button の display:none と .gfl_wrapper の 1fr
    const compactMenuQuery = window.matchMedia('(width < 48rem)');
    // 広い画面は常に操作可能。狭い画面は data-open="true" の子リストだけ inert を外す
    const syncChildInert = (item) => {
        const isOpen = !compactMenuQuery.matches || item.getAttribute('data-open') === 'true';
        setChildMenuInert(item, ':scope > [class*="gfl_wrapper"]', isOpen);
    };
    footerNavItems.forEach(item => {
        // 自分の開閉ボタンだけ見る。子孫のボタンを拾うと下の階層の開閉が親に付く
        const itemButton = item.querySelector(':scope > [class*="gfl_title"] [class*="gfl_button"]');
        if (!itemButton) return;
        syncChildInert(item);
        itemButton.addEventListener('click', function () {
            const isOpen = item.getAttribute('data-open') === 'true';
            item.setAttribute('data-open', isOpen ? 'false' : 'true');
            syncChildInert(item);
        });
    });
    // 幅を跨いだとき、見えている子リストと inert を揃える
    compactMenuQuery.addEventListener('change', () => {
        footerNavItems.forEach(syncChildInert);
    });
  };

  // ==========================================================================
  // スムーススクロール制御（ヘッダー分の高さは「const header = $('#global_header').height() * 2.5;」で調整）
  // ==========================================================================
  const pageScroll = function () {
    $(document).ready(function () {
      //URLのハッシュ値を取得
      const urlHash = location.hash;
      //ハッシュ値があればページ内スクロール
      if ('' !== urlHash) {
        //スクロールを0に戻しておく
        $('body,html').stop().scrollTop(1);
        setTimeout(function () {
          //ロード時の処理を待ち、時間差でスクロール実行
          scrollToAnker(urlHash);
        }, 300);
      }

      //通常のクリック時
      $('a[href^="#"]')
        .not(
          'ul[class*="tab-head"] a[href^="#"], .lnl_title , .frm_repeat_buttons a, .global_skip_link, .gf_pageTop',
        )
        .on('click', function () {
          //ページ内リンク先を取得
          const href = $(this).attr('href');
          //リンク先が#か空だったらhtmlに
          const hash = href === '#' || href === '' ? 'html' : href;
          //スクロール実行
          scrollToAnker(hash);
          //リンク無効化
          return false;
        });

      // 関数：スムーススクロール
      // 指定したアンカー(#ID)へアニメーションでスクロール
      function scrollToAnker(hash) {
        const target = $(hash);
        const header = $('#global_header').innerHeight() + 30;
        const position = target.offset().top - header;
        $('body,html').stop().animate({ scrollTop: position }, 300);
      }
    });
  };

  // ==========================================================================
  // SP用メニュー＆PCメガメニュー設定
  // ==========================================================================
  const toggleMenu = function () {
    const $body = $('body');
    const drawer = document.getElementById('global_navigation');
    const openButton = document.getElementById('gh_button');

    // 開いているあいだ、メニューと開閉ボタン以外をタブ順から外す
    // DOM順は gh_button → gn_menu の先頭 → … → 閉じるボタン →（先頭に戻って）gh_button
    const setDrawerTabOrder = (isOpen) => {
      document.querySelectorAll('a[href], button, input, select, textarea, summary').forEach((element) => {
        const staysInOrder = element === openButton || (drawer && drawer.contains(element));
        if (isOpen && !staysInOrder) {
          if (element.hasAttribute('data-drawer-tabindex')) {
            return;
          }
          element.setAttribute('data-drawer-tabindex', element.getAttribute('tabindex') ?? '');
          element.tabIndex = -1;
          return;
        }
        if (!element.hasAttribute('data-drawer-tabindex')) {
          return;
        }
        const previousTabIndex = element.getAttribute('data-drawer-tabindex');
        if (previousTabIndex === '') {
          element.removeAttribute('tabindex');
        } else {
          element.setAttribute('tabindex', previousTabIndex);
        }
        element.removeAttribute('data-drawer-tabindex');
      });
    };

    const openDrawer = () => {
      $body.addClass('_open-menu');
      setDrawerTabOrder(true);
    };

    const closeDrawer = () => {
      $body.removeClass('_open-menu');
      setDrawerTabOrder(false);
      if (openButton) {
        openButton.focus();
      }
    };

    // グローバルナビゲーション
    $('#gh_button').on('click', function () {
      if ($body.hasClass('_open-menu')) {
        closeDrawer();
        return;
      }
      openDrawer();
    });
    $('#gn_close, #overlay').on('click', function () {
      closeDrawer();
    });
    // 閉じるボタンへ Tab で届くが、Escape でもメニュー内から出られるようにする
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !$body.hasClass('_open-menu')) {
        return;
      }
      closeDrawer();
    });
    const globalNavItems = document.querySelectorAll('[class*="gnl_item"]._hasChild');
    // 768px以上ではサブメニューを常時展開している。狭い画面の閉じているものだけ外す
    const compactMenuQuery = window.matchMedia('(width < 48rem)');
    const syncSubmenuInert = (item) => {
      const isVisible = !compactMenuQuery.matches || item.getAttribute('data-open') === 'true';
      setChildMenuInert(item, ':scope > [class*="gnl_wrapper"]', isVisible);
    };
    globalNavItems.forEach(item => {
        const itemButton = item.querySelector('[class*="gnl_button"]');
        if (!itemButton) return;
        syncSubmenuInert(item);
        itemButton.addEventListener('click', function () {
            const isOpen = item.getAttribute('data-open') === 'true';
            item.setAttribute('data-open', isOpen ? 'false' : 'true');
            syncSubmenuInert(item);
        });
    });
    compactMenuQuery.addEventListener('change', () => {
      globalNavItems.forEach(syncSubmenuInert);
    });

    // ==========================================================================
    // タッチデバイス：メガメニュー親リンクの1回目タップで遷移防止（global_navigationのメガメニューレイアウトのみ）
    // - touchstartでpreventDefaultする
    // - 2回目タップ（メニュー表示中）は遷移許可（preventDefaultしない）
    // ==========================================================================
    // PCレイアウトとみなす最小幅（toggleMenu / contentFixed のブレークポイント跨ぎで共通）
    // MARK: header_breakpoint
    const headerBreakpointMin = 1080;
    // メガメニューのタッチ展開状態クラス（touchMegaMenuSupport とブレークポイント跨ぎ処理の両方から参照）
    const touchOpenClass = '_touchOpen';
    // すべてのタッチ用メガメニューを閉じる（resize 時は toggleMenu スコープからも呼ぶ）
    const closeAllTouchMenus = () => {
      const touchOpenItems = document.querySelectorAll(`.global_navigation [class*="gnl_item"].${touchOpenClass}`);
      touchOpenItems.forEach((el) => el.classList.remove(touchOpenClass));
      $body.removeClass('_open-bg');
    };

    const touchMegaMenuSupport = function () {
      const hasTouch = navigator.maxTouchPoints > 0; // タッチデバイスかどうかを判定
      if (hasTouch) {
        document.documentElement.classList.add('_device-touch');
      }

      const isPcLayout = () => window.innerWidth > headerBreakpointMin; // PCレイアウトかどうかを判定

      if (!hasTouch) return; // タッチデバイスでない場合は処理しない

      const touchParentItems = document.querySelectorAll('.global_navigation [class*="gnl_item"]._hasChild');

      touchParentItems.forEach((li) => {
        li.addEventListener('touchstart', (e) => {
            if (!isPcLayout()) return; // PCレイアウトでない場合は処理しない

            // サブメニュー内のタップは通常の遷移を許可
            if (e.target.closest('[class*="gnl_wrapper"]')) return;

            // 親リンク（gnl_title内のgnl_link）をタップした時のみ処理
            const link = e.target.closest('[class*="gnl_title"] [class*="gnl_link"]');
            if (!link) return; // リンクが見つからない場合は処理しない

            // メニューがすでに開いている＝2回目タップ→遷移許可（preventDefaultしない）
            if (li.classList.contains(touchOpenClass)) return;

            // 別のメニューが開いている場合はいったん閉じる
            const openItem = document.querySelector(
              `.global_navigation [class*="gnl_item"].${touchOpenClass}`
            );
            if (openItem && openItem !== li) {
              closeAllTouchMenus();
            }

            // 1回目タップ：遷移を防ぎ、メニューを開く（オーバーレイも表示）
            e.preventDefault();
            li.classList.add(touchOpenClass);
            $body.addClass('_open-bg');
          },
          { passive: false }
        );
      });

      // 枠外タップでメニューを閉じる
      document.addEventListener('touchstart',(e) => {
          if (!isPcLayout()) return;
          const touchedInParentItem = e.target.closest('.global_navigation [class*="gnl_item"]._hasChild');
          if (!touchedInParentItem) {
            closeAllTouchMenus();
          }
        },
        { passive: true }
      );
    };
    touchMegaMenuSupport();

    // // ブレークポイントを跨いだときに不要なクラスを削除
    // let lastWidthForBreakpoint = null;
    // $(window).on('load resize', function () {
    //   const currentWidth = $(window).width();
    //   const wasPcOrOver = lastWidthForBreakpoint !== null && lastWidthForBreakpoint > headerBreakpointMin;
    //   const isPcOrOver = currentWidth > headerBreakpointMin;
    //   if (lastWidthForBreakpoint !== null && wasPcOrOver !== isPcOrOver) {
    //     closeAllTouchMenus();
    //     $body.removeClass('_open-menu _open-bg _contentFixed');
    //   }
    //   lastWidthForBreakpoint = currentWidth;
    // });

    // // 検索
    // $('#search').on('click', function () {
    //   if ($body.hasClass('_open-bg')) {
    //     $body.addClass('_open-search');
    //   } else {
    //     if ($body.hasClass('_open-search')) {
    //       $body.removeClass('_open-search').removeClass('_open-bg');
    //     } else {
    //       $body.addClass('_open-search').addClass('_open-bg');
    //     }
    //   }
    // });

    // $('#gns_close, #overlay').on('click', function () {
    //   $body
    //     .removeClass('_open-search')
    //     .removeClass('_open-menu')
    //     .removeClass('_open-bg');
    // });

    // // ウィンドウ幅によってクラス付与
    // $(window).on('load resize', function () {
    //   const w = $(window).width();
    //   if (w <= 768) {
    //     $('html').addClass('_sp').removeClass('_pc _tablet');
    //   } else if (w < 1024) {
    //     $('html').addClass('_tablet').removeClass('_pc _sp');
    //   } else {
    //     $('html').addClass('_pc').removeClass('_tablet _sp');
    //   }
    // });
  };

  // ==========================================================================
  // Class付与
  // ==========================================================================
  const addCss = function () {
    // // .global_contents内の新窓リンクにclass追加
    // const notIcon = $(
    //   '[class*="module_card-"] a, .global_contents p a.icon-none, .top_banner-01 a',
    // );
    // $('.global_contents a:not([class])[target="_blank"]')
    //   .not(notIcon)
    //   .each(function () {
    //     $(this).addClass('icon-blank');
    //   });

    // エディタ内の表にclass追加
    // $('.gc_main table:not([class])').each(function () {
    //   $(this).addClass('module_table-01');
    // });

    // エディタ内の表にclass追加
    $('.gc_main .is-scroll-on-mobile > table').each(function () {
      $(this).addClass('js-scroll-on-mobile');
    });

    // WordPressページネーションのclass付け替え
    // $('ul.page-numbers')
    //   .addClass('module_pager-01')
    //   .removeClass('page-numbers');
    // $('.module_pager-01 li.current')
    //   .prev('li')
    //   .addClass('current_prev')
    //   .prev('li')
    //   .addClass('current_prev2');
    // $('.module_pager-01 li.current')
    //   .next('li')
    //   .addClass('current_next')
    //   .next('li')
    //   .addClass('current_next2');
  };

  // ==========================================================================
  // タグ追加・削除
  // ==========================================================================
  const initHTML = function () {
    // 空のpタグ削除
    $('.gc_main p').each(function () {
      let txt = $(this);
      if (txt.html().replace(/\s|&nbsp;/g, '').length === 0) {
        txt.remove();
      }
    });

    // 表にスクロール用ラッパー要素とclassを追加
    $('.module_table-01').wrap('<div class="module_table-wrap"></div>');
    $(window).on('load resize', function () {
      $('.module_table-wrap').each(function () {
        const $wrapperWidth = $(this).width();
        const $innerWidth = $(this).find('.module_table-01').width();
        if ($wrapperWidth < $innerWidth) {
          $(this).addClass('_scroll');
        } else {
          $(this).removeClass('_scroll');
        }
      });
    });

    // パスワード保護フォームinputにラッパー要素追加（疑似要素追加用）
    $('.module_password form input[type="submit"]').wrap(
      '<span class="mp_submit-wrap"><span class="mp_submit-inner"></span></span>',
    );
  };

  // ==========================================================================
  // モジュールモーダル設定 http://www.humaan.com/modaal/
  // ==========================================================================
  const moduleModal = function () {
    $('[class*="module_gallery"] a').modaal({
      type: 'image',
    });
  };

  // ==========================================================================
  // モジュールアコーディオン設定
  // ==========================================================================
//   const moduleAccordion = function () {
//     $('.module_accordion-01 > li').each(function () {
//       const $list = $(this);
//       const $button = $(this).find('.head');
//       $list.find('.body').hide();
//       $button.on('click', function () {
//         if ($list.hasClass('_open')) {
//           $list.removeClass('_open');
//           $list.find('.body').slideUp(300);
//         } else {
//           // 項目を開いたときに他の項目を閉じる場合は下記を追加
//           // $('.module_faqList-01 > li').removeClass('_open').find('.body').slideUp(300);
//           $list.addClass('_open');
//           $list.find('.body').slideDown(300);
//         }
//       });
//     });
//   };

  // // ==========================================================================
  // // メニューオープン時背景のスクロール禁止
  // // ==========================================================================
  // const contentFixed = function () {
  //   // メニューで背景スクロールを止めているか（#gh_button のトグルと同期）
  //   let state = false;
  //   // メニューオープン直前のスクロール位置（閉じる・ブレークポイント跨ぎで復元）
  //   let scrollpos;
  //   $('#gh_button').on('click', function () {
  //     if (state == false) {
  //       scrollpos = $(window).scrollTop();
  //       $('body').addClass('_contentFixed').css({ top: -scrollpos });
  //       state = true;
  //     } else {
  //       $('body').removeClass('_contentFixed').css({ top: 0 });
  //       window.scrollTo(0, scrollpos);
  //       state = false;
  //     }
  //   });
  //   $('#gn_close').on('click', function () {
  //     $('body').removeClass('_contentFixed').css({ top: 0 });
  //     window.scrollTo(0, scrollpos);
  //     state = false;
  //   });
  //   // 幅のブレークポイントを跨いだとき state を false にし、固定中ならスクロール位置を戻す（toggleMenu 側のクラス削除と整合）
  //   // MARK: header_breakpoint
  //   const headerBreakpointMin = 1080;
  //   let lastWidthForContentFixedBreakpoint = null;
  //   $(window).on('load resize', function () {
  //     const currentWidth = $(window).width();
  //     const wasPcOrOver = lastWidthForContentFixedBreakpoint !== null && lastWidthForContentFixedBreakpoint > headerBreakpointMin;
  //     const isPcOrOver = currentWidth > headerBreakpointMin;
  //     if (lastWidthForContentFixedBreakpoint !== null && wasPcOrOver !== isPcOrOver) {
  //       if (state) {
  //         $('body').removeClass('_contentFixed').css({ top: 0 });
  //         window.scrollTo(0, scrollpos);
  //       }
  //       state = false;
  //     }
  //     lastWidthForContentFixedBreakpoint = currentWidth;
  //   });
  // };

  // ==========================================================================
  // pageTop
  // ==========================================================================
  const pageTop = function () {
    const gf_pageTop = $('#js_gf_pageTop');
    const windowWidth = $(window).width();
    gf_pageTop.hide();
    $(window).on('scroll', function () {
      if ($(this).scrollTop() > 0) {
        gf_pageTop.fadeIn();
      } else {
        gf_pageTop.fadeOut();
      }
    });
  };

  // ==========================================================================
  // メニューオープン時文言変更
  // ==========================================================================
  // const menuTextChange = function () {
  //     let menuText = $("#menuButton").children(".menuText");
  //     $("#menuButton").on("click", function () {
  //         if ($("body").hasClass("_open-menu")) {
  //             menuText.text("CLOSE");
  //         } else {
  //             menuText.text("MENU");
  //         }
  //     });

  //     $(window).on("load resize", function () {
  //         menuText.text("MENU");
  //     });
  // };

  // ==========================================================================
  // .wp-lightbox-containerをラップ
  // ==========================================================================
  const lightboxWrap = function () {
    $('.block-editor_wrap figure.wp-lightbox-container img').each(function () {
      $(this).wrap('<div class="lightbox_wrap"></div>');
    });
  };

  // ==========================================================================
  // スクロールヒント設定
  // ==========================================================================
  const scrollHint = function () {
    new ScrollHint('.js-scroll-on-mobile', {
      applyToParents: true,
      i18n: {
        scrollable: 'スクロールできます'
      }
    });
  };

  // ==========================================================================
  // タブ
  // ==========================================================================
  // const tab = function () {
  //   document.addEventListener('DOMContentLoaded', () => {
  //     document
  //       .querySelectorAll('.module_tab-wrapper')
  //       .forEach((tabWrapper, wrapperIndex) => {
  //         const panels = tabWrapper.querySelectorAll('.tab-panel');
  //         const buttonsContainer = tabWrapper.querySelector('.tab-buttons');

  //         panels.forEach((panel, index) => {
  //           // タイトルを取得（未指定なら Tab 1, 2...）
  //           const title = panel.dataset.title || `Tab ${index + 1}`;

  //           // ユニークIDを生成（日本語は slugify して短縮）
  //           const slug = title
  //             .toLowerCase()
  //             .normalize('NFKD') // 濁点など除去
  //             .replace(/[^\w\s-]/g, '') // 記号除去
  //             .trim()
  //             .replace(/\s+/g, '-') // 空白→ハイフン
  //             .slice(0, 20); // 長すぎるIDを防止

  //           const tabId = `tab-${wrapperIndex + 1}-${slug || index + 1}`;
  //           panel.id = tabId;

  //           // ボタン生成
  //           const button = document.createElement('button');
  //           button.className = 'tab-button';
  //           button.setAttribute('data-tab', tabId);
  //           button.setAttribute('type', 'button');
  //           button.innerText = title;

  //           button.addEventListener('click', () => {
  //             panels.forEach((p) => (p.style.display = 'none'));
  //             tabWrapper
  //               .querySelectorAll('.tab-button')
  //               .forEach((b) => b.classList.remove('active'));
  //             panel.style.display = '';
  //             button.classList.add('active');
  //           });

  //           buttonsContainer.appendChild(button);
  //         });

  //         // 初期状態：最初のパネルを表示
  //         if (panels.length > 0) {
  //           panels.forEach((p) => (p.style.display = 'none'));
  //           panels[0].style.display = '';
  //           const firstButton = buttonsContainer.querySelector('.tab-button');
  //           if (firstButton) firstButton.classList.add('active');
  //         }
  //       });
  //   });
  // };

  // ==========================================================================
  // アーカイブナビゲーション
  // ==========================================================================
//   const archiveNavigation = function () {
//     $('#anl_button').on('click', function () {
//       $(this).toggleClass('active');
//       $(this).next('.anl_list').slideToggle(300);
//     });
//   };

  // ==========================================================================
  // 印刷時には詳細コンテンツを開く
  // ==========================================================================
  const printDetail = function () {
    window.addEventListener('beforeprint', () => {
      document.querySelectorAll('details').forEach((el) => {
        el.open = true;
      });
    });
  };

  // ==========================================================================
  // 実行
  // ==========================================================================
  $('#global_header').floatingWidget();
//   globalNavCurrent();
  moduleNavToggle();
  dropdownNavToggle();
  footerNavToggle();
//   localNavCurrent();
  pageScroll();
  toggleMenu();
  addCss();
  initHTML();
  moduleModal();
//   moduleAccordion();
  // contentFixed();
  pageTop();
  // menuTextChange();
  lightboxWrap();
  // scrollHint();
  // tab();
//   archiveNavigation();
  printDetail();
})(jQuery);
