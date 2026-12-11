import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const base = process.argv[2];
assert.match(base, /^http:\/\/127\.0\.0\.1:/);
for (const [query, expected, other] of [
  ['?year=2024', 'FiscalQAInsideMarch', 'FiscalQAInsideApril'],
  ['?year=2024&paged=2', 'FiscalQAInsideApril', 'FiscalQAInsideMarch'],
  ['?m=2024', 'FiscalQAInsideMarch', 'FiscalQAInsideApril'],
]) {
  const response = await fetch(base + '/' + query);
  assert.equal(response.status, 200, query);
  const html = await response.text();
  const title = html.match(/<title>([\s\S]*?)<\/title>/);
  assert.ok(title && /^2024年度(?:\s*\|)/.test(title[1]), query + ' title without unassigned posts-page fallback');
  assert.ok(!title[1].includes('FiscalQA'), query + ' must not use a result post title');
  assert.match(html, /class="gm_title"><span>2024年度<\/span>/, query + ' visual title');
  assert.match(html, /itemprop="name"[^>]*>2024年度<\/span>/, query + ' breadcrumb');
  const entries = [...html.matchAll(/<h2 class="title">([^<]*)<\/h2>/g)].map(m => m[1]);
  assert.deepEqual(entries, [expected], query + ' fiscal result');
  assert.ok(!entries.includes(other) && !entries.some(title => title.includes('Outside')));
  console.log(JSON.stringify({ query, fiscalYearRuntime: 'PASS', expected, title: title[1] }));
}


