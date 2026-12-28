import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(process.env.CSS_QA_MODULE_ROOT + '/package.json');
const { chromium, firefox, webkit } = require('playwright');
const base = new URL(process.argv[2]);
assert.equal(base.hostname, '127.0.0.1');
const archiveId = Number(process.argv[3]);
assert.ok(Number.isSafeInteger(archiveId) && archiveId > 0);
mkdirSync('form-qa-results', { recursive: true });
const near = (a, b, tolerance = 1) => Math.abs(a - b) <= tolerance;
// WordPress may keep the uploaded name, add -scaled, or append -1 when that name already exists.
const sameFixtureFile = (actual, expected) => {
  const name = String(actual).split('/').pop().replace(/-scaled(?=\.[^.]+$)/, '');
  if (name === expected) return true;
  const dot = expected.lastIndexOf('.');
  if (dot < 1) return false;
  const stem = expected.slice(0, dot);
  const ext = expected.slice(dot);
  if (!name.startsWith(stem + '-') || !name.endsWith(ext)) return false;
  return /^[0-9]+$/.test(name.slice(stem.length + 1, name.length - ext.length));
};
const failures = [];

// Full-page screenshots do not reliably trigger offscreen native lazy images.
// Prepare only the rendered TOP content in this disposable capture document;
// keep the theme's normal loading strategy and all interaction checks intact.
async function prepareTopCapture(page, engine, width, variant) {
  const evidence = await page.evaluate(async () => {
    const images = [...document.querySelectorAll('.top_mainVisual img, main.global_contents img')]
      .filter(img => {
        const rect = img.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && getComputedStyle(img).visibility !== 'hidden';
      });
    const before = images.map(img => ({loading: img.loading, complete: img.complete, naturalWidth: img.naturalWidth}));
    for (const img of images) img.loading = 'eager';
    return Promise.all(images.map(async (img, index) => {
      let timer;
      let error = null;
      try {
        await Promise.race([img.decode(), new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('capture decode timeout')), 10000);
        })]);
      } catch (cause) {
        error = String(cause);
      } finally {
        clearTimeout(timer);
      }
      return {source: img.currentSrc || img.getAttribute('src'), before: before[index],
        complete: img.complete, natural: [img.naturalWidth, img.naturalHeight], error};
    }));
  });
  console.log(JSON.stringify({topCaptureAssets:'MEASURED',engine,width,variant,evidence}));
  assert.ok(evidence.length > 0 && evidence.every(img => img.complete && img.error === null &&
    img.natural.every(value => value > 0) && img.source), JSON.stringify(evidence));
  for (const file of ['img_applicants.webp', 'img_instagram.svg']) {
    assert.equal(evidence.filter(img => {
      const path = new URL(img.source, base).pathname;
      return file === 'img_applicants.webp'
        ? sameFixtureFile(path, 'img_applicants.webp')
        : path.endsWith('/images/top/'+file);
    }).length, 1, JSON.stringify(evidence));
  }
  if (variant === 'about') {
    assert.ok(evidence.some(img => sameFixtureFile(new URL(img.source, base).pathname, 'img_about-overview.webp')));
  }
  console.log(JSON.stringify({topCaptureAssets:'PASS',engine,width,variant,count:evidence.length}));
}

