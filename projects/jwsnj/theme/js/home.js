"use strict";
(function ($) {
  // 再有効化時: front-page.php 等に .news_swiper-container の HTML が必要
  const newsSlider = function () {
    $(window).on('load', function () {
      const newsSliderContainer = document.querySelector('.news_swiper-container');
      if (!newsSliderContainer) {
        return;
      }
      const slideCount = newsSliderContainer.querySelectorAll('.swiper-slide').length;
      const canLoop = slideCount > 1;
      const news_swiper = new Swiper('.news_swiper-container', {
        slidesPerView: 1.2,
        spaceBetween: 25,
        centeredSlides: true,
        loop: canLoop,
        speed: 1000,
        watchOverflow: true,
        navigation: {
          nextEl: '.news_swiper-container .swiper-button-next',
          prevEl: '.news_swiper-container .swiper-button-prev'
        },
        breakpoints: {
          1000: {
            slidesPerView: 4,
            spaceBetween: 40,
            centeredSlides: false
          }
        }
      });
    });
  };

  // ==========================================================================
  // 実行
  // ==========================================================================
  // Swiper owns movement and loop ordering. Each slide is one responsive photo grid.
  const initMvLoop = function (root) {
    const viewport = root.querySelector('.jwsnj_topMv_viewport');
    const track = root.querySelector('.jwsnj_topMv_track');
    const grids = track ? [...track.querySelectorAll('.jwsnj_topMv_grid')].filter(grid => !grid.hasAttribute('aria-hidden')) : [];
    if (!viewport || !track || !grids.length || typeof Swiper !== 'function') return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktop = window.matchMedia('(min-width: 67.5rem)');
    let swiper = null;
    let copies = [];
    let generation = 0;

    const reset = function () {
      generation++;
      const instance = swiper || viewport.swiper;
      if (instance && !instance.destroyed) instance.destroy(true, true);
      swiper = null;
      copies.forEach(copy => copy.remove());
      copies = [];
      grids.forEach(grid => {
        grid.classList.remove('swiper-slide');
        track.append(grid);
      });
      track.classList.remove('swiper-wrapper');
      viewport.classList.remove('swiper');
      root.classList.remove('is-swiper-prepared', 'is-swiper-ready');
    };
    const prepare = async function () {
      if (reduced.matches || root.classList.contains('is-swiper-prepared')) return;
      const deviceClass = desktop.matches ? 'is-device-pc' : 'is-device-sp';
      const originals = grids.filter(grid => grid.classList.contains(deviceClass));
      if (!originals.length) return;
      const current = ++generation;
      viewport.classList.add('swiper');
      track.classList.add('swiper-wrapper');
      originals.forEach(grid => grid.classList.add('swiper-slide'));
      // Two copies of every block keep loop mode working when only one block exists.
      copies = originals.flatMap(grid => Array.from({length: 2}, () => {
        const copy = grid.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.setAttribute('inert', '');
        copy.removeAttribute('id');
        copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
        copy.querySelectorAll('img').forEach(img => img.removeAttribute('fetchpriority'));
        copy.classList.add('swiper-slide');
        return copy;
      }));
      root.classList.add('is-swiper-prepared');
      track.append(...copies);
      try {
        const visible = [...track.querySelectorAll('img')].filter(img => img.getClientRects().length);
        await Promise.all(visible.map(img => {
          img.loading = 'eager';
          return img.decode();
        }));
        if (current !== generation || reduced.matches) return;
        const gap = parseFloat(window.getComputedStyle(originals[0]).columnGap) || 0;
        swiper = new Swiper(viewport, {
          slidesPerView: 'auto',
          slidesPerGroup: 1,
          spaceBetween: gap,
          loop: true,
          speed: desktop.matches ? 36000 : 18000,
          allowTouchMove: false,
          a11y: { enabled: false },
          autoplay: { delay: 0, waitForTransition: true, disableOnInteraction: false },
          on: {
            beforeResize: function (instance) {
              // Core resize recalculates snapGrid from spaceBetween. Supply
              // the current CSS gap before that calculation, not after it.
              instance.params.spaceBetween = parseFloat(window.getComputedStyle(originals[0]).columnGap) || 0;
            }
          }
        });
        root.classList.add('is-swiper-ready');
      } catch (error) {
        if (current === generation) reset();
      }
    };
    const refresh = function () {
      reset();
      prepare();
    };
    reduced.addEventListener('change', refresh);
    desktop.addEventListener('change', refresh);
    prepare();
  };

  // TOP Course: one semantic list; Swiper enhances only the narrow layout.
  const initCourse = function (root) {
    const viewport = root.querySelector('[data-course-viewport]');
    const list = root.querySelector('[data-course-list]');
    const cards = Array.from(root.querySelectorAll('[data-course-card]'));
    const controls = root.querySelector('[data-course-controls]');
    if (!viewport || !list || !controls || cards.length < 2 || typeof Swiper !== 'function') return;
    const prev = controls.querySelector('[data-course-prev]');
    const next = controls.querySelector('[data-course-next]');
    const dots = Array.from(controls.querySelectorAll('[data-course-dot]'));
    if (!prev || !next || dots.length !== cards.length) return;
    const desktop = window.matchMedia('(min-width: 67.5rem)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let swiper = null;
    let active = 0;
    const update = function (instance) {
      active = instance.realIndex;
      dots.forEach((dot, i) => {
        if (i === active) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
      prev.removeAttribute('aria-disabled');
      next.removeAttribute('aria-disabled');
    };
    const reset = function () {
      const instance = swiper || viewport.swiper;
      if (instance && !instance.destroyed) instance.destroy(true, true);
      swiper = null;
      viewport.classList.remove('swiper');
      list.classList.remove('swiper-wrapper');
      cards.forEach(card => card.classList.remove('swiper-slide'));
      controls.hidden = true;
    };
    const refresh = function () {
      if (desktop.matches) { reset(); return; }
      if (swiper) { swiper.params.speed = reduced.matches ? 0 : 300; return; }
      viewport.classList.add('swiper');
      list.classList.add('swiper-wrapper');
      cards.forEach(card => card.classList.add('swiper-slide'));
      try {
        swiper = new Swiper(viewport, {
          slidesPerView: 'auto',
          centeredSlides: true,
          spaceBetween: 20 * parseFloat(getComputedStyle(document.documentElement).fontSize) / 16,
          initialSlide: active,
          loop: true,
          speed: reduced.matches ? 0 : 300,
          a11y: { enabled: false },
          on: { init: update, slideChange: update, resize: update }
        });
        controls.hidden = false;
        update(swiper);
      } catch (error) { reset(); }
    };
    const step = function (direction) {
      if (!swiper || swiper.destroyed) return;
      if (direction > 0) swiper.slideNext();
      else swiper.slidePrev();
    };
    prev.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    dots.forEach((dot, i) => dot.addEventListener('click', () => { if (swiper) swiper.slideToLoop(i); }));
    list.addEventListener('focusin', event => {
      const index = cards.indexOf(event.target.closest('[data-course-card]'));
      if (swiper && index >= 0 && index !== swiper.realIndex) swiper.slideToLoop(index, 0);
    });
    desktop.addEventListener('change', refresh);
    reduced.addEventListener('change', refresh);
    refresh();
  };
  // Important notice: one static row stays as designed. Two or more visible rows slide.
  const initNotice = function (root) {
    const viewport = root.querySelector('[data-notice-viewport]');
    const list = root.querySelector('[data-notice-list]');
    const items = Array.from(root.querySelectorAll('[data-notice-item]'));
    const controls = root.querySelector('[data-notice-controls]');
    if (!viewport || !list || !controls || items.length < 2 || typeof Swiper !== 'function') return;
    const prev = controls.querySelector('[data-notice-prev]');
    const next = controls.querySelector('[data-notice-next]');
    if (!prev || !next) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let swiper = null;
    const start = function () {
      if (swiper && !swiper.destroyed) {
        swiper.params.speed = reduced.matches ? 0 : 300;
        return;
      }
      viewport.classList.add('swiper');
      list.classList.add('swiper-wrapper');
      items.forEach(item => item.classList.add('swiper-slide'));
      try {
        swiper = new Swiper(viewport, {
          slidesPerView: 1,
          spaceBetween: 0,
          loop: true,
          watchOverflow: false,
          speed: reduced.matches ? 0 : 300,
          a11y: { enabled: false },
        });
        controls.hidden = false;
      } catch (error) {
        viewport.classList.remove('swiper');
        list.classList.remove('swiper-wrapper');
        items.forEach(item => item.classList.remove('swiper-slide'));
        controls.hidden = true;
        swiper = null;
      }
    };
    const move = function (direction) {
      if (!swiper || swiper.destroyed) return;
      if (direction < 0) swiper.slidePrev();
      else swiper.slideNext();
    };
    prev.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    list.addEventListener('focusin', event => {
      const index = items.indexOf(event.target.closest('[data-notice-item]'));
      if (swiper && !swiper.destroyed && index >= 0 && index !== swiper.realIndex) swiper.slideToLoop(index, 0);
    });
    reduced.addEventListener('change', start);
    start();
  };
  // About: frontmost card is a visual selection, not an invented destination.
  const initAboutCards = function (root) {
    const buttons = Array.from(root.querySelectorAll('[data-about-select]'));
    buttons.forEach(button => {
      button.disabled = false;
      button.addEventListener('click', () => {
        buttons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
      });
    });
  };
  $(function () {
    document.querySelectorAll('#top_notice-01').forEach(initNotice);
    document.querySelectorAll('[data-about-cards]').forEach(initAboutCards);
    document.querySelectorAll('[data-course]').forEach(initCourse);
    document.querySelectorAll('.jwsnj_topMv').forEach(initMvLoop);
  });
  //newsSlider();

})(jQuery);
