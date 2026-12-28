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
const chromeOnly = process.env.PRESCHOOL_QA_SCOPE === 'chrome';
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
        if (chromeOnly) {
          assert.equal(await page.locator('#global_header').count(),1);
          assert.equal(await page.locator('#global_footer').count(),1);
          assert.equal(await page.locator('main.jwsnj_coursePreschool').count(),1);
          const chrome = await page.evaluate(() => ({
            scroll: document.documentElement.scrollWidth,
            client: document.documentElement.clientWidth,
            header: document.querySelector('#global_header')?.getBoundingClientRect().height || 0,
            footer: document.querySelector('#global_footer')?.getBoundingClientRect().height || 0,
          }));
          assert.ok(chrome.header > 0 && chrome.footer > 0, JSON.stringify(chrome));
          assert.ok(chrome.scroll <= chrome.client + 1, JSON.stringify(chrome));
          report.push({engine, width, chrome});
          console.log(JSON.stringify({preschoolChrome:'PASS', engine, width, chrome}));
          continue;
        }
        const root = page.locator('main.jwsnj_coursePreschool');
        assert.equal(await root.count(),1);
        assert.equal(await root.locator('h1').count(),1);
        assert.equal(await root.locator('.jwsnj_coursePreschool_content > section').count(),6);
        assert.equal(await root.locator('details').count(),1);
        assert.equal(await root.locator('a[href=""], img[src=""], img[src*="__course-qa-image"], img[src*="figma.com/api/mcp/asset"]').count(),0);
        // Formal CTA destinations are not approved; the normal template must not fabricate them.
        assert.equal(await root.locator('.jwsnj_courseApplicants_button a').count(),2);
        assert.equal(await root.locator('.jwsnj_courseApplicants_button a[href], .jwsnj_courseApplicants_button a[tabindex]').count(),0);
        const icons = root.locator('.jwsnj_courseIntro_link > img');
        assert.equal(await icons.count(),2);
        const iconMetrics = await icons.evaluateAll(async list => {
          await Promise.all(list.map(img => img.decode()));
          return list.map(img => ({src:img.getAttribute('src'),width:img.naturalWidth,height:img.naturalHeight}));
        });
        assert.match(iconMetrics[0].src, /ico_flow(?:-\d+)?\.svg$/);
        assert.match(iconMetrics[1].src, /ico_fee(?:-\d+)?\.svg$/);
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
            faqHeadingFont:parseFloat(getComputedStyle(e.querySelector('.jwsnj_courseFaq_heading h2')).fontSize),
            faqHeadingHeight:e.querySelector('.jwsnj_courseFaq_heading').getBoundingClientRect().height,
            faqHeadingGap:e.querySelector('.jwsnj_courseFaq details').getBoundingClientRect().top-e.querySelector('.jwsnj_courseFaq_heading').getBoundingClientRect().bottom,
            faqCardGap:parseFloat(getComputedStyle(e.querySelector('.jwsnj_courseFaq_inner')).rowGap),
            questionInset:parseFloat(getComputedStyle(e.querySelector('summary')).paddingInlineStart),
            answerInset:parseFloat(getComputedStyle(e.querySelector('.wp-block-details__content')).paddingInlineStart)
          }));
          report.push({id,metrics});
          if ([375,1380].includes(width) && scale===1) await page.screenshot({path:out+'/preschool-wp-'+id+'.png',fullPage:true});
          assert.ok(metrics.scroll<=metrics.width+1,JSON.stringify(metrics));
          assert.deepEqual(metrics.overflow,[]);
          assert.ok(Math.abs(metrics.questionInset-metrics.answerInset)<=1);
          if (scale===1) {
            assert.equal(metrics.faqHeadingFont,metrics.desktop?32:24);
            assert.ok(metrics.faqHeadingHeight>=45.9);
            assert.ok(Math.abs(metrics.faqHeadingGap-(metrics.desktop?48:40))<=1);
            assert.equal(metrics.faqCardGap,24);
            if (metrics.desktop) assert.equal(metrics.breadcrumbBorder,0);
          }
          console.log(JSON.stringify({preschoolWP:'PASS',id,metrics}));
        }
        // Explicit local preview: same real template, all missing media slots filled.
        const previewURL = new URL(urls[0]);
        previewURL.searchParams.set('jwsnj_preschool_preview','1');
        assert.equal((await page.goto(previewURL.href,{waitUntil:'load'})).status(),200);
        const previewImages = root.locator('img[src*="/jwsnj-preschool-preview/assets/"]');
        assert.equal(await previewImages.count(),0);
        const courseImages = root.locator([
          '.jwsnj_courseIntro_photo img',
          '.jwsnj_courseFeatures_illustration img',
          '.jwsnj_courseFeatures_number img',
          '.jwsnj_courseSchedule_photo > img',
          '.jwsnj_courseAnnual_visual img',
          '.jwsnj_courseApplicants_background img'
        ].join(','));
        assert.equal(await courseImages.count(),16);
        const decoded = await courseImages.evaluateAll(async list => {
          for (const img of list) img.loading = 'eager';
          await Promise.all(list.map(img=>img.decode()));
          return list.map(img=>({src:img.getAttribute('src'),width:img.naturalWidth,height:img.naturalHeight}));
        });
        assert.equal(new Set(decoded.map(img=>img.src)).size,14);
        assert.ok(decoded.every(img=>img.width>0 && img.height>0));
        const previewIcons = root.locator('.jwsnj_courseIntro_link > img');
        assert.equal(await previewIcons.count(),2);
        const previewIconSrc = await previewIcons.evaluateAll(list => list.map(img => img.getAttribute('src') || ''));
        assert.match(previewIconSrc[0], /ico_flow(?:-\d+)?\.svg$/);
        assert.match(previewIconSrc[1], /ico_fee(?:-\d+)?\.svg$/);
        assert.equal(await root.locator('details').count(),1);
        for (const scale of ([375,1380].includes(width) ? [1,1.5,2] : [1])) {
          const id = [engine,width,scale].join('-');
          await page.evaluate(size => {document.documentElement.style.fontSize=size+'px';},originalSize*scale);
          const metrics = await root.evaluate(e=>{
            const box = selector => {
              const el=e.querySelector(selector);
              const r=el.getBoundingClientRect();
              return {width:r.width,height:r.height,left:r.left,right:r.right,top:r.top,bottom:r.bottom};
            };
            return {
              width:e.clientWidth,scroll:e.scrollWidth,
              desktop:matchMedia('(min-width: 67.5rem)').matches,
              overflow:[...e.querySelectorAll('.jwsnj_coursePreschool_content > section')].filter(s=>s.scrollWidth>s.clientWidth+1).map(s=>s.className),
              hero:box('.jwsnj_courseIntro_photo'),
              copy:box('.jwsnj_courseIntro_copy'),
              copyDisplay:getComputedStyle(e.querySelector('.jwsnj_courseIntro_copy')).display,
              heading:box('.jwsnj_courseIntro_heading'),
              lead:box('.jwsnj_courseIntro_lead'),
              description:box('.jwsnj_courseIntro_description'),
              grades:box('.jwsnj_courseIntro_grades'),
              links:box('.jwsnj_courseIntro_links'),
              annualIntroColor:getComputedStyle(e.querySelector.bind(e)('.jwsnj_courseAnnual_description')).color,
              annualHasTimetable:!!e.querySelector('.jwsnj_courseAnnual_timetable'),
              annualHeadingFont:parseFloat(getComputedStyle(e.querySelector('.jwsnj_courseAnnual_heading h2')).fontSize),
              annualLabelFonts:[...e.querySelectorAll('.jwsnj_courseAnnual_label')].map(t=>parseFloat(getComputedStyle(t).fontSize)),
              feature:box('.jwsnj_courseFeatures_illustration img'),
              featureHeading:box('.jwsnj_courseFeatures_heading'),
              featureHeadingFont:parseFloat(getComputedStyle(e.querySelector('.jwsnj_courseFeatures_heading h2')).fontSize),
              featureTitles:[...e.querySelectorAll('.jwsnj_courseFeatures_title')].map(t=>parseFloat(getComputedStyle(t).fontSize)),
              featureCards:box('.jwsnj_courseFeatures_cards'),
              badge:box('.jwsnj_courseFeatures_number img'),
              scheduleTimes:[...e.querySelectorAll('.jwsnj_courseSchedule_entry')].map(row=>{
                const time=row.querySelector('.jwsnj_courseSchedule_time'), dot=row.querySelector('.jwsnj_courseSchedule_dot'), copy=row.querySelector('.jwsnj_courseSchedule_entryContent');
                const r=time.getBoundingClientRect(), d=dot.getBoundingClientRect(), c=copy.getBoundingClientRect(), entry=row.getBoundingClientRect();
                const style=getComputedStyle(time);
                return {text:time.textContent.trim(),height:r.height,line:parseFloat(style.lineHeight),width:r.width,rail:d.left+d.width/2-entry.left,copyStart:c.left-entry.left,clearance:d.left-r.right,scrollFits:time.scrollWidth<=time.clientWidth+1};
              }),
              scheduleEntryFonts:[...e.querySelectorAll('.jwsnj_courseSchedule_entryContent')].map(row=>{
                const title=row.querySelector('.jwsnj_courseSchedule_entryTitle'), body=row.querySelector('.jwsnj_courseSchedule_entryText');
                return [title ? parseFloat(getComputedStyle(title).fontSize) : null, body ? parseFloat(getComputedStyle(body).fontSize) : null];
              }),
              schedulePhotos:[...e.querySelectorAll('.jwsnj_courseSchedule_photo > img')].map(img=>{
                const {width,height}=img.getBoundingClientRect();
                return {width,height};
              }),
              ctaButtons:[...e.querySelectorAll('.jwsnj_courseApplicants_button a')].map(a=>{
                const s=getComputedStyle(a), icon=getComputedStyle(a,'::after');
                const range=document.createRange();
                range.selectNodeContents(a);
                const r=a.getBoundingClientRect(), textRects=[...range.getClientRects()];
                return {
                  height:r.height, minHeight:parseFloat(s.minHeight),
                  font:parseFloat(s.fontSize), background:s.backgroundColor,
                  border:s.borderTopColor, color:s.color,
                  iconFont:parseFloat(icon.fontSize), iconRight:parseFloat(icon.right),
                  textFits:textRects.every(t=>t.left>=r.left-1 && t.right<=r.right-parseFloat(s.paddingRight)+1),
                  scrollFits:a.scrollWidth<=a.clientWidth+1
                };
              }),
              background:box('.jwsnj_courseApplicants_background img'),
              cta:box('.jwsnj_courseApplicants'),
            };
          });
          assert.ok(metrics.scroll<=metrics.width+1,JSON.stringify(metrics));
          assert.deepEqual(metrics.overflow,[]);
          assert.ok(metrics.hero.width>0 && metrics.hero.height>0);
          if (metrics.desktop) {
            assert.equal(metrics.copyDisplay,'grid');
            const midpoint = box => (box.top+box.bottom)/2;
            assert.ok(Math.abs(midpoint(metrics.copy)-midpoint(metrics.hero))<=1,JSON.stringify(metrics));
            if (scale===1) {
              const gaps=[metrics.lead.top-metrics.heading.bottom,metrics.description.top-metrics.lead.bottom,metrics.grades.top-metrics.description.bottom,metrics.links.top-metrics.grades.bottom];
              for (const [i,gap] of gaps.entries()) assert.ok(Math.abs(gap-[32,24,40,40][i])<=1,JSON.stringify(gaps));
            }
          } else {
            assert.equal(metrics.copyDisplay,'contents');
            assert.ok(metrics.lead.bottom<=metrics.hero.top+1);
            assert.ok(metrics.hero.bottom<=metrics.description.top+1);
          }
          assert.equal(metrics.ctaButtons.length,2);
          for (const button of metrics.ctaButtons) {
            assert.ok(button.height+1>=button.minHeight && button.textFits && button.scrollFits,JSON.stringify(button));
            assert.equal(button.color,'rgb(255, 255, 255)');
          }
          assert.deepEqual(metrics.ctaButtons.map(b=>b.background),['rgb(42, 170, 181)','rgb(236, 107, 97)']);
          assert.deepEqual(metrics.ctaButtons.map(b=>b.border),['rgb(107, 210, 206)','rgb(236, 107, 97)']);
          assert.equal(metrics.scheduleTimes.length,8);
          for (const time of metrics.scheduleTimes) {
            assert.ok(time.height<=time.line+1 && time.scrollFits && time.clearance>=0,JSON.stringify(time));
            assert.ok(Math.abs(time.rail-(metrics.desktop?122:77.5)*(originalSize * scale / 16))<=1,JSON.stringify(time));
            assert.ok(Math.abs(time.copyStart-(metrics.desktop?160:95)*(originalSize * scale / 16))<=1,JSON.stringify(time));
          }
          assert.equal(metrics.schedulePhotos.length,4);
          if (!metrics.desktop) {
            const [first, second, third, fourth] = metrics.schedulePhotos;
            assert.ok(Math.abs(first.width - second.width) <= 1 && Math.abs(first.width - fourth.width) <= 1);
            assert.ok(Math.abs(first.width - third.width - 1.737 * originalSize * scale / 16) <= 1, JSON.stringify(metrics.schedulePhotos));
          }
          const heroRatio = metrics.desktop ? 440/460 : 335/240;
          assert.ok(Math.abs(metrics.hero.height-metrics.hero.width/heroRatio)<=1,JSON.stringify(metrics.hero));
          if (scale===1) {
            for (const button of metrics.ctaButtons) {
              assert.equal(button.minHeight,metrics.desktop?60:50);
              assert.equal(button.font,metrics.desktop?18:16);
              assert.equal(button.iconFont,14);
              assert.equal(button.iconRight,20);
            }
            assert.ok(metrics.featureHeading.height>=45.9);
            assert.equal(metrics.featureHeadingFont,metrics.desktop?32:24);
            assert.equal(metrics.annualIntroColor,'rgb(0, 0, 0)');
            assert.equal(metrics.annualHasTimetable,false);
            assert.deepEqual(metrics.scheduleEntryFonts,metrics.desktop
              ? [[18,16],[18,16],[null,16],[18,16],[18,16],[18,16],[18,16],[18,16]]
              : [[16,15],[16,15],[null,15],[16,15],[16,15],[15,16],[16,15],[16,15]]);
            assert.equal(metrics.annualHeadingFont,metrics.desktop?32:24);
            assert.deepEqual(metrics.annualLabelFonts,metrics.desktop?[15,15,15,15]:[13,13,15,13]);
            assert.deepEqual(metrics.featureTitles,metrics.desktop?[18,18,18]:[16,18,16]);
            assert.ok(Math.abs(metrics.featureCards.top-metrics.featureHeading.bottom-(metrics.desktop?48:24))<=1);
          }
          if (scale===1 && width>=375) {
            assert.ok(Math.abs(metrics.feature.width-200)<=1 && Math.abs(metrics.feature.height-156)<=1,JSON.stringify(metrics.feature));
            assert.ok(Math.abs(metrics.badge.width-32)<=1 && Math.abs(metrics.badge.height-30)<=1,JSON.stringify(metrics.badge));
          }
          assert.ok(metrics.background.left<=metrics.cta.left+1 && metrics.background.right>=metrics.cta.right-1,JSON.stringify(metrics));
          assert.ok(metrics.background.top<=metrics.cta.top+1 && metrics.background.bottom>=metrics.cta.bottom-1,JSON.stringify(metrics));
          if ([375,1380].includes(width) && scale===1) await page.screenshot({path:out+'/preschool-preview-'+id+'.png',fullPage:true});
          report.push({id,preview:true,metrics});
          console.log(JSON.stringify({preschoolPreview:'PASS',id,metrics}));
        }
        if (width===375) {
          await page.goto(urls[0].href,{waitUntil:'load'});
          assert.equal(await previewImages.count(),0,'normal URL must not retain preview');
        }
        if (width===375) {
          const protectedURL = new URL(urls[1]);
          protectedURL.searchParams.set('jwsnj_preschool_preview','1');
          assert.equal((await page.goto(protectedURL.href,{waitUntil:'load'})).status(),200);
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
