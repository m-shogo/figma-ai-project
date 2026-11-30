import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(process.env.CSS_QA_MODULE_ROOT + '/package.json');
const { chromium, firefox, webkit } = require('playwright');
const url = new URL(process.argv[2]);
assert.equal(url.hostname, '127.0.0.1');
mkdirSync('form-qa-results', { recursive: true });
const near = (a, b, tolerance = 1) => Math.abs(a - b) <= tolerance;

for (const [engineName, engine] of Object.entries({ chromium, firefox, webkit })) {
  const browser = await engine.launch();
  try {
    for (const width of [320, 375, 768, 1380]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      const runtimeErrors = [];
      page.on('pageerror', error => runtimeErrors.push({ type: 'pageerror', message: error.message }));
      page.on('console', message => {
        if (message.type() === 'error') runtimeErrors.push({ type: 'console', message: message.text() });
      });
      page.on('requestfailed', request => {
        if (new URL(request.url()).origin === url.origin) runtimeErrors.push({ type: 'requestfailed', url: request.url(), error: request.failure()?.errorText });
      });
      try {
        await page.route('**/*', route => new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort());
        assert.equal((await page.goto(url.href, { waitUntil: 'load' })).status(), 200);
        // No development module may run before the native WP import map.
        const moduleOrder = await page.evaluate(() => {
          const scripts = [...document.querySelectorAll('script[type="module"],script[type="importmap"]')];
          return { map: scripts.findIndex(el => el.id === 'wp-importmap'),
            firstModule: scripts.findIndex(el => el.type === 'module'),
            vite: scripts.findIndex(el => el.src.includes('/@vite/client')) };
        });
        assert.ok(moduleOrder.map >= 0 && moduleOrder.firstModule > moduleOrder.map &&
          moduleOrder.vite > moduleOrder.map, JSON.stringify(moduleOrder));
        const root = page.locator('.block-editor_wrap');
        const galleries = root.locator('.wp-block-gallery.has-nested-images');
        assert.equal(await galleries.count(), 2);
        const results = [];
        for (let index = 0; index < 2; index++) {
          const gallery = galleries.nth(index);
          const images = gallery.locator('figure.wp-block-image img');
          assert.equal(await images.count(), index === 0 ? 2 : 3);
          for (const image of await images.all()) {
            await image.scrollIntoViewIfNeeded();
            await image.evaluate(img => img.decode());
          }
          const m = await gallery.evaluate(el => {
            const b = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            const cards = [...el.querySelectorAll('figure.wp-block-image')].map(card => {
              const box = card.getBoundingClientRect();
              const img = card.querySelector('img');
              const pic = img.getBoundingClientRect();
              const caption = card.querySelector('figcaption');
              const cap = caption.getBoundingClientRect();
              const cs = getComputedStyle(caption);
              return {
                x: box.left - b.left, y: box.top - b.top, width: box.width, bottom: box.bottom - b.top,
                imageWidth: pic.width, ratio: pic.width / pic.height, natural: img.naturalWidth,
                fit: getComputedStyle(img).objectFit, radius: getComputedStyle(img).borderRadius,
                gap: cap.top - pic.bottom, font: cs.fontSize, lineHeight: cs.lineHeight,
                fits: cap.left >= box.left - 1 && cap.right <= box.right + 1 && caption.scrollWidth <= caption.clientWidth + 1
              };
            });
            return { width: b.width, columns: style.gridTemplateColumns.split(' ').length, gap: parseFloat(style.columnGap), rowGap: parseFloat(style.rowGap), cards };
          });
          const columns = index === 0 ? (width >= 768 ? 2 : 1) : (width >= 768 ? 3 : 2);
          assert.equal(m.columns, columns, JSON.stringify(m));
          assert.equal(m.gap, index === 1 && width < 768 ? 15 : 40);
          assert.equal(m.rowGap, 40);
          for (const card of m.cards) {
            assert.ok(card.natural > 0 && near(card.ratio, 1.5, 0.02) && near(card.imageWidth, card.width) &&
              card.fit === 'cover' && card.radius === '5px' && near(card.gap, 20) && card.fits, JSON.stringify(m));
            assert.equal(card.font, width >= 768 ? '14px' : '12px');
            assert.ok(near(parseFloat(card.lineHeight), width >= 768 ? 21 : 19.2, 0.3));
          }
          assert.ok(near(m.cards[0].width, (m.width - (columns - 1) * m.gap) / columns), JSON.stringify(m));
          if (m.cards.length > columns) {
            assert.ok(near(m.cards[columns].x, 0) && near(m.cards[columns].y - Math.max(...m.cards.slice(0, columns).map(card => card.bottom)), 40), JSON.stringify(m));
          }
          if (width === 375 || width === 1380) await gallery.screenshot({ path: 'form-qa-results/gallery-' + engineName + '-' + width + '-' + index + '.png' });
          results.push(m);
        }
        const button = galleries.first().locator('button.lightbox-trigger').first();
        assert.equal(await galleries.first().locator('button.lightbox-trigger').count(), 2);
        assert.equal(await galleries.nth(1).locator('button.lightbox-trigger').count(), 0);
        await button.scrollIntoViewIfNeeded();
        const buttonGeometry = await button.evaluate(el => {
          const b = el.getBoundingClientRect();
          const img = el.closest('figure').querySelector('img').getBoundingClientRect();
          return { width: b.width, height: b.height, right: img.right - b.right, bottom: img.bottom - b.bottom };
        });
        assert.ok(near(buttonGeometry.width, 44) && near(buttonGeometry.height, 44) &&
          near(buttonGeometry.right, width >= 768 ? 20 : 16) && near(buttonGeometry.bottom, width >= 768 ? 20 : 16), JSON.stringify(buttonGeometry));
        assert.ok(await button.evaluate(el => {
          const box = el.getBoundingClientRect();
          const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
          return el.contains(hit) && getComputedStyle(el).opacity === '1';
        }), 'visible zoom control is the real hit target');
        if (width === 375 || width === 1380) await galleries.first().screenshot({ path: 'form-qa-results/gallery-' + engineName + '-' + width + '-zoom-control.png' });
        // The core Interactivity API adds the accessible label when it hydrates.
        // A rendered button is not proof that the module has attached handlers.
        await page.waitForFunction(el => !!el.getAttribute('aria-label')?.trim(), await button.elementHandle(), { timeout: 10000 });
        // Figma PC344:1079 / SP442:2973 explicitly shows both zoom states.
        // Keep the native button, check its actual colors and keyboard modality.
        const zoomState = () => button.evaluate(el => {
          const s = getComputedStyle(el);
          const icon = getComputedStyle(el, '::before');
          return { background:s.backgroundColor, color:s.color, border:s.borderTopColor,
            opacity:s.opacity, radius:s.borderTopLeftRadius, duration:s.transitionDuration,
            properties:s.transitionProperty, outline:s.outlineStyle,
            outlineWidth:s.outlineWidth, outlineColor:s.outlineColor,
            focused:document.activeElement===el, focusVisible:el.matches(':focus-visible'),
            hovered:el.matches(':hover'), glyph:icon.content, glyphSize:icon.fontSize,
            glyphWeight:icon.fontWeight, glyphFamily:icon.fontFamily };
        });
        const green = 'rgb(40, 172, 95)', white = 'rgb(255, 255, 255)';
        await page.mouse.move(0, 0);
        const normal = await zoomState();
        assert.ok(normal.background===green && normal.color===white && normal.border===green &&
          normal.opacity==='1' && normal.radius==='50%' &&
          normal.glyph!=='none' && normal.glyphSize==='20px' && normal.glyphWeight==='400' &&
          /Font Awesome/.test(normal.glyphFamily),JSON.stringify({engineName,width,normal}));
        assert.ok(normal.duration.split(',').every(v=>parseFloat(v)===0),JSON.stringify(normal));
        await page.emulateMedia({reducedMotion:'no-preference'});
        const motion = await zoomState();
        assert.ok(motion.duration.split(',').every(v=>Math.abs(parseFloat(v)-0.3)<0.001) &&
          motion.properties.includes('background-color') && motion.properties.includes('color'),JSON.stringify(motion));
        await button.hover();
        const handle = await button.elementHandle();
        const waitPalette = (bg,fg) => page.waitForFunction(({el,bg,fg})=>{
          const s=getComputedStyle(el);
          return s.backgroundColor===bg && s.color===fg;
        },{el:handle,bg,fg},{timeout:5000});
        await waitPalette(white,green);
        const hover = await zoomState();
        assert.ok(hover.hovered && hover.border===green && hover.opacity==='1',JSON.stringify(hover));
        if (width===375 || width===1380) await button.screenshot({path:'form-qa-results/gallery-zoom-hover-'+engineName+'-'+width+'.png'});
        await page.mouse.move(0,0);
        await waitPalette(green,white);
        await button.focus();
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Tab');
        await waitPalette(white,green);
        const focus = await zoomState();
        assert.ok(focus.focused && focus.focusVisible && focus.outline==='solid' &&
          focus.outlineWidth==='2px' && focus.outlineColor==='rgb(236, 107, 97)',JSON.stringify({engineName,width,focus}));
        if (width===375 || width===1380) await button.locator('xpath=..').screenshot({path:'form-qa-results/gallery-zoom-focus-'+engineName+'-'+width+'.png',
          style:'#global_header { visibility: hidden !important; }'});
        await page.emulateMedia({reducedMotion:'reduce'});
        const reduced = await zoomState();
        assert.ok(reduced.duration.split(',').every(v=>parseFloat(v)===0),JSON.stringify(reduced));
        await handle.dispose();
        console.log(JSON.stringify({galleryZoomState:'PASS',engine:engineName,width,normal,motion,hover,focus,reducedDuration:reduced.duration}));
        assert.equal(await button.evaluate(el => el === document.activeElement), true);
        await page.keyboard.press('Enter');
        const overlay = page.locator('.wp-lightbox-overlay.active');
        await overlay.waitFor({ state: 'visible' });
        // Core's setOverlayFocus and hideLightbox callbacks are asynchronous.
        // Require actual dialog focus, never move focus ourselves to make Escape pass.
        await page.waitForFunction(() => document.querySelector('.wp-lightbox-overlay.active')?.contains(document.activeElement), null, { timeout: 5000 });
        await page.keyboard.press('Escape');
        await overlay.waitFor({ state: 'hidden' });
        await page.waitForFunction(el => el === document.activeElement, await button.elementHandle(), { timeout: 5000 });

        const media = root.locator('.wp-block-media-text');
        const mediaImage = media.locator('.wp-block-media-text__media img');
        await mediaImage.scrollIntoViewIfNeeded();
        await mediaImage.evaluate(img => img.decode());
        const geometry = await media.evaluate(el => {
          const b = el.getBoundingClientRect();
          const img = el.querySelector('.wp-block-media-text__media').getBoundingClientRect();
          const copy = el.querySelector('.wp-block-media-text__content').getBoundingClientRect();
          return { width: b.width, img: img.width, copy: copy.width, horizontalGap: copy.left - img.right, verticalGap: copy.top - img.bottom };
        });
        if (width >= 768) {
          assert.ok(near(geometry.horizontalGap, 40) && near(geometry.img / geometry.copy, 410 / 510, 0.02), JSON.stringify(geometry));
        } else {
          assert.ok(near(geometry.img, geometry.width) && near(geometry.copy, geometry.width) && near(geometry.verticalGap, 40), JSON.stringify(geometry));
        }
        if (width === 375 || width === 1380) await media.screenshot({ path: 'form-qa-results/media-text-' + engineName + '-' + width + '.png' });

        // Actual shared PHP view from the disposable media page; no ACF stubs
        // or synthetic HTML injected by the browser.
        const navigation = root.locator('#qa-large-navigation');
        const cards = navigation.locator('.module_navigationCard');
        assert.equal(await cards.count(), 4);
        for (const image of await cards.locator('img').all()) {
          await image.scrollIntoViewIfNeeded();
          await image.evaluate(img => img.decode());
        }
        const nav = await navigation.evaluate(list => {
          const box = list.getBoundingClientRect();
          const style = getComputedStyle(list);
          return {
            columns: style.gridTemplateColumns.split(' ').length,
            gap: parseFloat(style.columnGap), rowGap: parseFloat(style.rowGap),
            cards: [...list.querySelectorAll('.module_navigationCard')].map(a => {
              const r = a.getBoundingClientRect();
              const photo = a.querySelector('.module_navigationCard_photo');
              const image = a.querySelector('img');
              const copy = a.querySelector('.module_navigationCard_content');
              const title = a.querySelector('.module_navigationCard_title');
              const text = a.querySelector('.module_navigationCard_text');
              const arrow = a.querySelector('.module_navigationCard_arrow');
              const p = photo?.getBoundingClientRect();
              const ar = arrow?.getBoundingClientRect();
              return {
                href: a.getAttribute('href'), target: a.getAttribute('target'), rel: a.getAttribute('rel'),
                fits: r.left >= box.left - 1 && r.right <= box.right + 1 &&
                  title.scrollWidth <= title.clientWidth + 1 && (!text || text.scrollWidth <= text.clientWidth + 1),
                titleFont: getComputedStyle(title).fontSize,
                titleBorder: getComputedStyle(title).borderBottomWidth,
                ratio: p ? p.width / p.height : null,
                cropRadius: image ? getComputedStyle(image.parentElement).borderRadius : null,
                imageNatural: image?.naturalWidth || 0,
                imageFit: image ? getComputedStyle(image).objectFit : null,
                gap: p ? copy.getBoundingClientRect().top - p.bottom : null,
                copyGap: text ? text.getBoundingClientRect().top - title.getBoundingClientRect().bottom : null,
                arrow: ar ? [ar.width, ar.height, p.right - ar.right, p.bottom - ar.bottom] : null,
                arrowHidden: arrow?.getAttribute('aria-hidden') || null
              };
            })
          };
        });
        assert.equal(nav.columns, width >= 768 ? 3 : 1);
        assert.equal(nav.gap, 40);
        assert.equal(nav.rowGap, 40);
        assert.deepEqual(nav.cards.map(card => card.href), ['#qa-navigation-end', null, '#qa-navigation-end', null]);
        assert.equal(nav.cards[2].target, '_blank');
        assert.ok(nav.cards[2].rel.includes('noopener') && nav.cards[2].rel.includes('noreferrer'));
        for (const card of nav.cards) {
          assert.ok(card.fits && card.titleFont === '18px' && card.titleBorder === '0px', JSON.stringify(nav));
          if (card.ratio !== null) {
            assert.ok(near(card.ratio, 1.5, 0.02) && near(card.gap, 24) && near(card.copyGap, 20), JSON.stringify(card));
            assert.ok(card.imageNatural > 0 && card.imageFit === 'cover' && card.cropRadius === '5px');
            assert.ok(card.arrow.every((v, i) => near(v, [32, 32, 0, 0][i])) && card.arrowHidden === 'true');
          }
        }
        assert.equal(nav.cards[3].ratio, null);
        await cards.first().focus();
        assert.ok(await cards.first().evaluate(el => el === document.activeElement && parseFloat(getComputedStyle(el).outlineWidth) >= 2));
        await page.keyboard.press('Tab');
        assert.ok(await cards.nth(2).evaluate(el => el === document.activeElement), 'skip first empty URL');
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(() => document.activeElement.id), 'qa-navigation-next');
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await cards.first().hover();
        await page.waitForFunction(el => getComputedStyle(el.querySelector('img')).transform !== 'none' &&
          Math.abs(parseFloat(getComputedStyle(el.querySelector('.module_navigationCard_content')).opacity) - 0.7) < 0.02,
          await cards.first().elementHandle());
        await page.emulateMedia({ reducedMotion: 'reduce' });
        assert.equal(await cards.first().locator('img').evaluate(el => getComputedStyle(el).transitionDuration), '0s');
        await page.mouse.move(0, 0);
        await navigation.scrollIntoViewIfNeeded();
        if (width === 375 || width === 1380) {
          const path = 'form-qa-results/large-navigation-wp-' + engineName + '-' + width;
          // Keep unmodified evidence of the real page. Also capture the
          // component without the unrelated sticky header obscuring pixels.
          // Playwright's screenshot style applies ONLY during the capture.
          // All interaction and geometry checks above use the intact page.
          await navigation.screenshot({ path: path + '.png' });
          await navigation.screenshot({
            path: path + '-component-only.png',
            style: '#global_header { visibility: hidden !important; }'
          });
        }
        console.log(JSON.stringify({ largeNavigationWordPress: 'PASS', engine: engineName, width, nav }));

        // Figma proportions, separate from the long-text/empty-data fixture.
        const reference = root.locator('#qa-large-navigation-reference');
        assert.equal(await reference.locator('.module_navigationCard').count(), 3);
        for (const image of await reference.locator('img').all()) {
          await image.scrollIntoViewIfNeeded();
          await image.evaluate(img => img.decode());
        }
        const design = await reference.evaluate(list => {
          const box = list.getBoundingClientRect();
          return {
            width: box.width, columns: getComputedStyle(list).gridTemplateColumns.split(' ').length,
            cards: [...list.querySelectorAll('.module_navigationCard')].map(card => {
              const r = card.getBoundingClientRect();
              const photo = card.querySelector('.module_navigationCard_photo');
              const p = photo.getBoundingClientRect();
              const notch = getComputedStyle(photo, '::after');
              const title = card.querySelector('.module_navigationCard_title');
              const copy = card.querySelector('.module_navigationCard_text');
              const arrow = card.querySelector('.module_navigationCard_arrow');
              const glyph = getComputedStyle(arrow, '::before');
              return {
                x: r.left - box.left, y: r.top - box.top, bottom: r.bottom - box.top,
                width: r.width, photoHeight: p.height,
                title: title.textContent.trim(), titleSize: getComputedStyle(title).fontSize,
                titleWeight: getComputedStyle(title).fontWeight,
                copySize: getComputedStyle(copy).fontSize, copyWeight: getComputedStyle(copy).fontWeight,
                copyLine: parseFloat(getComputedStyle(copy).lineHeight),
                notch: [notch.width, notch.height, notch.borderTopLeftRadius, notch.backgroundColor],
                arrow: [arrow.getBoundingClientRect().width, getComputedStyle(arrow).backgroundColor],
                glyph: [glyph.content, glyph.fontSize, glyph.fontWeight],
                fits: title.scrollWidth <= title.clientWidth + 1 && copy.scrollWidth <= copy.clientWidth + 1
              };
            })
          };
        });
        assert.equal(design.columns, width >= 768 ? 3 : 1);
        if (width === 1380) assert.ok(near(design.width, 960), JSON.stringify(design));
        const expectedWidth = (design.width - (design.columns - 1) * 40) / design.columns;
        assert.deepEqual(design.cards.map(card => card.title), ['幼児部', '初等部', '中等部']);
        for (const card of design.cards) {
          assert.ok(card.fits && near(card.width, expectedWidth) &&
            near(card.photoHeight, expectedWidth * 2 / 3), JSON.stringify(design));
          assert.deepEqual([card.titleSize, card.titleWeight, card.copySize, card.copyWeight], ['18px', '500', '16px', '400']);
          assert.ok(near(card.copyLine, 22.4, 0.2), JSON.stringify(card));
          assert.deepEqual(card.notch, ['48px', '48px', '20px', 'rgb(255, 255, 255)']);
          assert.deepEqual(card.arrow, [32, 'rgb(40, 172, 95)']);
          assert.ok(card.glyph[0].includes('\uf061'), JSON.stringify(card));
          assert.deepEqual(card.glyph.slice(1), ['10px', '400']);
        }
        if (design.columns === 3) {
          assert.ok(design.cards.every((card, i) => near(card.x, i * (expectedWidth + 40)) && near(card.y, 0)), JSON.stringify(design));
        } else {
          assert.ok(design.cards.every((card, i) => near(card.x, 0) &&
            (i === 0 || near(card.y - design.cards[i - 1].bottom, 40))), JSON.stringify(design));
        }
        if (width === 375 || width === 1380) {
          await reference.screenshot({
            path: 'form-qa-results/large-navigation-reference-' + engineName + '-' + width + '.png',
            style: '#global_header { visibility: hidden !important; }'
          });
        }
        console.log(JSON.stringify({ largeNavigationReference: 'PASS', engine: engineName, width, design }));

        // Verify the same annotation rhythm around actual registered media
        // blocks. Existing image/lightbox/navigation checks remain unchanged.
        const notes = root.locator(':scope > ul.wp-block-list.annotation-list');
        assert.equal(await notes.count(), 6);
        const boundaries = await notes.evaluateAll(elements => elements.map(el => {
          const box = el.getBoundingClientRect();
          const before = el.previousElementSibling;
          const after = el.nextElementSibling;
          return {
            label: el.firstElementChild.textContent.trim(),
            beforeClass: before.className, afterClass: after.className, afterTag: after.tagName,
            before: box.top - before.getBoundingClientRect().bottom,
            after: after.getBoundingClientRect().top - box.bottom,
            gap: getComputedStyle(el).rowGap,
            items: [...el.children].map(li => ({
              font: getComputedStyle(li).fontSize, inset: getComputedStyle(li).paddingLeft,
              wrap: getComputedStyle(li).overflowWrap, height: li.getBoundingClientRect().height,
              fits: li.scrollWidth <= li.clientWidth + 1
            }))
          };
        }));
        console.log(JSON.stringify({ annotationMediaBoundaries: 'MEASURED', engine: engineName, width, boundaries }));
        assert.match(boundaries[0].beforeClass, /wp-block-gallery/);
        assert.match(boundaries[0].afterClass, /wp-block-gallery/);
        assert.match(boundaries[1].beforeClass, /wp-block-media-text/);
        assert.equal(boundaries[1].afterTag, 'P');
        assert.match(boundaries[2].beforeClass, /is-style-jwsnj-bordered-box/);
        assert.match(boundaries[2].afterClass, /is-style-jwsnj-background-boxes/);
        assert.match(boundaries[3].beforeClass, /is-style-jwsnj-background-boxes/);
        assert.equal(boundaries[3].afterTag, 'P');
        assert.match(boundaries[4].afterClass, /qa-annotation-details/);
        assert.match(boundaries[5].beforeClass, /qa-annotation-details/);
        assert.equal(boundaries[5].afterTag, 'P');
        for (const boundary of boundaries) {
          assert.ok(near(boundary.before, 20) && near(boundary.after, 20), JSON.stringify(boundary));
          assert.equal(boundary.gap, '10px');
          assert.equal(boundary.items.length, 2);
          assert.ok(boundary.items.every(item => item.font === '14px' && item.inset === '31px' &&
            item.wrap === 'anywhere' && item.fits), JSON.stringify(boundary));
          if (width < 768) assert.ok(boundary.items[1].height > boundary.items[0].height, JSON.stringify(boundary));
        }
        if (width === 375 || width === 1380) {
          for (const [i, note] of (await notes.all()).entries()) {
            await note.screenshot({
              path: 'form-qa-results/annotation-media-' + engineName + '-' + width + '-' + i + '.png',
              style: '#global_header { visibility: hidden !important; }'
            });
          }
        }
        console.log(JSON.stringify({ annotationMediaBoundaries: 'PASS', engine: engineName, width, boundaries }));
        console.log(JSON.stringify({ annotationGroupBoundaries: 'PASS', engine: engineName, width, boundaries: boundaries.slice(2, 4) }));

        // Annotation clearance must survive actual native disclosure changes.
        const details = root.locator('details.qa-annotation-details');
        assert.equal(await details.count(), 1);
        const summary = details.locator(':scope > summary');
        const measureDetails = () => details.evaluate(el => {
          const box = el.getBoundingClientRect();
          const before = el.previousElementSibling.getBoundingClientRect();
          const after = el.nextElementSibling.getBoundingClientRect();
          const body = el.querySelector('.wp-block-details__content');
          return {
            open: el.open, height: box.height, before: box.top - before.bottom,
            after: after.top - box.bottom, flow: after.top - before.bottom,
            beforeGap: getComputedStyle(el.previousElementSibling).rowGap,
            afterGap: getComputedStyle(el.nextElementSibling).rowGap,
            focus: document.activeElement === el.querySelector('summary'),
            fits: el.scrollWidth <= el.clientWidth + 1,
            bodyFits: body && body.scrollWidth <= body.clientWidth + 1
          };
        });
        const settled = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const checkDetails = (value, open) => {
          assert.equal(value.open, open);
          assert.ok(near(value.before, 20) && near(value.after, 20), JSON.stringify(value));
          assert.deepEqual([value.beforeGap, value.afterGap], ['10px', '10px']);
          assert.ok(value.fits && (!open || value.bodyFits), JSON.stringify(value));
        };
        const closed = await measureDetails();
        checkDetails(closed, false);
        await summary.scrollIntoViewIfNeeded();
        await summary.focus();
        await summary.press('Enter');
        await page.waitForFunction(() => document.querySelector('details.qa-annotation-details').open);
        await settled();
        const expanded = await measureDetails();
        checkDetails(expanded, true);
        assert.ok(expanded.focus && expanded.height > closed.height &&
          near(expanded.flow - closed.flow, expanded.height - closed.height), JSON.stringify({ closed, expanded }));
        if (width === 375 || width === 1380) {
          await details.screenshot({ path: 'form-qa-results/annotation-details-open-' + engineName + '-' + width + '.png',
            style: '#global_header { visibility: hidden !important; }' });
        }
        await summary.press('Space');
        await page.waitForFunction(() => !document.querySelector('details.qa-annotation-details').open);
        await settled();
        const restored = await measureDetails();
        checkDetails(restored, false);
        assert.ok(restored.focus && near(restored.height, closed.height) &&
          near(restored.flow, closed.flow), JSON.stringify({ closed, restored }));
        if (width === 375 || width === 1380) {
          await details.screenshot({ path: 'form-qa-results/annotation-details-closed-' + engineName + '-' + width + '.png',
            style: '#global_header { visibility: hidden !important; }' });
        }
        console.log(JSON.stringify({ annotationDetailsBoundaries: 'PASS', engine: engineName, width, closed, expanded, restored }));

        // Independent native group, with notes as its first/last children.
        // Figma's opt-in box owns edge padding; measure content gaps and
        // insets independently. Do not apply this contract to all Groups.
        const edgeGroups = root.locator('.wp-block-group.qa-annotation-edges');
        assert.equal(await edgeGroups.count(), 2);
        for (const variant of ['background', 'bordered']) {
          const edgeGroup = edgeGroups.and(root.locator('.is-style-jwsnj-' + variant + '-box'));
          assert.equal(await edgeGroup.count(), 1);
          const edges = await edgeGroup.evaluate(el => {
            // WP may render core/group with a native inner container.
            // Measure actual content children, but keep the outer padding box.
            const inner = el.querySelector(':scope > .wp-block-group__inner-container');
            const content = inner ?? el;
            const children = [...content.children];
            const s = getComputedStyle(el);
            const outer = el.getBoundingClientRect();
            const metrics = children.map(child => {
              const r = child.getBoundingClientRect();
              const cs = getComputedStyle(child);
              return { tag: child.tagName, className: child.className, y: r.top, bottom: r.bottom,
                topMargin: cs.marginTop, bottomMargin: cs.marginBottom, gap: cs.rowGap,
                fits: child.scrollWidth <= child.clientWidth + 1,
                items: [...child.children].map(li => ({ font: getComputedStyle(li).fontSize,
                  inset: getComputedStyle(li).paddingLeft, fits: li.scrollWidth <= li.clientWidth + 1 })) };
            });
            return { wrapper: content.className, children: metrics, padding: [s.paddingTop, s.paddingBottom],
              border: [s.borderTopWidth, s.borderBottomWidth],
              topInset: metrics[0].y - outer.top, bottomInset: outer.bottom - metrics.at(-1).bottom,
              gaps: metrics.slice(1).map((item, i) => item.y - metrics[i].bottom) };
          });
          console.log(JSON.stringify({ annotationGroupEdges: 'MEASURED', engine: engineName, width, variant, edges }));
          assert.deepEqual(edges.children.map(child => child.tag), ['UL', 'UL', 'P', 'UL']);
          assert.ok(edges.gaps.every(gap => near(gap, 20)), JSON.stringify(edges));
          assert.deepEqual(edges.padding, Array(2).fill(width >= 768 ? '40px' : '32px'));
          assert.deepEqual(edges.border, Array(2).fill(variant === 'bordered' ? '1px' : '0px'));
          assert.ok(near(edges.topInset, parseFloat(edges.padding[0]) + parseFloat(edges.border[0])) &&
            near(edges.bottomInset, parseFloat(edges.padding[1]) + parseFloat(edges.border[1])), JSON.stringify(edges));
          for (const note of edges.children.filter(child => child.tag === 'UL')) {
            assert.match(note.className, /annotation-list/);
            assert.equal(note.gap, '10px');
            assert.equal(note.items.length, 2);
            assert.ok(note.fits && note.items.every(item => item.font === '14px' && item.inset === '31px' && item.fits), JSON.stringify(note));
          }
          // The approved box owns its padding; annotation gaps apply between
          // content siblings, not in addition to the box's edge padding.
          if (width === 375 || width === 1380) {
            await edgeGroup.screenshot({ path: 'form-qa-results/annotation-group-edges-' + variant + '-' + engineName + '-' + width + '.png',
              style: '#global_header { visibility: hidden !important; }' });
          }
          console.log(JSON.stringify({ annotationGroupConsecutive: 'PASS', engine: engineName, width, variant, edges }));
        }

        // Figma PC344:922/917 and SP442:2782/2775. Native registered
        // opt-in styles, using ordinary editable blocks, not synthetic DOM.
        const bordered = root.locator('.wp-block-group.is-style-jwsnj-bordered-box:not(.qa-annotation-edges)');
        const pair = root.locator('.wp-block-columns.is-style-jwsnj-background-boxes');
        assert.equal(await bordered.count(), 1);
        assert.equal(await pair.count(), 1);
        const boxGeometry = await bordered.evaluate(el => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          const p = el.querySelector('p');
          const t = getComputedStyle(p);
          return { width: r.width, padding: [s.paddingTop, s.paddingLeft, s.paddingBottom, s.paddingRight],
            border: [s.borderTopWidth, s.borderTopColor, s.borderRadius],
            background: s.backgroundColor, text: [t.fontSize, t.fontWeight, t.lineHeight, t.letterSpacing],
            fits: el.scrollWidth <= el.clientWidth + 1 && p.scrollWidth <= p.clientWidth + 1 };
        });
        const pairGeometry = await pair.evaluate(async el => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          const boxes = [];
          for (const box of el.querySelectorAll('.wp-block-group.is-style-jwsnj-background-box')) {
            const b = box.getBoundingClientRect();
            const bs = getComputedStyle(box);
            const h = box.querySelector('h4');
            const p = box.querySelector('p');
            const hs = getComputedStyle(h);
            const ps = getComputedStyle(p);
            const source = hs.backgroundImage.match(/url\(["']?([^"')]+)/)?.[1];
            const image = new Image();
            if (!source) throw new Error('existing shared H4 artwork missing');
            image.src = source;
            await image.decode();
            boxes.push({ x: b.left - r.left, y: b.top - r.top, width: b.width, height: b.height,
              padding: [bs.paddingTop, bs.paddingLeft, bs.paddingBottom, bs.paddingRight],
              radius: bs.borderRadius, background: bs.backgroundColor,
              title: [hs.fontSize, hs.fontWeight, hs.paddingLeft, hs.backgroundSize],
              art: source, intrinsic: [image.naturalWidth, image.naturalHeight],
              text: [ps.fontSize, ps.fontWeight, ps.lineHeight, ps.letterSpacing],
              headingGap: p.getBoundingClientRect().top - h.getBoundingClientRect().bottom,
              fits: box.scrollWidth <= box.clientWidth + 1 && h.scrollWidth <= h.clientWidth + 1 &&
                p.scrollWidth <= p.clientWidth + 1 && b.left >= r.left - 1 && b.right <= r.right + 1 });
          }
          return { width: r.width, gap: [s.rowGap, s.columnGap], boxes };
        });
        console.log(JSON.stringify({ nativeTextBoxes: 'MEASURED', engine: engineName, width, boxGeometry, pairGeometry }));
        const padding = Array(4).fill(width >= 768 ? '40px' : '32px');
        const textMetrics = ['16px', '400', '25.6px', '0.8px'];
        assert.deepEqual(boxGeometry.padding, padding);
        assert.deepEqual(boxGeometry.border, ['1px', 'rgb(40, 172, 95)', '5px']);
        assert.equal(boxGeometry.background, 'rgb(255, 255, 255)');
        assert.deepEqual(boxGeometry.text, textMetrics);
        assert.ok(boxGeometry.fits);
        assert.deepEqual(pairGeometry.gap, Array(2).fill(width >= 768 ? '40px' : '24px'));
        assert.equal(pairGeometry.boxes.length, 2);
        for (const box of pairGeometry.boxes) {
          assert.deepEqual(box.padding, padding);
          assert.equal(box.radius, '5px');
          assert.equal(box.background, 'rgb(245, 253, 235)');
          assert.deepEqual(box.title, ['18px', '500', '26px', 'auto 17px']);
          assert.match(box.art, /ico_blossom\.svg/);
          assert.ok(box.intrinsic.every(n => n > 0));
          assert.deepEqual(box.text, textMetrics);
          assert.ok(near(box.headingGap, 20) && box.fits, JSON.stringify(box));
        }
        const [left, right] = pairGeometry.boxes;
        if (width >= 783) {
          assert.ok(near(left.width, right.width) && near(left.height, right.height) &&
            near(left.y, right.y) && near(right.x - left.x - left.width, 40), JSON.stringify(pairGeometry));
        } else if (width < 768) {
          assert.ok(near(left.width, pairGeometry.width) && near(right.width, pairGeometry.width) &&
            near(left.x, right.x) && near(right.y - left.y - left.height, 24), JSON.stringify(pairGeometry));
        } else {
          // Preserve WordPress's separate native stacking threshold;
          // middle-width geometry is recorded without forcing a new layout.
          assert.ok(right.y >= left.y, JSON.stringify(pairGeometry));
        }
        if (width === 375 || width === 1380) {
          for (const [name, block] of [['bordered', bordered], ['pair', pair]]) {
            await block.screenshot({ path: 'form-qa-results/native-text-box-' + name + '-' + engineName + '-' + width + '.png',
              style: '#global_header { visibility: hidden !important; }' });
          }
        }
        console.log(JSON.stringify({ nativeTextBoxes: 'PASS', engine: engineName, width }));

        console.log(JSON.stringify({ partsGalleryFrontend: 'PASS', engine: engineName, width, results, buttonGeometry, geometry }));
      } catch (error) {
        console.error(JSON.stringify({ engineName, width, runtimeErrors, state: await page.evaluate(() => ({
          active: document.activeElement?.outerHTML.slice(0, 600),
          trigger: document.querySelector('button.lightbox-trigger')?.outerHTML.slice(0, 600),
          dialog: document.querySelector('.wp-lightbox-overlay')?.className,
          modules: [...document.querySelectorAll('script[type="module"],script[type="importmap"]')].map(el => ({ id: el.id, src: el.src, imports: el.type === 'importmap' ? el.textContent.slice(0, 2000) : undefined }))
        })) }));
        await page.screenshot({ path: 'form-qa-results/gallery-failure-' + engineName + '-' + width + '.png' }).catch(() => {});
        throw error;
      } finally {
        await page.close();
      }
    }

    // A narrow desktop viewport does not exercise touch events. Keep the
    // native WP controls and use the engine's real emulated touchscreen.
    for (const width of [320, 375]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: true, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      try {
        await page.route('**/*', route => new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort());
        assert.equal((await page.goto(url.href, { waitUntil: 'load' })).status(), 200);
        const capability = await page.evaluate(() => ({
          points: navigator.maxTouchPoints, coarse: matchMedia('(pointer: coarse)').matches,
          anyHover: matchMedia('(any-hover: hover)').matches
        }));
        // Firefox's emulated coarse pointer reports maxTouchPoints=0.
        // Capability metadata is diagnostic; trusted touchstart on each
        // actual tap below is the required evidence, never a mouse fallback.
        console.log(JSON.stringify({galleryTouchCapability:'MEASURED',engine:engineName,width,capability}));
        assert.ok(capability.points > 0 || capability.coarse, JSON.stringify(capability));
        const triggers = page.locator('.block-editor_wrap .wp-block-gallery.has-nested-images').first().locator('button.lightbox-trigger');
        assert.equal(await triggers.count(), 2);
        const overlay = page.locator('.wp-lightbox-overlay.active');
        // WP 7.0.2 image.php binds both overlay image classes to the selected
        // attachment metadata. Identify the actual images, not only the dialog.
        const imageClasses = await triggers.evaluateAll(buttons => buttons.map(button =>
          [...button.closest('figure').querySelector('img').classList].find(name => /^wp-image-\d+$/.test(name))));
        assert.ok(imageClasses.every(Boolean) && new Set(imageClasses).size === 2, JSON.stringify(imageClasses));
        const waitImage = async index => {
          await page.waitForFunction(name => {
            const dialog = document.querySelector('.wp-lightbox-overlay.active');
            const imgs = [...(dialog?.querySelectorAll('.lightbox-image-container img') ?? [])];
            return imgs.length === 2 && imgs.every(img => img.classList.contains(name) &&
              img.complete && img.naturalWidth > 0);
          }, imageClasses[index], { timeout: 10000 });
          return overlay.locator('.lightbox-image-container img').evaluateAll(imgs => imgs.map(img => ({
            className: img.className, currentSrc: img.currentSrc, natural: img.naturalWidth
          })));
        };
        const cases = [];
        for (const [index, trigger] of (await triggers.all()).entries()) {
          await trigger.scrollIntoViewIfNeeded();
          const handle = await trigger.elementHandle();
          await page.waitForFunction(el => !!el.getAttribute('aria-label')?.trim(), handle, { timeout: 10000 });
          await handle.dispose();
          const before = await trigger.evaluate(el => {
            const r = el.getBoundingClientRect();
            const s = getComputedStyle(el);
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return { width: r.width, height: r.height, hit: el.contains(hit), opacity: s.opacity };
          });
          assert.ok(near(before.width, 44) && near(before.height, 44) && before.hit && before.opacity === '1', JSON.stringify(before));
          // Listen to actual trusted input, not programmatically dispatched clicks.
          await trigger.evaluate(el => {
            delete el.dataset.qaTrustedTouch;
            el.addEventListener('touchstart', event => { el.dataset.qaTrustedTouch = String(event.isTrusted); }, { once: true });
          });
          await trigger.tap();
          assert.equal(await trigger.getAttribute('data-qa-trusted-touch'), 'true');
          await overlay.waitFor({ state: 'visible' });
          // WP 7.0.2 renders separate close, previous and next buttons.
          // Select the actual native close class AND exposed button role.
          const close = overlay.locator('button.wp-lightbox-close-button').and(overlay.getByRole('button'));
          assert.equal(await close.count(), 1, 'native lightbox must expose exactly one close control');
          await close.waitFor({ state: 'visible' });
          const controls = await overlay.getByRole('button').evaluateAll(buttons => buttons.map(el => ({
            className: el.className, label: el.getAttribute('aria-label')
          })));
          console.log(JSON.stringify({galleryTouchControls:'MEASURED',engine:engineName,width,index,controls}));
          const expanded = await close.evaluate(el => {
            const r = el.getBoundingClientRect();
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return { width: r.width, height: r.height, hit: el.contains(hit),
              label: el.getAttribute('aria-label') || el.textContent.trim() };
          });
          assert.ok(expanded.width > 0 && expanded.height > 0 && expanded.hit && expanded.label, JSON.stringify(expanded));
          if (width === 375) await page.screenshot({ path: 'form-qa-results/gallery-touch-open-' + engineName + '-' + index + '.png' });
          const initial = await waitImage(index);
          // Exercise next/previous once per touch environment. The Figma
          // specifies zoom controls; navigation itself is native WP behavior.
          if (index === 0) {
            const nav = async (direction, expected) => {
              const control = overlay.locator('button.wp-lightbox-navigation-button-' + direction).and(overlay.getByRole('button'));
              assert.equal(await control.count(), 1);
              await control.waitFor({ state: 'visible' });
              const target = await control.evaluate(el => {
                const r = el.getBoundingClientRect();
                const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                delete el.dataset.qaTrustedTouch;
                el.addEventListener('touchstart', event => {
                  el.dataset.qaTrustedTouch = String(event.isTrusted);
                }, { once: true });
                return { width: r.width, height: r.height, hit: el.contains(hit),
                  label: el.getAttribute('aria-label') || el.textContent.trim() };
              });
              assert.ok(target.width > 0 && target.height > 0 && target.hit && target.label, JSON.stringify(target));
              const handle = await control.elementHandle();
              await control.tap();
              assert.equal(await handle.getAttribute('data-qa-trusted-touch'), 'true');
              await handle.dispose();
              const images = await waitImage(expected);
              assert.equal(await overlay.count(), 1);
              return { direction, target, images };
            };
            const next = await nav('next', 1);
            assert.notDeepEqual(next.images.map(img => img.currentSrc), initial.map(img => img.currentSrc));
            if (width === 375) await page.screenshot({ path: 'form-qa-results/gallery-touch-next-' + engineName + '.png' });
            const previous = await nav('prev', 0);
            assert.deepEqual(previous.images.map(img => img.className), initial.map(img => img.className));
            if (width === 375) await page.screenshot({ path: 'form-qa-results/gallery-touch-previous-' + engineName + '.png' });
            console.log(JSON.stringify({ galleryTouchNavigation: 'PASS', engine: engineName, width, initial, next, previous }));
          }
          await close.evaluate(el => {
            delete el.dataset.qaTrustedTouch;
            el.addEventListener('touchstart', event => { el.dataset.qaTrustedTouch = String(event.isTrusted); }, { once: true });
          });
          const closeHandle = await close.elementHandle();
          await close.tap();
          assert.equal(await closeHandle.getAttribute('data-qa-trusted-touch'), 'true');
          await closeHandle.dispose();
          await overlay.waitFor({ state: 'hidden' });
          await trigger.waitFor({ state: 'visible' });
          cases.push({ index, before, expanded, controls, closed: true });
        }
        assert.equal(cases.length, 2);
        assert.deepEqual(errors, []);
        console.log(JSON.stringify({ galleryTouch: 'PASS', engine: engineName, width, capability, cases }));
      } catch (error) {
        console.error(JSON.stringify({ engineName, width, galleryTouch: 'FAIL', errors }));
        await page.screenshot({ path: 'form-qa-results/gallery-touch-failure-' + engineName + '-' + width + '.png' }).catch(() => {});
        throw error;
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