for (const [engineName, engine] of Object.entries({ chromium, firefox, webkit })) {
  const browser = await engine.launch();
  try {
    for (const width of [320, 375, 768, 1080, 1380]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'no-preference' });
      try {
        await page.route('**/*', route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
        assert.equal((await page.goto(base.href, { waitUntil: 'load' })).status(), 200);
        await page.evaluate(() => document.fonts.ready);
        const section = page.locator('main.global_contents > .top_news-01');
        const panel = section.locator('.jwsnj_topNews_panel');
        const rows = panel.locator('.module_newsList-01 > .mnl-01_article');
        const more = panel.locator('.jwsnj_topNews_more');
        assert.equal(await section.count(), 1);
        assert.equal(await rows.count(), 5);
        const titles = await rows.locator('.title').allTextContents();
        assert.deepEqual(titles.map(title => Number(title.match(/No([0-9])/)[1])), [5, 4, 3, 2, 1]);
        assert.equal(await rows.locator('h3.title').count(), 5);
        assert.equal(await rows.locator('a.link').count(), 4);
        assert.equal(await rows.last().locator('div.no-link').count(), 1);
        const moreUrl = new URL(await more.getAttribute('href'), base);
        assert.equal(moreUrl.origin, base.origin);
        assert.equal(moreUrl.searchParams.get('page_id'), String(archiveId));
        // Observe the existing empty-ACF fallback on the ordinary URL.
        // This is a regression snapshot, not approval of the final CMS policy.
        const assertOrdinaryCourse = async () => {
          const section = page.locator('main.global_contents > [data-course]');
          assert.equal(await section.count(), 1);
          const cards = section.locator('[data-course-card]:not(.swiper-slide-duplicate)');
          assert.equal(await cards.count(), 5);
          assert.equal(await cards.locator('a[href]').count(), 0);
          const actual = await cards.evaluateAll(items => items.map((card, i) => ({
            title: card.querySelector('h3').textContent,
            src: new URL(card.querySelector('.jwsnj_topCourse_crop img').src).pathname,
            origin: new URL(card.querySelector('.jwsnj_topCourse_crop img').src).origin,
            index: card.hasAttribute('data-swiper-slide-index') ? Number(card.dataset.swiperSlideIndex) : i
          })).sort((a, b) => a.index - b.index));
          assert.deepEqual(actual.map(item => item.title), ['幼児部', '初等部', '中等部', '高等部', '国際学級']);
          const expectedCourseFiles = [
            'img_course-preschool.webp', 'img_course-elementary.webp', 'img_course-junior.webp',
            'img_course-high.webp', 'img_course-international.webp'
          ];
          const actualCourseFiles = actual.map(item => item.src.split('/').pop());
          assert.ok(actualCourseFiles.every((file, index) => sameFixtureFile(file, expectedCourseFiles[index])), JSON.stringify({actualCourseFiles, expectedCourseFiles}));
          assert.ok(actual.every(item => item.origin === base.origin));
          return actual;
        };
        const ordinaryCourse = await assertOrdinaryCourse();
        const data = await panel.evaluate(el => {
          const rect = node => {
            const r = node.getBoundingClientRect();
            return { x: r.left, y: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
          };
          const fits = node => node.scrollWidth <= node.clientWidth + 1;
          const heading = el.querySelector('.jwsnj_topNews_head');
          const list = el.querySelector('.module_newsList-01');
          const blossom = heading.querySelector('img');
          const section = el.closest('.top_news-01');
          const arrow = heading.querySelector('.jwsnj_topNews_arrow');
          const moreLabel = heading.querySelector('.jwsnj_topNews_moreLabel');
          const en = heading.querySelector('.jwsnj_topNews_en');
          const ja = heading.querySelector('.jwsnj_topNews_ja');
          return {
            panel: rect(el), header: rect(heading), list: rect(list), gap: getComputedStyle(el).rowGap,
            sizes: [getComputedStyle(en).fontSize, getComputedStyle(ja).fontSize, getComputedStyle(heading.querySelector('a')).fontSize],
            moreLabel: { rect: rect(moreLabel), lineHeight: parseFloat(getComputedStyle(moreLabel).lineHeight), fits: fits(moreLabel), gap: arrow.getBoundingClientRect().left - moreLabel.getBoundingClientRect().right },
            arrow: rect(arrow), blossom: [blossom.complete, blossom.naturalWidth, blossom.naturalHeight, rect(blossom)],
            panelFits: fits(el), sectionFits: fits(section), documentFits: document.documentElement.scrollWidth <= innerWidth + 1,
            rows: [...list.children].map(row => {
              const wrapper = row.firstElementChild;
              const head = row.querySelector('.head');
              const date = head.querySelector('.date');
              const label = head.querySelector('.label');
              const body = row.querySelector('.body');
              const title = body.querySelector('.title');
              const w = getComputedStyle(wrapper);
              const l = getComputedStyle(label);
              return { row: rect(row), head: rect(head), date: rect(date), label: rect(label), body: rect(body), title: rect(title),
                gap: w.rowGap, columnGap: w.columnGap, padding: [w.paddingTop, w.paddingBottom], display: w.display,
                dateText: date.textContent.trim(), dateFont: getComputedStyle(date).fontSize, labelStyle: [l.fontSize, l.fontWeight, l.lineHeight],
                titleFont: getComputedStyle(title).fontSize, border: getComputedStyle(row).borderBottomWidth,
                // Firefox reports clientWidth 0 for an inline title, so judge that box by its painted lines.
                fits: [row, wrapper, head, body, label].every(fits) && (fits(title) || (
                  getComputedStyle(title).display === 'inline' && title.getClientRects().length > 0 &&
                  [...title.getClientRects()].every(box => box.left >= body.getBoundingClientRect().left - 1 &&
                    box.right <= body.getBoundingClientRect().right + 1)
                )) };
            })
          };
        });
        console.log(JSON.stringify({ topNews: 'MEASURED', engine: engineName, width, data }));
        const wide = width >= 768;
        assert.equal(data.gap, '32px');
        assert.deepEqual(data.sizes, wide ? ['46px', '15px', '16px'] : ['36px', '13px', '15px']);
        assert.ok(near(data.arrow.width, 32) && near(data.arrow.height, 32));
        assert.ok(data.moreLabel.fits && near(data.moreLabel.gap, 16), JSON.stringify(data.moreLabel));
        if (width === 375 || width >= 768) assert.ok(near(data.moreLabel.rect.height, data.moreLabel.lineHeight), JSON.stringify(data.moreLabel));
        assert.ok(data.blossom[0] && data.blossom[1] > 0 && data.blossom[2] > 0);
        assert.ok(near(data.blossom[3].width, 12) && near(data.blossom[3].height, 12), JSON.stringify(data.blossom));
        if (!data.documentFits) {
          const overflow = await page.evaluate(() => {
            const root = document.documentElement;
            const body = document.body;
            const nodes = [];
            for (const node of body.querySelectorAll('*')) {
              const r = node.getBoundingClientRect();
              if (!r.width || !r.height || (r.right <= innerWidth + 1 && r.left >= -1)) continue;
              const clips = [];
              for (let parent = node.parentElement; parent && parent !== root; parent = parent.parentElement) {
                const style = getComputedStyle(parent);
                if (['hidden', 'clip', 'auto', 'scroll'].includes(style.overflowX)) {
                  clips.push({ tag: parent.tagName, className: parent.getAttribute('class'), overflowX: style.overflowX });
                }
              }
              nodes.push({ tag: node.tagName, className: node.getAttribute('class'), id: node.id,
                left: r.left, right: r.right, width: r.width, scrollWidth: node.scrollWidth, clientWidth: node.clientWidth, clips });
            }
            return { innerWidth, rootClientWidth: root.clientWidth, rootScrollWidth: root.scrollWidth,
              bodyScrollWidth: body.scrollWidth, nodes: nodes.sort((a, b) => b.right - a.right).slice(0, 30) };
          });
          console.log(JSON.stringify({ topNews: 'DOCUMENT_OVERFLOW', engine: engineName, width, overflow }));
        }
        assert.ok(data.panelFits && data.sectionFits && data.documentFits, JSON.stringify(data));
        for (const [i, row] of data.rows.entries()) {
          assert.ok(row.fits, JSON.stringify(row));
          assert.match(row.dateText, /^\d{2}\.\d{2}\.\d{4}$/);
          assert.deepEqual([row.dateFont, row.titleFont], ['14px', '16px']);
          assert.deepEqual(row.labelStyle.slice(0, 2), ['11px', '700']);
          assert.ok(near(row.label.x - row.date.right, 20) && row.label.width >= 99, JSON.stringify(row));
          assert.deepEqual(row.padding, Array(2).fill(wide ? '24px' : '20px'));
          assert.equal(row.border, i === 4 ? '0px' : '1px');
          if (wide) {
            assert.equal(row.display, 'grid');
            assert.ok(near(row.body.x - row.head.right, 40), JSON.stringify(row));
          } else {
            assert.equal(row.display, 'flex');
            assert.ok(near(row.body.y - row.head.bottom, 20) && near(row.body.x, row.head.x), JSON.stringify(row));
          }
        }
        const link = rows.first().locator('a.link');
        await more.evaluate(el => el.scrollIntoView({ block: 'center' }));
        await more.focus();
        await page.keyboard.press('Tab');
        assert.equal(await link.evaluate(el => document.activeElement === el), true);
        assert.equal(await link.evaluate(el => el.matches(':focus-visible')), true);
        await link.evaluate(el => el.scrollIntoView({ block: 'center' }));
        await link.hover();
        const highlight = link.locator('.title');
        await page.waitForFunction(() => getComputedStyle(document.querySelector('.top_news-01 .mnl-01_article .title')).backgroundSize.startsWith('100%'));
        assert.equal(await highlight.evaluate(el => getComputedStyle(el).transitionDuration), '0.3s');
        await more.hover();
        const arrow = more.locator('.jwsnj_topNews_arrow');
        await page.waitForFunction(() => getComputedStyle(document.querySelector('.jwsnj_topNews_arrow')).color === 'rgb(40, 172, 95)');
        assert.equal(await arrow.evaluate(el => getComputedStyle(el, '::before').fontSize), '12px');
        await page.mouse.move(0, 0);
        await page.locator('body').evaluate(el => document.activeElement?.blur());
        await page.waitForFunction(() => {
          const arrow = document.querySelector('.jwsnj_topNews_arrow');
          const title = document.querySelector('.top_news-01 .mnl-01_article .title');
          return getComputedStyle(arrow).backgroundColor === 'rgb(40, 172, 95)' && parseFloat(getComputedStyle(title).backgroundSize) === 0;
        });
        if (width === 375 || width === 1380) {
          await panel.screenshot({ path: 'form-qa-results/top-news-' + engineName + '-' + width + '.png',
            style: '#global_header { visibility: hidden !important; }' });
        }
        console.log(JSON.stringify({ topNews: 'PASS', engine: engineName, width }));

        // Verify the actual adjacent Instagram view without changing the
        // approved News row owner or fabricating the pending account URL.
        const instagram = section.locator('.jwsnj_topInstagram');
        assert.equal(await instagram.count(), 1);
        assert.equal(await instagram.locator('h2').textContent(), 'Instagram');
        assert.equal(await instagram.locator('a[href],button,[tabindex]').count(), 0);
        const follow = instagram.locator('a.jwsnj_topInstagram_follow');
        assert.equal(await follow.count(), 1);
        assert.equal(await follow.textContent(), 'Follow us！');
        assert.equal(await follow.getAttribute('href'), null);
        // The reflected tabIndex IDL value of a href-less anchor can be 0.
        // Test actual focusability and sequential navigation, not that value.
        const previousLink = rows.locator('a.link').last();
        await previousLink.focus();
        assert.ok(await previousLink.evaluate(el => el === document.activeElement));
        const focusEvidence = await follow.evaluate(el => {
          const before = document.activeElement;
          el.focus();
          return { reflectedTabIndex: el.tabIndex, focused: document.activeElement === el,
            previousRetained: document.activeElement === before };
        });
        assert.equal(focusEvidence.focused, false, JSON.stringify(focusEvidence));
        assert.equal(focusEvidence.previousRetained, true, JSON.stringify(focusEvidence));
        await page.keyboard.press('Tab');
        assert.equal(await follow.evaluate(el => el === document.activeElement), false);
        console.log(JSON.stringify({ instagramFollowFocus:'PASS', engine:engineName, width, focusEvidence }));
        await page.evaluate(() => document.activeElement?.blur());
        await instagram.locator('img').evaluate(async img => { img.loading = 'eager'; await img.decode(); });
        const measureInstagram = () => instagram.evaluate(el => {
          const rect = node => {
            const r = node.getBoundingClientRect();
            return { x:r.left, y:r.top, right:r.right, bottom:r.bottom, width:r.width, height:r.height };
          };
          const fits = node => node.scrollWidth <= node.clientWidth + 1;
          const parent = el.parentElement;
          const news = parent.querySelector('.jwsnj_topNews_panel');
          const heading = el.querySelector('.jwsnj_topInstagram_heading');
          const icon = el.querySelector('.jwsnj_topInstagram_icon');
          const copy = el.querySelector('.jwsnj_topInstagram_copy');
          const label = copy.querySelector('.jwsnj_topInstagram_label');
          const description = copy.querySelector('.jwsnj_topInstagram_description');
          const art = el.querySelector('.jwsnj_topInstagram_art');
          const follow = el.querySelector('.jwsnj_topInstagram_follow');
          const arrow = follow.querySelector('.jwsnj_topInstagram_arrow');
          const followStyle = getComputedStyle(follow);
          const followGlyph = getComputedStyle(arrow, '::before');
          const style = getComputedStyle(el);
          const glyph = getComputedStyle(icon, '::before');
          return { panel:rect(el),news:rect(news),heading:rect(heading),icon:rect(icon),copy:rect(copy),
            label:rect(label),description:rect(description),art:rect(art),
            gap:parseFloat(style.rowGap),copyGap:parseFloat(getComputedStyle(copy).rowGap),
            padding:[style.paddingTop,style.paddingBottom,style.paddingLeft,style.paddingRight].map(parseFloat),
            font:[heading,label,description].map(n=>getComputedStyle(n).fontSize),
            iconFont:glyph.fontSize,iconFamily:glyph.fontFamily,iconContent:glyph.content,
            src:new URL(art.currentSrc).pathname,natural:[art.naturalWidth,art.naturalHeight],
            follow: {rect:rect(follow),arrow:rect(arrow),font:followStyle.fontSize,
              cursor:followStyle.cursor,arrowFont:followGlyph.fontSize,arrowContent:followGlyph.content,
              transition:followStyle.transitionDuration},
            fits:[el,heading,copy,label,description,follow,follow.firstElementChild].every(fits),
            docFits:document.documentElement.scrollWidth<=innerWidth+1 };
        });
        const ig = await measureInstagram();
        console.log(JSON.stringify({ topInstagram:'MEASURED', engine:engineName,width,ig }));
        const desktop = width >= 1080;
        assert.ok(ig.fits && ig.docFits, JSON.stringify(ig));
        assert.deepEqual(ig.font,desktop?['22px','16px','14px']:['20px','13px','14px']);
        assert.equal(ig.iconFont,desktop?'28px':'22px');
        assert.ok(ig.iconContent.includes('\uf16d') && /brands/i.test(ig.iconFamily),JSON.stringify(ig));
        assert.equal(ig.gap,desktop?24:20);
        assert.equal(ig.copyGap,16);
        assert.deepEqual(ig.padding.slice(0,2),desktop?[56,32]:[32,24]);
        assert.ok(ig.src.endsWith('/images/top/img_instagram.svg') && ig.natural.every(n=>n>0));
        assert.ok(near(ig.art.width,desktop?66:42) && near(ig.art.height,ig.art.width*155/66,2),JSON.stringify(ig));
        assert.ok(near(ig.copy.x-ig.panel.x,ig.padding[2])&&near(ig.panel.right-ig.copy.right,ig.padding[3]),JSON.stringify(ig));
        assert.ok(near((ig.art.x+ig.art.right)/2,(ig.panel.x+ig.panel.right)/2),JSON.stringify(ig));
        const innerWidth = ig.copy.width;
        assert.ok(near(ig.follow.rect.width,Math.min(200,innerWidth))&&ig.follow.rect.height>=39.5&&
          near(ig.follow.rect.y,ig.art.bottom)&&near((ig.follow.rect.x+ig.follow.rect.right)/2,(ig.panel.x+ig.panel.right)/2),
          JSON.stringify(ig));
        assert.equal(ig.follow.font,'16px');
        assert.equal(ig.follow.arrowFont,desktop?'14px':'12px');
        assert.ok(ig.follow.arrowContent.includes('\uf061')&&ig.follow.cursor==='default',JSON.stringify(ig));
        assert.ok(ig.follow.transition.split(',').every(value=>parseFloat(value)===0.3),JSON.stringify(ig));
        console.log(JSON.stringify({instagramFollow:'PASS',engine:engineName,width}));
        if(desktop) {
          assert.ok(near(ig.panel.x-ig.news.right,80)&&near(ig.panel.y,ig.news.y)&&near(ig.panel.height,ig.news.height),JSON.stringify(ig));
        } else {
          assert.ok(near(ig.panel.y-ig.news.bottom,40)&&near(ig.panel.width,ig.news.width),JSON.stringify(ig));
        }
        if(width===375||width===1380) {
          await section.screenshot({path:'form-qa-results/top-news-instagram-'+engineName+'-'+width+'.png',
            style:'#global_header { visibility: hidden !important; }'});
          const originalLabel = await instagram.locator('.jwsnj_topInstagram_label').textContent();
          await instagram.locator('.jwsnj_topInstagram_label').evaluate(el=>{el.append(' 長い編集用の検証文言 LongEditableLabel1234567890');});
          try {
            for(const scale of [1.5,2]) {
              await page.evaluate(scale=>{document.documentElement.style.fontSize=(16*scale)+'px';},scale);
              const stress=await measureInstagram();
              console.log(JSON.stringify({topInstagramStress:'MEASURED',engine:engineName,width,scale,stress}));
              assert.ok(stress.fits&&stress.docFits,JSON.stringify(stress));
            }
          } finally {
            await page.evaluate(()=>document.documentElement.style.removeProperty('font-size'));
            await instagram.locator('.jwsnj_topInstagram_label').evaluate((el, value)=>{el.textContent=value;},originalLabel);
          }
        }
        console.log(JSON.stringify({topInstagram:'PASS',engine:engineName,width}));

        // The fixed TOP components were verified in isolated fixtures.
        // Verify their actual front-page.php callsites and stylesheet cascade
        // without seeding missing ACF data or inventing destinations.
        const catchphrase = page.locator('.top_mainVisual > .jwsnj_topCatchphrase');
        const applicants = page.locator('main.global_contents > .jwsnj_topApplicants');
        assert.equal(await catchphrase.count(), 1);
        assert.equal(await applicants.count(), 1);
        assert.equal(await applicants.locator('a.jwsnj_topApplicants_link').count(), 3);
        assert.equal(await applicants.locator('a[href],button,[tabindex]').count(), 0);
        for (const component of [catchphrase, applicants]) {
          await component.evaluate(async el => {
            const visible = [...el.querySelectorAll('img')].filter(img => img.getClientRects().length);
            await Promise.all(visible.map(async img => { img.loading = 'eager'; await img.decode(); }));
          });
        }
        const fixed = await page.evaluate(() => {
          const rect = node => {
            const r = node.getBoundingClientRect();
            return { x:r.left, y:r.top, right:r.right, bottom:r.bottom, width:r.width, height:r.height };
          };
          const fits = node => node.scrollWidth <= node.clientWidth + 1;
          const catchphrase = document.querySelector('.top_mainVisual > .jwsnj_topCatchphrase');
          const copy = catchphrase.querySelector('.jwsnj_topCatchphrase_copy');
          const pc = catchphrase.querySelector('.jwsnj_topCatchphrase_artPc');
          const sp = catchphrase.querySelector('.jwsnj_topCatchphrase_artSp');
          const section = document.querySelector('main.global_contents > .jwsnj_topApplicants');
          const inner = section.querySelector('.jwsnj_topApplicants_inner');
          const content = section.querySelector('.jwsnj_topApplicants_content');
          const photo = section.querySelector('.jwsnj_topApplicants_photo');
          const img = photo.querySelector('img');
          const news = document.querySelector('main.global_contents > .top_news-01');
          const assets = root => [...root.querySelectorAll('img')].filter(img => img.getClientRects().length).map(img => ({
            path:new URL(img.currentSrc).pathname, natural:[img.naturalWidth,img.naturalHeight], rect:rect(img)
          }));
          const shadow = getComputedStyle(photo, '::before');
          return { desktop:matchMedia('(min-width: 67.5rem)').matches,
            documentFits:document.documentElement.scrollWidth <= innerWidth + 1,
            catchphrase:{ rect:rect(catchphrase), copy:rect(copy), font:getComputedStyle(copy).fontSize,
              direction:getComputedStyle(copy).flexDirection, pc:getComputedStyle(pc).display, sp:getComputedStyle(sp).display,
              assets:assets(catchphrase), fits:fits(catchphrase)&&fits(copy) },
            applicants:{ rect:rect(section), inner:rect(inner), content:rect(content), photo:rect(photo), image:rect(img),
              photoPath:new URL(img.currentSrc).pathname, shadow:[parseFloat(shadow.width),parseFloat(shadow.height)],
              photoNatural:[img.naturalWidth,img.naturalHeight],
              photoFit:getComputedStyle(img).objectFit, photoPosition:getComputedStyle(img).objectPosition,
              titleFont:getComputedStyle(section.querySelector('.jwsnj_topApplicants_en')).fontSize,
              padding:[parseFloat(getComputedStyle(section).paddingTop),parseFloat(getComputedStyle(section).paddingBottom)],
              gap:parseFloat(getComputedStyle(inner).gap), rows:[...section.querySelectorAll('.jwsnj_topApplicants_link')].map(row=>{
                const icon=row.querySelector('img'), arrow=row.querySelector('.jwsnj_topApplicants_arrow');
                return { rect:rect(row),icon:rect(icon),arrow:rect(arrow),fits:fits(row),font:getComputedStyle(row).fontSize };
              }), assets:assets(section), fits:[section,inner,content,photo].every(fits),
              newsTop:rect(news).y }
          };
        });
        console.log(JSON.stringify({ topFixedRealWP:'MEASURED',engine:engineName,width,fixed }));
        const c = fixed.catchphrase, f = fixed.applicants;
        assert.ok(fixed.documentFits && c.fits && f.fits, JSON.stringify(fixed));
        assert.equal(c.font, fixed.desktop?'48px':'28px');
        assert.equal(c.direction, fixed.desktop?'row':'column');
        assert.equal(c.pc, fixed.desktop?'block':'none');
        assert.equal(c.sp, fixed.desktop?'none':'block');
        assert.equal(c.assets.length, fixed.desktop?5:1);
        assert.ok(c.assets.every(asset=>asset.natural.every(n=>n>0)&&asset.rect.width>0&&asset.rect.height>0), JSON.stringify(c));
        assert.equal(f.titleFont, fixed.desktop?'46px':'36px');
        assert.deepEqual(f.padding, fixed.desktop?[100,100]:[64,64]);
        assert.equal(f.gap, fixed.desktop?90:40);
        assert.ok(sameFixtureFile(f.photoPath, 'img_applicants.webp')&&f.assets.length===4&&
          f.assets.every(asset=>asset.natural.every(n=>n>0)&&asset.rect.width>0&&asset.rect.height>0),JSON.stringify(f));
        assert.ok(near(f.image.width,f.photo.width*0.9302,2)&&near(f.image.height,f.image.width*1.25,2)&&
          near(f.photo.bottom-f.image.bottom,f.photo.width*0.0698,2)&&near(f.shadow[0],f.image.width,2)&&
          near(f.shadow[1],f.image.height,2),JSON.stringify(f));
        // Validate the effective source crop, not merely the outer image box.
        // Both approved Figma nodes use source transform [[0.6,0,0.048874],[0,1,0]].
        assert.deepEqual(f.photoNatural,[1448,1086]);
        assert.equal(f.photoFit,'cover');
        const [positionX,positionY] = f.photoPosition.split(' ').map(parseFloat);
        const coverScale = Math.max(f.image.width/f.photoNatural[0],f.image.height/f.photoNatural[1]);
        const renderedWidth = f.photoNatural[0]*coverScale;
        const renderedHeight = f.photoNatural[1]*coverScale;
        const crop = [f.image.width/renderedWidth,f.image.height/renderedHeight,
          (renderedWidth-f.image.width)*positionX/100/renderedWidth,
          (renderedHeight-f.image.height)*positionY/100/renderedHeight];
        assert.ok(crop.every((value,index)=>near(value,[0.6,1,0.048874,0][index],0.001)),JSON.stringify({crop,f}));
        console.log(JSON.stringify({applicantsCrop:'PASS',engine:engineName,width,crop}));
        assert.ok(f.rows.every(row=>row.fits&&near(row.icon.width,fixed.desktop?56:36)&&near(row.arrow.width,24)&&
          near(row.arrow.height,24)&&row.font===(fixed.desktop?'18px':'16px')),JSON.stringify(f.rows));
        assert.ok(f.newsTop>=f.rect.bottom-1,JSON.stringify(f));
        if(fixed.desktop) assert.ok(near(f.photo.x-f.content.right,90,2)&&near(f.photo.y,f.content.y),JSON.stringify(f));
        else assert.ok(near(f.photo.y-f.content.bottom,40,2),JSON.stringify(f));
        if(width===375||width===1380) {
          for(const [label,component] of [['catchphrase',catchphrase],['applicants',applicants]]) {
            await component.screenshot({path:'form-qa-results/top-fixed-wp-'+label+'-'+engineName+'-'+width+'.png',
              style:'#global_header { visibility: hidden !important; }'});
          }
          // Capture the actual composed TOP; missing CMS sections remain missing
          // rather than being faked by this fixed-content test.
          await prepareTopCapture(page, engineName, width, 'normal');
          await page.screenshot({path:'form-qa-results/top-fixed-wp-page-'+engineName+'-'+width+'.png',fullPage:true,
            style:'#global_header { visibility: hidden !important; }'});
        }
        console.log(JSON.stringify({ topFixedRealWP:'PASS',engine:engineName,width }));

        // DESIGN_FOUNDATION 2026-12-01 explicitly supplies the four fixed
        // About photos on the normal TOP. The old opt-in must not duplicate
        // them, replace their images, or invent a link. Other CMS-only
        // sections retain their independent empty-state and fixture checks.
        const assertFixedAbout = async () => {
          const list = page.locator('main.global_contents > .jwsnj_topAbout [data-about-cards]');
          assert.equal(await list.count(),1);
          const actual = await list.locator('[data-about-card]').evaluateAll(cards => cards.map(card => ({
            title:card.querySelector('.jwsnj_topAbout_cardLabel > span').textContent,
            file:new URL(card.querySelector('img').src).pathname.split('/').pop(),
            origin:new URL(card.querySelector('img').src).origin,
            pressed:card.querySelector('[data-about-select]').getAttribute('aria-pressed'),
            links:card.querySelectorAll('a[href]').length
          })));
          const expectedAboutFiles = ['img_about-overview.webp','img_mv-05.webp','img_about-education.webp','img_mv-06.webp'];
          assert.deepEqual(actual.map(card => card.title), ['学校概要','教育環境','教育内容','交通アクセス']);
          assert.ok(actual.every((card, index) => sameFixtureFile(card.file, expectedAboutFiles[index])), JSON.stringify(actual));
          assert.ok(actual.every(card=>card.origin===base.origin&&card.pressed==='false'&&card.links===0),JSON.stringify(actual));
          return actual;
        };
        const ordinaryAbout = await assertFixedAbout();
        console.log(JSON.stringify({topAboutFixedOrdinary:'PASS',engine:engineName,width,count:ordinaryAbout.length}));
        const aboutUrl = new URL(base.href);
        aboutUrl.searchParams.set('jwsnj_about_qa','1');
        assert.equal((await page.goto(aboutUrl.href,{waitUntil:'load'})).status(),200);
        await page.evaluate(() => document.fonts.ready);
        assert.deepEqual(await assertFixedAbout(),ordinaryAbout);
        const about = page.locator('main.global_contents > .jwsnj_topAbout');
        assert.equal(await about.count(),1);
        const cards = about.locator('[data-about-card]');
        const buttons = cards.locator('[data-about-select]');
        assert.equal(await cards.count(),4);
        await page.waitForFunction(() => [...document.querySelectorAll('.jwsnj_topAbout [data-about-select]')].every(button=>!button.disabled));
        await about.locator('img').evaluateAll(images=>Promise.all(images.map(img=>{img.loading='eager';return img.decode();})));
        const measureAbout = () => about.evaluate(el => {
          const rect = node => {const r=node.getBoundingClientRect();return {x:r.left,y:r.top,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
          const fits = node => node.scrollWidth<=node.clientWidth+1;
          const map=el.querySelector('.jwsnj_topAbout_map'),shape=map.querySelector('.jwsnj_topAbout_shape');
          const copy=el.querySelector('.jwsnj_topAbout_copy'),list=el.querySelector('[data-about-cards]');
          const next=el.nextElementSibling;
          const nextHeading=next?.querySelector('h2');
          const scene=el.querySelector('.jwsnj_topAbout_scene');
          return {scene:rect(scene),sceneOpacity:getComputedStyle(scene.querySelector('img')).opacity,nextHeadingTop:nextHeading?rect(nextHeading).y:null,desktop:matchMedia('(min-width: 67.5rem)').matches,section:rect(el),main:rect(el.parentElement),copy:rect(copy),
            map:rect(map),mapPosition:getComputedStyle(map).position,shape:rect(shape),
            assets:[...el.querySelectorAll('img')].map(img=>({path:new URL(img.currentSrc).pathname,natural:[img.naturalWidth,img.naturalHeight]})),
            docFits:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,copyFits:fits(copy),
            nextTop:next?rect(next).y:null,list:rect(list),leadFont:getComputedStyle(copy.querySelector('.jwsnj_topAbout_lead')).fontSize,
            cards:[...list.children].map(li=>{
              const button=li.querySelector('button'),photo=li.querySelector('.jwsnj_topAbout_cardPhoto'),img=photo.querySelector('img');
              const style=getComputedStyle(img),p=getComputedStyle(photo),label=li.querySelector('.jwsnj_topAbout_cardLabel');
              const w=parseFloat(p.width),h=parseFloat(p.height),iw=parseFloat(style.width),ih=parseFloat(style.height);
              return {box:rect(li),title:label.firstElementChild.textContent,fit:style.objectFit,overflow:p.overflow,
                source:new URL(img.currentSrc).pathname,natural:[img.naturalWidth,img.naturalHeight],crop:[w/iw,h/ih,-parseFloat(style.left)/iw,-parseFloat(style.top)/ih],
                photoRatio:w/h,transform:getComputedStyle(li).transform,z:getComputedStyle(li).zIndex,
                arrow:label.lastElementChild.offsetWidth,fits:fits(button)&&fits(label),pressed:button.getAttribute('aria-pressed')};
            })};
        });
        const aboutData=await measureAbout();
        console.log(JSON.stringify({topAboutRealWP:'MEASURED',engine:engineName,width,aboutData}));
        assert.ok(aboutData.docFits&&aboutData.copyFits&&aboutData.assets.length===9&&aboutData.assets.every(asset=>asset.natural.every(n=>n>0)),JSON.stringify(aboutData));
        assert.equal(aboutData.assets.filter(asset=>asset.path.endsWith('/images/top/img_about-bg-03.webp')).length,1);
        assert.equal(aboutData.sceneOpacity,'0.42');
        assert.ok(near(aboutData.scene.height,aboutData.desktop?1380:1870));
        assert.equal(aboutData.mapPosition,'absolute');
        assert.equal(aboutData.leadFont,aboutData.desktop?'32px':'28px');
        assert.ok(near(aboutData.shape.width/aboutData.shape.height,280/534,0.015));
        assert.deepEqual(aboutData.cards.map(card=>card.title),['学校概要','教育環境','教育内容','交通アクセス']);
        const expectedCrops=[
          {file:'img_about-overview.webp',natural:[1080,720],sp:[0.341071874,0.356105953,0.205410421,0.213987723],pc:[0.341071874,0.624965966,0.205630675,0.213899478]},
          {file:'img_mv-05.webp',natural:[2149,1399],sp:[0.401275873,0.418963701,0.208340928,0.331894428],pc:[0.401275873,0.735281289,0.208340928,0.132034898]},
          {file:'img_about-education.webp',natural:[1080,810],sp:[0.426490813,0.445290148,0.173350468,0.435207635],pc:[0.3,0.549707592,0.256000042,0.252384633]},
          {file:'img_mv-06.webp',natural:[1280,960],sp:[0.505867004,0.528165102,0.121582814,0.161367178],pc:[0.401275873,0.735281289,0.056264307,0]}
        ];
        for(const [i,card] of aboutData.cards.entries()) {
          const expected=expectedCrops[i],crop=aboutData.desktop?expected.pc:expected.sp;
          assert.ok(sameFixtureFile(card.source, expected.file),JSON.stringify(card));
          assert.deepEqual(card.natural,expected.natural);
          assert.ok(card.fit==='fill'&&card.overflow==='hidden'&&card.fits&&card.pressed==='false'&&near(card.arrow,24),JSON.stringify(card));
          assert.ok(card.crop.every((value,index)=>near(value,crop[index],0.002)),JSON.stringify({card,crop}));
          assert.ok(near(card.photoRatio,aboutData.desktop?280/351:260/186,0.02),JSON.stringify(card));
          assert.ok(card.box.x>=aboutData.main.x-2&&card.box.right<=aboutData.main.right+2,JSON.stringify(card));
        }
        if(aboutData.desktop) {
          assert.ok(aboutData.cards[0].transform!=='none'&&aboutData.cards[2].transform!=='none');
          assert.ok(aboutData.cards[0].box.right>aboutData.cards[1].box.x&&aboutData.cards[2].box.right>aboutData.cards[3].box.x);
        } else {
          for(let i=1;i<4;i++) assert.ok(near(aboutData.cards[i].box.y-aboutData.cards[i-1].box.bottom,20,2));
        }
        // Course overlaps the About background by 329px PC / 242px SP.
        // PC 114:633 ends 100px above the white panel 114:635, so the cards
        // stay clear of that panel, not only its heading.
        assert.ok(aboutData.nextTop!==null&&aboutData.nextHeadingTop!==null,JSON.stringify(aboutData));
        assert.ok(near(aboutData.section.bottom-aboutData.nextTop,aboutData.desktop?329:242),JSON.stringify(aboutData));
        assert.ok(aboutData.cards.every(card=>card.box.bottom<=aboutData.nextHeadingTop+1),JSON.stringify(aboutData));
        if(aboutData.desktop) assert.ok(aboutData.cards.every(card=>card.box.bottom<=aboutData.nextTop-80),JSON.stringify(aboutData));
        if(width===375||width===1380) {
          await about.screenshot({path:'form-qa-results/top-about-wp-'+engineName+'-'+width+'.png',
            style:'#global_header { visibility: hidden !important; }'});
          await prepareTopCapture(page, engineName, width, 'about');
          await page.screenshot({path:'form-qa-results/top-about-wp-page-'+engineName+'-'+width+'.png',fullPage:true,
            style:'#global_header { visibility: hidden !important; }'});
        }
        const pressed = () => buttons.evaluateAll(items=>items.map(button=>button.getAttribute('aria-pressed')));
        await buttons.first().focus();
        await page.keyboard.press('Space');
        assert.deepEqual(await pressed(),['true','false','false','false']);
        await page.keyboard.press('Tab');
        assert.ok(await buttons.nth(1).evaluate(button=>button===document.activeElement));
        await page.keyboard.press('Enter');
        assert.deepEqual(await pressed(),['false','true','false','false']);
        // Real pointer activation; no forced click or injected initializer.
        await buttons.nth(2).click();
        assert.deepEqual(await pressed(),['false','false','true','false']);
        assert.equal(await buttons.nth(2).evaluate(button=>getComputedStyle(button.closest('li')).zIndex),aboutData.desktop?'7':'6');
        const normal=await page.goto(base.href,{waitUntil:'load'});
        assert.equal(normal.status(),200);
        assert.deepEqual(await assertFixedAbout(),ordinaryAbout);
        console.log(JSON.stringify({topAboutRealWP:'PASS',engine:engineName,width}));

        // Reuse the actual Notice template and WordPress sanitation in a
        // separate opt-in fixture, not an ACF repeater emulation.
        assert.equal(await page.locator('#top_notice-01').count(),0);
        for (const mode of ['single','multiple']) {
          const url = new URL(base.href);
          url.searchParams.set('jwsnj_notice_qa',mode);
          assert.equal((await page.goto(url.href,{waitUntil:'load'})).status(),200);
          await page.evaluate(()=>document.fonts.ready);
          const notice = page.locator('.top_mainVisual > #top_notice-01');
          const link = notice.locator('a');
          assert.equal(await notice.count(),1);
          assert.equal(await link.count(),1);
          if (mode === 'multiple') {
            await page.waitForFunction(() => {
              const el = document.querySelector('#top_notice-01 [data-notice-viewport]');
              return !!(el && el.swiper && !el.swiper.destroyed && el.swiper.slides.length === 3);
            });
            assert.equal(await notice.locator('[data-notice-prev]').count(), 1);
            assert.equal(await notice.locator('[data-notice-next]').count(), 1);
          } else {
            assert.equal(await notice.locator('[data-notice-viewport]').count(), 0);
          }
          const destination = new URL(await link.getAttribute('href'),base);
          assert.equal(destination.origin,base.origin);
          assert.equal(destination.searchParams.get('page_id'),String(archiveId));
          const measure = () => notice.evaluate(el=>{
            const rect = node=>{const r=node.getBoundingClientRect();return {x:r.left,y:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
            // display: contents has no box, so measure the date text itself.
            const textRect = node=>{const range=document.createRange();range.selectNodeContents(node);const r=range.getBoundingClientRect();return {x:r.left,y:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
            const fits = node=>node.scrollWidth<=node.clientWidth+1;
            const box=el.querySelector('.jwsnj_topNotice_box'),title=box.querySelector('h2'),bell=title.firstElementChild;
            const list=box.querySelector('ul'),label=title.querySelector('.jwsnj_topNotice_label'),bs=getComputedStyle(box),glyph=getComputedStyle(bell,'::before');
            const visible = node => !node.classList.contains('swiper-wrapper') && !(node.classList.contains('swiper-slide') && !node.classList.contains('swiper-slide-active'));
            const previous=el.previousElementSibling,next=document.querySelector('main.global_contents');
            return {section:rect(el),box:rect(box),title:rect(title),bell:rect(bell),label:rect(label),
              labelLine:parseFloat(getComputedStyle(label).lineHeight),list:rect(list),direction:bs.flexDirection,gap:parseFloat(bs.gap),
              padding:[bs.paddingTop,bs.paddingRight,bs.paddingBottom,bs.paddingLeft].map(parseFloat),
              margin:parseFloat(getComputedStyle(el).marginTop),titleGap:parseFloat(getComputedStyle(title).columnGap),
              sectionPosition:getComputedStyle(el).position,sectionPadding:parseFloat(getComputedStyle(el).paddingTop),
              glyph:glyph.content,glyphSize:glyph.fontSize,
              prevBottom:previous?rect(previous).bottom:null,nextTop:rect(next).y,
              fits:[el,box,title,label,list,...list.querySelectorAll('li,.jwsnj_topNotice_text')].filter(visible).every(fits),
              docFits:document.documentElement.scrollWidth<=innerWidth+1,
              rows:[...list.children].map(li=>{const date=li.querySelector('time'),body=li.querySelector('.jwsnj_topNotice_text');
                return {date:date?textRect(date):null,datetime:date?.dateTime??null,dateFont:date?getComputedStyle(date).fontSize:null,
                  body:rect(body),font:getComputedStyle(body).fontSize,gap:parseFloat(getComputedStyle(li).gap),text:body.textContent};})};
          });
          const data=await measure(),wide=width>=768;
          console.log(JSON.stringify({topNoticeRealWP:'MEASURED',engine:engineName,width,mode,data}));
          assert.ok(data.fits&&data.docFits&&data.prevBottom!==null&&data.section.y>=data.prevBottom-1&&data.nextTop>=data.section.bottom-1,JSON.stringify(data));
          assert.equal(data.direction,wide?'row':'column');
          assert.equal(data.gap,wide?32:16);
          assert.deepEqual(data.padding,wide?[12,31,12,23]:[19,19,19,19]);
          assert.equal(data.margin,wide?48:24);
          assert.equal(data.sectionPosition,'static');
          assert.equal(data.sectionPadding,0);
          assert.ok(near(data.section.y-data.prevBottom,data.margin,2)&&near(data.box.y,data.section.y,2),JSON.stringify(data));
          assert.equal(data.titleGap,10);
          assert.ok(near(data.label.height,data.labelLine)&&near(data.label.x-data.bell.right,10)&&near(data.bell.width,20)&&near(data.bell.height,20),JSON.stringify(data));
          assert.ok(data.glyph.includes('\uf0f3')&&data.glyphSize==='10px');
          assert.equal(data.rows.length,mode==='multiple'?3:1);
          assert.equal(data.rows[0].datetime,'2026-01-27');
          assert.equal(data.rows[0].dateFont,wide?'14px':'13px');
          assert.ok(data.rows.every(row=>row.font===(wide?'15px':'14px')&&row.gap===(wide?16:10)),JSON.stringify(data));
          if(mode==='multiple') assert.ok(data.rows.slice(1).every(row=>row.date===null)&&!data.rows.some(row=>row.text.includes('Hidden row')));
          if(wide) assert.ok(near(data.list.x-data.title.right,32)&&data.box.height>=60,JSON.stringify(data));
          else assert.ok(near(data.list.y-data.title.bottom,16)&&data.rows[0].date.width>0&&data.rows[0].body.y-data.rows[0].date.bottom>=5&&data.rows[0].body.y-data.rows[0].date.bottom<=20,JSON.stringify(data));
          await link.scrollIntoViewIfNeeded();
          await page.mouse.move(0,0);
          const neutral=await link.evaluate(el=>getComputedStyle(el).textDecorationColor);
          assert.equal(await link.evaluate(el=>getComputedStyle(el).transitionDuration),'0.3s');
          await link.hover();
          await page.waitForFunction(()=>getComputedStyle(document.querySelector('#top_notice-01 a')).textDecorationColor==='rgba(0, 0, 0, 0)');
          await page.mouse.move(0,0);
          await page.waitForFunction(color=>getComputedStyle(document.querySelector('#top_notice-01 a')).textDecorationColor===color,neutral);
          await link.focus();
          await page.keyboard.press('Tab');
          await page.keyboard.press('Shift+Tab');
          assert.ok(await link.evaluate(el=>el===document.activeElement&&el.matches(':focus-visible')&&getComputedStyle(el).outlineStyle==='solid'));
          await page.emulateMedia({reducedMotion:'reduce'});
          assert.equal(await link.evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
          await page.emulateMedia({reducedMotion:'no-preference'});
          await link.evaluate(el=>el.blur());
          await page.mouse.move(0,0);
          if (mode === 'multiple') {
            const activeText = () => notice.locator('.swiper-slide-active .jwsnj_topNotice_text').innerText();
            const settleNotice = () => page.waitForFunction(() => {
              const swiper = document.querySelector('#top_notice-01 [data-notice-viewport]')?.swiper;
              return !swiper || !swiper.animating;
            });
            const stepNotice = async (control, needle) => {
              await settleNotice();
              await notice.locator(control).click();
              await page.waitForFunction(expected => document.querySelector('#top_notice-01 .swiper-slide-active .jwsnj_topNotice_text')?.textContent.includes(expected), needle);
              await settleNotice();
            };
            assert.match(await activeText(), /急募/);
            await stepNotice('[data-notice-next]', '長いお知らせ');
            await stepNotice('[data-notice-next]', '日付のないお知らせ');
            await stepNotice('[data-notice-next]', '急募');
            await stepNotice('[data-notice-prev]', '日付のないお知らせ');
            await stepNotice('[data-notice-next]', '急募');
          }
          if(width===375||width===1380) {
            await notice.screenshot({path:'form-qa-results/top-notice-wp-'+engineName+'-'+width+'-'+mode+'.png',
              style:'#global_header { visibility: hidden !important; }'});
            for(const scale of [1.5,2]) {
              await page.evaluate(scale=>{document.documentElement.style.fontSize=(16*scale)+'px';},scale);
              const stress=await measure();
              assert.ok(stress.fits&&stress.docFits&&stress.label.x>=stress.bell.right,JSON.stringify(stress));
            }
            await page.evaluate(()=>document.documentElement.style.removeProperty('font-size'));
          }
          console.log(JSON.stringify({topNoticeRealWP:'PASS',engine:engineName,width,mode}));
        }
        assert.equal((await page.goto(base.href,{waitUntil:'load'})).status(),200);
        assert.equal(await page.locator('#top_notice-01').count(),0);

        // Real WP_Query with a request-local, marked fixture constraint.
        // The Instagram sibling can be taller than zero/one news row.
        // Keep the News heading and content at their intrinsic block sizes.
        for (const mode of ['empty', 'single']) {
          const sparseUrl = new URL(base.href);
          sparseUrl.searchParams.set('jwsnj_news_qa', mode);
          assert.equal((await page.goto(sparseUrl.href, { waitUntil: 'load' })).status(), 200);
          await page.evaluate(() => document.fonts.ready);
          assert.equal(await section.count(), 1);
          assert.equal(await rows.count(), mode === 'single' ? 1 : 0);
          assert.equal(await panel.locator('.module_newsList-01').count(), mode === 'single' ? 1 : 0);
          if (mode === 'empty') {
            assert.equal(await panel.locator(':scope > p').textContent(), 'お知らせはありません。');
          } else {
            assert.match(await rows.first().locator('.title').textContent(), /No5$/);
            assert.equal(await rows.locator('a.link').count(), 1);
          }
          assert.equal(await instagram.count(), 1);
          assert.equal(await follow.count(), 1);
          const dest = new URL(await more.getAttribute('href'), base);
          assert.equal(dest.origin, base.origin);
          assert.equal(dest.searchParams.get('page_id'), String(archiveId));
          const sparse = await section.evaluate(el => {
            const rect = node => {
              const r = node.getBoundingClientRect();
              return { x:r.left, y:r.top, right:r.right, bottom:r.bottom, width:r.width, height:r.height };
            };
            const fits = node => node.scrollWidth <= node.clientWidth + 1;
            const panel = el.querySelector('.jwsnj_topNews_panel');
            const head = panel.querySelector('.jwsnj_topNews_head');
            const body = head.nextElementSibling;
            const instagram = el.querySelector('.jwsnj_topInstagram');
            const row = body.querySelector('.mnl-01_article');
            return { section:rect(el), panel:rect(panel), head:rect(head), body:rect(body),
              title:rect(head.querySelector('h2')), more:rect(head.querySelector('a')),
              instagram:rect(instagram), row:row ? rect(row) : null,
              alignment:getComputedStyle(panel).alignContent,
              gap:parseFloat(getComputedStyle(panel).rowGap),
              bodyMargin:parseFloat(getComputedStyle(body).marginTop),
              fits:[el,panel,head,body,instagram].every(fits),
              docFits:document.documentElement.scrollWidth<=innerWidth+1 };
          });
          console.log(JSON.stringify({topNewsSparse:'MEASURED',engine:engineName,width,mode,sparse}));
          assert.ok(sparse.fits&&sparse.docFits,JSON.stringify(sparse));
          assert.equal(sparse.alignment,'start');
          assert.equal(sparse.gap,32);
          assert.ok(near(sparse.head.y,sparse.panel.y)&&
            near(sparse.body.y-sparse.head.bottom,32+sparse.bodyMargin)&&
            sparse.head.height<=sparse.title.height+sparse.more.height+12+1,
            JSON.stringify(sparse));
          assert.ok(sparse.body.bottom<=sparse.panel.bottom+1,JSON.stringify(sparse));
          if (width>=1080) {
            assert.ok(near(sparse.panel.y,sparse.instagram.y)&&
              near(sparse.panel.bottom,sparse.instagram.bottom)&&
              near(sparse.instagram.x-sparse.panel.right,80)&&
              sparse.panel.bottom-sparse.body.bottom>32,JSON.stringify(sparse));
          } else {
            assert.ok(near(sparse.instagram.y-sparse.panel.bottom,40),JSON.stringify(sparse));
          }
          if (width===375||width===1380) {
            // Firefox rejects decode() on a lazy offscreen image before its request starts.
            // Reuse the established TOP capture preparation (eager only in QA).
            await prepareTopCapture(page, engineName, width, 'news-' + mode);
            await section.screenshot({path:'form-qa-results/top-news-sparse-'+engineName+'-'+width+'-'+mode+'.png',
              style:'#global_header { visibility: hidden !important; }'});
          }
          console.log(JSON.stringify({topNewsSparse:'PASS',engine:engineName,width,mode}));
        }
        // Compose existing presentation owners in one actual TOP request.
        const combinedUrl = new URL(base.href);
        combinedUrl.searchParams.set('jwsnj_about_qa', '1');
        combinedUrl.searchParams.set('jwsnj_notice_qa', 'single');
        combinedUrl.searchParams.set('jwsnj_course_qa', '1');
        assert.equal((await page.goto(combinedUrl.href, { waitUntil: 'load' })).status(), 200);
        await page.evaluate(() => document.fonts.ready);
        const course = page.locator('main.global_contents > [data-course]');
        const courseCards = course.locator('[data-course-card]:not(.swiper-slide-duplicate)');
        const controls = course.locator('[data-course-controls]');
        const dots = course.locator('[data-course-dot]');
        assert.equal(await course.count(), 1);
        assert.equal(await courseCards.count(), 5);
        assert.deepEqual(await courseCards.evaluateAll(items => items.map((card, i) => ({
          title: card.querySelector('h3').textContent,
          index: card.hasAttribute('data-swiper-slide-index') ? Number(card.dataset.swiperSlideIndex) : i
        })).sort((a, b) => a.index - b.index).map(item => item.title)), ['幼児部', '初等部', '中等部', '高等部', '国際学級']);
        assert.equal(await courseCards.locator('a[href]').count(), 5);
        const courseLinks = await courseCards.locator('a[href]').evaluateAll(links => links.map(link => link.href));
        assert.deepEqual(courseLinks, Array(5).fill(moreUrl.href));
        assert.equal(await page.locator('#top_notice-01').count(), 1);
        assert.equal(await page.locator('[data-about-card]').count(), 4);
        assert.equal(await rows.count(), 5);
        const courseImages = await course.locator('img').evaluateAll(imgs => Promise.all(imgs.filter(img => !img.closest('.swiper-slide-duplicate')).map(async img => {
          img.loading = 'eager';
          await img.decode();
          return { source: img.currentSrc, width: img.naturalWidth, height: img.naturalHeight };
        })));
        assert.equal(courseImages.length, 9);
        assert.ok(courseImages.every(img => img.width > 0 && img.height > 0 && new URL(img.source).origin === base.origin), JSON.stringify(courseImages));
        const courseDesktop = await page.evaluate(() => matchMedia('(min-width: 67.5rem)').matches);
        if (!courseDesktop) {
          await course.locator('[data-course-viewport]').evaluate(el => {
            if (!el.swiper || el.swiper.destroyed) throw Error('Course Swiper missing');
          });
          assert.equal(await controls.isVisible(), true);
        } else {
          assert.equal(await controls.isVisible(), false);
        }
        const combined = await course.evaluate(el => {
          const rect = node => {
            const r = node.getBoundingClientRect();
            return { x: r.left, y: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
          };
          const list = el.querySelector('[data-course-list]');
          const viewport = el.querySelector('[data-course-viewport]');
          const previous = el.previousElementSibling;
          const next = el.nextElementSibling;
          const art = el.querySelector('.jwsnj_topCourse_art');
          const blossom = el.querySelector('.jwsnj_topCourse_ja img');
          return { course: rect(el), heading: rect(el.querySelector('h2')), list: rect(list), viewport: rect(viewport), art: rect(art),
            blossom: rect(blossom), previous: rect(previous), next: rect(next),
            aboutCards: [...previous.querySelectorAll('[data-about-card]')].map(rect),
            cards: [...list.children].filter(card => !card.classList.contains('swiper-slide-duplicate')).map(card => {
              const photo = card.querySelector('.jwsnj_topCourse_crop');
              const copy = card.querySelector('.jwsnj_topCourse_copy');
              const arrow = card.querySelector('.jwsnj_topCourse_arrow');
              return { box: rect(card), photo: rect(photo), copy: rect(copy), arrow: rect(arrow),
                fits: copy.scrollWidth <= copy.clientWidth + 1, radius: getComputedStyle(photo).borderRadius };
            }), gap: getComputedStyle(list).columnGap, display: getComputedStyle(list).display,
            swiper: Boolean(viewport.swiper && !viewport.swiper.destroyed),
            docFits: document.documentElement.scrollWidth <= innerWidth + 1 };
        });
        console.log(JSON.stringify({topCombined:'MEASURED',engine:engineName,width,desktop:courseDesktop,combined,courseImages}));
        if (width === 375 || width === 1380) {
          await prepareTopCapture(page, engineName, width, 'about');
          await course.screenshot({path:'form-qa-results/top-combined-course-'+engineName+'-'+width+'.png',
            style:'#global_header { visibility: hidden !important; }'});
          await page.screenshot({path:'form-qa-results/top-combined-page-'+engineName+'-'+width+'.png',fullPage:true,
            style:'#global_header { visibility: hidden !important; }'});
        }
        assert.ok(combined.docFits && near(combined.previous.bottom-combined.course.y,courseDesktop?329:242) &&
          combined.course.bottom <= combined.next.y + 1 &&
          combined.aboutCards.every(card => card.bottom <= combined.heading.y + 1), JSON.stringify(combined));
        // Keep the known visual failure strict, but collect independent
        // interaction evidence and restore the ordinary URL before failing.
        const courseBlossomMatches = near(combined.blossom.width,12) && near(combined.blossom.height,12);
        if (!courseBlossomMatches) {
          const message = 'Course blossom expected 12×12: ' + JSON.stringify(combined.blossom);
          failures.push({engine:engineName,width,message});
          console.error(JSON.stringify({topCombinedBlossom:'FAIL',engine:engineName,width,message}));
        }
        for (const card of combined.cards) {
          assert.ok(card.fits && near(card.photo.width/card.photo.height,1.5,0.02) &&
            near(card.copy.y-card.photo.bottom,courseDesktop?24:20) &&
            near(card.arrow.width,courseDesktop?32:24) && card.radius==='5px', JSON.stringify(card));
        }
        if (courseDesktop) {
          assert.equal(combined.display,'grid');
          assert.equal(combined.swiper,false);
          assert.equal(combined.gap,'40px');
          assert.ok(near(combined.cards[0].box.y,combined.cards[2].box.y) &&
            combined.cards[3].box.y>combined.cards[0].box.bottom &&
            combined.art.x>=combined.cards[4].box.right-1, JSON.stringify(combined));
        } else {
          assert.equal(combined.display,'flex');
          assert.equal(combined.swiper,true);
          assert.equal(await dots.count(),5);
          const courseSettled = index => page.waitForFunction(index => {
            const swiper = document.querySelector('[data-course-viewport]')?.swiper;
            return document.querySelector(`[data-course-dot="${index}"]`)?.getAttribute('aria-current') === 'true' && swiper && !swiper.animating;
          }, index);
          await course.locator('[data-course-next]').click();
          await courseSettled(1);
          await dots.nth(4).focus();
          await page.keyboard.press('Enter');
          await courseSettled(4);
          assert.equal(await course.locator('[data-course-next]').getAttribute('aria-disabled'),null);
          await course.locator('[data-course-next]').click();
          await courseSettled(0);
          await course.locator('[data-course-prev]').click();
          await courseSettled(4);
          await course.locator('[data-course-prev]').click();
          await courseSettled(3);
          if (width===375) {
            await page.setViewportSize({width:1380,height:900});
            await page.waitForFunction(() => document.querySelector('[data-course-controls]')?.hidden &&
              !document.querySelector('[data-course-viewport]')?.swiper);
            await page.setViewportSize({width,height:900});
            await page.waitForFunction(() => !document.querySelector('[data-course-controls]')?.hidden &&
              document.querySelector('[data-course-viewport]')?.swiper?.realIndex===3);
          }
        }
        console.log(JSON.stringify({topCombinedLayoutAndControls:'PASS',engine:engineName,width,desktop:courseDesktop}));
        // The ordinary URL still returns the five real fixture posts.
        assert.equal((await page.goto(base.href,{waitUntil:'load'})).status(),200);
        assert.equal(await rows.count(),5);
        assert.deepEqual(await assertOrdinaryCourse(), ordinaryCourse);
        assert.deepEqual(await assertFixedAbout(),ordinaryAbout);
        assert.equal(await page.locator('#top_notice-01').count(),0);
        assert.deepEqual((await rows.locator('.title').allTextContents()).map(title=>Number(title.match(/No([0-9])/)[1])),[5,4,3,2,1]);
        console.log(JSON.stringify({topCombined:courseBlossomMatches?'PASS':'FAIL',engine:engineName,width,desktop:courseDesktop,ordinaryUrlRestored:true}));
      } catch (error) {
        await page.screenshot({ path: 'form-qa-results/top-news-failure-' + engineName + '-' + width + '.png' }).catch(() => {});
        const failure = { engine: engineName, width, message: String(error), stack: error instanceof Error ? error.stack : undefined };
        failures.push(failure);
        console.error(JSON.stringify({ topNews: 'FAIL', ...failure }));
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
assert.equal(failures.length, 0, JSON.stringify(failures));
