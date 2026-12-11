// Real checked-in PHP/CSS, isolated CMS doubles and explicit QA-only images.
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {resolve, extname, sep} from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(process.env.CSS_QA_MODULE_ROOT + '/package.json');
const {chromium, firefox, webkit} = require('playwright');
const theme = resolve('projects/jwsnj/theme');
const out = resolve('css-qa-results');
mkdirSync(out, {recursive: true});
const render = (...args) => execFileSync('php', [resolve(theme, '../qa/render-course-preschool-qa.php'), ...args], {encoding: 'utf8'});
const normal = render();
const long = render('--long');
const types = {'.css': 'text/css', '.js': 'application/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp'};
const server = createServer((req, res) => {
  try {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (pathname === '/' || pathname === '/long') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(pathname === '/' ? normal : long);
      return;
    }
    if (/^\/__course-qa-image\/[a-z0-9-]+\.svg$/.test(pathname)) {
      res.setHeader('Content-Type', 'image/svg+xml');
      res.end(readFileSync(resolve(theme, '../qa/course-preschool-preview/assets', pathname.split('/').at(-1))));
      return;
    }
    const p = resolve(theme, '.' + decodeURIComponent(pathname));
    if (!p.startsWith(theme + sep)) throw Error('path');
    res.setHeader('Content-Type', types[extname(p)] || 'application/octet-stream');
    res.end(readFileSync(p));
  } catch {
    res.statusCode = 404;
    res.end();
  }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = 'http://127.0.0.1:' + server.address().port;
const report = [], failures = [];
// Full-page PNGs can exceed Firefox/WebKit's 32767px capture limit.
// Preserve ordinary full-page evidence and split oversized pages by section.
const captureLimit = 30000;
async function captureCourse(page, name) {
  const dimensions = await page.evaluate(() => ({
    width:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth),
    height:Math.max(document.documentElement.scrollHeight,document.body.scrollHeight),
  }));
  if (dimensions.width<=captureLimit && dimensions.height<=captureLimit) {
    await page.screenshot({path:out+'/'+name+'.png',fullPage:true,scale:'css'});
    return {mode:'full',dimensions};
  }
  const sections=page.locator('.jwsnj_coursePreschool_content > section');
  const captures=[];
  const count=await sections.count();
  assert.equal(count,6,'section capture count');
  for (let i=0;i<count;i++) {
    const section=sections.nth(i);
    const box=await section.boundingBox();
    assert.ok(box && box.width>0 && box.height>0, 'section capture geometry');
    const prefix=name+'-section-'+(i+1);
    if (box.width<=captureLimit && box.height<=captureLimit) {
      await section.screenshot({path:out+'/'+prefix+'.png',scale:'css'});
      captures.push(prefix+'.png');
    } else {
      // An exceptionally tall section gets bounded, sampled viewport evidence.
      for (const [label,fraction] of [['start',0],['middle',.5],['end',1]]) {
        await section.evaluate((el,f)=>{
          const r=el.getBoundingClientRect();
          window.scrollTo(0,window.scrollY+r.top+Math.max(0,r.height-window.innerHeight)*f);
        },fraction);
        await page.screenshot({path:out+'/'+prefix+'-'+label+'.png',scale:'css'});
        captures.push(prefix+'-'+label+'.png');
      }
    }
  }
  return {mode:'sections',dimensions,captures};
}
const cases = [320, 375, 768, 1079, 1080, 1380].map(width => ({width, fontSize: 16, long: false}));
for (const width of [375, 1380]) {
  for (const fontSize of [24, 32]) cases.push({width, fontSize, long: true});
}
try {
  for (const [engine, type] of Object.entries({chromium, firefox, webkit})) {
    const browser = await type.launch({headless: true});
    try {
      for (const sample of cases) {
        const {width, fontSize} = sample;
        const id = [engine, width, fontSize].join('-');
        const page = await browser.newPage({viewport: {width, height: 900}, reducedMotion: 'reduce'});
        try {
          await page.goto(url + (sample.long ? '/long' : '/'), {waitUntil: 'load'});
          await page.evaluate(async size => {
            document.documentElement.style.fontSize = size + 'px';
            await document.fonts.ready;
            const images = [...document.querySelectorAll('.jwsnj_coursePreschool img')];
            for (const img of images) img.loading = 'eager';
            await Promise.all(images.map(img => img.decode()));
          }, fontSize);
          const metrics = await page.evaluate(() => {
            const select = s => document.querySelector(s);
            const rect = e => {
              const r = e.getBoundingClientRect();
              return {x:r.x, y:r.y, width:r.width, height:r.height, right:r.right, bottom:r.bottom};
            };
            const columns = s => getComputedStyle(select(s)).gridTemplateColumns.split(' ').length;
            const detail = select('.jwsnj_courseFaq details');
            const summary = detail.querySelector('summary');
            const content = detail.querySelector('.wp-block-details__content');
            const number = select('.jwsnj_courseFeatures_number img');
            return {
              viewport: document.documentElement.clientWidth,
              scrollWidth: document.documentElement.scrollWidth,
              bodyMin: getComputedStyle(document.body).minWidth,
              desktop: matchMedia('(min-width: 67.5rem)').matches,
              sectionCount: select('.jwsnj_coursePreschool_content').children.length,
              images: [...document.querySelectorAll('.jwsnj_coursePreschool img')].map(e => ({decoded:e.naturalWidth > 0, box:rect(e)})),
              columns: {
                intro:columns('.jwsnj_courseIntro_inner'),
                features:columns('.jwsnj_courseFeatures_cards'),
                annual:columns('.jwsnj_courseAnnual_events'),
                links:columns('.jwsnj_courseIntro_links'),
                cta:columns('.jwsnj_courseApplicants_buttons'),
              },
              intro:rect(select('.jwsnj_courseIntro_inner')),
              introCopyDisplay:getComputedStyle(select('.jwsnj_courseIntro_copy')).display,
              introCopy:rect(select('.jwsnj_courseIntro_copy')),
              introPhoto:rect(select('.jwsnj_courseIntro_photo')),
              introHeading:rect(select('.jwsnj_courseIntro_heading')),
              introLead:rect(select('.jwsnj_courseIntro_lead')),
              introDescription:rect(select('.jwsnj_courseIntro_description')),
              introGrades:rect(select('.jwsnj_courseIntro_grades')),
              introLinks:rect(select('.jwsnj_courseIntro_links')),
              badge:rect(number),
              featureHeading:rect(select('.jwsnj_courseFeatures_heading')),
              featureHeadingFont:parseFloat(getComputedStyle(select('.jwsnj_courseFeatures_heading h2')).fontSize),
              featureTitles:[...document.querySelectorAll('.jwsnj_courseFeatures_title')].map(e=>parseFloat(getComputedStyle(e).fontSize)),
              featureCards:rect(select('.jwsnj_courseFeatures_cards')),
              ctaBackground:rect(select('.jwsnj_courseApplicants_background img')),
              ctaSection:rect(select('.jwsnj_courseApplicants')),
              ctaHeadingBreak:getComputedStyle(select('.jwsnj_courseApplicants_headingBreak')).display,
              ctaButtons:[...document.querySelectorAll('.jwsnj_courseApplicants_button a')].map(a=>{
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
              ctaButtonFont:parseFloat(getComputedStyle(select('.jwsnj_courseApplicants_button .wp-block-button__link')).fontSize),
              annualIntroColor:getComputedStyle(select('.jwsnj_courseAnnual_description')).color,
              annualRows:[...document.querySelectorAll('.jwsnj_courseAnnual_row')].map(row=>{
                const style=getComputedStyle(row), dot=getComputedStyle(row,'::before');
                return {
                  font:parseFloat(style.fontSize), line:parseFloat(style.lineHeight),
                  gap:parseFloat(style.columnGap), inset:parseFloat(style.paddingInlineStart),
                  bottom:parseFloat(style.paddingBottom), border:parseFloat(style.borderBottomWidth),
                  dot:parseFloat(dot.width), height:row.getBoundingClientRect().height
                };
              }),
              annualRowsGap:parseFloat(getComputedStyle(select('.jwsnj_courseAnnual_rows')).rowGap),
              annualHeadingFont:parseFloat(getComputedStyle(select('.jwsnj_courseAnnual_heading h2')).fontSize),
              annualLabelFonts:[...document.querySelectorAll('.jwsnj_courseAnnual_label')].map(e=>parseFloat(getComputedStyle(e).fontSize)),
              annualTimetableGap:parseFloat(getComputedStyle(select('.jwsnj_courseAnnual_timetable')).rowGap),
              annualLabelInsets:[...document.querySelectorAll('.jwsnj_courseAnnual_event .jwsnj_courseAnnual_label')].map(e=>parseFloat(getComputedStyle(e).marginTop)),
              scheduleTimes:[...document.querySelectorAll('.jwsnj_courseSchedule_entry')].map(row=>{
                const time=row.querySelector('.jwsnj_courseSchedule_time'), dot=row.querySelector('.jwsnj_courseSchedule_dot'), copy=row.querySelector('.jwsnj_courseSchedule_entryContent');
                const r=time.getBoundingClientRect(), d=dot.getBoundingClientRect(), c=copy.getBoundingClientRect(), entry=row.getBoundingClientRect();
                const style=getComputedStyle(time);
                return {text:time.textContent.trim(),height:r.height,line:parseFloat(style.lineHeight),width:r.width,rail:d.left+d.width/2-entry.left,copyStart:c.left-entry.left,clearance:d.left-r.right,scrollFits:time.scrollWidth<=time.clientWidth+1};
              }),
              scheduleEntryFonts:[...document.querySelectorAll('.jwsnj_courseSchedule_entryContent')].map(row=>{
                const title=row.querySelector('.jwsnj_courseSchedule_entryTitle'), body=row.querySelector('.jwsnj_courseSchedule_entryText');
                return [title ? parseFloat(getComputedStyle(title).fontSize) : null, body ? parseFloat(getComputedStyle(body).fontSize) : null];
              }),
              schedulePhotos:[...document.querySelectorAll('.jwsnj_courseSchedule_photo > img')].map(rect),
              introDescriptionBreak:getComputedStyle(select('.jwsnj_courseIntro_descriptionBreak')).display,
              scheduleNoteFont:parseFloat(getComputedStyle(select('.jwsnj_courseSchedule_noteText')).fontSize),
              scheduleNoteMarkFont:parseFloat(getComputedStyle(select('.jwsnj_courseSchedule_noteMark')).fontSize),
              introIcons:[...document.querySelectorAll('.jwsnj_courseIntro_link > img')].map(e=>({box:rect(e),naturalWidth:e.naturalWidth,naturalHeight:e.naturalHeight,fit:getComputedStyle(e).objectFit,src:e.getAttribute('src')})),
              introLinkFont:parseFloat(getComputedStyle(select('.jwsnj_courseIntro_link')).fontSize),
              introLinkTracking:parseFloat(getComputedStyle(select('.jwsnj_courseIntro_link')).letterSpacing),
              breadcrumbBorder:parseFloat(getComputedStyle(select('.jwsnj_courseIntro > .module_breadCrumb')).borderTopWidth),
              faqHeadingFont:parseFloat(getComputedStyle(select('.jwsnj_courseFaq_heading h2')).fontSize),
              faqHeading:rect(select('.jwsnj_courseFaq_heading')),
              faqFirst:rect(detail),
              faqCardGap:parseFloat(getComputedStyle(select('.jwsnj_courseFaq_inner')).rowGap),
              questionInset:parseFloat(getComputedStyle(summary).paddingInlineStart),
              answerInset:parseFloat(getComputedStyle(content).paddingInlineStart),
              breadcrumbColor:getComputedStyle(select('.module_breadCrumb a')).color,
              details:document.querySelectorAll('.jwsnj_courseFaq details').length,
              open:document.querySelectorAll('.jwsnj_courseFaq details[open]').length,
              overflow:[...document.querySelectorAll('.jwsnj_coursePreschool_content > section')].filter(e=>e.scrollWidth > e.clientWidth + 1).map(e=>e.className)
            };
          });
          const result={id,metrics};
          report.push(result);
          assert.equal(metrics.sectionCount, 6);
          assert.equal(metrics.details, 6);
          assert.equal(metrics.open, 1);
          assert.equal(metrics.bodyMin, '0px');
          assert.ok(metrics.scrollWidth <= metrics.viewport + 1, JSON.stringify(metrics));
          assert.deepEqual(metrics.overflow, []);
          assert.equal(metrics.scheduleTimes.length,8);
          for (const time of metrics.scheduleTimes) {
            assert.ok(time.height<=time.line+1 && time.scrollFits && time.clearance>=0,JSON.stringify(time));
            assert.ok(Math.abs(time.rail-(metrics.desktop?122:77.5)*(fontSize / 16))<=1,JSON.stringify(time));
            assert.ok(Math.abs(time.copyStart-(metrics.desktop?160:95)*(fontSize / 16))<=1,JSON.stringify(time));
          }
          const bg = metrics.ctaBackground, cta = metrics.ctaSection;
          assert.ok(bg.x<=cta.x+1 && bg.right>=cta.right-1 && bg.y<=cta.y+1 && bg.bottom>=cta.bottom-1, JSON.stringify({bg,cta}));
          if (metrics.desktop) {
            assert.equal(metrics.introCopyDisplay,'grid');
            const mid = r => r.y + r.height / 2;
            assert.ok(Math.abs(mid(metrics.introCopy)-mid(metrics.introPhoto))<=1,JSON.stringify(metrics));
          } else {
            assert.equal(metrics.introCopyDisplay,'contents');
            assert.ok(metrics.introLead.bottom<=metrics.introPhoto.y+1);
            assert.ok(metrics.introPhoto.bottom<=metrics.introDescription.y+1);
          }
          assert.ok(metrics.images.every(i=>i.decoded && i.box.width > 0 && i.box.height > 0));
          assert.equal(metrics.breadcrumbColor, 'rgb(40, 172, 95)');
          assert.ok(Math.abs(metrics.questionInset - metrics.answerInset) <= 1);
          if (!metrics.desktop) {
            const [first, second, third, fourth] = metrics.schedulePhotos;
            assert.ok(Math.abs(first.width - second.width) <= 1 && Math.abs(first.width - fourth.width) <= 1);
            assert.ok(Math.abs(first.width - third.width - 1.737 * fontSize / 16) <= 1, JSON.stringify(metrics.schedulePhotos));
          }
          assert.equal(metrics.ctaButtons.length,2);
          for (const button of metrics.ctaButtons) {
            assert.ok(button.height+1>=button.minHeight && button.textFits && button.scrollFits,JSON.stringify(button));
            assert.equal(button.color,'rgb(255, 255, 255)');
          }
          assert.deepEqual(metrics.ctaButtons.map(b=>b.background),['rgb(42, 170, 181)','rgb(236, 107, 97)']);
          assert.deepEqual(metrics.ctaButtons.map(b=>b.border),['rgb(107, 210, 206)','rgb(236, 107, 97)']);
          if (fontSize === 16) {
            for (const button of metrics.ctaButtons) {
              assert.equal(button.minHeight,metrics.desktop?60:50);
              assert.equal(button.font,metrics.desktop?18:16);
              assert.equal(button.iconFont,14);
              assert.equal(button.iconRight,20);
            }
            assert.ok(Math.abs(metrics.questionInset - 32) <= 1);
            assert.equal(metrics.faqHeadingFont,metrics.desktop?32:24);
            assert.ok(metrics.faqHeading.height>=45.9);
            assert.ok(Math.abs(metrics.faqFirst.y-metrics.faqHeading.bottom-(metrics.desktop?48:40))<=1);
            assert.equal(metrics.faqCardGap,24);
            assert.equal(metrics.columns.intro, metrics.desktop ? 2 : 1);
            if (metrics.desktop) {
              const gaps = [metrics.introLead.y-metrics.introHeading.bottom,metrics.introDescription.y-metrics.introLead.bottom,metrics.introGrades.y-metrics.introDescription.bottom,metrics.introLinks.y-metrics.introGrades.bottom];
              for (const [i,gap] of gaps.entries()) assert.ok(Math.abs(gap-[32,24,40,40][i])<=1,JSON.stringify(gaps));
            }
            assert.equal(metrics.columns.features, metrics.desktop ? 3 : 1);
            assert.ok(metrics.featureHeading.height>=45.9);
            assert.equal(metrics.featureHeadingFont,metrics.desktop?32:24);
            assert.deepEqual(metrics.featureTitles,metrics.desktop?[18,18,18]:[16,18,16]);
            assert.ok(Math.abs(metrics.featureCards.y-metrics.featureHeading.bottom-(metrics.desktop?48:24))<=1);
            assert.equal(metrics.columns.annual, metrics.desktop ? 2 : 1);
            assert.equal(metrics.annualIntroColor,'rgb(0, 0, 0)');
            assert.equal(metrics.annualRowsGap,12);
            assert.equal(metrics.annualRows.length,5);
            for (const row of metrics.annualRows) {
              assert.deepEqual([row.font,row.gap,row.inset,row.bottom,row.border,row.dot],[18,10,8,12,1,8]);
              assert.ok(Math.abs(row.line-25.2)<=.1);
              assert.ok(row.height>=row.line+row.bottom+row.border-1,JSON.stringify(row));
            }
            assert.equal(metrics.annualHeadingFont,metrics.desktop?32:24);
            assert.deepEqual(metrics.annualLabelFonts,metrics.desktop?[15,15,15,15]:[13,13,15,13]);
            assert.equal(metrics.annualTimetableGap, metrics.desktop ? 32 : 24);
            const expectedInsets = metrics.desktop ? [17.39,20,17.39,20] : [17.39,20,14.57,16.75];
            assert.equal(metrics.annualLabelInsets.length, expectedInsets.length);
            for (const [i, inset] of metrics.annualLabelInsets.entries()) {
              assert.ok(Math.abs(inset - expectedInsets[i]) < .1, JSON.stringify({i,inset,expected:expectedInsets[i]}));
            }
            assert.equal(metrics.columns.cta, metrics.desktop ? 2 : 1);
            assert.equal(metrics.ctaHeadingBreak === 'none', metrics.desktop);
            assert.equal(metrics.ctaButtonFont, metrics.desktop ? 18 : 16);
            assert.ok(Math.abs(metrics.badge.width - 32) <= 1);
            assert.equal(metrics.introLinkFont, metrics.desktop ? 16 : 12);
            assert.equal(metrics.introIcons.length, 2);
            for (const [i, icon] of metrics.introIcons.entries()) {
              assert.ok(icon.src.endsWith(i===0 ? '/ico_flow.svg' : '/ico_fee.svg'));
              assert.equal(icon.fit, 'contain');
              assert.ok(icon.naturalWidth>0 && icon.naturalHeight>0);
              const size = metrics.desktop ? 24 : 20;
              assert.ok(Math.abs(icon.box.width-size)<=1 && Math.abs(icon.box.height-size)<=1, JSON.stringify(icon));
            }
            assert.equal(metrics.introDescriptionBreak === 'none', !metrics.desktop);
            assert.equal(metrics.scheduleNoteFont, 14);
            assert.equal(metrics.scheduleNoteMarkFont, 16);
            assert.deepEqual(metrics.scheduleEntryFonts,metrics.desktop
              ? [[18,16],[18,16],[null,16],[18,16],[18,16],[18,16],[18,16],[18,16]]
              : [[16,15],[16,15],[null,15],[16,15],[16,15],[15,16],[16,15],[16,15]]);
            assert.equal(metrics.schedulePhotos.length, 4);
            for (const [i, photo] of metrics.schedulePhotos.entries()) {
              const expected = i === 2 ? (metrics.desktop ? 240 / 157 : 148.263 / 96.988) : 3 / 2;
              assert.ok(Math.abs(photo.height - photo.width / expected) <= 1, JSON.stringify({i, photo, expected}));
            }
            assert.ok(Math.abs(metrics.introLinkTracking - metrics.introLinkFont * .05) < .1);
            if (metrics.desktop) assert.equal(metrics.breadcrumbBorder, 0);
          }
          for (const [variant,href,fill] of [
            ['contact','/qa/contact','rgb(42, 170, 181)'],
            ['admission','/qa/admission','rgb(236, 107, 97)'],
          ]) {
            const link=page.locator('.jwsnj_courseApplicants_button.is-'+variant+' a[href]');
            await page.mouse.move(0,0);
            await link.focus();
            assert.equal(await link.evaluate(e=>e===document.activeElement),true);
            assert.notEqual(await link.evaluate(e=>getComputedStyle(e).outlineStyle),'none');
            assert.equal(await link.getAttribute('href'),href);
            // Exercise native Enter activation without leaving the fixture.
            await link.evaluate(e=>e.addEventListener('click',event=>{
              event.preventDefault();
              e.dataset.qaActivated='yes';
            },{once:true}));
            await page.keyboard.press('Enter');
            assert.equal(await link.getAttribute('data-qa-activated'),'yes');
            await link.hover();
            if (await page.evaluate(()=>matchMedia('(any-hover: hover)').matches)) {
              assert.equal(await link.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
              assert.equal(await link.evaluate(e=>getComputedStyle(e).color),fill);
            }
          }
          await page.mouse.move(0,0);
          const first = page.locator('.jwsnj_courseFaq details').first();
          const summary = first.locator('summary');
          const title = summary.locator('.wp-block-details__title');
          const before = await title.boundingBox();
          await summary.focus();
          await page.keyboard.press('Enter');
          assert.equal(await first.getAttribute('open'), '');
          const after = await title.boundingBox();
          assert.ok(Math.abs(before.x - after.x) <= 1 && Math.abs(before.width - after.width) <= 1);
          await page.keyboard.press('Space');
          assert.equal(await first.getAttribute('open'), null);
          result.layoutAndInteraction='PASS';
          if ([375, 1380].includes(width) && [16,32].includes(fontSize)) {
            await page.evaluate(()=>document.activeElement?.blur());
            result.capture=await captureCourse(page,'preschool-'+id);
            console.log(JSON.stringify({preschoolCapture:id,...result.capture}));
          }
          console.log(JSON.stringify({preschool:'PASS', id, metrics}));
        } catch (error) {
          failures.push({id, error:String(error)});
          console.error(JSON.stringify({preschool:'FAIL', id, error:String(error)}));
          try {
            await captureCourse(page,'preschool-failed-'+id);
          } catch (captureError) {
            console.error(JSON.stringify({preschoolCaptureError:id,error:String(captureError)}));
          }
        } finally {
          await page.close();
        }
      }
    } finally {
      await browser.close();
    }
  }
  assert.deepEqual(failures, [], 'preschool presentation cases');
} finally {
  writeFileSync(out + '/preschool-browser.json', JSON.stringify({report, failures}, null, 2));
  await new Promise(r => server.close(r));
}