// Real category archives, not the synthetic CSS-probe markup. Reuse the
// Playwright install already present in the disposable WP runner.
const moduleRoot = process.env.CSS_QA_MODULE_ROOT || (process.env.RUNNER_TEMP && process.env.RUNNER_TEMP + '/css-qa');
assert.ok(moduleRoot, 'existing disposable WP browser module root required');
const { chromium, firefox, webkit } = createRequire(moduleRoot + '/package.json')('playwright');
const march = new URL('/?category_name=jwsnj-fiscal-qa-march', base);
const aprilLabel = '年度QA・四月 LongEditableCategoryWithoutSpaces1234567890LongEditableCategoryWithoutSpaces1234567890';
const marchLabel = '年度QA・三月';
const out = 'form-qa-results';
mkdirSync(out, { recursive: true });
const failures = [];
for (const [engineName, engine] of Object.entries({ chromium, firefox, webkit })) {
  const browser = await engine.launch();
  try {
    for (const width of [320,375,767,768,1079,1080,1380]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      try {
        await page.route('**/*', route => new URL(route.request().url()).origin === march.origin ? route.continue() : route.abort());
        assert.equal((await page.goto(march.href, { waitUntil: 'load' })).status(), 200);
        const archive = page.locator('main.global_contents > .jwsnj_newsArchive');
        const menu = archive.locator('.jwsnj_newsArchive_filterMenu');
        const summary = menu.locator('summary');
        const panel = menu.locator('ul');
        const rows = archive.locator('.module_newsList-01 h2.title');
        const state = () => menu.evaluate(el => ({native:el.open,open:el.dataset.open,expanded:el.querySelector('summary').getAttribute('aria-expanded'),inert:el.querySelector('ul').inert}));
        const opened = {native:true,open:'true',expanded:'true',inert:false};
        const closed = {native:false,open:'false',expanded:'false',inert:true};
        const awaitState = async expected => {
          await page.waitForFunction(expected => {
            const el = document.querySelector('.jwsnj_newsArchive_filterMenu');
            return el && el.open===expected.native && el.dataset.open===expected.open &&
              el.querySelector('summary').getAttribute('aria-expanded')===expected.expanded &&
              el.querySelector('ul').inert===expected.inert;
          }, expected);
          assert.deepEqual(await state(), expected);
        };
        const assertSelection = async (label,title) => {
          assert.equal(await archive.count(),1);
          assert.deepEqual(await rows.allTextContents(),[title]);
          assert.equal(await summary.locator('#jwsnj-news-category-value').textContent(),label);
          assert.deepEqual(await panel.locator('a[aria-current="page"]').allTextContents(),[label]);
        };
        await awaitState(closed);
        await assertSelection(marchLabel,'FiscalQAInsideMarch');
        await summary.scrollIntoViewIfNeeded();
        // Font and image layout must settle before comparing article position.
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].filter(img => !img.complete).map(img => new Promise(resolve => {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          })));
        });
        const rowY = () => rows.first().evaluate(el=>el.getBoundingClientRect().top + scrollY);
        const before = await rowY();
        await menu.evaluate(el=>{el.open=true;});
        await awaitState(opened);
        await page.evaluate(() => document.fonts.ready);
        assert.equal(await panel.evaluate(el=>getComputedStyle(el).position),'absolute');
        assert.ok(Math.abs(await rowY()-before)<=1,'category overlay changes article position');
        const april = panel.getByRole('link',{name:aprilLabel,exact:true});
        const href = await april.getAttribute('href');
        assert.ok(href && new URL(href,page.url()).origin===march.origin,'real WordPress category URL required');
        assert.ok(await april.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'long category option overflows');
        if(width===375||width===1380) await panel.screenshot({path:out+'/real-category-panel-'+engineName+'-'+width+'.png'});
        await april.focus();
        assert.equal(await april.evaluate(el=>el===document.activeElement),true);
        await page.keyboard.press('Escape');
        await awaitState(closed);
        assert.equal(await summary.evaluate(el=>el===document.activeElement),true);
        await page.keyboard.press('Enter');
        await awaitState(opened);
        await Promise.all([page.waitForURL(new URL(href,page.url()).href),april.click()]);
        await awaitState(closed);
        await assertSelection(aprilLabel,'FiscalQAInsideApril');
        assert.ok(await summary.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'selected long category overflows');
        if(width===375||width===1380) await summary.screenshot({path:out+'/real-category-selected-'+engineName+'-'+width+'.png'});
        console.log(JSON.stringify({realCategoryRuntime:'PASS',engine:engineName,width}));
      } catch(error) {
        const failure={engine:engineName,width,message:String(error),stack:error instanceof Error?error.stack:undefined};
        failures.push(failure);
        console.error(JSON.stringify({realCategoryRuntime:'FAIL',...failure}));
        await page.screenshot({path:out+'/real-category-failure-'+engineName+'-'+width+'.png'}).catch(()=>{});
      } finally { await page.close(); }
    }
    // Progressive enhancement: the same registered WordPress archive must
    // still expose real category links when scripting is disabled.
    for (const width of [375,1380]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, javaScriptEnabled: false });
      try {
        await page.route('**/*', route => new URL(route.request().url()).origin === march.origin ? route.continue() : route.abort());
        assert.equal((await page.goto(march.href, { waitUntil: 'load' })).status(), 200);
        const archive = page.locator('main.global_contents > .jwsnj_newsArchive');
        const menu = archive.locator('.jwsnj_newsArchive_filterMenu');
        const summary = menu.locator('summary');
        const panel = menu.locator('ul');
        const rows = archive.locator('.module_newsList-01 h2.title');
        assert.equal(await archive.count(), 1);
        assert.equal(await menu.getAttribute('data-motion'), null, 'native-only route must not be enhanced');
        assert.equal(await menu.getAttribute('open'), null);
        assert.deepEqual(await rows.allTextContents(), ['FiscalQAInsideMarch']);
        assert.equal(await summary.locator('#jwsnj-news-category-value').textContent(), marchLabel);
        assert.deepEqual(await panel.locator('a[aria-current="page"]').allTextContents(), [marchLabel]);
        const april = panel.locator('a').filter({ hasText: aprilLabel });
        assert.equal(await april.count(), 1);
        assert.equal(await april.isVisible(), false);
        await summary.focus();
        assert.equal(await summary.evaluate(el => el === document.activeElement), true);
        await summary.press('Enter');
        assert.notEqual(await menu.getAttribute('open'), null);
        assert.equal(await april.isVisible(), true);
        assert.equal(await panel.evaluate(el => getComputedStyle(el).position), 'absolute');
        assert.ok(await april.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'native-only long category overflows');
        await panel.screenshot({path:out+'/real-category-native-panel-'+engineName+'-'+width+'.png'});
        await summary.press('Enter');
        assert.equal(await menu.getAttribute('open'), null);
        assert.equal(await april.isVisible(), false);
        await summary.click();
        assert.notEqual(await menu.getAttribute('open'), null);
        const href = await april.getAttribute('href');
        assert.ok(href && new URL(href,page.url()).origin === march.origin);
        await april.focus();
        assert.equal(await april.evaluate(el => el === document.activeElement), true);
        await Promise.all([page.waitForURL(new URL(href,page.url()).href),april.press('Enter')]);
        assert.equal(await menu.getAttribute('open'), null);
        assert.equal(await menu.getAttribute('data-motion'), null);
        assert.equal(await summary.locator('#jwsnj-news-category-value').textContent(), aprilLabel);
        assert.deepEqual(await panel.locator('a[aria-current="page"]').allTextContents(), [aprilLabel]);
        assert.deepEqual(await rows.allTextContents(), ['FiscalQAInsideApril']);
        assert.ok(await summary.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'native-only selected category overflows');
        await summary.screenshot({path:out+'/real-category-native-selected-'+engineName+'-'+width+'.png'});
        console.log(JSON.stringify({realCategoryNativeFallback:'PASS',engine:engineName,width}));
      } catch (error) {
        const failure = {engine:engineName,width,mode:'native-only',message:String(error),stack:error instanceof Error?error.stack:undefined};
        failures.push(failure);
        console.error(JSON.stringify({realCategoryNativeFallback:'FAIL',...failure}));
        await page.screenshot({path:out+'/real-category-native-failure-'+engineName+'-'+width+'.png'}).catch(()=>{});
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
}
assert.equal(failures.length,0,JSON.stringify(failures));
