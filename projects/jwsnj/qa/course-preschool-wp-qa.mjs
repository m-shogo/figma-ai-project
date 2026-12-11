import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';

const urls = process.argv.slice(2).map(value => new URL(value));
assert.equal(urls.length, 2);
for (const url of urls) {
  assert.equal(url.protocol, 'http:');
  assert.equal(url.hostname, '127.0.0.1');
  assert.match(url.searchParams.get('page_id') || '', /^[1-9]\d*$/);
}
assert.equal(urls[0].origin, urls[1].origin);
assert.ok(process.env.CSS_QA_MODULE_ROOT);
const require = createRequire(process.env.CSS_QA_MODULE_ROOT + '/package.json');
const {chromium, firefox, webkit} = require('playwright');
const out = 'form-qa-results';
mkdirSync(out, {recursive:true});
const report = [], failures = [];
for (const [engine, type] of Object.entries({chromium, firefox, webkit})) {
  const browser = await type.launch();
  try {
    for (const width of [320, 375, 768, 1079, 1080, 1380]) {
      const page = await browser.newPage({viewport:{width,height:900}, reducedMotion:'reduce'});
      try {
        await page.route('**/*', route => new URL(route.request().url()).origin === urls[0].origin ? route.continue() : route.abort());
        assert.equal((await page.goto(urls[0].href,{waitUntil:'load'})).status(),200);
        await page.evaluate(() => document.fonts.ready);
        const root = page.locator('main.jwsnj_coursePreschool');
        assert.equal(await root.count(),1);
        assert.equal(await root.locator('h1').count(),1);
        assert.equal(await root.locator('.jwsnj_coursePreschool_content > section').count(),6);
        assert.equal(await root.locator('details').count(),1);
        assert.equal(await root.locator('a[href=""], img[src=""], img[src*="__course-qa-image"], img[src*="figma.com/api/mcp/asset"]').count(),0);
        const icons = root.locator('.jwsnj_courseIntro_link > img');
        assert.equal(await icons.count(),2);
        const iconMetrics = await icons.evaluateAll(async list => {
          await Promise.all(list.map(img => img.decode()));
          return list.map(img => ({src:img.getAttribute('src'),width:img.naturalWidth,height:img.naturalHeight}));
        });
        assert.ok(iconMetrics[0].src.endsWith('/images/top/ico_flow.svg'));
        assert.ok(iconMetrics[1].src.endsWith('/images/top/ico_fee.svg'));
        assert.ok(iconMetrics.every(img=>img.width>0 && img.height>0));
        const originalSize = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
        for (const scale of ([375,1380].includes(width) ? [1,1.5,2] : [1])) {
          const id = [engine,width,scale].join('-');
          await page.evaluate(size => { document.documentElement.style.fontSize = size + 'px'; }, originalSize * scale);
          const detail = root.locator('details');
          const summary = detail.locator('summary');
          // The only supplied official answer is initially open. Test actual theme's JS Escape path as well as native disclosure.
          if (await detail.getAttribute('open') === null) {
            await summary.focus();
            await page.keyboard.press('Enter');
          }
          assert.notEqual(await detail.getAttribute('open'),null);
          await summary.focus();
          await page.keyboard.press('Escape');
          assert.equal(await detail.getAttribute('open'),null,'theme Escape dismissal');
          assert.equal(await summary.evaluate(e=>e===document.activeElement),true);
          await page.keyboard.press('Space');
          assert.notEqual(await detail.getAttribute('open'),null);
          const metrics = await root.evaluate(e => ({
            width:e.clientWidth,scroll:e.scrollWidth,
            viewport:document.documentElement.clientWidth,
            documentScroll:document.documentElement.scrollWidth,
            overflow:[...e.querySelectorAll('.jwsnj_coursePreschool_content > section')].filter(s=>s.scrollWidth>s.clientWidth+1).map(s=>s.className),
            desktop:matchMedia('(min-width: 67.5rem)').matches,
            breadcrumbBorder:parseFloat(getComputedStyle(e.querySelector('.jwsnj_courseIntro > .module_breadCrumb')).borderTopWidth),
            questionInset:parseFloat(getComputedStyle(e.querySelector('summary')).paddingInlineStart),
            answerInset:parseFloat(getComputedStyle(e.querySelector('.wp-block-details__content')).paddingInlineStart)
          }));
          report.push({id,metrics});
          if ([375,1380].includes(width) && scale===1) await page.screenshot({path:out+'/preschool-wp-'+id+'.png',fullPage:true});
          assert.ok(metrics.scroll<=metrics.width+1,JSON.stringify(metrics));
          assert.deepEqual(metrics.overflow,[]);
          assert.ok(Math.abs(metrics.questionInset-metrics.answerInset)<=1);
          if (scale===1 && metrics.desktop) assert.equal(metrics.breadcrumbBorder,0);
          console.log(JSON.stringify({preschoolWP:'PASS',id,metrics}));
        }
        if (width===375) {
          assert.equal((await page.goto(urls[1].href,{waitUntil:'load'})).status(),200);
          assert.equal(await page.locator('main.jwsnj_coursePreschool input[type=password]').count(),1);
          assert.equal(await page.locator('.jwsnj_coursePreschool_content').count(),0);
          console.log(JSON.stringify({preschoolWP:'PASS',engine,protected:true}));
        }
      } catch(error) {
        failures.push({engine,width,error:String(error)});
        console.error(JSON.stringify({preschoolWP:'FAIL',engine,width,error:String(error)}));
        await page.screenshot({path:out+'/preschool-wp-fail-'+engine+'-'+width+'.png',fullPage:true}).catch(()=>{});
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
writeFileSync(out+'/preschool-wp.json',JSON.stringify({report,failures},null,2));
assert.deepEqual(failures,[]);
