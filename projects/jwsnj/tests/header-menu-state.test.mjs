// Header menu regression checks for the current COMMON_UI_HEADER_FOOTER phase.
// Run: node --test projects/jwsnj/tests/header-menu-state.test.mjs
// No WordPress, DOM, third-party test library or external assets required.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Script } from 'node:vm';

const source = readFileSync(new URL('../theme/js/common.js', import.meta.url), 'utf8');
const headerCss = readFileSync(new URL('../theme/css/layout/global_header.css', import.meta.url), 'utf8');
const navigationCss = readFileSync(new URL('../theme/css/layout/global_navigation.css', import.meta.url), 'utf8');

test('Header script parses as JavaScript', () => {
  assert.doesNotThrow(() => new Script(source));
});

test('Header and Footer use CSS-equivalent media conditions rather than fixed pixel comparisons', () => {
  const footerCss = readFileSync(new URL('../theme/css/layout/global_footer.css', import.meta.url), 'utf8');
  assert.match(headerCss, /calc\(1080\s*\*/);
  assert.match(navigationCss, /calc\(1080\s*\*/);
  assert.match(footerCss, /calc\(768\s*\*/);
  assert.match(source, /const headerDesktop = window\.matchMedia\('\(min-width: 67\.5rem\)'\)/);
  assert.match(source, /const footerDesktop = window\.matchMedia\('\(min-width: 48rem\)'\)/);
  assert.match(source, /!isOpen && !headerDesktop\.matches/);
  assert.match(source, /headerDesktop\.addEventListener\('change', syncResponsiveMenu\)/);
  assert.match(source, /footerDesktop\.addEventListener\('change', syncResponsiveMenu\)/);
  assert.doesNotMatch(source, /syncResponsiveLock|const contentFixed =/);
  assert.doesNotMatch(source, /headerBreakpointMin|window\.innerWidth\s*[<>]/);
});

test('one menu state owner reconciles lock, backdrop, close paths and responsive changes', () => {
  const match = source.match(/  const toggleMenu = function \(\) \{[\s\S]*?\n  \};/);
  assert.ok(match);
  const listeners = new Map();
  const classes = new Set();
  const restored = [];
  let touchOpen = null;
  let scrollY = 133;
  let scrollX = 117;
  const offsets = [];
  const win = {
    get scrollX() { return scrollX; },
    get scrollY() { return scrollY; },
    scrollTo: (x, y) => restored.push({ x, y })
  };
  const media = name => ({ matches: false, addEventListener: (event, handler) => listeners.set(name + ':' + event, [handler]) });
  const headerDesktop = media('header');
  const footerDesktop = media('footer');
  const doc = { querySelectorAll: () => [], querySelector: () => touchOpen, getElementById: () => null };
  const body = {
    hasClass: name => classes.has(name),
    addClass(value) { value.split(' ').forEach(name => classes.add(name)); return this; },
    removeClass(value) { value.split(' ').forEach(name => classes.delete(name)); return this; },
    toggleClass(name, force = !classes.has(name)) { if (force) classes.add(name); else classes.delete(name); return this; },
    css(value) { offsets.push(value); return this; }
  };
  const $ = selector => {
    if (selector === 'body') return body;
    if (selector === 'html') return { addClass() { return this; }, removeClass() { return this; } };
    const key = selector === doc ? 'document' : selector === win ? 'window' : selector;
    return {
      on(event, handler) {
        const id = key + ':' + event;
        listeners.set(id, [...(listeners.get(id) || []), handler]);
      },
      attr() {},
      trigger() {},
      scrollTop: () => scrollY,
      width: () => 375
    };
  };
  const fire = (key, event = {}) => {
    const handlers = listeners.get(key);
    assert.ok(handlers, 'missing event ' + key);
    handlers.forEach(handler => handler(event));
  };
  new Function('$', 'window', 'document', 'navigator', 'headerDesktop', 'footerDesktop', match[0] + '\ntoggleMenu();')($, win, doc, { maxTouchPoints: 0 }, headerDesktop, footerDesktop);

  for (const close of [
    () => fire('#gh_menu:click'),
    () => fire('#gn_close:click'),
    () => fire('#gns_close, #overlay:click'),
    () => fire('document:keydown', { key: 'Escape' })
  ]) {
    fire('#gh_menu:click');
    assert.ok(classes.has('_open-menu') && classes.has('_contentFixed') && classes.has('_open-bg'));
    assert.deepEqual(offsets.at(-1), { left: -117, top: -133 });
    close();
    assert.ok(!classes.has('_open-menu') && !classes.has('_contentFixed') && !classes.has('_open-bg'));
    assert.deepEqual(restored.at(-1), { x: 117, y: 133 });
    assert.deepEqual(offsets.at(-1), { left: '', top: '' });
  }
  // A separately opened search owns the backdrop, but not the mobile scroll lock.
  fire('#search:click');
  fire('#gh_menu:click');
  headerDesktop.matches = true;
  fire('header:change');
  assert.ok(!classes.has('_open-menu') && !classes.has('_contentFixed'));
  assert.ok(classes.has('_open-search') && classes.has('_open-bg'));
  const count = restored.length;
  fire('window:load resize');
  fire('#gh_menu:click');
  assert.equal(restored.length, count);
  assert.ok(!classes.has('_open-menu') && !classes.has('_contentFixed'));
  fire('#search:click');
  assert.ok(!classes.has('_open-bg'));

  headerDesktop.matches = false;
  fire('header:change');
  scrollX = 0;
  scrollY = 0;
  fire('#gh_menu:click');
  assert.ok(classes.has('_contentFixed'));
  fire('#gh_menu:click');
  assert.deepEqual(restored.at(-1), { x: 0, y: 0 });

  // Search dismissal must not hide an independently open desktop touch flyout.
  headerDesktop.matches = true;
  fire('header:change');
  touchOpen = {};
  fire('#search:click');
  fire('#search:click');
  assert.ok(classes.has('_open-bg'));
  touchOpen = null;
  fire('#gns_close, #overlay:click');
  assert.ok(!classes.has('_open-bg'));
});

test('Header menus use registered WordPress locations without hard-coded menu names', () => {
  const header = readFileSync(new URL('../theme/template-parts/_header.php', import.meta.url), 'utf8');
  const registrations = readFileSync(new URL('../theme/inc/menu.php', import.meta.url), 'utf8');
  assert.equal(header.split('wp_nav_menu(').length - 1, 4);
  for (const location of ['global-nav', 'sp-nav', 'sp-lower-nav', 'sub-nav']) {
    assert.ok(header.includes("'theme_location' => '" + location + "'"));
    assert.ok(registrations.includes("'" + location + "' =>"));
  }
  assert.equal(header.includes("'menu' =>"), false);
  assert.equal(header.split("'fallback_cb' => false").length - 1, 4);
  assert.ok(header.includes('Custom_Global_Walker_Nav_Menu'));
  assert.ok(header.includes('Custom_Header_Sub_Walker_Nav_Menu'));
});


test('mobile disclosure keeps accessibility state, focus restoration, and desktop navigation available', () => {
  const header = readFileSync(new URL('../theme/template-parts/_header.php', import.meta.url), 'utf8');
  assert.match(header, /<button[^>]*id="gh_menu"[^>]*aria-controls="global_navigation"[^>]*aria-expanded="false"/);
  assert.match(header, /<nav[^>]*id="global_navigation"[^>]*aria-label="グローバルナビゲーション"/);
  assert.match(header, /id="overlay"[^>]*aria-hidden="true"/);
  assert.match(source, /\$menuButton\.attr\('aria-expanded', String\(isOpen\)\)/);
  assert.match(source, /\$menuButton\.attr\('aria-label', isOpen \? 'メニューを閉じる' : 'メニューを開く'\)/);
  assert.match(source, /const hiddenForMobile = !isOpen && !headerDesktop\.matches/);
  assert.match(source, /\$globalNavigation\.attr\('inert', hiddenForMobile \? '' : null\)/);
  assert.match(source, /if \(restoreFocus && wasOpen\) \$menuButton\.trigger\('focus'\)/);
  assert.match(source, /event\.key === 'Escape' && \$body\.hasClass\('_open-menu'\)/);
  assert.match(source, /closeMobileMenu\(true\)/);
});


test('Header and Footer WordPress disclosure buttons expose descriptive accessibility state', () => {
  const menu = readFileSync(new URL('../theme/inc/menu.php', import.meta.url), 'utf8');
  const global = menu.split('class Custom_Global_Walker_Nav_Menu')[1].split('class Custom_Header_Sub_Walker_Nav_Menu')[0];
  const footer = menu.split('class Custom_Footer_Walker_Nav_Menu')[1].split('class Custom_')[0];
  for (const walker of [global, footer]) {
    assert.match(walker, /type="button" aria-expanded="false" aria-controls="/);
    assert.match(walker, /aria-label="/);
    assert.match(walker, /esc_attr\(\$title \. 'のサブメニューを開閉'\)/);
  }
  const disclosures = source.slice(source.indexOf('const globalNavItems ='), source.indexOf('const touchMegaMenuSupport ='));
  assert.equal(disclosures.split("itemButton.setAttribute('aria-expanded', String(item.getAttribute('data-open') === 'true'))").length - 1, 2);
  // Header click, Footer click, and shared PC hover/focus state reconciliation.
  assert.equal(disclosures.split("itemButton.setAttribute('aria-expanded', String(isOpen))").length - 1, 3);
  assert.equal(disclosures.split("item.setAttribute('data-open', String(isOpen))").length - 1, 2);
  assert.match(disclosures, /item\.addEventListener\('mouseenter', syncDesktopHoverState\)/);
  assert.match(disclosures, /item\.addEventListener\('mouseleave', syncDesktopHoverState\)/);
  assert.match(source, /if \(disclosure\) disclosure\.setAttribute\('aria-expanded', 'true'\)/);
  assert.match(source, /if \(button\) button\.setAttribute\('aria-expanded', String\(el\.getAttribute\('data-open'\) === 'true'\)\)/);
});


test('desktop mega-menu hover, focus and touch states do not leak into SP accordion', () => {
  const desktopFlyout = navigationCss.slice(navigationCss.indexOf('/* Desktop mega-menu states:'), navigationCss.indexOf('#overlay {'));
  assert.match(desktopFlyout, /@media \(calc\(1080 \* \(1 \/ 16 \* 1rem\)\) <= width\)/);
  assert.match(desktopFlyout, /&:hover,\s*&:focus-within,\s*&\._touchOpen\s*\{/);
  assert.match(desktopFlyout, /\.gnl_wrapper-02\s*\{\s*clip-path: inset/);
  assert.doesNotMatch(navigationCss.slice(0, navigationCss.indexOf('/* Desktop mega-menu states:')), /&:focus-within\s*\{\s*\.gnl_wrapper-02/);
});


test('Header breakpoint transitions clear stale top-level hover disclosure state', () => {
  const region = source.slice(source.indexOf('let lastHeaderDesktop = headerDesktop.matches'), source.indexOf('// 検索', source.indexOf('let lastHeaderDesktop = headerDesktop.matches')));
  assert.match(region, /closeAllTouchMenus\(\)/);
  assert.match(region, /closeMobileMenu\(\)/);
  assert.match(region, /globalNavItems\.forEach\(\(item\) => \{/);
  assert.match(region, /button\.setAttribute\('aria-expanded', String\(item\.getAttribute\('data-open'\) === 'true'\)\)/);
});


test('desktop touch-open mega-menu closes on Escape and restores parent-link focus', () => {
  const region = source.slice(source.indexOf('touchMegaMenuSupport();'), source.indexOf('let lastHeaderDesktop = headerDesktop.matches'));
  assert.match(region, /event\.key !== 'Escape' \|\| !headerDesktop\.matches/);
  assert.match(region, /document\.querySelector\(`.global_navigation/);
  assert.match(region, /const trigger = expanded\.querySelector\('\[class\*="gnl_title"\] \[class\*="gnl_link"\]'\)/);
  assert.match(region, /closeAllTouchMenus\(\)/);
  assert.match(region, /if \(trigger\) trigger\.focus\(\)/);
});


test('PC touch mega-menu cleanup preserves backdrop while mobile navigation or search owns it', () => {
  const closeBlock = source.slice(source.indexOf('const closeAllTouchMenus ='), source.indexOf('const touchMegaMenuSupport ='));
  assert.match(closeBlock, /syncBackdrop\(\)/);
  assert.match(source, /\$\('#gns_close, #overlay'\)\.on\('click'/);
});


test('Header accordion buttons have visible focus without affecting text wrapping', () => {
  const block = navigationCss.slice(navigationCss.indexOf('.gnl_button-02,'), navigationCss.indexOf('.gnl_wrapper-02,'));
  assert.match(block, /&:focus-visible\s*\{\s*outline: 2px solid var\(--color-primary\)/);
  assert.doesNotMatch(block, /white-space:\s*nowrap/);
});


test('desktop Header disclosure state tracks mouse hover and keyboard focus-within', () => {
  const header = source.slice(source.indexOf('const globalNavItems ='), source.indexOf('const footerNavItems ='));
  assert.match(header, /item\.matches\(':hover'\)/);
  assert.match(header, /item\.matches\(':focus-within'\)/);
  assert.match(header, /item\.addEventListener\('focusin', syncDesktopHoverState\)/);
  assert.match(header, /item\.addEventListener\('focusout'/);
  assert.match(header, /queueMicrotask\(syncDesktopHoverState\)/);
});


test('mobile menu open-state clip-path follows exactly the 1080px desktop breakpoint', () => {
  const openRule = navigationCss.slice(navigationCss.indexOf('body._open-menu {'), navigationCss.indexOf('body._open-bg {'));
  assert.match(openRule, /@media \(calc\(1080 \* \(1 \/ 16 \* 1rem\)\) <= width\)/);
  assert.doesNotMatch(openRule, /@media \(calc\(768 \*/);
  assert.match(openRule, /clip-path: unset;/);
});


test('Header mobile close and hamburger toggle retain backdrop ownership for search and PC touch menus', () => {
  const section = source.slice(source.indexOf('const toggleMenu = function'), source.indexOf('const globalNavItems ='));
  assert.match(section, /const touchOpen = document\.querySelector\('\.global_navigation \[class\*="gnl_item"\]\._touchOpen'\)/);
  assert.match(section, /const syncBackdrop = \(\) =>/);
  assert.match(section, /\$body\.toggleClass\('_open-menu'\)/);
  assert.match(section, /\$body\.toggleClass\('_open-bg', \$body\.hasClass\('_open-menu'\) \|\| \$body\.hasClass\('_open-search'\) \|\| !!touchOpen\)/);
});


test('collapsed Header/Footer accordion links are inert only below their own desktop breakpoints', () => {
  const match = source.match(/    const syncSubmenuFocusability = \(item, prefix, desktopMedia\) => \{[\s\S]*?\n    \};/);
  assert.ok(match, 'focusability helper must exist');
  const win = { innerWidth: 375 };
  const doc = { activeElement: null };
  const sync = new Function('window', 'document', match[0] + '\nreturn syncSubmenuFocusability;')(win, doc);
  const headerDesktop = { matches: false };
  const footerDesktop = { matches: false };
  const wrapper = { inert: false };
  let state = null;
  const item = {
    children: [{ matches: selector => { assert.match(selector, /_wrapper/); return true; }, contains: target => target === wrapper, set inert(value) { wrapper.inert = value; }, get inert() { return wrapper.inert; } }],
    querySelector: () => ({ focus: () => {} }),
    getAttribute: () => state,
  };
  sync(item, 'gnl', headerDesktop);
  assert.equal(wrapper.inert, true, 'closed Header SP menu must block invisible links');
  state = 'true';
  sync(item, 'gnl', headerDesktop);
  assert.equal(wrapper.inert, false, 'opened Header SP menu links stay usable');
  state = null;
  headerDesktop.matches = true;
  sync(item, 'gnl', headerDesktop);
  assert.equal(wrapper.inert, false, 'Header PC flyout allows keyboard focus');
  win.innerWidth = 767;
  sync(item, 'gfl', footerDesktop);
  assert.equal(wrapper.inert, true, 'Footer collapsed mobile links stay inert');
  footerDesktop.matches = true;
  sync(item, 'gfl', footerDesktop);
  assert.equal(wrapper.inert, false, 'Footer desktop sitemap links are always available');
  assert.match(source, /globalNavItems\.forEach\(item => syncSubmenuFocusability/);
  assert.match(source, /footerNavItems\.forEach\(item => syncSubmenuFocusability/);
});


test('accordion focusability is scoped to the direct submenu wrapper, never a nested descendant', () => {
  const helper = source.match(/    const syncSubmenuFocusability = \(item, prefix, desktopMedia\) => \{[\s\S]*?\n    \};/);
  assert.ok(helper);
  assert.match(helper[0], /Array\.from\(item\.children\)\.find/);
  assert.match(helper[0], /child\.matches/);
  assert.doesNotMatch(helper[0], /const wrapper = item\.querySelector\(/);
});


test('collapsing a focused submenu moves keyboard focus to its disclosure before inert', () => {
  const match = source.match(/    const syncSubmenuFocusability = \(item, prefix, desktopMedia\) => \{[\s\S]*?\n    \};/);
  assert.ok(match);
  const win = { innerWidth: 375 };
  let focusedTrigger = false;
  const wrapper = { inert: false };
  const doc = { activeElement: wrapper };
  const item = {
    children: [{ matches: () => true, contains: target => target === wrapper, set inert(value) { assert.equal(focusedTrigger, true); wrapper.inert = value; } }],
    getAttribute: () => 'false',
    querySelector: () => ({ focus() { focusedTrigger = true; doc.activeElement = this; } }),
  };
  new Function('window', 'document', match[0] + '\nreturn syncSubmenuFocusability;')(win, doc)(item, 'gnl', { matches: false });
  assert.equal(focusedTrigger, true);
  assert.equal(wrapper.inert, true);
});


test('Header accordion and mega-menu transitions respect reduced-motion preference', () => {
  const block = navigationCss.slice(navigationCss.indexOf('/* Reduced motion keeps'), navigationCss.indexOf('/* Desktop mega-menu states:'));
  assert.match(block, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(block, /transition-duration: 0s/);
  assert.match(navigationCss, /transition: grid-template-rows var\(--transition-duration\);\s*@media \(prefers-reduced-motion: reduce\)\s*\{\s*transition-duration: 0s/);
  assert.match(navigationCss, /transition: clip-path var\(--transition-duration\);\s*@media \(prefers-reduced-motion: reduce\)\s*\{\s*transition-duration: 0s/);
});


test('Header search toggles independently and preserves the backdrop for other open menus', () => {
  const region = source.slice(source.indexOf("$('#search').on('click'"), source.indexOf("$('#gns_close, #overlay').on('click'"));
  assert.match(region, /const isOpen = !\$body\.hasClass\('_open-search'\)/);
  assert.match(region, /\$body\.toggleClass\('_open-search', isOpen\)/);
  assert.match(region, /syncBackdrop\(\)/);
});


test('backdrop owns visibility/background transitions and the open state cannot reset reduced motion', () => {
  const overlay = navigationCss.slice(navigationCss.indexOf('#overlay {'), navigationCss.indexOf('/* modifier */'));
  const open = navigationCss.match(/body\._open-bg \{[\s\S]*?\n\}/)?.[0];
  assert.ok(open, 'scope the backdrop assertion to its own state rule');
  assert.match(overlay, /transition: visibility var\(--transition-duration\), background-color var\(--transition-duration\)/);
  assert.match(overlay, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*transition-duration: 0s/);
  assert.match(open, /#overlay\s*\{\s*visibility: visible;\s*background-color:/);
  assert.doesNotMatch(open, /transition(?:-duration|-property)?:/);
});


test('Header WordPress disclosure controls point to a unique direct submenu wrapper', () => {
  const menu = readFileSync(new URL('../theme/inc/menu.php', import.meta.url), 'utf8');
  const walker = menu.slice(menu.indexOf('class Custom_Global_Walker_Nav_Menu'), menu.indexOf('class Custom_Header_Sub_Walker_Nav_Menu'));
  assert.match(walker, /\$submenu_id = 'gnl-submenu-' \. absint\(\$item->ID\)/);
  assert.match(walker, /aria-controls="' \. esc_attr\(\$submenu_id\)/);
  assert.match(walker, /<div id="' \. esc_attr\(\$submenu_id\)/);
});


test('Header chrome respects reduced-motion preference at hamburger and desktop widths', () => {
  const block = headerCss.slice(headerCss.indexOf('/* Header height and hamburger icon'), headerCss.indexOf('/* modifire */'));
  assert.match(block, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(block, /\.gh_menu \.icon::before/);
  assert.match(block, /\.gh_menu \.icon::after/);
  assert.match(block, /transition-duration: 0s/);
});


test('Header navigation focus exits before inert is applied on mobile close or resize', () => {
  const match = source.match(/    const syncMobileMenu = \(\) => \{[\s\S]*?\n    \};/);
  assert.ok(match);
  const win = { innerWidth: 1080 };
  const headerDesktop = { matches: true };
  const focusedLink = {};
  const doc = { activeElement: focusedLink, getElementById: () => ({ contains: node => node === focusedLink }) };
  const classes = new Set();
  const attrs = [];
  const menuButton = { attr(name, value) { attrs.push(['menu', name, value]); }, trigger(name) { attrs.push(['focus', name]); doc.activeElement = this; } };
  const navigation = { attr(name, value) { attrs.push(['navigation', name, value]); } };
  const body = { hasClass: name => classes.has(name) };
  const sync = new Function('$body', '$menuButton', '$globalNavigation', 'window', 'document', 'headerDesktop', 'syncScrollLock', 'syncBackdrop', 'closeSpDisclosures', match[0] + '\nreturn syncMobileMenu;')(body, menuButton, navigation, win, doc, headerDesktop, () => {}, () => {}, () => attrs.push(['close-disclosures']));
  sync();
  assert.equal(attrs.some(x => x[0] === 'focus'), false, 'desktop nav remains focusable');
  attrs.length = 0;
  headerDesktop.matches = false;
  sync();
  const focusIndex = attrs.findIndex(x => x[0] === 'focus');
  const inertIndex = attrs.findIndex(x => x[0] === 'navigation' && x[1] === 'inert');
  assert.ok(focusIndex >= 0 && inertIndex > focusIndex, 'move focus before applying inert');
  assert.ok(attrs.findIndex(x => x[0] === 'close-disclosures') < inertIndex);
  assert.ok(attrs.some(x => x[0] === 'close-disclosures'), 'closed menu resets child disclosures');
  assert.equal(attrs[inertIndex][2], '');
  attrs.length = 0;
  classes.add('_open-menu');
  sync();
  assert.deepEqual(attrs.at(-1), ['navigation', 'inert', null], 'open SP menu must not be inert');
  assert.equal(attrs.some(x => x[0] === 'close-disclosures'), false, 'open menu does not reset child disclosures');
});


test('Header navigation does not retain empty CODIA class rules', () => {
  assert.doesNotMatch(navigationCss, /^[ \t]*\.[A-Za-z][\w-]*\s*\{\s*\}[ \t]*$/m);
});

test('mobile navigation uses visible viewport height with legacy fallback and permits long labels to shrink', () => {
  assert.match(navigationCss,/height: calc\(100vh - var\(--header-height-SP\)\);\s*height: calc\(100dvh - var\(--header-height-SP\)\);/);
  const links=navigationCss.slice(navigationCss.indexOf('.gnl_link-02,'),navigationCss.indexOf('.gnl_button-02,'));
  assert.match(links,/min-width:\s*0/);
  assert.match(links,/overflow-wrap:\s*anywhere/);
});


test('desktop mega-menu tracks use shrinkable minmax to contain long CMS labels', () => {
  assert.match(navigationCss, /\.gnl_list-02\s*\{\s*display:\s*grid;\s*grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/);
});


test('global normalize preserves keyboard focus instead of suppressing UA outlines', () => {
    const css = readFileSync(new URL('../theme/css/base/normalize.css', import.meta.url), 'utf8');
    assert.doesNotMatch(css, /outline:\s*none/);
    assert.match(css, /:focus-visible\s*\{\s*outline: 2px solid currentColor/);
});


test('hamburger animates only its background and moving strokes', () => {
  assert.match(headerCss, /transition: background-color var\(--transition-duration\)/);
  assert.match(headerCss, /transition: top var\(--transition-duration\), transform var\(--transition-duration\)/);
  assert.doesNotMatch(headerCss, /transition:\s*var\(--transition-duration\)/);
});


test('secondary navigation keeps PC and SP declarations on matching owners', () => {
  const block = navigationCss.slice(navigationCss.indexOf('  .gn_subMenu {'), navigationCss.indexOf('  .gn_search {'));
  assert.match(block, /\.gn_subMenu\s*\{\s*@media \(width < calc\(1080[^{}]+\{[^{}]*margin-block-start: calc\(40 \* var\(--to-rem-func\)\);[^{}]*padding-inline: calc\(40 \* var\(--to-rem-func\)\)/);
  assert.match(block, /&\.menu\s*\{\s*display: grid;\s*grid-template-columns: minmax\(0, 1fr\);\s*gap: calc\(16 \* var\(--to-rem-func\)\);\s*@media \(calc\(1080[^{}]+\{\s*display: flex/);
  assert.match(block, /border-bottom: calc\(1 \* var\(--to-rem-func\)\) solid var\(--jwsnj-color-separator\);\s*@media \(calc\(1080[^{}]+\{\s*border-bottom: none/);
  assert.match(block, /padding-block-end: calc\(16 \* var\(--to-rem-func\)\);\s*font-family: var\(--font-jwsnj-ja\);\s*font-size: calc\(13 \* var\(--to-rem-func\)\)/);
  assert.doesNotMatch(block, /nth-child\(odd\)|white-space:\s*nowrap/);
  const desktop = navigationCss.slice(navigationCss.indexOf('/* MARK: header_breakpoint */'));
  assert.doesNotMatch(desktop, /\.gn_links-02\s*\{/);
});

test('retired pixel-based HTML width flags have no authored theme consumers', () => {
  const root = new URL('../theme/', import.meta.url);
  const paths = readdirSync(root, { recursive: true })
    .filter(p => /\.(php|js|css|json|html|scss|ts)$/.test(p))
    .filter(p => !/\.min\.|(?:^|\/)(?:yubinbango\.js|scroll-hint\.css)$/.test(p));
  const consumers = [];
  for (const path of paths) {
    const text = readFileSync(new URL(path, root), 'utf8');
    for (const [i, line] of text.split('\n').entries()) {
      if (/(^|[^a-zA-Z0-9_-])_(?:sp|pc|tablet)(?![a-zA-Z0-9_-])/.test(line)) {
        consumers.push(path + ':' + (i + 1));
      }
    }
  }
  assert.ok(paths.length > 100, 'scan authored PHP/CSS/JS/JSON, including read-only ACF schemas');
  assert.deepEqual(consumers, []);
  console.log('width flags consumer inventory: ' + paths.length + ' authored files, ' + consumers.length + ' matches');
});

test('editor DOM decoration is idempotent and preserves intentional empty content', () => {
  assert.match(source, /!this\.attributes\.length &&/);
  for (const owner of ['module_table-wrap','mp_submit-inner','lightbox_wrap']) {
    assert.ok(source.includes("!$(this).parent().hasClass('" + owner + "')"));
  }
  assert.match(source, /\.off\('load\.jwsnjTableWrap resize\.jwsnjTableWrap'\)\.on\(/);
});

test('SP open header close button follows Figma 480:4686 without changing its state owner', () => {
  const menu = headerCss.slice(headerCss.indexOf('  .gh_menu {'), headerCss.indexOf('  /* MARK: header_breakpoint */'));
  assert.match(menu, /body\._open-menu &\s*\{\s*background-color: var\(--color-primary\);\s*color: var\(--color-secondary\);/);
  assert.match(menu, /&:focus-visible\s*\{\s*outline-color: var\(--color-secondary\);/);
  assert.match(menu, /body\._open-menu &\s*\{\s*top: 0;\s*width: calc\(24 \* var\(--to-rem-func\)\);\s*height: calc\(1\.5 \* var\(--to-rem-func\)\);/);
  assert.match(menu, /&::before,\s*&::after\s*\{\s*top: 0;\s*height: 100%;\s*background-color: var\(--color-secondary\);/);
  assert.match(menu, /\.text\s*\{[^{}]*body\._open-menu &\s*\{\s*display: none;/);
  assert.doesNotMatch(headerCss, /\nbody\._open-menu\s*\{/);
});

test('PC parent links follow Figma 603:2967 without adding a second disclosure control', () => {
  const menu = readFileSync(new URL('../theme/inc/menu.php', import.meta.url), 'utf8');
  const global = menu.split('class Custom_Global_Walker_Nav_Menu')[1].split('class Custom_Header_Sub_Walker_Nav_Menu')[0];
  assert.match(global, /if \(\$depth === 0\) \{\s*\$output \.= '<span class="gnl_arrow" aria-hidden="true"><\/span>';/);
  assert.equal((global.match(/class="gnl_arrow"/g) || []).length, 1);
  assert.match(navigationCss, /\.gnl_arrow\s*\{\s*display: none;/);
  assert.match(navigationCss, /\.gnl_arrow::before\s*\{\s*content: '\\f106';/);
});

test('mobile submenu collapse cannot override the desktop grid track', () => {
  const state = navigationCss.slice(navigationCss.indexOf('/* Legacy grouped owner:'), navigationCss.indexOf('/* ステータス end */'));
  assert.match(state, /\[data-open='true'\][\s\S]*?> \[class\*='gnl_wrapper'\]\s*\{\s*@media \(width < calc\(1080[^{}]+\{\s*grid-template-rows: 1fr;/);
  assert.match(state, /\[data-open='false'\][\s\S]*?> \[class\*='gnl_wrapper'\]\s*\{\s*@media \(width < calc\(1080[^{}]+\{\s*grid-template-rows: 0fr;/);
});


test('Desktop flyout content stays scrollable below the shared header in short viewports', () => {
  const desktop = navigationCss.slice(navigationCss.indexOf('/* MARK: header_breakpoint */'));
  const inner = desktop.slice(desktop.indexOf('.gnl_inner-02 {'), desktop.indexOf('.gnl_list-02 {', desktop.indexOf('.gnl_inner-02 {')));
  assert.match(inner, /max-height: calc\(100vh - var\(--header-height-PC\)\);\s*max-height: calc\(100dvh - var\(--header-height-PC\)\);/);
  assert.match(inner, /overflow-y: auto;/);
  assert.match(inner, /overscroll-behavior-y: contain;/);
  assert.doesNotMatch(inner, /(?:^|\s)height:/);
});


test('Header CTA uses fixed approved labels and official local SVGs without invented destinations', () => {
  const header = readFileSync(new URL('../theme/template-parts/_header.php', import.meta.url), 'utf8');
  const cta = readFileSync(new URL('../theme/template-parts/_header-cta.php', import.meta.url), 'utf8');
  assert.match(header, /get_template_part\('template-parts\/_header-cta'\)/);
  assert.match(cta, /\['admission', '入学案内', 26\]/);
  assert.match(cta, /\['parents', '保護者専用', 26\]/);
  assert.match(cta, /\['recruit', '採用情報', 27\]/);
  assert.doesNotMatch(cta, /\b(?:href|tabindex|onclick)\s*=/);
  assert.match(cta, /\/images\/common\/ico_/);
  for (const type of ['admission','parents','recruit']) {
    const asset = readFileSync(new URL('../theme/images/common/ico_'+type+'.svg', import.meta.url));
    assert.ok(asset.length > 0);
    assert.deepEqual(asset, readFileSync(new URL('../src/images/common/ico_'+type+'.svg', import.meta.url)));
  }
});


test('Single-row desktop Header shares its 90px offset only when the secondary menu has no rendered elements', () => {
  const wrapperCss = readFileSync(new URL('../theme/css/layout/global_wrapper.css', import.meta.url), 'utf8');
  const variables = readFileSync(new URL('../theme/css/global/variables.css', import.meta.url), 'utf8');
  assert.match(headerCss, /:root:has\(#global_header \.gn_subMenu\):not\(:has\(#global_header \.gn_subMenu > \*\)\)\s*\{\s*--header-height-PC: calc\(90 \* var\(--to-rem-func\)\)/);
  assert.match(variables, /--header-height-PC: calc\(120 \* var\(--to-rem-func\)\)/);
  assert.match(wrapperCss, /padding-top: var\(--header-height-PC\)/);
  assert.match(navigationCss, /&:not\(:has\(> \.gn_subMenu > \*\)\)\s*\{\s*grid-template-areas: 'gn_menu gn_cta';/);
  assert.match(navigationCss, /top: var\(--header-height-PC\)/);
});


test('closing SP menu resets every open descendant disclosure and delegates focusability', () => {
  const match = source.match(/    closeSpDisclosures = \(\) => \{[\s\S]*?\n    \};/);
  assert.ok(match);
  const changes = [];
  const headerDesktop = { matches: false };
  const makeItem = (id, withButton) => ({
    setAttribute(name, value) { changes.push([id, name, value]); },
    querySelector(selector) {
      assert.equal(selector, ':scope > [class*="gnl_title"] [class*="gnl_button"]');
      return withButton ? { setAttribute(name, value) { changes.push([id, name, value]); } } : null;
    }
  });
  const items = [makeItem('parent', true), makeItem('child', true), makeItem('without-button', false)];
  const doc = {
    querySelectorAll(selector) {
      assert.equal(selector, '.gn_menu-sp [data-open="true"]');
      return items;
    }
  };
  const sync = (item, prefix, media) => {
    assert.equal(prefix, 'gnl');
    assert.equal(media, headerDesktop);
    changes.push([items.indexOf(item), 'sync-focusability']);
  };
  new Function('document', 'syncSubmenuFocusability', 'headerDesktop',
    'let closeSpDisclosures;\n' + match[0] + '\ncloseSpDisclosures();')(doc, sync, headerDesktop);
  assert.deepEqual(changes, [
    ['parent', 'data-open', 'false'], ['parent', 'aria-expanded', 'false'], [0, 'sync-focusability'],
    ['child', 'data-open', 'false'], ['child', 'aria-expanded', 'false'], [1, 'sync-focusability'],
    ['without-button', 'data-open', 'false'], [2, 'sync-focusability']
  ]);
});


test('fixed chrome exposes measured scroll padding and a no-JS CTA fallback', () => {
  const root = navigationCss.slice(navigationCss.indexOf('html {'), navigationCss.indexOf('/* Phone bottom bar.'));
  assert.match(root, /scroll-padding-top:\s*var\(--jwsnj-fixed-header-height, var\(--header-height-SP\)\)/);
  assert.match(root, /scroll-padding-bottom:\s*var\(--jwsnj-fixed-cta-height, calc\(60 \* var\(--to-rem-func\) \+ env\(safe-area-inset-bottom, 0px\)\)\)/);
  assert.match(root, /scroll-padding-bottom:\s*var\(--jwsnj-fixed-cta-height, 0px\)/);
  assert.match(source, /new ResizeObserver\(apply\)/);
  assert.match(source, /querySelector\('\.jwsnj_spCta'\)/);
  assert.match(source, /headerDesktop\.addEventListener\('change', apply\)/);
});

test('SP fixed CTA keeps unresolved links non-interactive without changing linked hover', () => {
  const fixed = navigationCss.slice(navigationCss.indexOf('/* Phone bottom bar.'));
  const link = fixed.slice(fixed.indexOf('.jwsnj_spCta-link {'), fixed.indexOf('.jwsnj_spCta-icon {'));
  assert.match(link, /&:not\(\[href\]\)\s*\{\s*cursor: default;/);
  assert.match(link, /@media \(any-hover: hover\)\s*\{\s*&:where\(\[href\]\):hover\s*\{\s*opacity: var\(--opacity-hover\);/);
  assert.doesNotMatch(link, /&:hover\s*\{/);
  assert.match(link, /transition: opacity var\(--transition-duration\);/);
  assert.match(link, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*transition: none;/);
  assert.match(fixed, /padding-bottom:\s*0;/);
  assert.match(link, /min-height:\s*calc\(60 \* var\(--to-rem-func\) \+ env\(safe-area-inset-bottom, 0px\)\)/);
  assert.match(link, /padding:\s*calc\(6 \* var\(--to-rem-func\)\) calc\(4 \* var\(--to-rem-func\)\) calc\(6 \* var\(--to-rem-func\) \+ env\(safe-area-inset-bottom, 0px\)\)/);
  assert.match(fixed, /body\._open-menu &\s*\{\s*display: none;/);
  const template = readFileSync(new URL('../theme/template-parts/_sp-fixed-cta.php', import.meta.url), 'utf8');
  assert.doesNotMatch(template, /\b(?:href|tabindex|onclick)\s*=/);
});
