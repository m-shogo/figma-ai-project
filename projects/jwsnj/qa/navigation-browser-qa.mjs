import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const { chromium, firefox, webkit } = createRequire(process.env.CSS_QA_MODULE_ROOT + '/package.json')('playwright');
const url = process.argv[2];
assert.match(url, /^http:\/\/127\.0\.0\.1:/);
mkdirSync('form-qa-results', { recursive: true });

for (const [engineName, engine] of Object.entries({ chromium, firefox, webkit })) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 900 }, reducedMotion: 'reduce' });
    await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:') ? route.continue() : route.abort());
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    assert.equal((await page.goto(url, { waitUntil: 'load' })).status(), 200);
    const hamburger = page.locator('#gh_menu');
    const nav = page.locator('#global_navigation');
    const parent = nav.locator('.gn_menu-sp .gnl_item-02._hasChild').first();
    const button = parent.locator('.gnl_button-02').first();
    const wrapper = parent.locator('.gnl_wrapper-02').first();
    const child = wrapper.locator('a').first();
    const desktopParent = nav.locator('.gn_menu-pc .gnl_item-02._hasChild').first();
    const desktopWrapper = desktopParent.locator('.gnl_wrapper-02').first();
    const overlay = page.locator('#overlay');
    const footer = page.locator('#global_footer .gfl_item-02._hasChild').first();
    const footerButton = footer.locator('.gfl_button-02').first();
    const footerWrapper = footer.locator('.gfl_wrapper-02').first();
    await parent.waitFor({ state: 'attached' });
    await page.waitForFunction(() => document.getElementById('global_navigation').inert);
    const waitState = async (open, desktop = false) => {
      await page.waitForFunction(({ open, desktop }) => {
        const body = document.body;
        const nav = document.getElementById('global_navigation');
        const menu = document.getElementById('gh_menu');
        return body.classList.contains('_open-menu') === open &&
          body.classList.contains('_contentFixed') === open &&
          body.classList.contains('_open-bg') === open &&
          menu.getAttribute('aria-expanded') === String(open) &&
          nav.inert === (!open && !desktop);
      }, { open, desktop });
    };
    await waitState(false);
    assert.equal(await wrapper.evaluate(el => el.inert), true);
    // Figma PC603:2940/SP480:4660. Use actual WordPress output and restore
    // the temporary Figma/long-label specimens before existing menu tests.
    const logo = page.locator('#global_header .gh_logo');
    const logoName = logo.locator('.gh_logo-name');
    const originalName = await logoName.textContent();
    assert.equal(await logo.locator('.gh_logo-en').textContent(), 'Japanese Weekend School of NJ');
    try {
      for (const width of [320, 375, 768, 1080, 1380]) {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(() => document.fonts.ready);
        const specimens = width === 768 || width === 1380
          ? ['ニュージャージー補習授業校', 'ニュージャージー補習授業校 長い学校名']
          : ['ニュージャージー補習授業校'];
        for (const label of specimens) {
          await logoName.evaluate((el, text) => { el.textContent = text; }, label);
          const metrics = await logo.evaluate(async el => {
            const copy = el.querySelector('.gh_logo-copy');
            const en = el.querySelector('.gh_logo-en');
            const ja = el.querySelector('.gh_logo-name');
            const img = el.querySelector('img');
            const header = el.closest('header');
            await img.decode();
            const box = copy.getBoundingClientRect();
            const outer = header.getBoundingClientRect();
            const link = el.querySelector('a').getBoundingClientRect();
            const image = img.getBoundingClientRect();
            const a = en.getBoundingClientRect();
            const b = ja.getBoundingClientRect();
            const desktop = matchMedia('(min-width: 67.5rem)').matches;
            const control = header.querySelector('.gh_menu').getBoundingClientRect();
            const nav = header.querySelector('.global_navigation');
            const navRect = nav.getBoundingClientRect();
            const textLines = [en, ja].map(node => {
              const range = document.createRange();
              range.selectNodeContents(node);
              return [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0).length;
            });
            const desktopLinks = [...nav.querySelectorAll('.gn_menu-pc .gnl_link-02, .gn_subMenu a')].filter(node => node.getClientRects().length > 0);
            const navFits = !desktop || (link.right <= navRect.left + 1 && navRect.right <= outer.right + 1 &&
              navRect.top >= outer.top - 1 && navRect.bottom <= outer.bottom + 1 &&
              desktopLinks.every(node => {
                const r = node.getBoundingClientRect();
                return r.left >= navRect.left - 1 && r.right <= outer.right + 1 && r.top >= outer.top - 1 && r.bottom <= outer.bottom + 1;
              }));
            return {
              sizes: [getComputedStyle(en).fontSize, getComputedStyle(ja).fontSize],
              lineHeights: [getComputedStyle(en).lineHeight, getComputedStyle(ja).lineHeight],
              natural: [img.naturalWidth, img.naturalHeight],
              markWidth: image.width, gap: box.left - image.right,
              ordered: a.bottom <= b.top + 1,
              fits: link.left >= outer.left - 1 && link.right <= outer.right + 1 &&
                link.top >= outer.top - 1 && link.bottom <= outer.bottom + 1 &&
                [en, ja].every(node => node.scrollWidth <= node.clientWidth + 1) &&
                (desktop || link.right <= control.left + 1),
              desktop, textLines, navFits,
              boxes: Object.fromEntries(Object.entries({ outer, link, image, box, a, b, control, navRect }).map(([key, rect]) => [key, { x: rect.x, y: rect.y, width: rect.width, height: rect.height }])),
              textWidths: [en, ja].map(node => ({ scroll: node.scrollWidth, client: node.clientWidth }))
            };
          });
          const near = (a, b) => Math.abs(a - b) <= 1;
          assert.deepEqual(metrics.sizes, width >= 1080 ? ['12px', '20px'] : ['10px', '15px']);
          assert.deepEqual(metrics.natural, [60, 57]);
          const referenceFits = label !== specimens[0] || (width !== 375 && width !== 1380) || metrics.textLines.every(n => n === 1);
          if (!metrics.fits || !metrics.navFits || !referenceFits) {
            await page.screenshot({ path: 'form-qa-results/header-bilingual-' + engineName + '-' + width + '-failure.png' });
          }
          assert.ok(near(metrics.markWidth, metrics.desktop ? 60 : 46) && near(metrics.gap, metrics.desktop ? 12 : 8) &&
            metrics.ordered && metrics.fits && metrics.navFits && referenceFits, JSON.stringify({ width, label, metrics }));
          if (label === specimens[0] && (width === 375 || width === 1380)) {
            await logo.screenshot({ path: 'form-qa-results/header-bilingual-' + engineName + '-' + width + '.png' });
          }
          console.log(JSON.stringify({ engine: engineName, width, headerBilingual: 'PASS', long: label !== specimens[0], metrics }));
        }
      }
    } finally {
      await logoName.evaluate((el, text) => { el.textContent = text; }, originalName);
      await page.setViewportSize({ width: 375, height: 900 });
    }
    await waitState(false);
    assert.equal(await wrapper.evaluate(el => el.inert), true);
    // Figma PC603:2939: test the real WP markup in both rendered-menu and
    // no-rendered-secondary DOM states. Detach/restore only the isolated QA DOM;
    // this does not edit the database or claim actual WP unassignment coverage.
    const secondary = nav.locator('.gn_subMenu');
    const hasSecondary = await secondary.evaluate(el => el.children.length > 0);
    const preserved = await secondary.evaluateHandle(el => {
      const fragment = document.createDocumentFragment();
      while (el.firstChild) fragment.append(el.firstChild);
      return fragment;
    });
    const headerGeometry = () => page.evaluate(() => {
      const header = document.querySelector('#global_header');
      const nav = header.querySelector('nav');
      const rect = node => {
        const r = node.getBoundingClientRect();
        return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};
      };
      const outer = rect(header);
      const logo = rect(header.querySelector('.gh_logo'));
      const menu = rect(nav.querySelector('.gn_menu'));
      const cta = rect(nav.querySelector('.gn_cta'));
      const flyout = nav.querySelector('.gn_menu-pc .gnl_wrapper-02');
      const visibleLinks = [...nav.querySelectorAll('.gn_menu-pc .gnl_link-02')].filter(n=>n.getClientRects().length);
      return {outer,logo,menu,cta,wrapperPadding:parseFloat(getComputedStyle(document.querySelector('.global_wrapper')).paddingTop),
        flyoutTop:parseFloat(getComputedStyle(flyout).top),
        secondaryDisplay:getComputedStyle(nav.querySelector('.gn_subMenu')).display,
        menuFits:visibleLinks.every(n=>{const r=rect(n);return r.top>=outer.top-1&&r.bottom<=outer.bottom+1&&r.left>=logo.right-1&&r.right<=cta.left+1;})};
    });
    try {
      for (const width of [1080,1380]) {
        await page.setViewportSize({width,height:900});
        await waitState(false,true);
        await page.evaluate(()=>document.fonts.ready);
        const m=await headerGeometry();
        await page.locator('#global_header').screenshot({path:'form-qa-results/header-single-row-'+engineName+'-'+width+'.png'});
        const near=(a,b)=>Math.abs(a-b)<=1;
        assert.ok(near(m.outer.height,90)&&near(m.wrapperPadding,90)&&near(m.flyoutTop,90)&&
          near(m.cta.height,90)&&near(m.cta.top,m.outer.top)&&near(m.cta.bottom,m.outer.bottom)&&
          m.secondaryDisplay==='none'&&m.logo.top>=m.outer.top-1&&m.logo.bottom<=m.outer.bottom+1&&
          m.logo.right<=m.menu.left+1&&m.menu.right<=m.cta.left+1&&m.menuFits,JSON.stringify({width,m}));
        console.log(JSON.stringify({engine:engineName,width,headerSingleRow:'PASS',m}));
      }
      await page.setViewportSize({width:1079,height:900});
      await waitState(false);
      const mobile=await headerGeometry();
      assert.ok(Math.abs(mobile.outer.height-60)<=1&&Math.abs(mobile.wrapperPadding-60)<=1,JSON.stringify(mobile));
    } finally {
      await secondary.evaluate((el, fragment)=>el.append(fragment),preserved);
      await preserved.dispose();
    }
    await page.setViewportSize({width:1380,height:900});
    await waitState(false,true);
    const restored=await headerGeometry();
    assert.ok(Math.abs(restored.outer.height-(hasSecondary?120:90))<=1&&
      Math.abs(restored.wrapperPadding-restored.outer.height)<=1&&
      Math.abs(restored.flyoutTop-restored.outer.height)<=1,JSON.stringify({hasSecondary,restored}));
    await page.locator('#global_header').screenshot({path:'form-qa-results/header-restored-'+engineName+'.png'});
    console.log(JSON.stringify({engine:engineName,headerSecondaryRestore:'PASS',hasSecondary,restored}));
    await page.setViewportSize({width:375,height:900});
    await waitState(false);
    // Real registered-menu output: CTA is a distinct fixed presentation, not a new CMS owner.
    const cta = nav.locator('.gn_cta');
    for (const width of [320, 375, 768, 1080, 1380]) {
      await page.setViewportSize({ width, height: 900 });
      const desktop = width >= 1080;
      await waitState(false, desktop);
      if (!desktop) {
        await hamburger.click();
        await waitState(true);
      }
      const metrics = await cta.evaluate(async el => {
        const box = n => { const r = n.getBoundingClientRect(); return { x:r.x, y:r.y, width:r.width, height:r.height, right:r.right, bottom:r.bottom }; };
        const outer = box(el);
        const nav = el.closest('nav');
        const header = box(el.closest('header'));
        const menu = box(nav.querySelector('.gn_menu'));
        const items = [];
        for (const a of el.querySelectorAll('a')) {
          const img = a.querySelector('img');
          const icon = a.querySelector('.gn_cta-icon');
          const label = a.querySelector('.gn_cta-label');
          await img.decode();
          a.focus();
          const s = getComputedStyle(a);
          items.push({ label:label.textContent, href:a.getAttribute('href'), focused:document.activeElement === a,
            rect:box(a), icon:box(icon), img:box(img), natural:[img.naturalWidth,img.naturalHeight],
            source:img.getAttribute('src'), background:s.backgroundColor, color:s.color, size:s.fontSize,
            direction:s.flexDirection, gap:s.gap, fits:label.scrollWidth <= label.clientWidth + 1 });
        }
        return {outer, header, menu, items};
      });
      const near = (a,b) => Math.abs(a-b) <= 1;
      assert.deepEqual(metrics.items.map(x=>x.label), ['入学案内','保護者専用','採用情報']);
      assert.deepEqual(metrics.items.map(x=>x.background), ['rgb(236, 107, 97)','rgb(40, 172, 95)','rgb(107, 210, 206)']);
      assert.deepEqual(metrics.items.map(x=>x.natural), [[26,26],[26,26],[27,27]]);
      assert.ok(metrics.items.every((x,i)=>x.source.endsWith('/ico_'+['admission','parents','recruit'][i]+'.svg') &&
        x.href === null && !x.focused && x.fits && x.color === 'rgb(255, 255, 255)' && x.size === '13px' &&
        x.direction === (desktop ? 'column' : 'row') && x.gap === '8px' &&
        near(x.icon.width,desktop?26:20) && near(x.img.width, (desktop?26:20)+(i===2?1:0)) &&
        near(x.rect.width,desktop?90:metrics.outer.width/3) && x.rect.height >= (desktop?89:59)), JSON.stringify(metrics));
      assert.ok(desktop ? metrics.outer.x >= metrics.menu.right - 1 && metrics.outer.right <= metrics.header.right + 1 &&
        metrics.outer.y >= metrics.header.y - 1 && metrics.outer.bottom <= metrics.header.bottom + 1 :
        near(metrics.outer.y,metrics.header.bottom) && metrics.outer.bottom <= metrics.menu.y + 1, JSON.stringify(metrics));
      if (width===375 || width===1380) await cta.screenshot({ path:'form-qa-results/header-cta-'+engineName+'-'+width+'.png' });
      if (!desktop) {
        await page.keyboard.press('Escape');
        await waitState(false);
      }
      console.log(JSON.stringify({engine:engineName,width,headerCTA:'PASS',metrics}));
    }
    await page.setViewportSize({width:375,height:900});
    await waitState(false);
    // Real scroll, keyboard open, nested disclosure, Escape restores focus and scroll.
    await page.evaluate(() => window.scrollTo(0, 400));
    await page.waitForFunction(() => window.scrollY > 100);
    const scroll = await page.evaluate(() => window.scrollY);
    // Establish keyboard modality using a real Tab from the preceding logo link.
    // CTA coverage above uses pointer input; programmatic focus alone can retain it.
    await logo.locator('a').focus();
    await page.keyboard.press('Tab');
    const keyboardFocus = await hamburger.evaluate(el => ({
      focused: document.activeElement === el,
      focusVisible: el.matches(':focus-visible'),
      outlineStyle: getComputedStyle(el).outlineStyle
    }));
    assert.deepEqual(keyboardFocus, { focused: true, focusVisible: true, outlineStyle: 'solid' });
    await page.keyboard.press('Enter');
    await waitState(true);
    assert.equal(await overlay.evaluate(el => getComputedStyle(el).visibility), 'visible');
    const closeGeometry = await hamburger.evaluate(el => {
      const icon = el.querySelector('.icon');
      const label = el.querySelector('.text');
      const box = el.getBoundingClientRect();
      const cross = icon.getBoundingClientRect();
      const style = getComputedStyle(el);
      const before = getComputedStyle(icon, '::before');
      const after = getComputedStyle(icon, '::after');
      const angles = [before, after].map(stroke => {
        const matrix = new DOMMatrix(stroke.transform);
        return Math.round(Math.atan2(matrix.b, matrix.a) * 180 / Math.PI);
      });
      return {
        button: [box.width, box.height],
        stroke: [parseFloat(before.width), parseFloat(before.height)],
        centered: Math.abs(box.x + box.width / 2 - cross.x - cross.width / 2) <= 1 &&
          Math.abs(box.y + box.height / 2 - cross.y - cross.height / 2) <= 1,
        background: style.backgroundColor,
        strokeColors: [before.backgroundColor, after.backgroundColor],
        focus: style.outlineColor,
        focusStyle: style.outlineStyle,
        focused: document.activeElement === el,
        focusVisible: el.matches(':focus-visible'),
        label: getComputedStyle(label).display,
        angles
      };
    });
    assert.ok(closeGeometry.button.every(value => Math.abs(value - 60) <= 1), JSON.stringify(closeGeometry));
    assert.ok(Math.abs(closeGeometry.stroke[0] - 24) <= 1 && Math.abs(closeGeometry.stroke[1] - 1.5) <= 0.25);
    assert.equal(closeGeometry.centered, true);
    assert.equal(closeGeometry.background, 'rgb(40, 172, 95)');
    assert.deepEqual(closeGeometry.strokeColors, ['rgb(255, 255, 255)', 'rgb(255, 255, 255)']);
    assert.equal(closeGeometry.focus, 'rgb(255, 255, 255)');
    assert.equal(closeGeometry.focused, true, JSON.stringify(closeGeometry));
    assert.equal(closeGeometry.focusVisible, true, JSON.stringify(closeGeometry));
    assert.equal(closeGeometry.focusStyle, 'solid', JSON.stringify(closeGeometry));
    assert.equal(closeGeometry.label, 'none');
    assert.deepEqual(closeGeometry.angles, [45, -45]);
    await hamburger.screenshot({ path: 'form-qa-results/nav-' + engineName + '-close-control.png' });
    console.log(JSON.stringify({ engine: engineName, closeControl: 'PASS', ...closeGeometry }));
    await button.focus();
    await page.keyboard.press('Space');
    assert.equal(await button.getAttribute('aria-expanded'), 'true');
    assert.equal(await wrapper.evaluate(el => el.inert), false);
    await child.focus();
    assert.equal(await child.evaluate(el => document.activeElement === el), true);
    await page.keyboard.press('Escape');
    await waitState(false);
    assert.equal(await hamburger.evaluate(el => document.activeElement === el), true);
    assert.notEqual(await hamburger.locator('.text').evaluate(el => getComputedStyle(el).display), 'none');
    await page.waitForFunction(y => Math.abs(window.scrollY - y) <= 2, scroll);
    await hamburger.click();
    await waitState(true);
    await page.locator('#gn_close').click();
    await waitState(false);
    // Cross the actual CSS/JS breakpoint with the SP submenu explicitly collapsed.
    await hamburger.click();
    await waitState(true);
    if (await button.getAttribute('aria-expanded') === 'true') await button.click();
    assert.equal(await parent.getAttribute('data-open'), 'false');
    assert.equal(await wrapper.evaluate(el => el.inert), true);
    await page.setViewportSize({ width: 1080, height: 900 });
    await waitState(false, true);
    assert.equal(await hamburger.isVisible(), false);
    assert.equal(await desktopWrapper.evaluate(el => el.inert), false);
    const desktopLink = desktopParent.locator('.gnl_link-02').first();
    const arrow = desktopLink.locator('.gnl_arrow');
    const arrowGlyph = () => arrow.evaluate(el => getComputedStyle(el, '::before').content);
    assert.equal(await arrow.getAttribute('aria-hidden'), 'true');
    const iconFaces = await page.evaluate(async () => (await document.fonts.load('400 14px "Font Awesome 6 Pro"', String.fromCodePoint(0xf107, 0xf106))).map(font => font.status));
    assert.ok(iconFaces.length > 0 && iconFaces.every(status => status === 'loaded'), 'actual bundled FA Regular must load');
    assert.equal(await nav.locator('.gnl_item-02._noChild .gnl_arrow').count(), 0);
    for (const width of [1080, 1380]) {
      await page.setViewportSize({ width, height: 900 });
      // The legacy full-width flyout can cover the page body. Move into the header's left padding instead.
      await page.mouse.move(1, 1);
      await page.evaluate(() => document.activeElement?.blur());
      await page.waitForFunction(() => {
        const item = document.querySelector('.gnl_item-02._hasChild');
        return !item.matches(':hover, :focus-within') &&
          getComputedStyle(item.querySelector('.gnl_arrow'), '::before').content.includes(String.fromCodePoint(0xf107));
      });
      const typography = await desktopLink.evaluate(el => {
        const style = getComputedStyle(el);
        const icon = el.querySelector('.gnl_arrow');
        const iconStyle = getComputedStyle(icon);
        const label = el.querySelector('span');
        return {
          size: style.fontSize, weight: style.fontWeight, lineHeight: style.lineHeight,
          family: style.fontFamily, gap: style.columnGap, tracking: style.letterSpacing,
          iconSize: iconStyle.fontSize, iconWeight: iconStyle.fontWeight, iconFamily: iconStyle.fontFamily,
          noOverlap: label.getBoundingClientRect().right <= icon.getBoundingClientRect().left + 1
        };
      });
      assert.deepEqual([typography.size, typography.weight, typography.lineHeight, typography.gap], ['15px', '500', '22.5px', '8px']);
      assert.match(typography.family, /Zen Kaku Gothic New/);
      assert.match(typography.iconFamily, /Font Awesome 6 Pro/);
      assert.deepEqual([typography.iconSize, typography.iconWeight], ['14px', '400']);
      assert.equal(typography.noOverlap, true);
      await desktopLink.hover();
      await page.waitForFunction(() => document.querySelector('.gnl_button-02').getAttribute('aria-expanded') === 'true');
      assert.ok((await arrowGlyph()).includes(String.fromCodePoint(0xf106)));
      assert.equal(await desktopLink.evaluate(el => getComputedStyle(el).color), 'rgb(40, 172, 95)');
      assert.notEqual(await desktopWrapper.evaluate(el => getComputedStyle(el).clipPath), 'none');
      const measureOpen = () => desktopWrapper.evaluate(el => {
        const style = getComputedStyle(el);
        const panel = el.getBoundingClientRect();
        const links = [...el.querySelectorAll('a')];
        const rects = links.flatMap(link => {
          const range = document.createRange();
          range.selectNodeContents(link.querySelector('span'));
          return [...range.getClientRects()].map(rect => ({rect, link}));
        });
        return {
          duration: style.transitionDuration, track: style.gridTemplateRows,
          state: el.closest('.gnl_item-02').getAttribute('data-open'),
          lines: rects.length, panelHeight: panel.height,
          fullyHit: rects.length > 0 && rects.every(({rect, link}) =>
            rect.top >= panel.top - 1 && rect.bottom <= panel.bottom + 1 &&
            link.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)))
        };
      });
      const hovered = await measureOpen();
      assert.equal(hovered.duration, '0s', JSON.stringify(hovered));
      assert.notEqual(hovered.state, 'true');
      assert.ok(hovered.fullyHit, JSON.stringify(hovered));
      // The legacy full-width flyout can cover the page body. Move into the header's left padding instead.
      await page.mouse.move(1, 1);
      await desktopLink.focus();
      assert.ok((await arrowGlyph()).includes(String.fromCodePoint(0xf106)));
      const focused = await measureOpen();
      assert.equal(focused.duration, '0s');
      assert.ok(focused.fullyHit, JSON.stringify(focused));
      await page.screenshot({ path: 'form-qa-results/nav-' + engineName + '-' + width + '-parent.png' });
      console.log(JSON.stringify({ engine: engineName, width, desktopParent: 'PASS', ...typography, hovered, focused }));

      // PC604:3018: the four-row Figma specimen is a real registered WP menu.
      const compactParent = nav.locator('.gn_menu-pc .gnl_item-02._hasChild').nth(1);
      const compactTrigger = compactParent.locator('.gnl_link-02').first();
      const compactPanel = compactParent.locator('.gnl_wrapper-02').first();
      const compactLinks = compactPanel.locator('.gnl_link-03');
      await page.evaluate(() => document.activeElement?.blur());
      await compactTrigger.hover();
      assert.equal(await compactLinks.count(), 4);
      assert.deepEqual(await compactLinks.allTextContents(), ['学校概要', '教育方針', '教育環境', '交通・アクセス']);
      assert.equal(await compactPanel.getAttribute('data-compact-flyout'), '');
      const compactGeometry = await compactPanel.evaluate(async el => {
        const rect = node => {
          const r = node.getBoundingClientRect();
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
        };
        const box = rect(el);
        const list = rect(el.querySelector('.gnl_list-02'));
        const anchor = rect(el.parentElement.querySelector('.gnl_link-02'));
        const header = rect(document.getElementById('global_header'));
        const expectedCenter = Math.max(header.left + 111, Math.min(header.right - 111, anchor.left + anchor.width / 2));
        const assets = [];
        for (const pseudo of ['::before', '::after']) {
          const css = getComputedStyle(el, pseudo);
          const source = css.borderImageSource.match(/^url\(["']?(.*?)["']?\)$/)?.[1];
          if (!source) throw new Error('Missing official compact flyout asset');
          const image = new Image();
          image.src = source;
          await image.decode();
          assets.push({ source, width: image.naturalWidth, height: image.naturalHeight, slice: css.borderImageSlice });
        }
        return { box, list, anchor, header, expectedCenter, assets,
          rows: [...el.querySelectorAll('.gnl_link-03')].map(link => {
            const s = getComputedStyle(link);
            return { rect: rect(link), font: s.fontSize, weight: s.fontWeight,
              padding: [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft],
              nowrap: s.whiteSpace === 'nowrap', clipped: link.scrollWidth > link.clientWidth + 1 };
          })
        };
      });
      const closeTo = (actual, expected, tolerance = 1) => Math.abs(actual - expected) <= tolerance;
      const cg = compactGeometry;
      assert.ok(closeTo(cg.box.width, 216) && closeTo(cg.box.height, 206, 3), JSON.stringify(cg));
      assert.ok(closeTo(cg.list.width, 200) && closeTo(cg.list.left - cg.box.left, 8) &&
        closeTo(cg.list.top - cg.box.top, 26) && closeTo(cg.box.bottom - cg.list.bottom, 8), JSON.stringify(cg));
      assert.ok(closeTo(cg.box.top, cg.header.bottom) &&
        closeTo(cg.box.left + cg.box.width / 2, cg.expectedCenter) &&
        cg.box.left >= cg.header.left && cg.box.right <= cg.header.right, JSON.stringify(cg));
      assert.deepEqual(cg.assets.map(a => [a.width, a.height]), [[222, 212], [216, 206]]);
      assert.ok(cg.assets[0].source.endsWith('/img_flyout-shadow.svg') && cg.assets[1].source.endsWith('/img_flyout-union.svg'));
      assert.ok(cg.rows.every(row => row.font === '13px' && row.weight === '500' &&
        row.padding.every(p => p === '12px') && !row.nowrap && !row.clipped && closeTo(row.rect.width, 200)), JSON.stringify(cg));
      const compactLinkStyles = () => compactLinks.evaluateAll(links => links.map(link => {
        const css = getComputedStyle(link);
        return {
          color: css.color, background: css.backgroundColor, decoration: css.textDecorationLine,
          current: link.closest('.gnl_item-03').classList.contains('current-menu-item'),
          href: link.href
        };
      }));
      const normalStyles = await compactLinkStyles();
      assert.equal(new Set(normalStyles.map(row => row.href)).size, 4);
      assert.ok(normalStyles.every(row => !row.current && row.color === 'rgb(51, 51, 51)' &&
        row.background === 'rgba(0, 0, 0, 0)' && row.decoration === 'none'), JSON.stringify(normalStyles));
      const firstCompactLink = compactLinks.first();
      await firstCompactLink.hover();
      assert.equal(await firstCompactLink.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(242, 242, 242)');
      assert.equal(await firstCompactLink.evaluate(el => getComputedStyle(el).color), 'rgb(40, 172, 95)');
      const hoverStyles = await compactLinkStyles();
      assert.ok(hoverStyles.every((row, index) => row.decoration === 'none' &&
        row.color === (index === 0 ? 'rgb(40, 172, 95)' : 'rgb(51, 51, 51)') &&
        row.background === (index === 0 ? 'rgb(242, 242, 242)' : 'rgba(0, 0, 0, 0)')), JSON.stringify(hoverStyles));
      assert.ok(await firstCompactLink.evaluate(el => el.contains(document.elementFromPoint(
        el.getBoundingClientRect().left + 20, el.getBoundingClientRect().top + 20))));
      await page.screenshot({ path: 'form-qa-results/nav-' + engineName + '-' + width + '-compact-flyout.png' });
      await page.mouse.move(1, 1);
      await compactTrigger.focus();
      assert.deepEqual(await compactLinkStyles(), normalStyles);
      await page.keyboard.press('Tab');
      assert.ok(await firstCompactLink.evaluate(el => el === document.activeElement && el.matches(':focus-visible')));
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      assert.ok(await firstCompactLink.evaluate(el => getComputedStyle(el).transitionDuration.split(',').every(d => d.trim() === '0.3s')));
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.evaluate(() => document.activeElement?.blur());
      await page.mouse.move(1, 1);
      console.log(JSON.stringify({ engine: engineName, width, compactFlyout: 'PASS', geometry: cg }));
    }
    // Figma PC344:900/SP442:2764: actual theme CSS on native heading/paragraph markup.
    for (const width of [375, 768, 1380]) {
      await page.setViewportSize({ width, height: 900 });
      const headingSpacing = await page.evaluate(() => {
        const fixture = document.createElement('div');
        fixture.className = 'block-editor_wrap';
        fixture.style.cssText = 'width:min(calc(100% - 40px),960px);margin-inline:auto';
        document.body.append(fixture);
        const data = [];
        for (const display of ['flow-root', 'flex']) {
          const group = document.createElement('div');
          group.style.cssText = 'display:' + display + ';flex-direction:column';
          group.innerHTML = '<h2 class="wp-block-heading">長い大見出し 長い大見出し Long editable heading</h2><p class="wp-block-paragraph">本文</p><h3 class="wp-block-heading">中見出し</h3><p>本文</p><h4 class="wp-block-heading">小見出し</h4><p class="wp-block-paragraph">本文</p>';
          fixture.append(group);
          for (const heading of group.querySelectorAll('h2,h3,h4')) {
            const p = heading.nextElementSibling;
            data.push({display, tag:heading.tagName, gap:p.getBoundingClientRect().top - heading.getBoundingClientRect().bottom, font:getComputedStyle(heading).fontSize, paragraphTop:getComputedStyle(p).marginTop});
          }
        }
        fixture.id = 'heading-spacing-qa';
        return data;
      });
      const expected = width < 768 ? {H2:32,H3:24,H4:20} : {H2:40,H3:30,H4:20};
      for (const item of headingSpacing) {
        assert.ok(Math.abs(item.gap - expected[item.tag]) <= 1, JSON.stringify(item));
        assert.equal(item.paragraphTop, '0px');
      }
      if (width !== 768) await page.locator('#heading-spacing-qa').screenshot({path:'form-qa-results/nav-' + engineName + '-' + width + '-heading-spacing.png'});
      await page.locator('#heading-spacing-qa').evaluate(el => el.remove());
      console.log(JSON.stringify({engine:engineName,width,headingSpacing:'PASS',data:headingSpacing}));
    }
    // Actual WordPress menu with a long label in a short desktop viewport.
    for (const width of [1080, 1380]) {
      await page.setViewportSize({ width, height: 240 });
      await page.mouse.move(1, 1);
      await desktopLink.focus();
      const inner = desktopWrapper.locator('.gnl_inner-02');
      // Extend only this disposable fixture's last label to exercise overflowing CMS content.
      const last = inner.locator('a').last();
      const label = last.locator('span').first();
      const original = await label.textContent();
      await label.evaluate(el => { el.textContent = (el.textContent + ' 長いメニュー項目 Long editable menu label ').repeat(12); });
      const size = await inner.evaluate(el => ({
        scrollHeight: el.scrollHeight, clientHeight: el.clientHeight,
        top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom,
        overflow: getComputedStyle(el).overflowY
      }));
      assert.equal(size.overflow, 'auto');
      assert.ok(size.scrollHeight > size.clientHeight && size.bottom <= 241, JSON.stringify(size));
      await last.focus();
      await inner.evaluate(el => { el.scrollTop = el.scrollHeight; });
      const reachable = await last.evaluate(el => {
        const panel = el.closest('.gnl_inner-02');
        const box = panel.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(el.querySelector('span'));
        const rects = [...range.getClientRects()];
        const final = rects.at(-1);
        return {
          scrollTop: panel.scrollTop,
          focused: document.activeElement === el,
          finalHit: !!final && final.bottom <= box.bottom + 1 &&
            el.contains(document.elementFromPoint(final.left + final.width / 2, final.top + final.height / 2))
        };
      });
      assert.ok(reachable.scrollTop > 0 && reachable.focused && reachable.finalHit, JSON.stringify(reachable));
      await page.screenshot({ path: 'form-qa-results/nav-' + engineName + '-' + width + '-short-flyout.png' });
      await label.evaluate((el, text) => { el.textContent = text; }, original);
      await inner.evaluate(el => { el.scrollTop = 0; });
      console.log(JSON.stringify({ engine: engineName, width, shortDesktopFlyout: 'PASS', size, reachable }));
    }
    await page.setViewportSize({ width: 1079, height: 900 });
    await waitState(false);
    assert.equal(await hamburger.isVisible(), true);
    assert.equal(await arrow.evaluate(el => getComputedStyle(el).display), 'none');
    // Check the responsive WP page first; explicitly reproduce the remaining legacy
    // body min-width policy on this disposable fixture for the horizontal-scroll cases.
    for (const [width, legacyWidth] of [[375, false], [900, false], [1079, false], [900, true], [1079, true]]) {
      await page.setViewportSize({ width, height: 900 });
      await waitState(false);
      await page.evaluate(legacy => {
        if (legacy) document.body.style.minWidth = '1280px';
        else document.body.style.removeProperty('min-width');
      }, legacyWidth);
      const geometry = () => page.evaluate(() => {
        const header = document.getElementById('global_header').getBoundingClientRect();
        const body = document.body.getBoundingClientRect();
        return {
          x: window.scrollX, y: window.scrollY,
          bodyLeft: body.left, bodyTop: body.top, bodyWidth: body.width,
          headerLeft: header.left, headerRight: header.right,
          viewport: window.innerWidth, client: document.documentElement.clientWidth,
          gutter: getComputedStyle(document.documentElement).scrollbarGutter
        };
      });
      await page.evaluate(() => window.scrollTo(120, 400));
      await page.waitForFunction(() => window.scrollY > 100);
      const before = await geometry();
      if (legacyWidth) assert.ok(before.x > 0, JSON.stringify(before));
      await hamburger.evaluate(el => el.focus({ preventScroll: true }));
      await page.keyboard.press('Enter');
      await waitState(true);
      const opened = await geometry();
      assert.ok(Math.abs(opened.bodyLeft - before.bodyLeft) <= 2, JSON.stringify({before, opened}));
      assert.ok(Math.abs(opened.bodyTop - before.bodyTop) <= 2, JSON.stringify({before, opened}));
      assert.ok(Math.abs(opened.headerRight - before.headerRight) <= 2, JSON.stringify({before, opened}));
      await page.keyboard.press('Escape');
      await waitState(false);
      await page.waitForFunction(({x,y}) => Math.abs(window.scrollX - x) <= 2 && Math.abs(window.scrollY - y) <= 2, before);
      const after = await geometry();
      assert.ok(Math.abs(after.bodyLeft - before.bodyLeft) <= 2 && Math.abs(after.bodyWidth - before.bodyWidth) <= 2);
      console.log(JSON.stringify({engine: engineName, width, legacyWidth, scrollLockGeometry: 'PASS', before, opened, after}));
    }
    await page.evaluate(() => { document.body.style.removeProperty('min-width'); window.scrollTo(0, 400); });
    // Figma PC221:335/SP506:1632 and SP510:2300/480:3954.
    // The assigned sitemap is retained, but is not rendered visually below 1080.
    const footerMenu = page.locator('#global_footer .gf_links-wrap');
    const fixedCta = page.locator('.jwsnj_spCta:not(.is-space)');
    const ctaSpace = page.locator('.jwsnj_spCta.is-space');
    const footerTop = page.locator('#js_gf_pageTop a');
    assert.equal(await footerMenu.count(), 1);
    assert.equal(await fixedCta.count(), 1);
    assert.equal(await ctaSpace.count(), 1);
    assert.equal(await ctaSpace.getAttribute('aria-hidden'), 'true');
    assert.equal(await page.locator('.jwsnj_spCta a[href],.jwsnj_spCta [tabindex]').count(), 0);
    assert.deepEqual(await fixedCta.locator('.jwsnj_spCta-label').allTextContents(), ['入学案内','保護者専用','採用情報']);
    for (const width of [320,375,767,768,1079,1080,1380]) {
      const desktop = width >= 1080;
      await page.setViewportSize({ width, height: 900 });
      await waitState(false, desktop);
      assert.equal(await footerMenu.isVisible(), desktop);
      assert.equal(await fixedCta.isVisible(), !desktop);
      assert.equal(await ctaSpace.evaluate(el => getComputedStyle(el).display), desktop ? 'none' : 'grid');
      if (!desktop) {
        assert.equal(await footerButton.isVisible(), false);
        await footerTop.focus();
        const hiddenFocus = await footerMenu.evaluate(el => {
          const items = [...el.querySelectorAll('a[href],button')];
          const focused = items.filter(item => { item.focus(); return item === document.activeElement; });
          return {count:items.length, focused:focused.length, activeInside:el.contains(document.activeElement)};
        });
        assert.ok(hiddenFocus.count > 0 && hiddenFocus.focused === 0 && !hiddenFocus.activeInside, JSON.stringify(hiddenFocus));
        const ctaGeometry = await fixedCta.evaluate(el => {
          const rect = n => { const r=n.getBoundingClientRect(); return {left:r.left,right:r.right,bottom:r.bottom,width:r.width,height:r.height}; };
          const space = document.querySelector('.jwsnj_spCta.is-space');
          return {bar:rect(el),space:rect(space),viewportHeight:innerHeight,
            cells:[...el.children].map(a=>({box:rect(a),fits:a.scrollWidth<=a.clientWidth+1}))};
        });
        const {bar,space,cells,viewportHeight} = ctaGeometry;
        assert.ok(Math.abs(bar.bottom-viewportHeight)<=1 && Math.abs(bar.left-space.left)<=1 &&
          Math.abs(bar.right-space.right)<=1 && Math.abs(bar.height-space.height)<=1 && bar.height>=59 &&
          cells.length===3 && cells.every(a=>a.fits&&Math.abs(a.box.width-bar.width/3)<=1), JSON.stringify(ctaGeometry));
        await hamburger.focus();
        await page.keyboard.press('Enter');
        await waitState(true);
        assert.equal(await fixedCta.isVisible(), false);
        assert.equal(await ctaSpace.evaluate(el => getComputedStyle(el).display), 'grid');
        assert.equal(await nav.locator('.gn_cta').isVisible(), true);
        if (width===375 || width===1079) {
          await button.click();
          assert.equal(await button.getAttribute('aria-expanded'), 'true');
        }
        await page.keyboard.press('Escape');
        await waitState(false);
        assert.equal(await fixedCta.isVisible(), true);
        assert.equal(await button.getAttribute('aria-expanded'), 'false');
        assert.equal(await wrapper.evaluate(el=>el.inert), true);
        assert.equal(await hamburger.evaluate(el=>document.activeElement===el), true);
        if(width===375) await fixedCta.screenshot({path:'form-qa-results/sp-fixed-cta-wp-'+engineName+'-375.png'});
        console.log(JSON.stringify({engine:engineName,width,footerSpHiddenAndCta:'PASS',hiddenFocus,ctaGeometry}));
      } else {
        await page.waitForFunction(() => !document.querySelector('.gfl_wrapper-02').inert);
        const geometry = await footer.evaluate(el => {
          const wrapper = el.querySelector('.gfl_wrapper-02');
          const panel = wrapper.getBoundingClientRect();
          const links = [...wrapper.querySelectorAll('a')];
          const buttons = [...el.querySelectorAll('button')];
          return {
            height:panel.height,duration:getComputedStyle(wrapper).transitionDuration,links:links.length,
            allInside:links.every(link=>{const box=link.getBoundingClientRect();return box.height>0&&box.top>=panel.top-1&&box.bottom<=panel.bottom+1;}),
            buttonsHidden:buttons.every(button=>getComputedStyle(button).display==='none')
          };
        });
        assert.ok(geometry.height>0&&geometry.links>0&&geometry.allInside&&geometry.buttonsHidden,JSON.stringify(geometry));
        assert.equal(geometry.duration,'0s');
        console.log(JSON.stringify({engine:engineName,width,footerDesktop:'PASS',...geometry}));
      }
    }
    // Crossing the boundary while the actual mobile menu is open must close
    // the overlay and leave neither fixed nor reserved CTA on desktop.
    await page.setViewportSize({width:1079,height:900});
    await waitState(false);
    await hamburger.click();
    await waitState(true);
    await page.setViewportSize({width:1080,height:900});
    await waitState(false,true);
    assert.equal(await fixedCta.isVisible(),false);
    assert.equal(await ctaSpace.evaluate(el=>getComputedStyle(el).display),'none');
    assert.equal(await footerMenu.isVisible(),true);
    await page.setViewportSize({width:767,height:900});
    await waitState(false);
    assert.equal(await fixedCta.isVisible(),true);
    assert.equal(await footerMenu.isVisible(),false);
    console.log(JSON.stringify({engine:engineName,footerCtaResize:'PASS',widths:[1079,1080,767]}));
    await page.screenshot({ path: 'form-qa-results/nav-' + engineName + '-767.png', fullPage: true });
    // Mobile long text: check real text box, not only absence of a page scrollbar.
    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: 900 });
      await waitState(false);
      await hamburger.click();
      await waitState(true);
      if (await button.getAttribute('aria-expanded') !== 'true') await button.click();
      const geometry = await parent.evaluate(el => {
        const link = el.querySelector('.gnl_link-02');
        const toggle = el.querySelector('.gnl_button-02');
        const child = el.querySelector('.gnl_wrapper-02 li:last-child a');
        const label = child.querySelector('span');
        const range = document.createRange();
        range.selectNodeContents(label);
        const rects = Array.from(range.getClientRects());
        const row = child.getBoundingClientRect();
        return {
          parentRight: link.getBoundingClientRect().right,
          buttonLeft: toggle.getBoundingClientRect().left,
          childLines: rects.length,
          textFits: rects.every(rect => rect.left >= row.left - 1 && rect.right <= row.right + 1),
          navFits: document.getElementById('global_navigation').scrollWidth <= window.innerWidth + 1
        };
      });
      assert.ok(geometry.parentRight <= geometry.buttonLeft + 1, 'parent/toggle overlap');
      assert.ok(geometry.childLines >= 2 && geometry.textFits && geometry.navFits, JSON.stringify(geometry));
      await page.screenshot({ path: 'form-qa-results/nav-' + engineName + '-' + width + '-long.png' });
      await hamburger.click();
      await waitState(false);
      console.log(JSON.stringify({ engine: engineName, width, longMenu: 'PASS', ...geometry }));
    }
    // Figma category overlay, actual WordPress category route and real CSS/JS.
    await page.goto(new URL('/?cat=1', url).href, { waitUntil: 'load' });
    const filter = page.locator('.jwsnj_newsArchive_filterMenu');
    const summary = filter.locator('summary');
    const options = filter.locator('ul');
    await page.waitForFunction(() => document.querySelector('.jwsnj_newsArchive_filterMenu')?.dataset.motion === 'true');
    assert.equal(await page.locator('#global_navigation form[role="search"]').count(), 0);
    for (const width of [375, 768, 1380]) {
      await page.setViewportSize({width, height: 900});
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await summary.scrollIntoViewIfNeeded();
      const labelGeometry = await page.locator('.jwsnj_newsArchive_filterLabel').evaluate(el => {
        const text = el.querySelector('.jwsnj_newsArchive_filterText');
        const range = document.createRange();
        range.selectNodeContents(text);
        const rects = [...range.getClientRects()].filter(r => r.width > 0);
        const lines = rects.filter((r, i) => !rects.slice(0, i).some(previous => Math.abs(previous.top - r.top) < 1));
        const box = el.getBoundingClientRect();
        const menu = el.nextElementSibling.getBoundingClientRect();
        return { lines: lines.length, gap: menu.left - box.right, fits: rects.every(r => r.left >= box.left - 1 && r.right <= box.right + 1) };
      });
      assert.equal(labelGeometry.lines, 1, JSON.stringify(labelGeometry));
      assert.ok(labelGeometry.fits, JSON.stringify(labelGeometry));
      if (width >= 768) assert.ok(Math.abs(labelGeometry.gap - 20) <= 1, JSON.stringify(labelGeometry));
      const measure = () => filter.evaluate(el => ({
        top: el.closest('.jwsnj_newsArchive_filter').nextElementSibling.getBoundingClientRect().top + window.scrollY,
        height: document.documentElement.scrollHeight,
        width: el.getBoundingClientRect().width,
        position: getComputedStyle(el.querySelector('ul')).position
      }));
      const before = await measure();
      await summary.focus();
      await page.keyboard.press('Enter');
      assert.equal(await summary.getAttribute('aria-expanded'), 'true');
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.jwsnj_newsArchive_filterMenu ul')).opacity === '1');
      const opened = await measure();
      assert.deepEqual(opened, before);
      assert.equal(opened.position, 'absolute');
      assert.equal(await options.evaluate(el => getComputedStyle(el).transitionDuration), '0.3s, 0.3s');
      await options.locator('a').first().focus();
      await page.keyboard.press('Escape');
      assert.equal(await summary.getAttribute('aria-expanded'), 'false');
      assert.equal(await options.evaluate(el => el.inert), true);
      assert.equal(await summary.evaluate(el => el === document.activeElement), true);
      await page.waitForFunction(() => !document.querySelector('.jwsnj_newsArchive_filterMenu').open);
      assert.deepEqual(await measure(), before);
      await summary.click();
      await summary.click();
      await summary.click();
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.jwsnj_newsArchive_filterMenu ul')).opacity === '1');
      assert.equal(await summary.getAttribute('aria-expanded'), 'true');
      await page.screenshot({path:'form-qa-results/news-' + engineName + '-' + width + '-category.png'});
      await page.locator('.jwsnj_newsArchive_filterLabel').click();
      await page.waitForFunction(() => !document.querySelector('.jwsnj_newsArchive_filterMenu').open);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await summary.click();
      await summary.click();
      assert.equal(await filter.evaluate(el => el.open), false);
      console.log(JSON.stringify({engine:engineName,width,newsCategoryOverlay:'PASS',before,opened}));
    }
    assert.deepEqual(errors, [], 'uncaught JS errors');
    console.log(JSON.stringify({ engine: engineName, navigationRuntime: 'PASS', keyboard: true, scrollRestore: true, resize: [1080, 1079, 768, 767], footer: true }));
    // Touch-enabled context, real Playwright taps, actual WP menu links.
    const touch = await browser.newPage({ viewport: { width: 1380, height: 900 }, hasTouch: true, reducedMotion: 'reduce' });
    await touch.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:') ? route.continue() : route.abort());
    await touch.goto(url, { waitUntil: 'load' });
    // Report an unavailable browser capability separately from a site failure.
    // Never override navigator.maxTouchPoints or mark unsupported touch as PASS.
    await touch.waitForFunction(() => window.jQuery?.isReady);
    const capabilities = await touch.evaluate(() => ({
      maxTouchPoints: navigator.maxTouchPoints,
      touchEvent: 'ontouchstart' in window,
      coarse: matchMedia('(any-pointer: coarse)').matches
    }));
    console.log(JSON.stringify({ engine: engineName, touchCapabilities: capabilities }));
    if (capabilities.maxTouchPoints === 0 && ['firefox', 'webkit'].includes(engineName)) {
      console.log(JSON.stringify({ engine: engineName, touchMenu: 'DEFERRED_ENV', reason: 'requested hasTouch but navigator.maxTouchPoints is zero' }));
      await touch.close();
      continue;
    }
    assert.ok(capabilities.maxTouchPoints > 0, 'touch capability required in this engine');
    await touch.waitForFunction(() => document.documentElement.classList.contains('_device-touch'));
    const parents = touch.locator('#global_navigation .gnl_item-02._hasChild');
    const first = parents.nth(0);
    const second = parents.nth(1);
    const firstLink = first.locator('.gnl_link-02');
    const secondLink = second.locator('.gnl_link-02');
    const touchOverlay = touch.locator('#overlay');
    let navigations = 0;
    touch.on('framenavigated', frame => { if (frame === touch.mainFrame()) navigations++; });
    await firstLink.tap();
    await touch.waitForFunction(() => document.querySelector('.gnl_item-02._hasChild').classList.contains('_touchOpen'));
    assert.equal(navigations, 0);
    assert.equal(await touchOverlay.evaluate(el => getComputedStyle(el).visibility), 'visible');
    await secondLink.tap();
    assert.equal(await first.evaluate(el => el.classList.contains('_touchOpen')), false);
    assert.equal(await second.evaluate(el => el.classList.contains('_touchOpen')), true);
    await touch.touchscreen.tap(10, 500);
    await touch.waitForFunction(() => !document.querySelector('._touchOpen') && !document.body.classList.contains('_open-bg'));
    await firstLink.tap();
    await touch.waitForFunction(() => document.body.classList.contains('_open-bg'));
    await touch.setViewportSize({ width: 375, height: 900 });
    await touch.waitForFunction(() => !document.querySelector('._touchOpen') && !document.body.classList.contains('_open-bg') && document.getElementById('global_navigation').inert);
    await touch.locator('#gh_menu').tap();
    await touch.waitForFunction(() => document.body.classList.contains('_open-menu'));
    await touch.locator('#gh_menu').tap();
    await touch.waitForFunction(() => !document.body.classList.contains('_open-menu'));
    await touch.setViewportSize({ width: 1380, height: 900 });
    await touch.waitForFunction(() => !document.getElementById('global_navigation').inert);
    await firstLink.tap();
    await touch.waitForFunction(() => document.body.classList.contains('_open-bg'));
    await Promise.all([touch.waitForNavigation({ waitUntil: 'load' }), firstLink.tap()]);
    assert.equal(navigations, 1);
    console.log(JSON.stringify({ engine: engineName, touchMenu: 'PASS', firstTap: 'open', secondTap: 'navigate', outside: 'close', resize: 'close' }));
    await touch.close();
  } finally {
    await browser.close();
  }
}
