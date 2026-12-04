// Disposable native support fixture only. Check the real block store, not DOM edits.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const front = new URL(process.argv[2]);
assert.equal(front.hostname, '127.0.0.1');
assert.equal(front.protocol, 'http:');
assert.equal(process.env.JWSNJ_PARTS_QA_DISPOSABLE, '1');
const id = Number(front.searchParams.get('page_id'));
assert.ok(Number.isSafeInteger(id) && id > 0);
assert.ok(process.env.QA_WP_ADMIN_USER && process.env.QA_WP_ADMIN_PASSWORD);
assert.ok(process.env.CSS_QA_MODULE_ROOT);
const require = createRequire(resolve(process.env.CSS_QA_MODULE_ROOT, 'package.json'));
const { chromium } = require('playwright');
const title = 'JWSNJ Native Text List Support QA';
const editorUrl = new URL('/wp-admin/post.php', front);
editorUrl.searchParams.set('post', String(id));
editorUrl.searchParams.set('action', 'edit');
const output = 'form-qa-results';
mkdirSync(output, { recursive: true });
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
    await page.waitForFunction(postId => {
      const editor = window.wp?.data?.select('core/editor');
      const blocks = window.wp?.data?.select('core/block-editor');
      return Number(editor?.getCurrentPostId()) === postId && blocks?.getBlocks().length === 5;
    }, id, { timeout: 60000 });
    assert.equal(await page.evaluate(() => wp.data.select('core/editor').getEditedPostAttribute('title')), title);
  };
  const inspect = () => page.evaluate(() => {
    const all = wp.data.select('core/block-editor').getBlocks();
    const flat = list => list.flatMap(block => [block, ...flat(block.innerBlocks || [])]);
    const blocks = flat(all);
    const counts = {};
    for (const block of blocks) counts[block.name] = (counts[block.name] || 0) + 1;
    const byAnchor = anchor => blocks.find(block => block.attributes.anchor === anchor);
    const paragraph = byAnchor('qa-native-support-color');
    const background = byAnchor('qa-native-support-background');
    const list = byAnchor('qa-native-support-list');
    const nested = list?.innerBlocks[0]?.innerBlocks.find(block => block.name === 'core/list');
    const read = block => block && ({ id: block.clientId, attributes: block.attributes });
    return {
      counts,
      invalid: blocks.filter(block => block.isValid === false || !wp.blocks.getBlockType(block.name)).map(block => block.name),
      paragraph: read(paragraph), background: read(background), list: read(list), nested: read(nested),
    };
  });
  const check = (data, expected) => {
    assert.deepEqual(data.invalid, [], 'invalid or unregistered block');
    assert.deepEqual(data.counts, { 'core/paragraph': 4, 'core/list': 2, 'core/list-item': 3 });
    assert.equal(data.paragraph.attributes.style.color.text, expected.paragraph);
    assert.equal(data.paragraph.attributes.fontSize, expected.size);
    assert.equal(data.background.attributes.style.color.text, '#ffffff');
    assert.equal(data.background.attributes.style.color.background, '#24364a');
    assert.equal(data.background.attributes.fontSize, 'small');
    assert.equal(data.list.attributes.ordered, true);
    assert.equal(data.list.attributes.start, expected.start);
    assert.equal(data.list.attributes.style.color.text, expected.list);
    assert.equal(data.nested.attributes.style.color.text, expected.nested);
  };
  await openEditor();
  const welcome = page.getByRole('heading', { name: 'Welcome to the editor', exact: true });
  const visible = await welcome.waitFor({ state: 'visible', timeout: 5000 }).then(() => true, error => {
    if (error.name !== 'TimeoutError') throw error;
    return false;
  });
  if (visible) {
    const dialog = page.locator('.components-modal__frame').filter({ has: welcome });
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
  }
  const before = await inspect();
  check(before, { paragraph: '#185a91', size: 'large', list: '#185a91', nested: '#803c71', start: 10 });
  const expected = { paragraph: '#326487', size: 'medium', list: '#704820', nested: '#215b42', start: 12 };
  // Mutate registered block attributes through Gutenberg, not HTML or REST writes.
  await page.evaluate(({ before, expected }) => {
    const dispatch = wp.data.dispatch('core/block-editor');
    const style = (block, color) => ({ ...block.attributes.style, color: { ...block.attributes.style.color, text: color } });
    dispatch.updateBlockAttributes(before.paragraph.id, { style: style(before.paragraph, expected.paragraph), fontSize: expected.size });
    dispatch.updateBlockAttributes(before.list.id, { style: style(before.list, expected.list), start: expected.start });
    dispatch.updateBlockAttributes(before.nested.id, { style: style(before.nested, expected.nested) });
  }, { before, expected });
  await page.waitForFunction(() => wp.data.select('core/editor').isEditedPostDirty());
  check(await inspect(), expected);
  await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
  await page.waitForFunction(() => {
    const editor = wp.data.select('core/editor');
    return !editor.isSavingPost() && editor.didPostSaveRequestSucceed() && !editor.isEditedPostDirty();
  }, null, { timeout: 30000 });
  await openEditor();
  check(await inspect(), expected);
  for (const width of [1380, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    const frame = page.locator('iframe[name="editor-canvas"]');
    const root = await frame.count()
      ? page.frameLocator('iframe[name="editor-canvas"]').locator('.editor-styles-wrapper').first()
      : page.locator('.editor-styles-wrapper').first();
    await root.waitFor({ state: 'visible' });
    await page.screenshot({ path: `${output}/native-support-editor-reopened-${width}.png` });
  }
  // Use a new logged-out page: saved data must reach the public frontend.
  const publicPage = await browser.newPage({ viewport: { width: 375, height: 900 } });
  try {
    await publicPage.route('**/*', route => new URL(route.request().url()).origin === front.origin ? route.continue() : route.abort());
    assert.equal((await publicPage.goto(front.href, { waitUntil: 'load' })).status(), 200);
    const data = await publicPage.locator('.block-editor_wrap').evaluate(root => {
      const paragraph = root.querySelector('#qa-native-support-color');
      const background = root.querySelector('#qa-native-support-background');
      const list = root.querySelector('#qa-native-support-list');
      const item = list.firstElementChild;
      return {
        paragraph: getComputedStyle(paragraph).color,
        size: paragraph.classList.contains('has-medium-font-size'),
        background: getComputedStyle(background).backgroundColor,
        start: list.getAttribute('start'),
        list: getComputedStyle(item).color,
        marker: getComputedStyle(item, '::marker').color,
        nested: getComputedStyle(item.querySelector('ul > li')).color,
      };
    });
    assert.deepEqual(data, { paragraph: 'rgb(50, 100, 135)', size: true, background: 'rgb(36, 54, 74)', start: '12', list: 'rgb(112, 72, 32)', marker: 'rgb(112, 72, 32)', nested: 'rgb(33, 91, 66)' });
    await publicPage.locator('.block-editor_wrap').screenshot({ path: `${output}/native-support-editor-saved-front-375.png` });
  } finally {
    await publicPage.close();
  }
  console.log(JSON.stringify({ nativeSupportEditorPersistence: 'PASS', counts: before.counts, expected, reopened: true, frontend: true }));
} finally {
  await browser.close();
}
