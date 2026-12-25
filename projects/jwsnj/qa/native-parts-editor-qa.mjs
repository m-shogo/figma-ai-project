import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(process.env.CSS_QA_MODULE_ROOT + '/package.json');
const { chromium } = require('playwright');
const front = new URL(process.argv[2]);
const id = Number(front.searchParams.get('page_id'));
assert.equal(front.hostname, '127.0.0.1');
assert.equal(process.env.JWSNJ_PARTS_QA_DISPOSABLE, '1');
assert.ok(Number.isSafeInteger(id) && id > 0);
assert.ok(process.env.QA_WP_ADMIN_USER && process.env.QA_WP_ADMIN_PASSWORD);
const editorUrl = new URL('/wp-admin/post.php', front);
editorUrl.searchParams.set('post', String(id));
editorUrl.searchParams.set('action', 'edit');
mkdirSync('form-qa-results', { recursive: true });

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1380, height: 900 } });
  await page.route('**/*', route => new URL(route.request().url()).origin === front.origin ? route.continue() : route.abort());
  await page.goto(new URL('/wp-login.php', front).href);
  await page.locator('#user_login').fill(process.env.QA_WP_ADMIN_USER);
  await page.locator('#user_pass').fill(process.env.QA_WP_ADMIN_PASSWORD);
  await page.locator('#wp-submit').click();
  await page.waitForURL('**/wp-admin/**');

  const openEditor = async () => {
    await page.goto(editorUrl.href, { waitUntil: 'load' });
    await page.waitForFunction(id => {
      const editor = window.wp?.data?.select('core/editor');
      const blocks = window.wp?.data?.select('core/block-editor');
      return Number(editor?.getCurrentPostId()) === id &&
        blocks?.getBlocks().some(block => block.name === 'core/details');
    }, id, { timeout: 60000 });
    assert.equal(await page.evaluate(() => wp.data.select('core/editor').getEditedPostAttribute('title')), 'JWSNJ Native Parts QA');
  };
  const inspect = () => page.evaluate(() => {
    const all = wp.data.select('core/block-editor').getBlocks();
    const flat = list => list.flatMap(block => [block, ...flat(block.innerBlocks || [])]);
    const blocks = flat(all);
    const counts = {};
    for (const block of blocks) counts[block.name] = (counts[block.name] || 0) + 1;
    return {
      counts,
      visibility: blocks.filter(block => block.attributes.metadata?.blockVisibility?.viewport).map(block => block.attributes.metadata.blockVisibility.viewport),
      invalid: blocks.filter(block => block.isValid === false || !wp.blocks.getBlockType(block.name)).map(block => block.name),
      content: wp.data.select('core/editor').getEditedPostContent()
    };
  });
  const expected = {
    'core/heading': 4, 'core/paragraph': 13, 'core/separator': 1, 'core/list': 4,
    'core/list-item': 8, 'core/buttons': 1, 'core/button': 2, 'core/details': 3
  };
  await openEditor();
  // A fresh WP user receives a real welcome modal that intercepts canvas clicks.
  // Close it through the editor UI; never force a click through the overlay.
  const welcome = page.getByRole('heading', { name: 'Welcome to the editor', exact: true });
  const welcomeVisible = await welcome.waitFor({ state: 'visible', timeout: 5000 })
    .then(() => true, error => {
      if (error.name !== 'TimeoutError') throw error;
      return false;
    });
  if (welcomeVisible) {
    const dialog = page.locator('.components-modal__frame').filter({ has: welcome });
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
  }
  const before = await inspect();
  assert.deepEqual(before.invalid, [], 'invalid/recovery blocks in editor');
  assert.deepEqual(before.counts, expected);
  assert.deepEqual(before.visibility, [{ desktop: false }, { tablet: false }, { mobile: false }, { tablet: false, mobile: false }]);

  // Operate on the actual editor canvas, including the iframe variant.
  const frame = page.locator('iframe[name="editor-canvas"]');
  const target = 'パーツ集検証終了';
  const paragraph = frame.count().then(count => count
    ? page.frameLocator('iframe[name="editor-canvas"]').locator('[data-type="core/paragraph"]').filter({ hasText: target })
    : page.locator('[data-type="core/paragraph"]').filter({ hasText: target }));
  const editable = await paragraph;
  await editable.waitFor({ state: 'visible' });
  assert.equal(await editable.count(), 1);
  await editable.click();
  await editable.press('End');
  const suffix = '・保存再編集QA';
  await page.keyboard.insertText(suffix);
  await page.waitForFunction(value => wp.data.select('core/editor').getEditedPostContent().includes(value), target + suffix);
  await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
  await page.waitForFunction(() => {
    const editor = wp.data.select('core/editor');
    return !editor.isSavingPost() && editor.didPostSaveRequestSucceed();
  }, null, { timeout: 30000 });

  await openEditor();
  const after = await inspect();
  assert.deepEqual(after.invalid, [], 'invalid/recovery blocks after reopening');
  assert.deepEqual(after.counts, before.counts);
  assert.deepEqual(after.visibility, before.visibility, 'native viewport metadata persists after save/reopen');
  assert.ok(after.content.includes(target + suffix), 'edited paragraph persisted after reopening');
  await page.screenshot({ path: 'form-qa-results/native-parts-editor-reopened.png' });
  // Actual canvas evidence, not an isolated .editor-styles-wrapper fixture.
  // Record authored values alongside computed styles before deciding whether
  // the stylesheet loader, token scope or cascade owns a mismatch.
  const collectHeadings = root => root.evaluate(el => {
    const doc = el.ownerDocument;
    const win = doc.defaultView;
    const labels = ['大見出しとテキストの検証', '中見出しとテキスト', '小見出しとテキスト'];
    const tokens = ['--to-rem-func', '--font-jwsnj-ja', '--color-primary', '--jwsnj-color-sec', '--color-text', '--wp-block-margin'];
    const vars = node => Object.fromEntries(tokens.map(token => [token, win.getComputedStyle(node).getPropertyValue(token).trim()]));
    const headings = labels.map(label => {
      const node = [...el.querySelectorAll('h2,h3,h4')].find(h => h.textContent.trim() === label);
      if (!node) return { label, missing: true };
      const style = win.getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      const parent = node.parentElement;
      return { label, tag: node.tagName, className: node.className, fontSize: style.fontSize,
        fontFamily: style.fontFamily, fontWeight: style.fontWeight, color: style.color,
        background: style.backgroundColor, backgroundImage: style.backgroundImage,
        borderBottom: style.borderBottomWidth, borderImage: style.borderImageSource,
        paddingLeft: style.paddingLeft, paddingBottom: style.paddingBottom,
        marginBottom: style.marginBottom, left: rect.left, width: rect.width, height: rect.height,
        parentWidth: parent.getBoundingClientRect().width,
        variables: vars(node) };
    });
    const sheets = [...doc.styleSheets].map(sheet => {
      const href = sheet.href || sheet.ownerNode?.id || 'inline';
      try {
        const found = [];
        const scan = (rules, parents = [], depth = 0) => {
          if (!rules || depth > 8) return;
          for (const rule of rules) {
            if (rule.selectorText && /:root|editor-styles-wrapper|wp-block-heading/.test(rule.selectorText)) {
              const relevant = tokens.filter(t => rule.style?.getPropertyValue(t));
              if (relevant.length && found.length < 20) found.push({ selector: [...parents, rule.selectorText].join(' > '), tokens: relevant });
            }
            if (rule.styleSheet) scan(rule.styleSheet.cssRules, parents, depth + 1);
            else if (rule.cssRules) scan(rule.cssRules, rule.selectorText ? [...parents, rule.selectorText] : parents, depth + 1);
          }
        };
        scan(sheet.cssRules);
        return { href, readable: true, tokenRules: found };
      } catch (error) {
        return { href, readable: false, reason: error.name };
      }
    });
    return {
      viewport: win.innerWidth,
      rootFont: win.getComputedStyle(doc.documentElement).fontSize,
      desktopMedia: win.matchMedia('(min-width: 48rem)').matches,
      scope: el.className,
      rootVars: vars(doc.documentElement), scopeVars: vars(el),
      headings, sheets
    };
  });
  // The editor iframe has a separate FontFaceSet from the admin shell.
  // A computed font-family alone cannot establish that the glyph font loaded.
  const collectFonts = root => root.evaluate(async el => {
    const doc = el.ownerDocument;
    const win = doc.defaultView;
    const glyphs = '\uf061\uf1c1\uf15c';
    const faces = await doc.fonts.load('400 14px "Font Awesome 6 Pro"', glyphs);
    const links = [...doc.querySelectorAll('link[rel="stylesheet"]')].map(link => link.href);
    const sheets = [...doc.styleSheets].map(sheet => sheet.href).filter(Boolean);
    const icons = [...el.querySelectorAll('.wp-block-button__link, #qa-parts-file-links a')].map(node => {
      const pseudo = win.getComputedStyle(node, '::after');
      return { text: node.textContent, content: pseudo.content, font: pseudo.fontFamily,
        weight: pseudo.fontWeight, mask: pseudo.maskImage };
    });
    return { faces: faces.map(face => ({ family: face.family, weight: face.weight, status: face.status })),
      links, sheets, icons, ready: doc.fonts.check('400 14px "Font Awesome 6 Pro"', glyphs) };
  });
  const assertFontAssets = evidence => {
    assert.ok(evidence.sheets.some(href => /\/css\/all\.min\.css(?:\?|$)/.test(href)), 'Font Awesome stylesheet missing in content document');
    assert.ok(evidence.faces.some(face => face.status === 'loaded' && face.family.includes('Font Awesome 6 Pro')), 'actual regular icon face missing');
    assert.ok(evidence.ready);
    // External Google requests are deliberately blocked in editor QA.
    // Verify the configured source is present, not a network/font success.
    assert.ok([...evidence.links, ...evidence.sheets].some(href => {
      const url = new URL(href);
      return url.hostname === 'fonts.googleapis.com' &&
        url.searchParams.getAll('family').some(family => family.startsWith('Zen Kaku Gothic New:'));
    }), 'Google font stylesheet declaration missing');
    assert.ok(evidence.icons.some(icon => icon.text.trim() === 'ボタン大' &&
      icon.content === '"\uf061"' && icon.font.includes('Font Awesome 6 Pro') && icon.weight === '400'),
    JSON.stringify(evidence.icons));
  };
  const assertPathIcons = async (scope, isEditor = false) => {
    const file = scope.locator('a[href="/qa-fixture/document.PDF?download=1#page=2"]');
    const attachment = scope.locator('a[href="/qa-fixture/image.WeBp#preview"]');
    await file.first().waitFor({ state: 'visible' });
    assert.equal(await file.count(), isEditor ? 1 : 2);
    const waitForMarker = async (link, marker) => {
      await link.locator('xpath=self::*[@data-jwsnj-file-icon="' + marker + '"]').waitFor({ state: 'attached' });
      return link.evaluate(el => {
        const icon = el.ownerDocument.defaultView.getComputedStyle(el, '::after');
        return { content: icon.content, mask: icon.maskImage };
      });
    };
    for (const link of isEditor ? [file.first()] : [file.first(), file.nth(1)]) {
      assert.deepEqual(await waitForMarker(link, 'pdf'), { content: '"\uf1c1"', mask: 'none' });
    }
    if (isEditor) {
      const button = scope.locator('[data-type="core/button"]').filter({ hasText: '長いボタンのテキスト' });
      assert.equal(await button.count(), 1);
      const marker = () => button.getAttribute('data-jwsnj-editor-link-icon');
      const icon = () => button.locator('.wp-block-button__link').evaluate(el => {
        const style = el.ownerDocument.defaultView.getComputedStyle(el, '::after');
        return { content: style.content, mask: style.maskImage };
      });
      const clientId = await button.getAttribute('data-block');
      const original = await page.evaluate(id => wp.data.select('core/block-editor').getBlockAttributes(id).url, clientId);
      assert.equal(original, '/qa-fixture/document.PDF?download=1#page=2');
      const waitKind = async kind => {
        await button.locator('xpath=self::*[@data-jwsnj-editor-link-icon="' + kind + '"]').waitFor({ state: 'attached' });
        assert.equal(await marker(), kind);
      };
      await waitKind('pdf');
      assert.deepEqual(await icon(), { content: '"\uf1c1"', mask: 'none' });
      // Update the genuine block state (not the DOM or serialized HTML).
      const setUrl = url => page.evaluate(({ id, url }) =>
        wp.data.dispatch('core/block-editor').updateBlockAttributes(id, { url }), { id: clientId, url });
      try {
        await setUrl('/qa-fixture/image.webp#preview');
        await waitKind('file');
        assert.deepEqual(await icon(), { content: '"\uf15b"', mask: 'none' });
        await setUrl('/qa-fixture/page?name=document.pdf');
        await button.locator('xpath=self::*[not(@data-jwsnj-editor-link-icon)]').waitFor({ state: 'attached' });
        assert.deepEqual(await icon(), { content: '"\uf061"', mask: 'none' });
      } finally {
        await setUrl(original);
      }
      await waitKind('pdf');
      assert.ok(!(await inspect()).content.includes('data-jwsnj-editor-link-icon'), 'editor wrapper marker must not serialize');
    }
    assert.deepEqual(await waitForMarker(attachment, 'file'), { content: '"\uf15c"', mask: 'none' });
    for (const href of ['/qa-fixture/page?name=document.pdf', '#document.pdf']) {
      const ordinary = scope.locator('a[href="' + href + '"]');
      const icon = await ordinary.evaluate(el => ({
        marker: el.getAttribute('data-jwsnj-file-icon'),
        mask: el.ownerDocument.defaultView.getComputedStyle(el, '::after').maskImage
      }));
      assert.equal(icon.marker, null);
      assert.match(icon.mask, /ico-blank\.svg/);
    }
    await scope.locator('a[href="/qa-fixture/image.WeBp#preview"]').scrollIntoViewIfNeeded();
  };
  assert.ok(!after.content.includes('data-jwsnj-file-icon') && !after.content.includes('data-jwsnj-editor-link-icon'), 'presentation markers must not be saved in block content');
  // Actual WordPress device preview changes the editing canvas, not just
  // the outer browser viewport. Tablet/mobile can create a new iframe.
  // Reacquire the canvas each time and measure in its own document.
  const probeDevicePreview = async (variant, desktopIframe) => {
    const previewBaseline = await inspect();
    const previewEvidence = [];
    const previewFailures = [];
    const previewModes = ['Desktop', 'Tablet', 'Mobile', 'Desktop'];
    await page.setViewportSize({ width: 1380, height: 900 });
    try {
      for (const [index, device] of previewModes.entries()) {
        try {
          const previous = await page.evaluate(() => {
            const iframe = document.querySelector('iframe[name="editor-canvas"]');
            return { device: wp.data.select('core/editor').getDeviceType(),
              width: iframe?.contentWindow?.innerWidth ?? window.innerWidth };
          });
          await page.evaluate(device => {
            wp.data.dispatch('core/editor').setDeviceType(device);
          }, device);
          await page.waitForFunction(({ device, previous }) => {
            if (wp.data.select('core/editor').getDeviceType() !== device) return false;
            const iframe = document.querySelector('iframe[name="editor-canvas"]');
            if (device !== 'Desktop' && !iframe) return false;
            const doc = iframe ? iframe.contentDocument : document;
            const win = doc?.defaultView;
            if (!win || doc.readyState !== 'complete' ||
              !doc.querySelector('.editor-styles-wrapper h2.wp-block-heading')) return false;
            return previous.device === device || win.innerWidth !== previous.width;
          }, { device, previous }, { timeout: 15000 });
          const canvas = await frame.count()
            ? page.frameLocator('iframe[name="editor-canvas"]').locator('.editor-styles-wrapper').first()
            : page.locator('.editor-styles-wrapper').first();
          await canvas.waitFor({ state: 'visible' });
          await canvas.evaluate(async el => {
            const doc = el.ownerDocument;
            await doc.fonts.ready;
            const win = doc.defaultView;
            // Wait for the native preview's width animation to settle, without
            // waiting for the very stylesheet values this test must diagnose.
            let stable = 0;
            let last = win.innerWidth;
            const deadline = win.performance.now() + 3000;
            while (stable < 5 && win.performance.now() < deadline) {
              await new Promise(resolve => win.requestAnimationFrame(resolve));
              const width = win.innerWidth;
              stable = width === last ? stable + 1 : 0;
              last = width;
            }
            if (stable < 5) throw new Error('device preview width did not settle');
          });
          const measured = await collectHeadings(canvas);
          const frameState = await canvas.evaluate(el => ({
            iframe: el.ownerDocument.defaultView !== el.ownerDocument.defaultView.top,
            ancestry: [el, el.parentElement, el.ownerDocument.documentElement].map(node => ({
              tag: node?.tagName, classes: node?.className
            })),
            palette: {
              theme: el.ownerDocument.defaultView.getComputedStyle(el).getPropertyValue('--editor-palette-gray').trim(),
              core: el.ownerDocument.defaultView.getComputedStyle(el).getPropertyValue('--wp--preset--color--gray').trim()
            },
            button: [...el.querySelectorAll('.wp-block-button__link')].map(node => {
              const win = el.ownerDocument.defaultView;
              const s = win.getComputedStyle(node);
              const icon = win.getComputedStyle(node, '::after');
              return { text: node.textContent.trim(), font: s.fontFamily, color: s.color,
                fontSize: s.fontSize, width: node.getBoundingClientRect().width,
                overflow: node.scrollWidth - node.clientWidth, icon: icon.content };
            })
          }));
          const fonts = await collectFonts(canvas);
          const evidence = { variant, device, index, measured, frameState, fonts };
          previewEvidence.push({ variant, device, viewport: measured.viewport, iframe: frameState.iframe });
          console.log(JSON.stringify({ nativeEditorDevicePreview: 'MEASURED', ...evidence }));
          await canvas.locator('h2').filter({ hasText: '大見出しとテキストの検証' }).scrollIntoViewIfNeeded();
          await page.screenshot({ path: 'form-qa-results/native-editor-device-' + variant + '-' + index + '-' + device + '-heading.png' });
          await canvas.locator('.wp-block-button__link').last().scrollIntoViewIfNeeded();
          await page.screenshot({ path: 'form-qa-results/native-editor-device-' + variant + '-' + index + '-' + device + '-button.png' });
          assert.equal(frameState.iframe, device === 'Desktop' ? desktopIframe : true, 'preview must exercise the expected document boundary');
          assert.deepEqual(frameState.palette, { theme: '#f8f8f8', core: '#f8f8f8' });
          assert.ok(measured.headings.every(h => !h.missing && h.width > 0));
          const sizes = measured.desktopMedia ? ['30px', '24px', '18px'] : ['24px', '22px', '18px'];
          assert.deepEqual(measured.headings.map(h => h.fontSize), sizes);
          assert.ok(measured.headings.every(h => h.fontWeight === '500' &&
            h.fontFamily.includes('Zen Kaku Gothic New') && Object.values(h.variables).every(Boolean)));
          assert.equal(measured.headings[0].borderBottom, '3px');
          assert.equal(measured.headings[1].background, 'rgb(107, 210, 206)');
          assert.match(measured.headings[2].backgroundImage, /ico_blossom\.svg/);
          assert.equal(measured.headings[2].paddingLeft, '26px');
          assert.ok(measured.headings.every(h => Math.abs(h.width - measured.headings[0].width) <= 1 &&
            Math.abs(h.left - measured.headings[0].left) <= 1), 'heading alignment changed in device preview');
          assert.equal(frameState.button.length, 2);
          assert.ok(frameState.button.every(button => button.width > 0 && button.overflow <= 1 &&
            button.fontSize === '16px' && button.font.includes('Zen Kaku Gothic New')));
          assert.equal(frameState.button[0].icon, '"\uf061"');
          assert.equal(frameState.button[1].icon, '"\uf1c1"');
          assertFontAssets(fonts);
          console.log(JSON.stringify({ nativeEditorDevicePreview: 'PASS', variant, device, viewport: measured.viewport }));
        } catch (error) {
          previewFailures.push({ variant, device, index, message: String(error) });
          console.log(JSON.stringify({ nativeEditorDevicePreview: 'FAIL', variant, device, index, message: String(error) }));
          await page.screenshot({ path: 'form-qa-results/native-editor-device-' + variant + '-' + index + '-' + device + '-failure.png' });
        }
      }
    } finally {
      await page.evaluate(() => { wp.data.dispatch('core/editor').setDeviceType('Desktop'); });
      await page.waitForFunction(() => wp.data.select('core/editor').getDeviceType() === 'Desktop');
    }
    assert.deepEqual((await inspect()).content, previewBaseline.content, 'device changes must not alter saved block markup');
    assert.deepEqual((await inspect()).invalid, previewBaseline.invalid, 'device changes must not invalidate blocks');
    console.log(JSON.stringify({ nativeEditorDevicePreviewSummary: previewEvidence, variant, failures: previewFailures }));
    return { previewFailures, previewEvidence };
  };
  const nativePreview = await probeDevicePreview('native', true);
  const editorEvidence = [];
  for (const width of [1380, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    const canvas = await frame.count()
      ? page.frameLocator('iframe[name="editor-canvas"]').locator('.editor-styles-wrapper').first()
      : page.locator('.editor-styles-wrapper').first();
    await canvas.waitFor({ state: 'visible' });
    await canvas.evaluate(el => el.ownerDocument.fonts.ready);
    // Inspect the real registered list blocks in the editor document.
    // Native editable wrappers may differ from saved frontend markup.
    const listEvidence = await canvas.evaluate(el => {
      const win = el.ownerDocument.defaultView;
      const inspectList = list => {
        if (!list) return null;
        const style = win.getComputedStyle(list);
        const rect = list.getBoundingClientRect();
        const items = [...list.children].filter(node => node.tagName === 'LI').map(li => {
          const css = win.getComputedStyle(li);
          const before = win.getComputedStyle(li, '::before');
          const marker = win.getComputedStyle(li, '::marker');
          const box = li.getBoundingClientRect();
          return { text: li.textContent.slice(0, 100), fontSize: css.fontSize, fontWeight: css.fontWeight,
            lineHeight: css.lineHeight, padding: css.paddingLeft, width: box.width,
            overflow: li.scrollWidth - li.clientWidth, top: box.top, bottom: box.bottom,
            before: { content: before.content, color: before.color, size: before.fontSize,
              width: before.width, height: before.height, background: before.backgroundColor, border: before.borderLeftWidth },
            marker: { fontSize: marker.fontSize, weight: marker.fontWeight } };
        });
        return { gap: style.rowGap, marginTop: style.marginTop, marginBottom: style.marginBottom,
          padding: style.paddingLeft, listStyle: style.listStyleType, start: list.getAttribute('start'),
          width: rect.width, overflow: list.scrollWidth - list.clientWidth, items };
      };
      const plain = [...el.querySelectorAll('ul.wp-block-list:not(.annotation-list)')].find(node =>
        !node.closest('li'));
      const nested = plain?.querySelector('ul.wp-block-list');
      const ordered = el.querySelector('ol.wp-block-list');
      const annotation = el.querySelector('ul.wp-block-list.annotation-list');
      const adjacent = annotation && {
        before: annotation.previousElementSibling ? annotation.getBoundingClientRect().top - annotation.previousElementSibling.getBoundingClientRect().bottom : null,
        after: annotation.nextElementSibling ? annotation.nextElementSibling.getBoundingClientRect().top - annotation.getBoundingClientRect().bottom : null
      };
      return { viewport: win.innerWidth, plain: inspectList(plain), nested: inspectList(nested),
        ordered: inspectList(ordered), annotation: inspectList(annotation), adjacent };
    });
    console.log(JSON.stringify({ nativeEditorListLayout: 'MEASURED', shellWidth: width, listEvidence }));
    // Capture the actual editing canvas, not an isolated frontend proxy.
    for (const [label, selector] of [
      ['unordered', 'ul.wp-block-list:not(.annotation-list)'],
      ['ordered', 'ol.wp-block-list'],
      ['annotation', 'ul.wp-block-list.annotation-list']
    ]) {
      const list = canvas.locator(selector).first();
      await list.scrollIntoViewIfNeeded();
      await list.screenshot({ path: 'form-qa-results/native-editor-list-' + label + '-' + width + '.png' });
    }
    const { plain, nested, ordered, annotation } = listEvidence;
    assert.ok([plain, nested, ordered, annotation].every(list => list && list.items.length === 2 && list.width > 0),
      JSON.stringify(listEvidence));
    assert.deepEqual([plain.gap, nested.gap, nested.marginTop, ordered.gap, ordered.padding, annotation.gap],
      ['16px', '8px', '12px', '15px', '34px', '10px'], JSON.stringify(listEvidence));
    assert.ok([plain, nested, ordered, annotation].every(list => list.overflow <= 1 && list.items.every(item => item.overflow <= 1)),
      JSON.stringify(listEvidence));
    assert.ok([...plain.items, ...nested.items].every(item => item.fontSize === '15px' && item.fontWeight === '400' &&
      item.lineHeight === '24px' && item.padding === '18px' && item.before.width === '6px' && item.before.height === '6px'),
      JSON.stringify(listEvidence));
    assert.ok(ordered.items.every(item => item.fontSize === '15px' && item.marker.fontSize === '16px' && item.marker.weight === '500'),
      JSON.stringify(listEvidence));
    assert.ok(annotation.items.every(item => item.fontSize === '14px' && item.fontWeight === '500' &&
      item.lineHeight === '21px' && item.padding === '31px' && item.before.content === '"※"' && item.before.color === 'rgb(213, 11, 11)'),
      JSON.stringify(listEvidence));
    console.log(JSON.stringify({ nativeEditorListLayout: 'PASS', shellWidth: width }));
    const measured = await collectHeadings(canvas);
    assert.equal(measured.headings.length, 3);
    assert.ok(measured.headings.every(h => !h.missing && h.width > 0), JSON.stringify(measured.headings));
    const expectedSizes = measured.desktopMedia ? ['30px', '24px', '18px'] : ['24px', '22px', '18px'];
    const mismatches = measured.headings.flatMap((h, index) => {
      const differences = [];
      if (h.fontSize !== expectedSizes[index]) differences.push('fontSize');
      if (h.fontWeight !== '500') differences.push('fontWeight');
      if (index === 0 && h.borderBottom !== '3px') differences.push('borderBottom');
      if (index === 1 && h.background !== 'rgb(107, 210, 206)') differences.push('background');
      if (index === 2 && (!h.backgroundImage.includes('ico_blossom.svg') || h.paddingLeft !== '26px')) differences.push('blossom/padding');
      if (Object.values(h.variables).some(value => !value)) differences.push('tokens');
      if (!h.fontFamily.includes('Zen Kaku Gothic New')) differences.push('fontFamily');
      if (index !== 1 && h.color !== (index === 2 ? 'rgb(40, 172, 95)' : 'rgb(51, 51, 51)')) differences.push('color');
      if (index === 1 && h.color !== 'rgb(255, 255, 255)') differences.push('color');
      // These three ordinary sibling headings share the native canvas content
      // width; a theme max-width must not override only H3's editor alignment.
      const first = measured.headings[0];
      if (Math.abs(h.width - first.width) > 1 || Math.abs(h.left - first.left) > 1) differences.push('contentWidth/alignment');
      return differences.length ? [{ label: h.label, differences }] : [];
    });
    console.log(JSON.stringify({ nativeEditorCanvasEvidence: mismatches.length ? 'MISMATCH' : 'HEADING_METRICS_MATCH', shellWidth: width, mismatches, measured }));
    const fonts = await collectFonts(canvas);
    console.log(JSON.stringify({ nativeEditorFontAssets: 'MEASURED', shellWidth: width, fonts }));
    await canvas.locator('.wp-block-button__link').first().scrollIntoViewIfNeeded();
    await page.screenshot({ path: 'form-qa-results/native-parts-editor-fonts-' + width + '.png' });
    assertFontAssets(fonts);
    await assertPathIcons(canvas, true);
    await page.screenshot({ path: 'form-qa-results/native-editor-path-icons-' + width + '.png' });
    console.log(JSON.stringify({ nativeEditorPathIcons: 'PASS', shellWidth: width }));
    editorEvidence.push({ width, mismatchCount: mismatches.length });
    await canvas.locator('h2').filter({ hasText: '大見出しとテキストの検証' }).scrollIntoViewIfNeeded();
    await page.screenshot({ path: 'form-qa-results/native-parts-editor-heading-' + width + '.png' });
  }
  console.log(JSON.stringify({ nativeEditorCanvasEvidenceCollected: true, editorEvidence }));
  // #800 reproduced missing root tokens at both shell widths. Do not let
  // diagnostic collection alone satisfy the regression after the loader fix.
  assert.deepEqual(editorEvidence.map(item => item.mismatchCount), [0, 0],
    'actual editor canvas heading styles must match the approved token metrics');
  const frontend = await browser.newPage();
  try {
    assert.equal((await frontend.goto(front.href)).status(), 200);
    assert.ok(await frontend.locator('.block-editor_wrap').getByText(target + suffix, { exact: true }).isVisible());
    for (const width of [375, 1380]) {
      await frontend.setViewportSize({ width, height: 900 });
      const scope = frontend.locator('.block-editor_wrap').first();
      await scope.evaluate(el => el.ownerDocument.fonts.ready);
      const measured = await collectHeadings(scope);
      assert.ok(measured.headings.every(h => !h.missing));
      assert.deepEqual(measured.headings.map(h => h.fontSize), width >= 768 ? ['30px', '24px', '18px'] : ['24px', '22px', '18px']);
      assert.ok(measured.headings.every(h =>
        Math.abs(h.width - measured.headings[0].width) <= 1 &&
        Math.abs(h.left - measured.headings[0].left) <= 1
      ), JSON.stringify(measured.headings));
      assert.ok(!measured.sheets.some(sheet => /\/css\/editor-content\.css(?:\?|$)/.test(sheet.href)),
        'editor-only CSS must not leak onto the frontend');
      const fonts = await collectFonts(scope);
      console.log(JSON.stringify({ nativeFrontendFontAssets: 'MEASURED', width, fonts }));
      assertFontAssets(fonts);
      await assertPathIcons(scope);
      await frontend.screenshot({ path: 'form-qa-results/native-front-path-icons-' + width + '.png' });
      console.log(JSON.stringify({ nativeFrontendPathIcons: 'PASS', width }));
      await scope.locator('.wp-block-button__link').first().scrollIntoViewIfNeeded();
      await frontend.screenshot({ path: 'form-qa-results/native-parts-front-fonts-' + width + '.png' });
      console.log(JSON.stringify({ nativeFrontendHeadingEvidence: 'PASS', width, measured }));
      await scope.locator('h2').filter({ hasText: '大見出しとテキストの検証' }).scrollIntoViewIfNeeded();
      await frontend.screenshot({ path: 'form-qa-results/native-parts-front-heading-' + width + '.png' });
    }
  } finally {
    await frontend.close();
  }
  console.log(JSON.stringify({ nativePartsEditor: 'PASS', engine: 'chromium', counts: after.counts, invalid: after.invalid.length, edited: true, saved: true, reopened: true, frontend: true }));
  // Use the already seeded disposable gallery page, never a production post.
  // This exercises the registered Gutenberg blocks and the real editor canvas,
  // independently of the anonymous frontend gallery/lightbox tests.
  const galleryPages = await page.evaluate(() => wp.apiFetch({
    path: '/wp/v2/pages?search=JWSNJ%20Gallery%20QA&status=publish&per_page=20&_fields=id,title'
  }));
  const matches = galleryPages.filter(post => post.title.rendered === 'JWSNJ Gallery QA');
  assert.equal(matches.length, 1, 'expected one disposable gallery QA page');
  const galleryId = Number(matches[0].id);
  assert.ok(Number.isSafeInteger(galleryId) && galleryId > 0 && galleryId !== id);
  const galleryEditorUrl = new URL(editorUrl);
  galleryEditorUrl.searchParams.set('post', String(galleryId));
  const openGallery = async () => {
    await page.goto(galleryEditorUrl.href, { waitUntil: 'load' });
    await page.waitForFunction(galleryId => {
      const editor = wp.data.select('core/editor');
      const blocks = wp.data.select('core/block-editor').getBlocks();
      return Number(editor?.getCurrentPostId()) === galleryId &&
        blocks.some(block => block.name === 'core/gallery');
    }, galleryId, { timeout: 60000 });
    assert.equal(await page.evaluate(() => wp.data.select('core/editor').getEditedPostAttribute('title')), 'JWSNJ Gallery QA');
  };
  await page.setViewportSize({ width: 1380, height: 900 });
  await openGallery();
  const galleryBefore = await inspect();
  console.log(JSON.stringify({ galleryEditorBefore: 'MEASURED', counts: galleryBefore.counts, invalid: galleryBefore.invalid }));
  assert.deepEqual(galleryBefore.invalid, []);
  assert.equal(galleryBefore.counts['core/gallery'], 2);
  assert.equal(galleryBefore.counts['core/image'], 5);
  assert.equal(galleryBefore.counts['core/media-text'], 1);
  assert.ok(galleryBefore.content.includes('qa-large-navigation-reference') &&
    galleryBefore.content.includes('qa-navigation-end'), 'not the seeded gallery fixture');
  const galleryCanvas = async () => await frame.count()
    ? page.frameLocator('iframe[name="editor-canvas"]').locator('.editor-styles-wrapper').first()
    : page.locator('.editor-styles-wrapper').first();
  const captionLabel = '画像との間隔20px。中央揃え。';
  const captionSuffix = '・画像保存QA';
  const firstGallery = (await galleryCanvas()).locator('[data-type="core/gallery"]').first();
  const caption = firstGallery.locator('figcaption[contenteditable="true"]').filter({ hasText: captionLabel });
  await caption.waitFor({ state: 'visible' });
  assert.equal(await caption.count(), 1);
  await caption.click();
  await caption.press('End');
  await page.keyboard.insertText(captionSuffix);
  await page.waitForFunction(value => wp.data.select('core/editor').getEditedPostContent().includes(value), captionLabel + captionSuffix);
  await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
  await page.waitForFunction(() => {
    const editor = wp.data.select('core/editor');
    return !editor.isSavingPost() && editor.didPostSaveRequestSucceed();
  }, null, { timeout: 30000 });
  await openGallery();
  const galleryAfter = await inspect();
  assert.deepEqual(galleryAfter.invalid, []);
  assert.deepEqual(galleryAfter.counts, galleryBefore.counts);
  assert.ok(galleryAfter.content.includes(captionLabel + captionSuffix));
  // Capture the actual content document; editor shell width is not its viewport.
  // Record style differences explicitly. Editor-native control wrappers can
  // differ from front markup, so diagnose before changing theme CSS.
  for (const width of [1380, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    const canvas = await galleryCanvas();
    await canvas.waitFor({ state: 'visible' });
    await canvas.evaluate(el => el.ownerDocument.fonts.ready);
    const galleries = canvas.locator('[data-type="core/gallery"]');
    assert.equal(await galleries.count(), 2);
    const media = canvas.locator('[data-type="core/media-text"]');
    assert.equal(await media.count(), 1);
    const evidence = await canvas.evaluate(el => {
      const win = el.ownerDocument.defaultView;
      const measure = node => {
        if (!node) return null;
        const s = win.getComputedStyle(node);
        const r = node.getBoundingClientRect();
        return { tag: node.tagName, className: node.className, width: r.width, height: r.height,
          display: s.display, gap: s.gap, rowGap: s.rowGap, columnGap: s.columnGap, columns: s.gridTemplateColumns, inlineStyle: node.getAttribute('style'), fontSize: s.fontSize,
          fontFamily: s.fontFamily, lineHeight: s.lineHeight, color: s.color,
          radius: s.borderRadius, ratio: s.aspectRatio, fit: s.objectFit,
          overflow: s.overflow, textAlign: s.textAlign };
      };
      return {
        viewport: win.innerWidth, desktopMedia: win.matchMedia('(min-width: 48rem)').matches,
        galleries: [...el.querySelectorAll('[data-type="core/gallery"]')].map(g => ({
          block: measure(g), images: [...g.querySelectorAll('img')].map(measure),
          captions: [...g.querySelectorAll('figcaption')].map(measure)
        })),
        media: [...el.querySelectorAll('[data-type="core/media-text"]')].map(m => ({
          block: measure(m), image: measure(m.querySelector('img')),
          copy: measure(m.querySelector('.wp-block-media-text__content'))
        }))
      };
    });
    console.log(JSON.stringify({ galleryEditorCanvas: 'MEASURED_NOT_VISUAL_ACCEPTANCE', shellWidth: width, evidence }));
    assert.deepEqual(evidence.galleries.map(g => g.images.length), [2, 3]);
    assert.deepEqual(evidence.galleries.map(g => g.captions.length), [2, 3]);
    assert.ok(evidence.media[0]?.image && evidence.media[0]?.copy);
    for (const [index, gallery] of (await galleries.all()).entries()) {
      await gallery.scrollIntoViewIfNeeded();
      await gallery.screenshot({ path: 'form-qa-results/gallery-editor-' + width + '-' + index + '.png' });
    }
    await media.scrollIntoViewIfNeeded();
    await media.screenshot({ path: 'form-qa-results/media-text-editor-' + width + '.png' });
    // Inspect the actual canvas cascade, including generated per-block CSS.
    // Keep this evidence even if the strict layout assertions below fail.
    const gapCascade = await galleries.nth(1).evaluate(el => {
      const doc = el.ownerDocument;
      const win = doc.defaultView;
      const style = win.getComputedStyle(el);
      const names = ['gap', 'row-gap', 'column-gap', '--wp--style--gallery-gap-default',
        '--wp--style--unstable-gallery-gap'];
      const matches = [];
      const visit = (rules, source, conditions = []) => {
        for (const rule of rules) {
          if (rule.selectorText && rule.style) {
            try {
              if (!el.matches(rule.selectorText)) continue;
            } catch { continue; }
            const declarations = Object.fromEntries(names.flatMap(name => {
              const value = rule.style.getPropertyValue(name);
              return value ? [[name, value + (rule.style.getPropertyPriority(name) ? ' !important' : '')]] : [];
            }));
            if (Object.keys(declarations).length) matches.push({ source, conditions, selector: rule.selectorText, declarations });
          } else if (rule.cssRules) {
            if (rule.type === win.CSSRule.MEDIA_RULE && !win.matchMedia(rule.conditionText).matches) continue;
            if (rule.type === win.CSSRule.SUPPORTS_RULE && !win.CSS.supports(rule.conditionText)) continue;
            visit(rule.cssRules, source, [...conditions, rule.conditionText || rule.name || rule.constructor.name]);
          }
        }
      };
      for (const sheet of doc.styleSheets) {
        try { visit(sheet.cssRules, sheet.href || sheet.ownerNode?.id || 'inline'); } catch { /* inaccessible CSSOM */ }
      }
      return { viewport: win.innerWidth, computed: Object.fromEntries(names.map(name => [name, style.getPropertyValue(name)])), matches };
    });
    console.log(JSON.stringify({ galleryEditorGapCascade: 'MEASURED', shellWidth: width, gapCascade }));
    const near = (a, b) => Math.abs(a - b) <= 1;
    for (const [index, g] of evidence.galleries.entries()) {
      const expectedColumns = evidence.desktopMedia ? index + 2 : index + 1;
      const expectedColumnGap = !evidence.desktopMedia && index === 1 ? 15 : 40;
      assert.equal(g.block.columns.split(' ').length, expectedColumns, JSON.stringify(g));
      assert.ok(near(parseFloat(g.block.rowGap), 40) && near(parseFloat(g.block.columnGap), expectedColumnGap), JSON.stringify(g));
      const expectedImageWidth = (g.block.width - (expectedColumns - 1) * expectedColumnGap) / expectedColumns;
      assert.ok(g.images.every(img => near(img.width, expectedImageWidth) && near(img.height, img.width * 2 / 3)), JSON.stringify(g));
      assert.ok(g.captions.every(cap => cap.fontSize === (evidence.desktopMedia ? '14px' : '12px') && cap.textAlign === 'center'), JSON.stringify(g));
    }
    const m = evidence.media[0];
    const expectedMediaWidth = evidence.desktopMedia ? (m.block.width - 40) * 410 / 920 : m.block.width;
    const expectedCopyWidth = evidence.desktopMedia ? (m.block.width - 40) * 510 / 920 : m.block.width;
    assert.ok(near(m.image.width, expectedMediaWidth) && near(m.copy.width, expectedCopyWidth), JSON.stringify(m));
    // Exercise a real non-default native width; do not suppress editor-owned resizing.
    if (evidence.desktopMedia) {
      const clientId = await media.getAttribute('data-block');
      const readAttrs = () => page.evaluate(id => wp.data.select('core/block-editor').getBlockAttributes(id), clientId);
      const original = await readAttrs();
      assert.equal(original.mediaWidth, 50);
      const setWidth = value => page.evaluate(({ id, value }) => wp.data.dispatch('core/block-editor').updateBlockAttributes(id, { mediaWidth: value }), { id: clientId, value });
      try {
        await setWidth(60);
        await media.locator('xpath=self::*[contains(@style, "60%")]').waitFor({ state: 'attached' });
        const custom = await media.evaluate(el => {
          const win = el.ownerDocument.defaultView;
          return { width: el.getBoundingClientRect().width, image: el.querySelector('img').getBoundingClientRect().width,
            tracks: win.getComputedStyle(el).gridTemplateColumns };
        });
        assert.ok(near(custom.image, custom.width * 0.6), JSON.stringify(custom));
        assert.equal((await readAttrs()).mediaWidth, 60);
      } finally {
        await setWidth(original.mediaWidth);
      }
      await media.locator('xpath=self::*[contains(@style, "50%")]').waitFor({ state: 'attached' });
      assert.ok(near(await media.locator('img').evaluate(el => el.getBoundingClientRect().width), expectedMediaWidth));
    }
    // Inspect the native spacing support and exercise a real block attribute
    // rather than manufacturing an inline style on the DOM.
    const customGallery = galleries.nth(1);
    const galleryClientId = await customGallery.getAttribute('data-block');
    const nativeSpacing = await page.evaluate(id => ({
      support: wp.blocks.getBlockType('core/gallery').supports?.spacing?.blockGap,
      style: wp.data.select('core/block-editor').getBlockAttributes(id).style
    }), galleryClientId);
    console.log(JSON.stringify({ galleryEditorSpacingSupport: 'MEASURED', shellWidth: width, nativeSpacing }));
    if (nativeSpacing.support) {
      const setStyle = style => page.evaluate(({ id, style }) =>
        wp.data.dispatch('core/block-editor').updateBlockAttributes(id, { style }), { id: galleryClientId, style });
      const original = nativeSpacing.style;
      try {
        await setStyle({ ...original, spacing: { ...original?.spacing, blockGap: '24px' } });
        const result = await customGallery.evaluate(el => {
          const read = () => {
            const s = el.ownerDocument.defaultView.getComputedStyle(el);
            return { row: s.rowGap, column: s.columnGap, inline: el.getAttribute('style'),
              coreGap: s.getPropertyValue('--wp--style--unstable-gallery-gap') };
          };
          return new Promise(resolve => {
            let remaining = 120;
            const sample = () => {
              const result = read();
              if ((result.row === '24px' && result.column === '24px') || --remaining === 0) resolve(result);
              else el.ownerDocument.defaultView.requestAnimationFrame(sample);
            };
            sample();
          });
        });
        console.log(JSON.stringify({ galleryEditorCustomGap: 'MEASURED', shellWidth: width, result }));
        assert.equal(result.row, '24px', JSON.stringify(result));
        assert.equal(result.column, '24px', JSON.stringify(result));
      } finally {
        await setStyle(original ?? {});
      }
      const restored = await customGallery.evaluate(el => new Promise(resolve => {
        const win = el.ownerDocument.defaultView;
        const expectedColumn = win.matchMedia('(min-width: 48rem)').matches ? '40px' : '15px';
        let remaining = 120;
        const sample = () => {
          const s = win.getComputedStyle(el);
          const result = { row: s.rowGap, column: s.columnGap };
          if ((result.row === '40px' && result.column === expectedColumn) || --remaining === 0) resolve(result);
          else win.requestAnimationFrame(sample);
        };
        sample();
      }));
      assert.deepEqual(restored, { row: '40px', column: evidence.desktopMedia ? '40px' : '15px' });
      console.log(JSON.stringify({ galleryEditorGapRestored: 'PASS', shellWidth: width, restored }));
    }
    console.log(JSON.stringify({ galleryEditorLayout: 'PASS', shellWidth: width, canvasWidth: evidence.viewport }));

  }
  // Native media-text editor settings must survive serialization, reload and
  // actual frontend rendering, not merely change the editor's inline tracks.
  // This is the disposable Gallery QA page, never a school CMS record.
  const mediaAttrs = () => page.evaluate(() => {
    const block = wp.data.select('core/block-editor').getBlocks().find(b => b.name === 'core/media-text');
    if (!block) throw new Error('missing media-text fixture');
    const { mediaPosition, mediaWidth, isStackedOnMobile, mediaId, verticalAlignment } = block.attributes;
    return { mediaPosition, mediaWidth, isStackedOnMobile, mediaId, verticalAlignment: verticalAlignment ?? null };
  });
  const originalMedia = await mediaAttrs();
  assert.equal(originalMedia.mediaPosition, 'left');
  assert.equal(originalMedia.mediaWidth, 50);
  assert.equal(originalMedia.isStackedOnMobile, true);
  const changeMedia = attrs => page.evaluate(attrs => {
    const block = wp.data.select('core/block-editor').getBlocks().find(b => b.name === 'core/media-text');
    wp.data.dispatch('core/block-editor').updateBlockAttributes(block.clientId, {
      ...attrs, verticalAlignment: attrs.verticalAlignment ?? undefined
    });
  }, attrs);
  const saveGallery = async () => {
    await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
    await page.waitForFunction(() => {
      const editor = wp.data.select('core/editor');
      return !editor.isSavingPost() && editor.didPostSaveRequestSucceed();
    }, null, { timeout: 30000 });
  };
  const mediaFront = await browser.newPage({ viewport: { width: 1380, height: 900 }, reducedMotion: 'reduce' });
  await mediaFront.route('**/*', route => new URL(route.request().url()).origin === front.origin ? route.continue() : route.abort());
  try {
    const changed = { ...originalMedia, mediaPosition: 'right', mediaWidth: 60 };
    await changeMedia(changed);
    assert.deepEqual(await mediaAttrs(), changed);
    await saveGallery();
    await openGallery();
    assert.deepEqual(await mediaAttrs(), changed);
    const reopened = await inspect();
    assert.deepEqual(reopened.invalid, []);
    assert.deepEqual(reopened.counts, galleryBefore.counts);
    const galleryUrl = new URL(front);
    galleryUrl.searchParams.set('page_id', String(galleryId));
    assert.equal((await mediaFront.goto(galleryUrl.href, { waitUntil: 'load' })).status(), 200);
    const block = mediaFront.locator('.block-editor_wrap .wp-block-media-text');
    assert.equal(await block.count(), 1);
    assert.ok(await block.evaluate(el => el.classList.contains('has-media-on-the-right') && el.classList.contains('is-stacked-on-mobile')));
    const photo = block.locator('.wp-block-media-text__media img');
    await photo.scrollIntoViewIfNeeded();
    await photo.evaluate(img => img.decode());
    for (const width of [375, 767, 768, 1380]) {
      await mediaFront.setViewportSize({ width, height: 900 });
      await mediaFront.evaluate(() => document.fonts.ready);
      const m = await block.evaluate(el => {
        const rect = node => {
          const r = node.getBoundingClientRect();
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
        };
        const figure = el.querySelector('.wp-block-media-text__media');
        const copy = el.querySelector('.wp-block-media-text__content');
        const img = figure.querySelector('img');
        const style = getComputedStyle(img);
        return { outer: rect(el), figure: rect(figure), image: rect(img), copy: rect(copy),
          columns: getComputedStyle(el).gridTemplateColumns, inline: el.getAttribute('style'),
          fit: style.objectFit, radius: style.borderRadius, natural: img.naturalWidth,
          copyFits: copy.scrollWidth <= copy.clientWidth + 1 };
      });
      await block.screenshot({ path: 'form-qa-results/media-text-saved-right-' + width + '.png',
        style: '#global_header { visibility: hidden !important; }' });
      const near = (a, b) => Math.abs(a - b) <= 1;
      assert.ok(m.natural > 0 && m.copyFits && m.fit === 'cover' && m.radius === '5px' &&
        near(m.image.width, m.figure.width) && near(m.image.height, m.image.width * 273 / 410), JSON.stringify({width,m}));
      if (width >= 768) {
        assert.ok(near(m.figure.width, m.outer.width * 0.6) &&
          near(m.figure.left - m.copy.right, 40) &&
          near(m.copy.left, m.outer.left) && near(m.figure.right, m.outer.right), JSON.stringify({width,m}));
      } else {
        assert.ok(near(m.figure.width, m.outer.width) && near(m.copy.width, m.outer.width) &&
          near(m.copy.top - m.figure.bottom, 40), JSON.stringify({width,m}));
      }
      console.log(JSON.stringify({ mediaTextSavedRight: 'PASS', width, m }));
    }
    // Preserve native opt-out of mobile stacking and explicit vertical alignment.
    // Figma specifies the default top-aligned stacked layout, not these variants.
    for (const alignment of ['center', 'bottom']) {
      const variant = { ...originalMedia, isStackedOnMobile: false, verticalAlignment: alignment };
      await changeMedia(variant);
      await saveGallery();
      await openGallery();
      assert.deepEqual(await mediaAttrs(), variant);
      const reopenedVariant = await inspect();
      assert.deepEqual(reopenedVariant.invalid, []);
      assert.deepEqual(reopenedVariant.counts, galleryBefore.counts);
      assert.equal((await mediaFront.goto(galleryUrl.href, { waitUntil: 'load' })).status(), 200);
      assert.equal(await block.count(), 1);
      await photo.scrollIntoViewIfNeeded();
      await photo.evaluate(img => img.decode());
      let unequalRows = 0;
      for (const width of [320, 375, 767, 768, 1380]) {
        await mediaFront.setViewportSize({ width, height: 900 });
        await mediaFront.evaluate(() => document.fonts.ready);
        const m = await block.evaluate(el => {
          const rect = node => {
            const r = node.getBoundingClientRect();
            return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
          };
          const figure = el.querySelector('.wp-block-media-text__media');
          const copy = el.querySelector('.wp-block-media-text__content');
          const img = figure.querySelector('img');
          const style = getComputedStyle(img);
          return { outer: rect(el), figure: rect(figure), copy: rect(copy), image: rect(img),
            classes: [...el.classList], columns: getComputedStyle(el).gridTemplateColumns,
            natural: img.naturalWidth, fit: style.objectFit, radius: style.borderRadius,
            copyFits: copy.scrollWidth <= copy.clientWidth + 1,
            blockFits: el.scrollWidth <= el.clientWidth + 1 };
        });
        if (width === 375 || width === 1380) {
          await block.screenshot({ path: 'form-qa-results/media-text-nonstacked-' + alignment + '-' + width + '.png',
            style: '#global_header { visibility: hidden !important; }' });
        }
        const near = (a, b) => Math.abs(a - b) <= 1;
        const evidence = JSON.stringify({ alignment, width, m });
        assert.ok(m.classes.includes('is-vertically-aligned-' + alignment) &&
          !m.classes.includes('is-stacked-on-mobile'), evidence);
        assert.ok(m.natural > 0 && m.copyFits && m.blockFits && m.fit === 'cover' && m.radius === '5px' &&
          m.figure.width > 0 && m.copy.width > 0 &&
          near(m.figure.left, m.outer.left) && near(m.copy.right, m.outer.right) &&
          near(m.copy.left - m.figure.right, 40) &&
          near(m.image.width, m.figure.width) && near(m.image.height, m.image.width * 273 / 410), evidence);
        if (Math.abs(m.figure.height - m.copy.height) > 2) unequalRows++;
        assert.ok(alignment === 'center'
          ? near((m.figure.top + m.figure.bottom) / 2, (m.copy.top + m.copy.bottom) / 2)
          : near(m.figure.bottom, m.copy.bottom), evidence);
        console.log(JSON.stringify({ mediaTextNativeAlignment: 'PASS', alignment, width, m }));
      }
      assert.ok(unequalRows > 0, 'alignment fixture must exercise unequal child heights');
    }
  } finally {
    await mediaFront.close();
    await changeMedia(originalMedia);
    await saveGallery();
    await openGallery();
    assert.deepEqual(await mediaAttrs(), originalMedia);
    const restored = await inspect();
    assert.deepEqual(restored.invalid, []);
    assert.deepEqual(restored.counts, galleryBefore.counts);
    assert.ok(restored.content.includes(captionLabel + captionSuffix));
    console.log(JSON.stringify({ mediaTextSettingsRestored: 'PASS', originalMedia }));
  }

  const galleryFront = await browser.newPage();
  try {
    const galleryUrl = new URL(front);
    galleryUrl.searchParams.set('page_id', String(galleryId));
    assert.equal((await galleryFront.goto(galleryUrl.href)).status(), 200);
    const scope = galleryFront.locator('.block-editor_wrap');
    const galleries = scope.locator('.wp-block-gallery.has-nested-images');
    assert.equal(await galleries.count(), 2);
    assert.ok(await galleries.first().getByText(captionLabel + captionSuffix, { exact: true }).isVisible());
    assert.equal(await galleries.locator('figure.wp-block-image img').count(), 5);
    assert.equal(await scope.locator('.wp-block-media-text').count(), 1);
  } finally {
    await galleryFront.close();
  }
  console.log(JSON.stringify({ galleryEditorPersistence: 'PASS', invalid: galleryAfter.invalid.length, edited: true, saved: true, reopened: true, frontend: true }));
  // Flexible Table Block uses its own registered editor, not core/table.
  // Reuse the previously seeded, explicitly disposable page only.
  const tablePages = await page.evaluate(() => wp.apiFetch({
    path: '/wp/v2/pages?search=JWSNJ%20Tables%20QA&status=publish&per_page=20&_fields=id,title'
  }));
  const tableMatches = tablePages.filter(post => post.title.rendered === 'JWSNJ Tables QA');
  assert.equal(tableMatches.length, 1);
  const tableId = Number(tableMatches[0].id);
  assert.ok(Number.isSafeInteger(tableId) && tableId > 0 && tableId !== id && tableId !== galleryId);
  const tableEditorUrl = new URL(editorUrl);
  tableEditorUrl.searchParams.set('post', String(tableId));
  const openTables = async () => {
    await page.goto(tableEditorUrl.href, { waitUntil: 'load' });
    await page.waitForFunction(tableId => {
      const editor = window.wp?.data?.select('core/editor');
      const blocks = window.wp?.data?.select('core/block-editor')?.getBlocks();
      return Number(editor?.getCurrentPostId()) === tableId &&
        blocks?.filter(b => b.name === 'flexible-table-block/table').length === 3;
    }, tableId, { timeout: 60000 });
    assert.equal(await page.evaluate(() => wp.data.select('core/editor').getEditedPostAttribute('title')), 'JWSNJ Tables QA');
  };
  await page.setViewportSize({ width: 1380, height: 900 });
  await openTables();
  const tableBefore = await inspect();
  assert.deepEqual(tableBefore.invalid, []);
  assert.deepEqual(tableBefore.counts, { 'core/heading': 3, 'flexible-table-block/table': 3 });
  assert.ok(tableBefore.content.includes('is-scroll-on-mobile') &&
    tableBefore.content.includes('is-stacked-on-mobile') &&
    tableBefore.content.includes('padding:18px') &&
    tableBefore.content.includes('LongEditableCellWithoutSpaces'), 'wrong table fixture');
  const editorTables = async () => (await galleryCanvas()).locator('[data-type="flexible-table-block/table"]');
  for (const width of [1380, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    const blocks = await editorTables();
    assert.equal(await blocks.count(), 3);
    for (const [index, block] of (await blocks.all()).entries()) {
      await block.scrollIntoViewIfNeeded();
      const evidence = await block.evaluate(el => {
        const win = el.ownerDocument.defaultView;
        const measure = node => {
          const r = node.getBoundingClientRect();
          const s = win.getComputedStyle(node);
          return { width: r.width, height: r.height, client: node.clientWidth, scroll: node.scrollWidth,
            display: s.display, overflow: s.overflowX, font: s.fontSize, weight: s.fontWeight,
            lineHeight: s.lineHeight, padding: [s.paddingBlockStart, s.paddingInlineStart],
            border: s.borderTopWidth, background: s.backgroundColor, align: s.textAlign,
            explicitCenter: node.style.textAlign === 'center' || node.classList.contains('has-text-align-center') };
        };
        const t = el.querySelector('table');
        if (!t) return { viewport: win.innerWidth, table: null };
        return { viewport: win.innerWidth, block: measure(el), table: measure(t),
          headers: [...t.querySelectorAll('thead th')].map(measure),
          merged: [...t.querySelectorAll('td[colspan="2"]')].map(measure),
          cells: [...t.querySelectorAll('tbody td')].map(measure),
          explicitPadding: t.querySelector('td[style*="padding:18px"]') ?
            measure(t.querySelector('td[style*="padding:18px"]')) : null };
      });
      console.log(JSON.stringify({ tableEditorCanvas: 'MEASURED_NOT_VISUAL_ACCEPTANCE', shellWidth: width, index, evidence }));
      assert.ok(evidence.table, 'registered table must render in actual editor');
      assert.equal(evidence.headers.length, 4);
      assert.equal(evidence.merged.length, 2);
      // Plugin 3.9 edit() intentionally omits the responsive output classes
      // that save() emits. Keep all cells editable; validate front scroll and
      // stacking in parts-tables-browser-qa, not by forcing its CSS here.
      const expectedPadding = evidence.viewport >= 768 ? ['15px', '30px'] : ['12px', '20px'];
      const near = (a, b) => Math.abs(a - b) <= 2;
      assert.ok(near(evidence.table.width, evidence.block.width), JSON.stringify(evidence));
      assert.ok(evidence.cells.length === 6);
      for (const [i, cell] of [...evidence.headers, ...evidence.cells].entries()) {
        assert.deepEqual([cell.font, cell.weight, cell.lineHeight, cell.border, cell.align],
          ['15px', '400', '24px', '1px', cell.explicitCenter ? 'center' : 'left'], JSON.stringify(cell));
        assert.deepEqual(cell.padding, index === 1 && i === 7 ? ['18px', '18px'] : expectedPadding, JSON.stringify(cell));
        assert.ok(cell.scroll <= cell.client + 1, JSON.stringify(cell));
      }
      assert.ok(evidence.headers.every(cell => cell.background === 'rgb(242, 242, 242)'), JSON.stringify(evidence.headers));
      if (index !== 1) {
        assert.ok(evidence.headers.every(cell => near(cell.width, evidence.headers[0].width)), JSON.stringify(evidence.headers));
      }
      assert.ok(evidence.merged.every(cell => near(cell.width, evidence.headers[1].width + evidence.headers[2].width)), JSON.stringify(evidence));
      await block.screenshot({ path: 'form-qa-results/table-editor-' + width + '-' + index + '.png' });
      console.log(JSON.stringify({ tableEditorLayout: 'PASS', shellWidth: width, index, viewport: evidence.viewport }));
    }
  }
  await page.setViewportSize({ width: 1380, height: 900 });
  const firstTable = (await editorTables()).first();
  const firstHeader = firstTable.locator('thead th').first();
  await firstHeader.click();
  const cellEditor = firstHeader.locator('[contenteditable="true"]').or(firstHeader.locator('xpath=self::*[@contenteditable="true"]'));
  await cellEditor.waitFor({ state: 'visible' });
  assert.equal(await cellEditor.count(), 1, 'expected the native cell rich text editor');
  const cellSuffix = '・セル保存QA';
  await cellEditor.click();
  await cellEditor.press('End');
  await page.keyboard.insertText(cellSuffix);
  await page.waitForFunction(value => wp.data.select('core/editor').getEditedPostContent().includes(value), 'ヘッダーセル' + cellSuffix);
  await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
  await page.waitForFunction(() => {
    const editor = wp.data.select('core/editor');
    return !editor.isSavingPost() && editor.didPostSaveRequestSucceed();
  }, null, { timeout: 30000 });
  await openTables();
  const tableAfter = await inspect();
  assert.deepEqual(tableAfter.invalid, []);
  assert.deepEqual(tableAfter.counts, tableBefore.counts);
  assert.ok(tableAfter.content.includes('ヘッダーセル' + cellSuffix));
  const tableFront = await browser.newPage();
  try {
    const url = new URL(front);
    url.searchParams.set('page_id', String(tableId));
    assert.equal((await tableFront.goto(url.href)).status(), 200);
    const tables = tableFront.locator('.block-editor_wrap figure.wp-block-flexible-table-block-table');
    assert.equal(await tables.count(), 3);
    assert.equal(await tables.first().locator('thead th').first().innerText(), 'ヘッダーセル' + cellSuffix);
    assert.equal(await tables.first().locator('td[colspan="2"]').count(), 2);
    assert.equal(await tables.nth(1).locator('td[style*="padding:18px"]').count(), 1);
    assert.equal(await tables.nth(2).locator('table.is-stacked-on-mobile').count(), 1);
  } finally {
    await tableFront.close();
  }
  console.log(JSON.stringify({ tableEditorPersistence: 'PASS', invalid: tableAfter.invalid.length, edited: true, saved: true, reopened: true, frontend: true }));
  // Exercise the WordPress 7.0 legacy-block fallback in the actual editor.
  // This block exists only in the disposable browser session; never save it.
  await openEditor();
  const savedNative = await inspect();
  const legacyName = 'jwsnj-qa/legacy-canvas';
  let legacyPreview;
  try {
    const version = await page.evaluate(name => {
      wp.blocks.registerBlockType(name, {
        apiVersion: 2, title: 'QA legacy canvas', category: 'text',
        edit() {
          return wp.element.createElement('p', wp.blockEditor.useBlockProps(), 'QA legacy canvas');
        },
        save() {
          return wp.element.createElement('p', wp.blockEditor.useBlockProps.save(), 'QA legacy canvas');
        }
      });
      const store = wp.data.select('core/block-editor');
      const block = wp.blocks.createBlock(name);
      // The production inserter allowlist is not changed by this QA-only probe.
      wp.data.dispatch('core/block-editor').resetBlocks([...store.getBlocks(), block]);
      return wp.blocks.getBlockType(name)?.apiVersion;
    }, legacyName);
    assert.equal(version, 2);
    await page.waitForFunction(name => {
      const blocks = wp.data.select('core/block-editor').getBlocks();
      return blocks.some(block => block.name === name) &&
        !document.querySelector('iframe[name="editor-canvas"]') &&
        document.querySelector('.editor-styles-wrapper h2.wp-block-heading');
    }, legacyName, { timeout: 20000 });
    assert.equal((await inspect()).counts[legacyName], 1);
    legacyPreview = await probeDevicePreview('legacy-v2', false);
  } finally {
    // Reload instead of serializing the test-only block. Verify the stored
    // post is unchanged; no savePost is called in the legacy probe.
    await openEditor();
    const restoredNative = await inspect();
    assert.equal(restoredNative.content, savedNative.content);
    assert.deepEqual(restoredNative.invalid, savedNative.invalid);
    assert.deepEqual(restoredNative.counts, savedNative.counts);
  }
  // Do not prevent the existing independent editor fixtures from running.
  for (const { previewFailures, previewEvidence } of [nativePreview, legacyPreview]) {
    assert.deepEqual(previewFailures, [], 'actual WordPress device preview must retain theme styling');
    assert.equal(previewEvidence.length, 4);
    assert.ok(previewEvidence[0].viewport > previewEvidence[1].viewport &&
      previewEvidence[1].viewport > previewEvidence[2].viewport &&
      Math.abs(previewEvidence[0].viewport - previewEvidence[3].viewport) <= 1,
    'desktop/tablet/mobile/desktop must exercise distinct canvas widths and restore the original width');
  }
} finally {
  const activePage = browser.contexts()[0]?.pages()[0];
  if (activePage) await activePage.screenshot({ path: 'form-qa-results/native-parts-editor-final-state.png' }).catch(() => {});
  await browser.close();
}
