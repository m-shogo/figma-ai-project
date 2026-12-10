// Real browser engines, actual checked-in CSS imports, isolated HTML only.
// Not WordPress or Figma visual acceptance.
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(process.env.CSS_QA_MODULE_ROOT+'/package.json');
const {chromium,firefox,webkit}=require('playwright');
const root=resolve('projects/jwsnj/theme');
const out=resolve('css-qa-results');mkdirSync(out,{recursive:true});
const html='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/css/all.min.css"><link rel="stylesheet" href="/css/style.css"><body class="home"><main class="global_contents"><section><div class="global_inner"><a id="link" href="#end">リンク</a><button id="button">ボタン</button><input id="text" type="text" aria-label="入力"><textarea id="area" aria-label="本文">長い本文</textarea><details><summary id="summary">詳細</summary>本文</details><div id="rem" style="width:calc(100 * var(--to-rem-func));height:1px"></div><div class="module_search-01"><form class="ms_from"><input class="ms_input" type="search" aria-label="検索"><button class="ms_button" type="button"><span>検索</span></button></form></div><div id="end">終わり</div></div></section></main></body></html>';
const types={'.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp'};
const server=createServer((req,res)=>{
 try{const pathname=new URL(req.url,'http://localhost').pathname;if(pathname==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);return;}const p=resolve(root,'.'+decodeURIComponent(pathname));const rootPrefix=root.endsWith(sep)?root:root+sep;if(p!==root&&!p.startsWith(rootPrefix))throw Error('path');res.setHeader('Content-Type',types[extname(p)]||'application/octet-stream');res.end(readFileSync(p));}catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
// Render the actual fixed-content PHP views with only the two URL helpers stubbed.
// This is a CSS/markup integration check, not a WordPress runtime or ACF test.
const fixedTopMarkup = ['_top-catchphrase.php', '_top-applicants.php'].map(file => {
  const path = resolve(root, 'template-parts', file);
  const stub = 'function get_theme_file_uri($path) { return "/" . ltrim($path, "/"); } function esc_url($url) { return htmlspecialchars($url, ENT_QUOTES, "UTF-8"); } function esc_html($text) { return htmlspecialchars($text, ENT_QUOTES, "UTF-8"); } ';
  return execFileSync('php', ['-r', stub + 'include ' + JSON.stringify(path) + ';'], {encoding: 'utf8'});
}).join('\n');
// Exercise the already-approved About fixture through the real views; URL and
// escaping helpers are the only substitutes for WordPress in this isolated probe.
const aboutStub = 'function get_theme_file_uri($path) { return "/" . ltrim($path, "/"); } function esc_url($url) { return htmlspecialchars($url, ENT_QUOTES, "UTF-8"); } function esc_html($text) { return htmlspecialchars($text, ENT_QUOTES, "UTF-8"); } function wp_kses_post($html) { return $html; } function get_template_part($path, $name = null, $args = []) { include ' + JSON.stringify(root + '/') + ' . $path . ".php"; } ';
const aboutFixturePath = resolve(root, '../tests/fixtures/top-about.php');
const aboutIntroPath = resolve(root, 'template-parts/_top-about-intro.php');
const renderAbout = withCards => execFileSync('php', ['-r', aboutStub +
  '$args = ["items" => ' + (withCards ? 'require ' + JSON.stringify(aboutFixturePath) : '[]') + ']; include ' + JSON.stringify(aboutIntroPath) + ';'], {encoding:'utf8'});
const aboutMarkup = [renderAbout(false), renderAbout(true)];
// Render the existing Notice PHP with isolated ACF/WordPress helper doubles.
 // The rows below exist only in this test; actual ACF editing and sanitation
 // are covered separately and are not claimed by this presentation probe.
const noticePath=resolve(root,'template-parts/_top-notice.php');
const noticeSample={date:'20260127',textarea:'<a href="#end">急募！現在教員の欠員に伴い、担任をしていただける方を募集します</a>'};
const noticeRows=[noticeSample,{date:'20260231',textarea:'長いお知らせ LongEditableNoticeWithoutSpaces1234567890LongEditableNoticeWithoutSpaces1234567890<br>次の行'},{date:'',textarea:'日付のないお知らせ'},{...noticeSample,none:['_hide'],textarea:'Hidden row'},{textarea:'<br>'}];
const renderNotice=(enabled,rows)=>{
  const encoded=Buffer.from(JSON.stringify(rows)).toString('base64');
  const stub='$rows=json_decode(base64_decode("'+encoded+'"),true); $i=-1; function get_field($n){return '+(enabled?'true':'false')+';} function have_rows($n){global $rows,$i;return $i+1<count($rows);} function the_row(){global $i;$i++;} function get_sub_field($n,$format=true){global $rows,$i;return $rows[$i][$n]??null;} function wp_kses_post($s){return strip_tags($s,"<a><br><p>");} function wp_strip_all_tags($s){return strip_tags($s);} function esc_attr($s){return htmlspecialchars($s,ENT_QUOTES);} function esc_html($s){return htmlspecialchars($s,ENT_QUOTES);} ';
  return execFileSync('php',['-r',stub+'include '+JSON.stringify(noticePath)+';'],{encoding:'utf8'}).trim();
};
for(const [enabled,rows] of [[false,[noticeSample]],[true,[]],[true,[{...noticeSample,none:['_hide']},{textarea:'<br>'}]]]) assert.equal(renderNotice(enabled,rows),'');
const noticeMarkup=[renderNotice(true,[noticeSample]),renderNotice(true,noticeRows)];
// Existing editor-managed banners are separate from the licensed Figma photo.
// Exercise real PHP and CSS with local-only attachment/ACF helper doubles.
const bannerPath=resolve(root,'template-parts/_top-banner.php');
const bannerLong='長い編集者タイトル '+ 'LongEditableBannerTitleWithoutSpaces'.repeat(5);
const bannerRows=[
  {img:1,url:'#end',target:['はい']},
  {img:2,url:'#end'},
  {img:true,title:bannerLong,url:'#end'},
  {img:'1',title:'編集者が入力したタイトル'}
];
const renderBanner=rows=>{
  const encoded=Buffer.from(JSON.stringify(rows)).toString('base64');
  const stub=String.raw`$rows=json_decode(base64_decode("${encoded}"),true); function get_field($n){global $rows;return $rows;} function esc_html($s){return htmlspecialchars($s,ENT_QUOTES,"UTF-8");} function get_theme_file_uri($s){return "/".ltrim($s,"/");} function esc_url($s){return str_starts_with($s,"#")||$s==="/images/top/img_banner.webp"?esc_html($s):"";} function wp_attachment_is_image($id){return in_array($id,[1,2],true);} function get_post_meta($id,$key,$single){return $id===1?"QA image label":"";} function wp_get_attachment_image($id,$size,$icon,$attrs){return "<img src=\"/images/top/img_applicants.webp\" alt=\"".esc_html(get_post_meta($id,"",true))."\" width=\"400\" height=\"500\">";} `;
  return execFileSync('php',['-r',stub+'include '+JSON.stringify(bannerPath)+';'],{encoding:'utf8'}).trim();
};
// Temporary #869 branch only: this is not approval to publish the watermarked file.
const provisionalBanner=renderBanner([]);
assert.equal(provisionalBanner,'');
assert.doesNotMatch(provisionalBanner,/img_banner\.webp|<a[\s>]|https?:\/\//);
const standinMarkup='<div id="top_banner-01" class="top_banner-01 is-standin"><img src="/images/top/img_banner.webp" alt="" width="1380" height="340" decoding="async"></div>';
assert.ok(readFileSync(resolve(root,'images/top/img_banner.webp')).length>0);
assert.equal(renderBanner([{img:false},{img:[],title:''},{img:-1}]),'');
const bannerMarkup=[renderBanner([bannerRows[2]]),renderBanner(bannerRows)];
// SP fixed CTA uses the actual PHP view and its non-interactive reserve copy.
const ctaPath=resolve(root,'template-parts/_sp-fixed-cta.php');
const renderCta=space=>execFileSync('php',['-r',
  'function get_template_directory_uri(){return "";} function esc_url($s){return htmlspecialchars($s,ENT_QUOTES,"UTF-8");} function esc_attr($s){return htmlspecialchars($s,ENT_QUOTES,"UTF-8");} function esc_html($s){return htmlspecialchars($s,ENT_QUOTES,"UTF-8");} $args='+ (space?'["space"=>true]':'[]')+'; include '+JSON.stringify(ctaPath)+';'
],{encoding:'utf8'});
const ctaMarkup=renderCta(false)+renderCta(true);
 // Real MV PHP, original saved stills and bundled scripts in isolation.
 // The photos keep moving. There is no stop control.
 const mvPath=resolve(root,'template-parts/_top-mv-grid.php');
const mvMarkup=execFileSync('php',['-r',
  'function get_theme_file_uri($s){return "/".ltrim($s,"/");} function esc_url($s){return htmlspecialchars($s,ENT_QUOTES,"UTF-8");} function esc_attr($s){return htmlspecialchars($s,ENT_QUOTES,"UTF-8");} function esc_html($s){return htmlspecialchars($s,ENT_QUOTES,"UTF-8");} include '+JSON.stringify(mvPath)+';'
],{encoding:'utf8'});
const report=[];
const resizeFailures=[];
const fixedTopFailures=[];
const aboutFailures=[];
const noticeFailures=[];
try{
for(const [name,engine] of Object.entries({chromium,firefox,webkit})){
 const browser=await engine.launch();
 try{const page=await browser.newPage({viewport:{width:375,height:900},reducedMotion:'reduce'});
 await page.goto(url);await page.evaluate(()=>document.fonts.ready);
 // The visit badge stays clear of the following content while the photos keep moving.
 const mvPage=await browser.newPage({viewport:{width:375,height:900},reducedMotion:'reduce'});
 try {
   await mvPage.goto(url);
   await mvPage.addStyleTag({url:url+'/css/swiper-bundle.min.css'});
   await mvPage.evaluate(markup=>{document.body.innerHTML='<div class="top_mainVisual">'+markup+'</div><main id="mv-after">次のコンテンツ</main>';},mvMarkup);
   await mvPage.evaluate(()=>document.fonts.ready);
   await mvPage.addScriptTag({url:url+'/js/jquery-3.7.1.min.js'});
   await mvPage.addScriptTag({url:url+'/js/swiper-bundle.min.js'});
   await mvPage.addScriptTag({url:url+'/js/home.js'});
   const mv=mvPage.locator('.jwsnj_topMv');
   const visit=mv.locator('.jwsnj_topMv_visit');
   const geometry=()=>mv.evaluate(el=>{
     const rect=n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
     const photo=el.querySelector('.jwsnj_topMv_viewport'), badge=el.querySelector('.jwsnj_topMv_visit');
     const label=el.querySelector('.jwsnj_topMv_visitLabel'),face=el.querySelector('.jwsnj_topMv_visitFace');
     const b=badge.getBoundingClientRect();
     const hit=b.width&&b.height?document.elementFromPoint(b.x+b.width/2,b.y+b.height/2):null;
     return {photo:rect(photo),badge:rect(badge),face:rect(face),label:rect(label),labelLineHeight:parseFloat(getComputedStyle(label).lineHeight),labelFits:label.scrollWidth<=label.clientWidth+1,after:rect(document.querySelector('#mv-after')),hit:hit===badge||badge.contains(hit),toggle:el.querySelector('.jwsnj_topMv_toggle'),
       desktop:matchMedia('(min-width: 67.5rem)').matches,visiblePhotos:[...el.querySelectorAll('.jwsnj_topMv_grid:not([aria-hidden]) img')].filter(img=>img.getClientRects().length).map(img=>({loaded:img.naturalWidth>0,file:new URL(img.currentSrc).pathname.split('/').pop(),position:getComputedStyle(img).objectPosition,source:[img.naturalWidth,img.naturalHeight]})),fits:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1};
   });
   for(const width of [320,375,767,768,1079,1080,1380]){
     await mvPage.setViewportSize({width,height:900});
     await mvPage.emulateMedia({reducedMotion:'reduce'});
     await mvPage.waitForFunction(()=>!document.querySelector('.jwsnj_topMv').classList.contains('is-swiper-ready'));
     await mv.locator('.jwsnj_topMv_grid img').evaluateAll(imgs=>Promise.all(imgs.filter(img=>img.getClientRects().length).map(img=>img.decode())));
     const rest=await geometry();
     const near=(a,b)=>Math.abs(a-b)<=1;
     assert.equal(rest.toggle,null);
     assert.ok(near(rest.badge.width,rest.desktop?180:140)&&near(rest.badge.height,rest.badge.width),JSON.stringify(rest));
     assert.ok(near(rest.photo.right-rest.badge.right,rest.desktop?48:20)&&near(rest.badge.bottom-rest.photo.bottom,rest.desktop?14:11),JSON.stringify(rest));
     assert.ok(rest.fits&&rest.after.y>=rest.badge.bottom-1&&rest.visiblePhotos.length===(rest.desktop?6:8)&&rest.visiblePhotos.every(x=>x.loaded),JSON.stringify(rest));
     assert.ok(rest.labelFits&&near(rest.label.height,2*rest.labelLineHeight)&&rest.label.x>=rest.face.x&&rest.label.right<=rest.face.right+1,JSON.stringify(rest));
     const bus=rest.visiblePhotos.filter(x=>x.file==='img_mv-06.webp');
     assert.equal(bus.length,1);
     assert.deepEqual(bus[0].source,[1280,960]);
     assert.ok(Math.abs(parseFloat(bus[0].position.split(' ')[1])-38.5809)<0.02,JSON.stringify(bus));
     assert.ok(rest.visiblePhotos.filter(x=>x.file!=='img_mv-06.webp').every(x=>x.position==='50% 100%'),JSON.stringify(rest.visiblePhotos));
     if(width===375||width===1380){
       await mv.locator('.jwsnj_topMv_item:has(img.is-still-bus):visible').first().screenshot({path:out+'/mv-bus-crop-'+name+'-'+width+'.png'});
     }
    await mvPage.emulateMedia({reducedMotion:'no-preference'});
    await mvPage.waitForFunction(()=>document.querySelector('.jwsnj_topMv').classList.contains('is-swiper-ready'));
    await visit.scrollIntoViewIfNeeded();
    const active=await geometry();
     assert.ok(near(active.badge.bottom-active.photo.bottom,rest.badge.bottom-rest.photo.bottom)&&near(active.badge.width,rest.badge.width)&&active.toggle===null&&active.after.y>=active.badge.bottom-1&&active.hit&&active.fits,JSON.stringify(active));
     console.log(JSON.stringify({mvCtaControl:'PASS',engine:name,width,rest,active}));
     report.push({name,width,mvCtaControl:{rest,active}});
   }
   // Visit CTA visual states, on the same actual template / saved assets.
   // The temporary href and focus sentinels exist only in this browser fixture.
   assert.equal(await visit.evaluate(el=>el.tagName),'A');
   assert.equal(await visit.getAttribute('href'),null);
   assert.equal(await visit.getAttribute('tabindex'),null);
   const visitState=()=>visit.evaluate(el=>{
     const face=el.querySelector('.jwsnj_topMv_visitFace'),label=el.querySelector('.jwsnj_topMv_visitLabel');
     const icon=face.querySelector('img'),arrow=el.querySelector('.jwsnj_topMv_visitArrow');
     const box=n=>{const b=n.getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,bottom:b.bottom,width:b.width,height:b.height};};
     const color=value=>{const n=document.createElement('span');n.style.color=value;el.append(n);const c=getComputedStyle(n).color;n.remove();return c;};
     return {face:box(face),label:box(label),icon:box(icon),arrow:box(arrow),
       disc:parseFloat(getComputedStyle(face,'::before').width),
       source:icon.getAttribute('src'),decoded:icon.naturalWidth>0,
       glyphSize:parseFloat(getComputedStyle(arrow,'::before').fontSize),
       color:getComputedStyle(face).color,normal:color('var(--color-text)'),primary:color('var(--color-primary)'),
       duration:getComputedStyle(face).transitionDuration,discDuration:getComputedStyle(face,'::before').transitionDuration,hover:matchMedia('(any-hover: hover)').matches,
       focus:el.matches(':focus-visible'),desktop:matchMedia('(min-width: 67.5rem)').matches};
   });
   for(const width of [320,375,767,768,1079,1080,1380]){
     await mvPage.emulateMedia({reducedMotion:'reduce'});
     await mvPage.setViewportSize({width,height:900});
     await mvPage.waitForFunction(()=>!document.querySelector('.jwsnj_topMv').classList.contains('is-swiper-ready'));
     await mvPage.mouse.move(0,0);
     await visit.scrollIntoViewIfNeeded();
     await visit.locator('img').evaluate(img=>img.decode());
     const normal=await visitState(),near=(a,b)=>Math.abs(a-b)<=1;
     const pc=normal.desktop,faceWidth=pc?160:130,hoverWidth=pc?170:132;
     assert.ok(near(normal.face.width,faceWidth)&&near(normal.icon.width,pc?40:36)&&near(normal.arrow.width,pc?24:20)&&near(normal.glyphSize,pc?12:10),JSON.stringify(normal));
     assert.ok(normal.decoded&&normal.source.endsWith('/images/common/ico_school.svg')&&near(normal.label.y-normal.icon.bottom,8)&&near(normal.arrow.y-normal.label.bottom,10),JSON.stringify(normal));
     assert.equal(normal.color,normal.normal);
     assert.ok(normal.duration.split(',').every(s=>parseFloat(s)===0),JSON.stringify(normal));
     if(width===375||width===1380){
       await visit.screenshot({path:out+'/mv-visit-normal-'+name+'-'+width+'.png'});
       if(normal.hover){
         await visit.hover();
         const hover=await visitState();
         assert.ok(near(hover.disc,hoverWidth)&&near(hover.face.width,faceWidth)&&hover.color===hover.primary,JSON.stringify(hover));
         assert.ok(['label','icon','arrow'].every(key=>near(hover[key].x,normal[key].x)&&near(hover[key].y,normal[key].y)&&near(hover[key].width,normal[key].width)),JSON.stringify({normal,hover}));
         await visit.screenshot({path:out+'/mv-visit-hover-'+name+'-'+width+'.png'});
         await mvPage.mouse.move(0,0);
         const leave=await visitState();
         assert.ok(near(leave.face.width,faceWidth)&&leave.color===leave.normal,JSON.stringify(leave));
       }
       await visit.evaluate(el=>{
         for(const [id,side] of [['mv-qa-before','before'],['mv-qa-after','after']]){
           const button=document.createElement('button');button.id=id;button.textContent=id;
           button.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;padding:0;overflow:hidden';
           el[side](button);
         }
       });
       await mvPage.locator('#mv-qa-before').focus();
       await mvPage.keyboard.press('Tab');
       assert.equal(await mvPage.evaluate(()=>document.activeElement.id),'mv-qa-after');
       await visit.evaluate(el=>el.setAttribute('href','#mv-after'));
       await mvPage.keyboard.press('Shift+Tab');
       await visit.focus();
       const focus=await visitState();
       assert.ok(focus.focus&&near(focus.disc,hoverWidth)&&near(focus.face.width,faceWidth)&&focus.color===focus.primary,JSON.stringify(focus));
       await visit.screenshot({path:out+'/mv-visit-focus-'+name+'-'+width+'.png'});
       await visit.evaluate(el=>{el.blur();el.removeAttribute('href');document.querySelector('#mv-qa-before').remove();document.querySelector('#mv-qa-after').remove();});
       await mvPage.emulateMedia({reducedMotion:'no-preference'});
       const motion=await visitState();
       const duration=motion.duration.split(',').map(s=>parseFloat(s));
       const discDuration=motion.discDuration.split(',').map(s=>parseFloat(s));
       assert.ok(duration.length===1&&duration[0]===0.3&&discDuration.length===1&&discDuration[0]===0.3,JSON.stringify(motion));
     }
     console.log(JSON.stringify({mvVisitDetail:'PASS',engine:name,width,normal}));
   }
   await mvPage.emulateMedia({reducedMotion:'reduce'});
   await mvPage.setViewportSize({width:320,height:900});
   await mvPage.evaluate(()=>document.documentElement.style.fontSize='32px');
   await mvPage.emulateMedia({reducedMotion:'no-preference'});
   await mvPage.waitForFunction(()=>document.querySelector('.jwsnj_topMv').classList.contains('is-swiper-ready'));
   const stress=await geometry();
   assert.ok(stress.fits&&stress.toggle===null&&stress.after.y>=stress.badge.bottom-1,JSON.stringify(stress));
   console.log(JSON.stringify({mvCtaControlStress:'PASS',engine:name,width:320,stress}));
 } finally {await mvPage.close();}
 // Figma SP510:2300. Real checked-in PHP/CSS in a browser, not actual WP or a physical phone.
 const ctaHost=await page.evaluateHandle(markup=>{
   const el=document.createElement('div');el.id='sp-fixed-cta-qa';el.innerHTML=markup;
   document.body.append(el);return el;
 },ctaMarkup);
 const cta=page.locator('#sp-fixed-cta-qa .jwsnj_spCta:not(.is-space)');
 const reserve=page.locator('#sp-fixed-cta-qa .jwsnj_spCta.is-space');
 try {
   assert.equal(await cta.locator('.jwsnj_spCta-link').count(),3);
   assert.deepEqual(await cta.locator('.jwsnj_spCta-label').allTextContents(),['入学案内','保護者専用','採用情報']);
   assert.equal(await reserve.getAttribute('aria-hidden'),'true');
   assert.equal(await page.locator('#sp-fixed-cta-qa a[href],#sp-fixed-cta-qa button,#sp-fixed-cta-qa [tabindex]').count(),0);
   await cta.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
   for(const width of [320,375,767,768,1079,1080,1081,1380]){
     await page.setViewportSize({width,height:900});
     const mobile=width<1080;
     const metrics=await cta.evaluate(el=>{
       const box=n=>{const r=n.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};};
       const space=el.nextElementSibling;
       return {bar:box(el),space:box(space),display:getComputedStyle(el).display,spaceDisplay:getComputedStyle(space).display,
         position:getComputedStyle(el).position,spaceVisibility:getComputedStyle(space).visibility,
         width:innerWidth,clientWidth:document.documentElement.clientWidth,body:box(document.body),scrollbarGutter:getComputedStyle(document.documentElement).scrollbarGutter,height:innerHeight,docFits:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,
         cells:[...el.children].map(a=>({box:box(a),icon:box(a.querySelector('.jwsnj_spCta-icon')),
           label:box(a.querySelector('.jwsnj_spCta-label')),fits:a.scrollWidth<=a.clientWidth+1,
           tabIndex:a.tabIndex,decoded:a.querySelector('img').naturalWidth>0}))};
     });
     if(mobile){
       assert.equal(metrics.display,'grid');
       assert.equal(metrics.position,'fixed');
       assert.equal(metrics.spaceVisibility,'hidden');
       assert.ok(Math.abs(metrics.bar.left-metrics.space.left)<=1&&Math.abs(metrics.bar.right-metrics.space.right)<=1&&Math.abs(metrics.space.left-metrics.body.left)<=1&&Math.abs(metrics.space.right-metrics.body.right)<=1&&Math.abs(metrics.bar.bottom-metrics.height)<=1&&metrics.bar.width>0&&metrics.bar.width<=metrics.width+1,JSON.stringify(metrics));
       assert.ok(metrics.bar.height>=59&&Math.abs(metrics.bar.height-metrics.space.height)<=1&&metrics.docFits,JSON.stringify(metrics));
       assert.ok(metrics.cells.every(x=>x.fits&&x.decoded&&Math.abs(x.box.width-metrics.bar.width/3)<=1&&Math.abs(x.icon.width-20)<=1),JSON.stringify(metrics));
       await page.evaluate(()=>document.body.classList.add('_open-menu'));
       assert.equal(await cta.isVisible(),false);
       assert.equal(await reserve.evaluate(el=>getComputedStyle(el).display),'grid');
       await page.evaluate(()=>document.body.classList.remove('_open-menu'));
       assert.equal(await cta.isVisible(),true);
       if(width===375){
         // Some engines report a default anchor tabIndex of 0 even without href.
         // Prove sequential focus behavior rather than infer it from that IDL value.
         await page.evaluate(()=>{
           const host=document.querySelector('#sp-fixed-cta-qa');
           for(const [id,side] of [['sp-qa-before','before'],['sp-qa-after','after']]){
             const button=document.createElement('button');button.id=id;button.textContent=id;
             button.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;padding:0;overflow:hidden';
             host[side](button);
           }
         });
         await page.locator('#sp-qa-before').focus();
         await page.keyboard.press('Tab');
         assert.equal(await page.evaluate(()=>document.activeElement.id),'sp-qa-after');
         await page.keyboard.press('Shift+Tab');
         assert.equal(await page.evaluate(()=>document.activeElement.id),'sp-qa-before');
         await page.evaluate(()=>{document.querySelector('#sp-qa-before').remove();document.querySelector('#sp-qa-after').remove();});
         await page.emulateMedia({reducedMotion:'no-preference'});
         const first=cta.locator('.jwsnj_spCta-link').first();
         assert.equal(await first.evaluate(el=>getComputedStyle(el).transitionDuration),'0.3s');
         if(await page.evaluate(()=>matchMedia('(any-hover: hover)').matches)){
           const links=cta.locator('.jwsnj_spCta-link');
           const states=[];
           for(let i=0;i<3;i++){
             const link=links.nth(i);
             await page.mouse.move(1,1);
             assert.equal(await link.getAttribute('href'),null);
             await link.hover();
             const unlinked=await link.evaluate(async el=>{
               await Promise.all(el.getAnimations().map(animation=>animation.finished));
               return Number(getComputedStyle(el).opacity);
             });
             assert.equal(unlinked,1,'Unresolved CTA must not advertise hover');
             await page.mouse.move(1,1);
             // Only the isolated fixture receives a same-document test link.
             await link.evaluate(el=>el.setAttribute('href','#sp-fixed-cta-qa'));
             try {
               await link.hover();
               await page.waitForFunction(index=>{
                 const el=document.querySelectorAll('#sp-fixed-cta-qa .jwsnj_spCta:not(.is-space) .jwsnj_spCta-link')[index];
                 const style=getComputedStyle(el);
                 return Math.abs(Number(style.opacity)-Number(style.getPropertyValue('--opacity-hover')))<0.001;
               },i);
               const linked=await link.evaluate(el=>Number(getComputedStyle(el).opacity));
               assert.ok(linked<1);
               await page.mouse.move(1,1);
               await page.waitForFunction(index=>Number(getComputedStyle(document.querySelectorAll('#sp-fixed-cta-qa .jwsnj_spCta:not(.is-space) .jwsnj_spCta-link')[index]).opacity)===1,i);
               states.push({unlinked,linked,restored:1});
             } finally {
               await page.mouse.move(1,1);
               await link.evaluate(el=>el.removeAttribute('href'));
             }
           }
           assert.equal(await page.locator('#sp-fixed-cta-qa a[href]').count(),0);
           console.log(JSON.stringify({spFixedCtaHover:'PASS',engine:name,width,states}));
         }
         await page.emulateMedia({reducedMotion:'reduce'});
         assert.equal(await first.evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
         await cta.screenshot({path:out+'/sp-fixed-cta-'+name+'-375.png'});
       }
     } else {
       assert.equal(metrics.display,'none');
       assert.equal(metrics.spaceDisplay,'none');
       assert.equal(await cta.isVisible(),false);
     }
     console.log(JSON.stringify({spFixedCta:'PASS',engine:name,width,mobile,metrics}));
     report.push({name,width,spFixedCta:metrics});
   }
   // Long editor-like label and 200% root text in the isolated markup only.
   for(const width of [320,375]){
     await page.setViewportSize({width,height:900});
     const text='長い入学案内 LongEditableLabel';
     const original=await cta.locator('.jwsnj_spCta-label').first().textContent();
     await page.evaluate(({text})=>{
       for(const bar of document.querySelectorAll('#sp-fixed-cta-qa .jwsnj_spCta'))bar.querySelector('.jwsnj_spCta-label').textContent=text;
       document.documentElement.style.fontSize='32px';
     },{text});
     const stress=await cta.evaluate(el=>{
       const r=el.getBoundingClientRect(),s=el.nextElementSibling.getBoundingClientRect();
       return {height:r.height,reserveHeight:s.height,barFits:el.scrollWidth<=el.clientWidth+1,
         cells:[...el.children].map(a=>{const label=a.querySelector('.jwsnj_spCta-label');return {fits:a.scrollWidth<=a.clientWidth+1&&label.scrollWidth<=label.clientWidth+1,height:a.getBoundingClientRect().height};})};
     });
     assert.ok(stress.barFits&&stress.height>0&&Math.abs(stress.height-stress.reserveHeight)<=1&&stress.cells.every(x=>x.fits&&x.height>0),JSON.stringify(stress));
     console.log(JSON.stringify({spFixedCtaStress:'PASS',engine:name,width,stress}));
     await page.evaluate(original=>{
       for(const bar of document.querySelectorAll('#sp-fixed-cta-qa .jwsnj_spCta'))bar.querySelector('.jwsnj_spCta-label').textContent=original;
       document.documentElement.style.removeProperty('font-size');
     },original);
   }
 } finally {
   await page.evaluate(()=>{document.body.classList.remove('_open-menu');document.documentElement.style.removeProperty('font-size');});
   await ctaHost.evaluate(el=>el.remove());await ctaHost.dispose();
 }
 const features=await page.evaluate(()=>({nesting:CSS.supports('selector(&)'),has:CSS.supports('selector(:has(*))'),trig:CSS.supports('width:calc(tan(atan2(1px,16px))*1rem)'),fieldSizing:CSS.supports('field-sizing:content'),container:CSS.supports('container-type:inline-size')}));
 for(const width of [320,375,767,768,1079,1080,1380]){
 await page.setViewportSize({width,height:900});await page.reload();await page.evaluate(()=>document.fonts.ready);
 const m=await page.evaluate(()=>{const box=id=>document.getElementById(id).getBoundingClientRect();const focus=[];for(const id of ['link','button','text','area','summary']){const el=document.getElementById(id);el.focus();const s=getComputedStyle(el);focus.push({id,style:s.outlineStyle,width:parseFloat(s.outlineWidth)});}return{rem:box('rem').width,body:document.body.getBoundingClientRect().width,scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,text:box('text').height,area:box('area').height,focus};});
 assert.ok(Math.abs(m.rem-100)<0.2,name+' rem width '+m.rem);
 assert.ok(m.text>0&&m.area>=m.text,name+' form height');
 assert.ok(m.scroll<=m.client+1,name+' isolated fixture horizontal overflow');
 // Native link/summary/input/button focus evidence is recorded, not all contexts certified.
 if(width===375||width===1380)await page.screenshot({path:out+'/'+name+'-'+width+'.png',fullPage:true});
 report.push({name,version:browser.version(),width,features,...m});
 }
 await page.reload();await page.keyboard.press('Tab');const keyboard=await page.evaluate(()=>({id:document.activeElement.id,outline:getComputedStyle(document.activeElement).outlineStyle,width:getComputedStyle(document.activeElement).outlineWidth}));
 assert.equal(keyboard.id,'link',name+' first keyboard target');
 assert.notEqual(keyboard.outline,'none',name+' keyboard outline');
 assert.ok(parseFloat(keyboard.width)>0,name+' keyboard outline width');
 report.push({name,keyboard});
 // Execute the real authored wrapper functions with bundled jQuery, without replaying unrelated global listeners.
 const common = readFileSync(resolve(root,'js/common.js'),'utf8');
 // Native details state must stay synchronized when changed outside summary click.
 // Isolated fixture uses the real theme CSS and authored disclosure function.
 const categoryDisclosure = common.match(/  const newsCategoryDisclosure = function \(\) \{[\s\S]*?\n  \};/)[0];
 const categoryPage=await browser.newPage({viewport:{width:375,height:900}});
 try {
   await categoryPage.goto(url);
   await categoryPage.evaluate(()=>{
     document.body.className='blog';
     document.body.innerHTML='<main class="global_contents"><section class="jwsnj_newsArchive"><div class="global_inner jwsnj_newsArchive_inner"><div class="jwsnj_newsArchive_filter"><p id="jwsnj-news-category-label" class="jwsnj_newsArchive_filterLabel"><span class="jwsnj_newsArchive_blossom" aria-hidden="true"></span><span class="jwsnj_newsArchive_filterText">カテゴリー</span></p><details class="jwsnj_newsArchive_filterMenu"><summary aria-labelledby="jwsnj-news-category-label jwsnj-news-category-value"><span id="jwsnj-news-category-value">選択してください</span><span class="jwsnj_newsArchive_filterArrow" aria-hidden="true"></span></summary><ul><li><a href="#qa-row">すべて</a></li><li><a href="#qa-row">長いカテゴリー名 LongEditableCategoryWithoutSpaces1234567890LongEditableCategoryWithoutSpaces1234567890</a></li></ul></details></div><p id="qa-row">記事一覧</p></div></section><button id="qa-outside" style="position:fixed;top:8px;left:8px;z-index:1">外側</button></main>';
   });
   await categoryPage.evaluate(code=>new Function(code+'\nnewsCategoryDisclosure();')(),categoryDisclosure);
   const menu=categoryPage.locator('.jwsnj_newsArchive_filterMenu');
   const summary=menu.locator('summary'),panel=menu.locator('ul');
   const state=()=>menu.evaluate(el=>({native:el.open,open:el.dataset.open,expanded:el.querySelector('summary').getAttribute('aria-expanded'),inert:el.querySelector('ul').inert}));
   const opened={native:true,open:'true',expanded:'true',inert:false},closed={native:false,open:'false',expanded:'false',inert:true};
   const awaitState=async expected=>{
     await categoryPage.waitForFunction(expected=>{
       const el=document.querySelector('.jwsnj_newsArchive_filterMenu');
       return el.open===expected.native&&el.dataset.open===expected.open&&el.querySelector('summary').getAttribute('aria-expanded')===expected.expanded&&el.querySelector('ul').inert===expected.inert;
     },expected);
     assert.deepEqual(await state(),expected);
   };
   for(const width of [320,375,767,768,1079,1080,1380]){
     await categoryPage.emulateMedia({reducedMotion:'reduce'});
     await categoryPage.setViewportSize({width,height:900});
     await awaitState(closed);
     const y=await categoryPage.locator('#qa-row').evaluate(el=>el.getBoundingClientRect().top);
     if(width===375||width===1380) await summary.screenshot({path:out+'/category-closed-'+name+'-'+width+'.png'});
     await menu.evaluate(el=>{el.open=true;});
     await awaitState(opened);
     const geometry=await panel.evaluate(el=>({absolute:getComputedStyle(el).position,opacity:getComputedStyle(el).opacity,fits:el.scrollWidth<=el.clientWidth+1}));
     assert.deepEqual(geometry,{absolute:'absolute',opacity:'1',fits:true});
     assert.equal(await categoryPage.locator('#qa-row').evaluate(el=>el.getBoundingClientRect().top),y);
     if(width===375||width===1380) {
       // The absolute panel can extend outside the section's screenshot bounds.
       // Preserve the context image and capture the actual panel separately.
       await categoryPage.locator('.jwsnj_newsArchive_inner').screenshot({path:out+'/category-open-'+name+'-'+width+'.png'});
       await panel.screenshot({path:out+'/category-panel-'+name+'-'+width+'.png'});
     }
     await menu.evaluate(el=>{el.open=false;});
     await awaitState(closed);
     await categoryPage.emulateMedia({reducedMotion:'no-preference'});
     await summary.focus();
     await categoryPage.keyboard.press('Enter');
     await awaitState(opened);
     await panel.locator('a').first().focus();
     assert.equal(await panel.locator('a').first().evaluate(el=>el===document.activeElement),true);
     await categoryPage.keyboard.press('Escape');
     assert.deepEqual(await state(),{native:true,open:'false',expanded:'false',inert:true});
     assert.equal(await summary.evaluate(el=>el===document.activeElement),true);
     await categoryPage.keyboard.press('Enter');
     await awaitState(opened);
     await categoryPage.waitForTimeout(350);
     assert.deepEqual(await state(),opened);
     // A real outside target must not be covered by the absolute menu.
     // Check hit testing before clicking; do not force or dispatch the click.
     const outside=categoryPage.locator('#qa-outside');
     const hit=await outside.evaluate(el=>{
       const r=el.getBoundingClientRect();
       const target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
       return !!target&&el.contains(target)&&!target.closest('.jwsnj_newsArchive_filterMenu');
     });
     assert.ok(hit,'outside click target is covered by the menu or other element');
     await outside.click();
     await awaitState(closed);
     assert.equal(await categoryPage.locator('#qa-row').evaluate(el=>el.getBoundingClientRect().top),y);
     await categoryPage.emulateMedia({reducedMotion:'reduce'});
     await summary.click();
     await awaitState(opened);
     await summary.click();
     await awaitState(closed);
     console.log(JSON.stringify({newsCategoryNativeToggle:'PASS',engine:name,width}));
   }
 } finally { await categoryPage.close(); }
 const init = common.match(/  const initHTML = function \(\) \{[\s\S]*?\n  \};/)[0];
 const lightbox = common.match(/  const lightboxWrap = function \(\) \{[\s\S]*?\n  \};/)[0];
 await page.addScriptTag({url:url+'/js/jquery-3.7.1.min.js'});
 for (const width of [375,768,1380]) {
   await page.setViewportSize({width,height:900});
   const result = await page.evaluate(({init,lightbox}) => {
     const fixture = document.createElement('div');
     fixture.innerHTML = '<div class="gc_main"><p id="preserve-anchor">&nbsp;</p><p class="preserve-space"> </p><p> </p><p>編集者の本文</p><div style="width:120px"><table class="module_table-01" style="min-width:300px"><tr><td>Long table cell</td></tr></table></div><div class="module_password"><form><input type="submit" value="確認"></form></div><div class="block-editor_wrap"><figure class="wp-lightbox-container"><img alt="fixture"></figure></div></div>';
     document.body.append(fixture);
     const run = new Function('$',init+'\n'+lightbox+'\ninitHTML(); lightboxWrap();');
     run(window.jQuery);
     run(window.jQuery);
     const data = {
       table:fixture.querySelectorAll('.module_table-wrap').length,
       password:fixture.querySelectorAll('.mp_submit-wrap').length,
       lightbox:fixture.querySelectorAll('.lightbox_wrap').length,
       paragraphs:fixture.querySelectorAll('p').length,
       anchor:!!fixture.querySelector('#preserve-anchor'),
       space:!!fixture.querySelector('.preserve-space'),
       scroll:fixture.querySelector('.module_table-wrap').classList.contains('_scroll')
     };
     fixture.remove();
     window.jQuery(window).off('load.jwsnjTableWrap resize.jwsnjTableWrap');
     return data;
   },{init,lightbox});
   assert.deepEqual(result,{table:1,password:1,lightbox:1,paragraphs:3,anchor:true,space:true,scroll:true}, name+' repeated DOM enhancement '+width);
   report.push({name,width,domReplay:result});
 }
 // Actual theme imports: menu open/close cascade and table responsive owners.
 // Synthetic markup is isolated from WordPress and does not imply editor/site acceptance.
 for(const width of [375,768,1380]){
   await page.setViewportSize({width,height:900});
   const components=await page.evaluate(()=>{
     const fixture=document.createElement('div');
     fixture.className='block-editor_wrap';
     for(const [owner,prefix] of [['module_menu','mm'],['module_dropdown','mdd']]){
       const menu=document.createElement('div');
       menu.className=owner;
       menu.innerHTML='<div class="'+prefix+'_item-03" data-open="false"><div class="'+prefix+'_title-03"><a class="'+prefix+'_link-03" href="#end">リンク</a><button class="'+prefix+'_button-03">開閉</button></div><div class="'+prefix+'_wrapper-03"><div class="'+prefix+'_inner-03"><div class="'+prefix+'_list-03">子項目</div></div></div></div>';
       fixture.append(menu);
     }
     fixture.insertAdjacentHTML('beforeend','<figure class="wp-block-table is-scroll-on-mobile" data-jwsnj-table-hint tabindex="0"><table><tbody><tr><td>テーブル</td></tr></tbody></table><div class="scroll-hint-icon-wrap"><div class="scroll-hint-icon"></div></div></figure>');
     document.querySelector('.global_inner').append(fixture);
     const menus=[];
     for(const [owner,prefix] of [['module_menu','mm'],['module_dropdown','mdd']]){
       const item=fixture.querySelector('.'+prefix+'_item-03');
       const wrapper=item.querySelector('.'+prefix+'_wrapper-03');
       wrapper.style.transition='none';
       const closed=wrapper.getBoundingClientRect().height;
       item.dataset.open='true';
       const open=wrapper.getBoundingClientRect().height;
       item.dataset.open='false';
       const reclosed=wrapper.getBoundingClientRect().height;
       menus.push({owner,closed,open,reclosed});
     }
     const table=fixture.querySelector('figure');
     const cell=table.querySelector('td');
     const hint=table.querySelector('.scroll-hint-icon-wrap');
     const style=getComputedStyle(cell);
     const result={menus,table:{paddingBlock:parseFloat(style.paddingBlockStart),paddingInline:parseFloat(style.paddingInlineStart),scroll:getComputedStyle(table).overflowX,hint:getComputedStyle(hint).display,width:table.querySelector('table').getBoundingClientRect().width}};
     fixture.remove();
     return result;
   });
   for(const menu of components.menus){
     assert.ok(menu.closed<=1&&menu.open>1&&menu.reclosed<=1,name+' '+menu.owner+' disclosure '+width);
   }
   assert.ok(Math.abs(components.table.paddingBlock-(width<768?12:15))<0.2,name+' table block padding '+width);
   assert.ok(Math.abs(components.table.paddingInline-(width<768?20:30))<0.2,name+' table inline padding '+width);
   if(width<768){
     assert.equal(components.table.scroll,'auto');
     assert.equal(components.table.hint,'block');
     assert.ok(components.table.width>=959);
   }else{
     assert.equal(components.table.hint,'none');
   }
   report.push({name,width,components});
 }
 // Verify explicit transition scope and motion preference for actual block styles.
 await page.setViewportSize({width:1380,height:900});
 for(const reducedMotion of ['no-preference','reduce']){
   await page.emulateMedia({reducedMotion});
   await page.evaluate(()=>{
     const fixture=document.createElement('div');
     fixture.id='motion-probe';
     fixture.className='block-editor_wrap';
     fixture.innerHTML='<div class="wp-block-buttons"><div class="wp-block-button"><a class="wp-block-button__link" href="#end">ボタン</a></div></div><div class="wp-block-tabs"><div class="wp-block-tab-list"><button aria-selected="false">タブ</button></div></div><ul class="module_navigation --large"><li class="navigation"><a class="module_navigationCard" href="#end"><div class="module_navigationCard_photo"><div class="module_navigationCard_crop"><img alt="" width="60" height="40"></div><span class="module_navigationCard_arrow" aria-hidden="true"></span></div><div class="module_navigationCard_content"><span class="module_navigationCard_title">案内</span></div></a></li></ul><p><a href="#end">テキストリンク</a></p>';
     document.querySelector('.global_inner').append(fixture);
   });
   const motion=await page.evaluate(()=>{
     const fixture=document.getElementById('motion-probe');
     const selectors=['.wp-block-button__link','.wp-block-tab-list button','.module_navigationCard_crop img','.module_navigationCard_content','p a'];
     return selectors.map(selector=>{
       const s=getComputedStyle(fixture.querySelector(selector));
       return {selector,property:s.transitionProperty,duration:s.transitionDuration};
     });
   });
   const expected=[['background-color','color'],['background-color','color'],['transform'],['opacity'],['color','text-decoration-color']];
   for(let i=0;i<motion.length;i++){
     if(reducedMotion==='reduce'){
       assert.equal(motion[i].property,'none',name+' reduced '+motion[i].selector);
       assert.equal(motion[i].duration,'0s');
     }else{
       assert.deepEqual(motion[i].property.split(',').map(s=>s.trim()),expected[i],name+' explicit '+motion[i].selector);
     }
   }
   report.push({name,reducedMotion,motion});
   await page.evaluate(()=>document.getElementById('motion-probe').remove());
 }
 // Verify actual pseudo-element transitions and keyboard-operated Details.
 for (const reducedMotion of ['no-preference', 'reduce']) {
   await page.emulateMedia({reducedMotion});
   await page.evaluate(() => {
     const fixture = document.createElement('div');
     fixture.id = 'remaining-motion-probe';
     fixture.className = 'block-editor_wrap';
     fixture.innerHTML = '<details class="wp-block-details"><summary class="wp-block-details__summary"><span class="wp-block-details__title">質問</span><span class="wp-block-details__button" aria-hidden="true"><span class="wp-block-details__button-icon"></span></span></summary><div class="wp-block-details__content">回答</div></details><ul class="module_searchList-01"><li><a href="#end">検索結果</a></li></ul><figure class="wp-block-image"><a href="#end"><img alt="" width="60" height="40"></a></figure><figure class="wp-block-gallery"><figure class="wp-block-image"><a href="#end"><img alt="" width="60" height="40"></a></figure></figure>';
     document.querySelector('.global_inner').append(fixture);
   });
   const remaining = await page.evaluate(() => {
     const fixture = document.getElementById('remaining-motion-probe');
     const probes = [
       ['.wp-block-details__button-icon', '::after'],
       ['.module_searchList-01 a', null],
       ['.wp-block-image > a', '::after'],
       ['.wp-block-gallery .wp-block-image > a', '::after']
     ];
     return probes.map(([selector, pseudo]) => {
       const style = getComputedStyle(fixture.querySelector(selector), pseudo);
       return {selector, pseudo, property: style.transitionProperty, duration: style.transitionDuration};
     });
   });
   const expected = [['rotate'], ['color'], ['opacity', 'background-color', 'color'], ['opacity', 'background-color', 'color']];
   for (let i = 0; i < remaining.length; i++) {
     if (reducedMotion === 'reduce') {
       assert.equal(remaining[i].property, 'none', name + ' reduced ' + remaining[i].selector);
       assert.equal(remaining[i].duration, '0s');
     } else {
       assert.deepEqual(remaining[i].property.split(',').map(s => s.trim()), expected[i], name + ' explicit ' + remaining[i].selector);
     }
   }
   const summary = page.locator('#remaining-motion-probe summary');
   const details = page.locator('#remaining-motion-probe details');
   await summary.focus();
   await page.keyboard.press('Enter');
   assert.equal(await details.evaluate(el => el.open), true, name + ' keyboard details open');
   await page.keyboard.press('Enter');
   assert.equal(await details.evaluate(el => el.open), false, name + ' keyboard details close');
   report.push({name, reducedMotion, remaining});
   await page.evaluate(() => document.getElementById('remaining-motion-probe').remove());
 }
      // Actual legacy card/list and pager transition owners; heading spacing across the breakpoint.
      for (const width of [375, 768, 1380]) {
        await page.setViewportSize({width, height: 900});
        for (const reducedMotion of ['no-preference', 'reduce']) {
          await page.emulateMedia({reducedMotion});
          const legacy = await page.evaluate(() => {
            const fixture = document.createElement('div');
            fixture.className = 'block-editor_wrap';
            fixture.innerHTML = '<div class="module_newsCard-01"><article class="mnc-01_article"><a class="link" href="#end"><div class="foot"><p class="title">カード</p></div></a></article></div><div class="module_newsList-01"><article class="mnl-01_article"><a class="link" href="#end"><div class="body"><p class="title">一覧</p></div></a></article></div><div class="module_pager-01"><a class="page-numbers" href="#end">2</a></div><ul class="module_pager-02"><li class="back"><a href="#end">一覧</a></li></ul><div><h1>見出し1</h1><h2>次の見出し</h2></div><div><h5>見出し5</h5><h2>次の見出し</h2></div><div><h6>見出し6</h6><h2>次の見出し</h2></div>';
            document.querySelector('.global_inner').append(fixture);
            const selectors = ['.mnc-01_article .title', '.mnl-01_article .title', '.module_pager-01 a', '.module_pager-02 a'];
            const motion = selectors.map(selector => {
              const style = getComputedStyle(fixture.querySelector(selector));
              return {selector, property: style.transitionProperty, duration: style.transitionDuration};
            });
            const headingMargins = [...fixture.querySelectorAll('h2')].map(el => parseFloat(getComputedStyle(el).marginTop));
            fixture.remove();
            return {motion, headingMargins};
          });
          const expected = [['color'], ['color'], ['color', 'background-color'], ['background-color', 'color']];
          for (let i = 0; i < legacy.motion.length; i++) {
            if (reducedMotion === 'reduce') {
              assert.equal(legacy.motion[i].property, 'none', name + ' legacy motion ' + width);
              assert.equal(legacy.motion[i].duration, '0s');
            } else {
              assert.deepEqual(legacy.motion[i].property.split(',').map(value => value.trim()), expected[i], name + ' legacy motion ' + width);
            }
          }
          assert.deepEqual(legacy.headingMargins, [16, 16, 16], name + ' adjacent heading margin ' + width);
          report.push({name, width, reducedMotion, legacy});
        }
      }
 // Compare actual common.js query literals with real CSS controls at each boundary.
 const commonSource = readFileSync(resolve(root, 'js/common.js'), 'utf8');
 const headerQuery = commonSource.match(/const headerDesktop = window\.matchMedia\('([^']+)'\)/)[1];
 const footerQuery = commonSource.match(/const footerDesktop = window\.matchMedia\('([^']+)'\)/)[1];
 for (const width of [375, 767, 768, 769, 1079, 1080, 1081, 1380, 1079, 767]) {
   await page.setViewportSize({width, height: 900});
   const alignment = await page.evaluate(({headerQuery, footerQuery}) => {
     const fixture = document.createElement('div');
     fixture.innerHTML = '<nav class="global_navigation"><button class="gn_close">close</button></nav><footer class="global_footer"><ul class="gf_links-01"><li><button class="gfl_button-02">open</button></li></ul></footer>';
     document.body.append(fixture);
     const data = {headerMedia: matchMedia(headerQuery).matches, footerMedia: matchMedia(footerQuery).matches, headerCSS: getComputedStyle(fixture.querySelector('.gn_close')).display === 'none', footerCSS: getComputedStyle(fixture.querySelector('.gfl_button-02')).display === 'none'};
     fixture.remove();
     return data;
   }, {headerQuery, footerQuery});
   assert.equal(alignment.headerMedia, alignment.headerCSS, name + ' Header CSS/JS ' + width);
   assert.equal(alignment.footerMedia, alignment.footerCSS, name + ' Footer CSS/JS ' + width);
   report.push({name, width, alignment});
 }
 // Figma SP 512:2449 / 512:2454: authored row geometry, not full WP/visual parity.
 for (const width of [320, 375, 767, 1079, 1080, 1380]) {
   await page.setViewportSize({width, height: 900});
   const rows = await page.evaluate(() => {
     const fixture = document.createElement('div');
     fixture.innerHTML = '<nav class="global_navigation"><ul class="gn_links-01"><li class="gnl_item-02 _hasChild" data-open="true"><div class="gnl_title-02"><a class="gnl_link-02" href="#end"><span>学校案内</span></a><button class="gnl_button-02" type="button" aria-label="open"></button></div><div class="gnl_wrapper-02"><div class="gnl_inner-02"><ul class="gnl_list-02"><li class="gnl_item-03"><div class="gnl_title-03"><a class="gnl_link-03" href="#end"><span>学校概要</span></a></div></li><li class="gnl_item-03"><div class="gnl_title-03"><a class="gnl_link-03" href="#end"><span>長い日本語 English mixed label for wrapping naturally on small screens</span></a></div></li></ul></div></div></li><li class="gnl_item-02 _noChild"><div class="gnl_title-02"><a class="gnl_link-02" href="#end">教育内容</a></div></li></ul></nav>';
     document.body.append(fixture);
     const el = selector => fixture.querySelector(selector);
     const style = selector => getComputedStyle(el(selector));
     const title = style('.gnl_title-02');
     const parent = style('.gnl_link-02');
     const child = style('.gnl_link-03');
     const list = style('.gnl_list-02');
     const button = style('.gnl_button-02');
     const long = el('.gnl_item-03:last-child .gnl_link-03');
     const range = document.createRange();
     range.selectNodeContents(long.querySelector('span'));
     const bounds = long.getBoundingClientRect();
     const rects = [...range.getClientRects()];
     const result = {
       title: title.backgroundColor, parentSize: parent.fontSize, parentWeight: parent.fontWeight,
       parentPad: parent.paddingBlockStart, childSize: child.fontSize, childWeight: child.fontWeight,
       childPad: child.paddingBlockStart, listPad: list.paddingInlineStart, listBg: list.backgroundColor,
       firstBorder: style('.gnl_item-03:first-child').borderTopWidth,
       nextBorder: style('.gnl_item-03:last-child').borderTopWidth,
       parentGap: style('.gnl_item-02:last-child').borderTopWidth,
       button: button.display, buttonWidth: button.width,
       stroke: getComputedStyle(el('.gnl_button-02'), '::before').width,
       strokeColor: getComputedStyle(el('.gnl_button-02'), '::before').backgroundColor,
       childLines: rects.length,
       textFits: rects.every(rect => rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1),
       grid: list.gridTemplateColumns
     };
     fixture.remove();
     return result;
   });
   if (width < 1080) {
     assert.equal(rows.title, 'rgb(245, 253, 235)', name + ' SP parent background');
     assert.deepEqual([rows.parentSize, rows.parentWeight, rows.parentPad], ['16px', '500', '20px']);
     assert.deepEqual([rows.childSize, rows.childWeight, rows.childPad], ['14px', '500', '15px']);
     assert.equal(rows.listPad, '20px');
     assert.equal(rows.listBg, 'rgb(255, 255, 255)');
     assert.deepEqual([rows.firstBorder, rows.nextBorder, rows.parentGap], ['0px', '1px', '2px']);
     assert.deepEqual([rows.buttonWidth, rows.stroke, rows.strokeColor], ['52px', '12px', 'rgb(40, 172, 95)']);
     if (width <= 375) assert.ok(rows.childLines >= 2 && rows.textFits, name + ' long child row ' + width);
   } else {
     assert.equal(rows.title, 'rgba(0, 0, 0, 0)');
     assert.equal(rows.button, 'none');
     assert.equal(rows.grid.split(' ').length, 3, name + ' preserve legacy desktop grid');
   }
   report.push({name, width, headerMenuRows: rows});
 }
 // Header logo: the saved official 60x57 SVG retains its aspect ratio at each width.
  for (const width of [320, 375, 767, 1079, 1080, 1380]) {
    await page.setViewportSize({width, height: 900});
    const logo = await page.evaluate(async () => {
      const fixture = document.createElement('header');
      fixture.className = 'global_header';
      fixture.innerHTML = '<div class="gh_inner"><p class="gh_logo"><a href="#end"><img src="/images/common/img_njws-logo-header.svg" width="60" height="57" alt=""><span class="gh_logo-name">ニュージャージー補習授業校</span></a></p><button class="gh_menu" aria-label="menu">menu</button></div>';
      document.body.append(fixture);
      const image = fixture.querySelector('img');
      await image.decode();
      const name = fixture.querySelector('.gh_logo-name');
      const measure = () => {
        const text = name.getBoundingClientRect();
        const header = fixture.getBoundingClientRect();
        const button = fixture.querySelector('.gh_menu').getBoundingClientRect();
        const img = image.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(name);
        const rects = [...range.getClientRects()];
        return {
          width: img.width, height: img.height, natural: [image.naturalWidth, image.naturalHeight],
          padding: img.left - header.left, gap: text.left - img.right,
          size: getComputedStyle(name).fontSize, family: getComputedStyle(name).fontFamily,
          lineHeight: getComputedStyle(name).lineHeight, lines: rects.length,
          fits: text.top >= header.top - 1 && text.bottom <= header.bottom + 1 &&
            rects.every(rect => rect.left >= text.left - 1 && rect.right <= text.right + 1),
          noOverlap: button.width === 0 || text.right <= button.left + 1
        };
      };
      const normal = measure();
      name.textContent = 'ニュージャージー補習授業校 学校案内';
      const longer = measure();
      fixture.remove();
      return {normal, longer};
    });
    const desktop = width >= 1080;
    assert.deepEqual(logo.normal.natural, [60, 57]);
    assert.ok(Math.abs(logo.normal.width - (desktop ? 60 : 46)) <= 0.1, name + ' logo width ' + width);
    assert.ok(Math.abs(logo.normal.height - logo.normal.width * 57 / 60) <= 0.15, name + ' logo aspect ' + width);
    assert.equal(logo.normal.padding, desktop ? 40 : 16);
    assert.ok(Math.abs(logo.normal.gap - (desktop ? 12 : 8)) <= 0.1);
    assert.equal(logo.normal.size, desktop ? '20px' : '15px');
    assert.match(logo.normal.family, /Zen Kaku Gothic New/);
    assert.ok(logo.normal.fits && logo.normal.noOverlap, JSON.stringify(logo.normal));
    assert.ok(logo.longer.fits && logo.longer.noOverlap, JSON.stringify(logo.longer));
    if (width === 320) assert.ok(logo.longer.lines >= 2);
    report.push({name, width, headerLogo: logo});
  }
  // SP secondary links, actual authored CSS, including a long editor-supplied label.
  for (const width of [320, 375, 767, 1079, 1080, 1380]) {
    await page.setViewportSize({width, height: 900});
    const secondary = await page.evaluate(() => {
      const fixture = document.createElement('nav');
      fixture.className = 'global_navigation';
      fixture.innerHTML = '<div class="gn_menu">Primary</div><div class="gn_subMenu"><div class="gn_container-02"><ul class="menu gn_links-02"><li class="menu-item"><a class="module_textLink" href="#end">お問い合わせ</a></li><li class="menu-item"><a class="module_textLink" href="#end" target="_blank" rel="noopener noreferrer">寄付のお願い</a></li><li class="menu-item"><a class="module_textLink" href="#end">長い補助メニュー項目 Extraordinarily long text for natural wrapping without overflow</a></li></ul></div></div><div class="gn_search">Search</div>';
      document.body.append(fixture);
      const menu = fixture.querySelector('.gn_links-02');
      const sub = fixture.querySelector('.gn_subMenu');
      const rows = [...menu.children];
      const link = rows[0].querySelector('a');
      const style = getComputedStyle(link);
      const external = getComputedStyle(rows[1].querySelector('a'), '::after');
      const last = rows[2].querySelector('a');
      const range = document.createRange();
      range.selectNodeContents(last);
      const rects = [...range.getClientRects()];
      const box = last.getBoundingClientRect();
      const result = {
        display: getComputedStyle(menu).display,
        gap: getComputedStyle(menu).gap,
        inset: menu.getBoundingClientRect().left - fixture.getBoundingClientRect().left,
        topGap: sub.getBoundingClientRect().top - fixture.querySelector('.gn_menu').getBoundingClientRect().bottom,
        size: style.fontSize, weight: style.fontWeight, lineHeight: style.lineHeight,
        padding: style.paddingBottom,
        border: getComputedStyle(rows[0]).borderBottomColor,
        borderWidth: getComputedStyle(rows[0]).borderBottomWidth,
        iconSize: external.fontSize, iconGap: external.marginInlineStart,
        sameColumn: rows.every(row => Math.abs(row.getBoundingClientRect().left - rows[0].getBoundingClientRect().left) < 1),
        lines: rects.length,
        fits: rects.every(rect => rect.left >= box.left - 1 && rect.right <= box.right + 1)
      };
      fixture.remove();
      return result;
    });
    if (width < 1080) {
      assert.deepEqual([secondary.display, secondary.gap, secondary.size, secondary.weight, secondary.padding], ['grid', '16px', '13px', '500', '16px']);
      assert.equal(secondary.inset, 40);
      assert.equal(secondary.topGap, 40);
      assert.equal(secondary.border, 'rgb(215, 212, 212)');
      assert.equal(secondary.borderWidth, '1px');
      assert.deepEqual([secondary.iconSize, secondary.iconGap], ['12px', '4px']);
      assert.ok(secondary.sameColumn && secondary.fits, JSON.stringify(secondary));
      if (width <= 375) assert.ok(secondary.lines >= 2);
    } else {
      assert.equal(secondary.display, 'flex');
      assert.equal(secondary.gap, '20px');
      assert.equal(secondary.borderWidth, '0px');
    }
    report.push({name, width, secondary});
  }
  // PC357:1004 / SP442:2816, PC344:947 / SP442:2806, PC344:991 / SP442:2842.
  // Existing CSS, native list/button markup; isolated browser fixture, not editor iframe.
  for (const width of [320, 375, 768, 1080, 1380]) {
    await page.setViewportSize({width, height: 900});
    const parts = await page.evaluate(async () => {
      const fixture = document.createElement('div');
      fixture.className = 'block-editor_wrap';
      fixture.style.cssText = 'width:min(calc(100% - 40px),960px);margin-inline:auto';
      fixture.innerHTML = '<ul class="wp-block-list"><li><span>リスト間余白16px、ネストとの間隔12px</span><ul class="wp-block-list"><li>ネスト間隔は8px</li><li>ネストされたリスト</li></ul></li><li><span>番号なしリスト LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890</span></li></ul><ol class="wp-block-list" start="10"><li>番号が2桁の場合</li><li value="1">番号リスト</li><li>リスト間15px</li></ol><div class="wp-block-buttons"><div class="wp-block-button"><a class="wp-block-button__link" href="#end">ボタン大</a></div><div class="wp-block-button has-custom-width" style="width:1200px"><a class="wp-block-button__link" href="#end">長いボタンのテキスト LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890</a></div></div>';
      document.body.append(fixture);
      const root = fixture.querySelector('ul');
      const first = root.children[0];
      const second = root.children[1];
      const nest = first.querySelector('ul');
      const numbered = fixture.querySelector('ol');
      const faces = await document.fonts.load('400 14px "Font Awesome 6 Pro"', String.fromCodePoint(0xf061));
      const label = first.querySelector('span');
      const rect = el => el.getBoundingClientRect();
      const metric = (el, key, pseudo) => getComputedStyle(el, pseudo)[key];
      const box = rect(fixture);
      const long = second.querySelector('span');
      const range = document.createRange();
      range.selectNodeContents(long);
      const lines = [...range.getClientRects()];
      const buttons = [...fixture.querySelectorAll('.wp-block-button__link')];
      const custom = buttons[1].parentElement;
      const buttonRange = document.createRange();
      buttonRange.selectNodeContents(buttons[1]);
      const buttonLines = [...buttonRange.getClientRects()];
      const longBox = rect(buttons[1]);
      const result = {
        bullet: {
          font: metric(first, 'fontSize'), lineHeight: metric(first, 'lineHeight'),
          gap: rect(second).top - rect(first).bottom,
          textInset: rect(label).left - rect(root).left,
          nestInset: rect(nest.children[0]).left - rect(root).left,
          nestTop: rect(nest).top - rect(label).bottom,
          nestMargin: metric(nest, 'marginTop'),
          nestGap: rect(nest.children[1]).top - rect(nest.children[0]).bottom,
          marker: metric(first, 'width', '::before'),
          markerTop: metric(first, 'top', '::before'),
          nestedBorder: metric(nest.children[0], 'borderTopWidth', '::before'),
          lines: lines.length,
          fits: lines.every(r => r.left >= box.left - 1 && r.right <= box.right + 1)
        },
        ordered: {
          font: metric(numbered.children[0], 'fontSize'),
          gap: rect(numbered.children[1]).top - rect(numbered.children[0]).bottom,
          inset: parseFloat(metric(numbered,'paddingLeft')) + parseFloat(metric(numbered.children[0],'paddingLeft')),
          type: metric(numbered.children[0], 'listStyleType'),
          markerContent: metric(numbered.children[0], 'content', '::marker'),
          markerFont: metric(numbered.children[0], 'fontSize', '::marker'),
          beforeContent: metric(numbered.children[0], 'content', '::before')
        },
        button: {
          normalWidth: rect(buttons[0]).width, normalHeight: rect(buttons[0]).height,
          customWidth: rect(custom).width, container: box.width, longHeight: longBox.height,
          lines: buttonLines.length,
          fits: buttonLines.every(r => r.left >= longBox.left - 1 && r.right <= longBox.right - 50),
          icon: metric(buttons[1], 'fontSize', '::after'),
          iconFontLoaded: faces.length > 0 && faces.every(face => face.status === 'loaded')
        }
      };
      fixture.id = 'parts-recheck';
      return result;
    });
    const near = (actual, expected) => Math.abs(actual - expected) <= 1;
    assert.deepEqual([parts.bullet.font, parts.bullet.lineHeight, parts.bullet.marker, parts.bullet.markerTop, parts.bullet.nestedBorder], ['15px','24px','6px','9px','1px']);
    assert.ok(near(parts.bullet.gap,16) && near(parts.bullet.textInset,18) && near(parts.bullet.nestInset,24) && near(parts.bullet.nestGap,8) && parts.bullet.nestMargin === '12px' && parts.bullet.fits, JSON.stringify(parts));
    assert.deepEqual([parts.ordered.font, parts.ordered.type, parts.ordered.markerFont, parts.ordered.markerContent], ['15px','decimal','16px','normal']);
    assert.ok(near(parts.ordered.inset,34) && ['none','normal'].includes(parts.ordered.beforeContent));
    assert.ok(near(parts.ordered.gap,15));
    assert.ok(near(parts.button.normalWidth,260) && near(parts.button.normalHeight,50) && parts.button.customWidth <= parts.button.container + 1 && parts.button.fits && parts.button.icon === '14px' && parts.button.iconFontLoaded, JSON.stringify(parts));
    if (width <= 375) assert.ok(parts.bullet.lines >= 2 && parts.button.lines >= 2 && parts.button.longHeight > 50);
    if (width === 375 || width === 1380) await page.locator('#parts-recheck').screenshot({path:out+'/'+name+'-'+width+'-list-button.png'});
    await page.locator('#parts-recheck').evaluate(el => el.remove());
    report.push({name,width,partsRecheck:parts});
  }
 // In-page-link markup mirrors the existing ACF render; no ACF runtime claim.
 for (const width of [320, 375, 767, 768, 1380]) {
   await page.setViewportSize({width, height: 900});
   await page.emulateMedia({reducedMotion: 'no-preference'});
   await page.evaluate(() => {
     const fixture = document.createElement('div');
     fixture.id = 'inpage-link-recheck';
     fixture.className = 'block-editor_wrap';
     fixture.style.cssText = 'width:min(calc(100% - 40px),960px);margin-inline:auto';
     const labels = ['ページ内リンク 最小幅304px', 'ページ内リンクページ内リンクページ内リンク', 'ページ内リンク', 'ページ内リンク', 'ページ内リンク', '長文 LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890'];
     const list = document.createElement('ul');
     list.className = 'module_inPageLink-01';
     for (const label of labels) {
       const item = document.createElement('li');
       item.className = 'inPageLink';
       const link = document.createElement('a');
       link.href = '#end';
       const title = document.createElement('div');
       title.className = 'title';
       title.textContent = label;
       link.append(title);
       item.append(link);
       list.append(item);
     }
     fixture.append(list);
     document.body.append(fixture);
   });
   const fixture = page.locator('#inpage-link-recheck');
   const first = fixture.locator('a').first();
   await first.scrollIntoViewIfNeeded();
   await page.evaluate(() => document.fonts.ready);
   const geometry = await fixture.evaluate(el => {
     const bounds = el.getBoundingClientRect();
     const list = el.querySelector('ul');
     const items = [...list.querySelectorAll('a')].map(link => {
       const rect = link.getBoundingClientRect();
       const label = link.querySelector('.title');
       const text = label.getBoundingClientRect();
       const style = getComputedStyle(link);
       const icon = getComputedStyle(link, '::after');
       return {
         width: rect.width, height: rect.height, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom,
         font: style.fontSize, weight: style.fontWeight, padding: style.paddingInlineStart, duration: style.transitionDuration,
         icon: [icon.width, icon.height, icon.fontSize, icon.fontWeight, icon.content],
         fits: rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1 && label.scrollWidth <= label.clientWidth + 1 &&
           text.right <= rect.right - 16 - 24 + 1
       };
     });
     return { width: bounds.width, gap: parseFloat(getComputedStyle(list).gap), items };
   });
   assert.equal(geometry.gap, width < 768 ? 20 : 24);
   for (const item of geometry.items) {
     assert.ok(item.fits && item.height >= 47.9 && item.width >= Math.min(304,geometry.width) - 1, JSON.stringify(geometry));
     assert.deepEqual([item.font,item.weight,item.padding,item.duration], ['15px','500','16px','0.3s']);
     assert.deepEqual(item.icon.slice(0,4), ['24px','24px','10px','900']);
     assert.ok(item.icon[4].includes('\uf063'), JSON.stringify(item.icon));
     if (width < 768) assert.ok(Math.abs(item.width - geometry.width) <= 1);
   }
   if (width < 768) for(let i=1;i<geometry.items.length;i++) assert.ok(Math.abs(geometry.items[i].top - geometry.items[i-1].bottom - 20)<=1);
   assert.ok(geometry.items.at(-1).height > 48 || width >= 768, JSON.stringify(geometry));
   await first.focus();
   assert.ok(await first.evaluate(el => el === document.activeElement && parseFloat(getComputedStyle(el).outlineWidth) >= 2));
   await page.emulateMedia({reducedMotion:'reduce'});
   assert.equal(await first.evaluate(el => getComputedStyle(el).transitionDuration), '0s');
   if(width===375||width===1380) await fixture.screenshot({path:out+'/'+name+'-'+width+'-inpage-links.png'});
   await fixture.evaluate(el=>el.remove());
   report.push({name,width,inPageLinks:geometry});
 }
 // Large Navigation: same reusable markup, QA-only data, no production URL.
 for (const width of [320,375,767,768,1380]) {
   await page.setViewportSize({width,height:900});
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.evaluate(() => {
     const fixture=document.createElement('div');
     fixture.id='large-nav-parts';
     fixture.className='block-editor_wrap';
     fixture.style.cssText='width:min(calc(100% - 40px),960px);margin-inline:auto';
     const items=['幼児部','長文のタイトル LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890','中等部'];
     const cards=items.map((title,i)=>'<li class="navigation"><a class="module_navigationCard"'+(i===0?' href="#end"':'')+'><div class="module_navigationCard_photo"><div class="module_navigationCard_crop"><img src="/images/top/img_course-preschool.webp" alt=""></div><span class="module_navigationCard_arrow" aria-hidden="true"></span></div><div class="module_navigationCard_content"><h2 class="module_navigationCard_title">'+title+'</h2><div class="module_navigationCard_text">テキストが入ります。テキストが入ります。'+(i===1?' LongEditableTextWithoutSpaces1234567890LongEditableTextWithoutSpaces1234567890':'')+'</div></div></a></li>');
     cards.push('<li class="navigation"><a class="module_navigationCard"><div class="module_navigationCard_content"><h2 class="module_navigationCard_title">画像なし</h2></div></a></li>');
     fixture.innerHTML='<ul class="module_navigation --large">'+cards.join('')+'</ul>';
     document.body.append(fixture);
   });
   const fixture=page.locator('#large-nav-parts');
   for(const image of await fixture.locator('img').all()) await image.evaluate(el=>el.decode());
   const geometry=await fixture.evaluate(el=>{
     const list=el.querySelector('ul'), box=list.getBoundingClientRect();
     const cards=[...list.querySelectorAll('.module_navigationCard')].map(a=>{
       const r=a.getBoundingClientRect(), photo=a.querySelector('.module_navigationCard_photo'), copy=a.querySelector('.module_navigationCard_content');
       const text=a.querySelector('.module_navigationCard_text'),title=a.querySelector('.module_navigationCard_title');
       const ar=a.querySelector('.module_navigationCard_arrow');
       return {width:r.width, fits:r.left>=box.left-1&&r.right<=box.right+1&&title.scrollWidth<=title.clientWidth+1&&(!text||text.scrollWidth<=text.clientWidth+1), photo:photo?photo.getBoundingClientRect().width/photo.getBoundingClientRect().height:null, gap:photo?copy.getBoundingClientRect().top-photo.getBoundingClientRect().bottom:null, copyGap:text?text.getBoundingClientRect().top-title.getBoundingClientRect().bottom:null, arrow:ar?[ar.getBoundingClientRect().width,ar.getBoundingClientRect().height]:null, href:a.hasAttribute('href'), tab:a.tabIndex};
     });
     return {width:box.width,columns:getComputedStyle(list).gridTemplateColumns.split(' ').length,gap:parseFloat(getComputedStyle(list).gap),cards};
   });
   assert.equal(geometry.columns,width<768?1:3);
   assert.equal(geometry.gap,40);
   for(const card of geometry.cards){
     assert.ok(card.fits,JSON.stringify(geometry));
     if(card.photo!==null){
       assert.ok(Math.abs(card.photo-1.5)<0.02&&Math.abs(card.gap-24)<1&&Math.abs(card.copyGap-20)<1,JSON.stringify(card));
       assert.deepEqual(card.arrow,[32,32]);
     }
   }
   // Native anchors without href may report tabIndex=0 in Chromium even
   // though they are not sequential keyboard stops. Test actual focus.
   const first=fixture.locator('a[href]').first();
   await first.focus();
   for(const disabled of await fixture.locator('a:not([href])').all()) {
     assert.equal(await disabled.evaluate(el=>{el.focus();return el===document.activeElement;}),false,'href-less card is not focusable');
   }
   // A real button after the list avoids browser chrome/wrap differences
   // when the fixture is the last sequential focus stop in the document.
   await fixture.evaluate(el=>{
     const next=document.createElement('button');
     next.id='large-nav-next-focus';
     next.textContent='次の操作';
     el.after(next);
   });
   await first.focus();
   assert.equal(await first.evaluate(el=>el===document.activeElement),true);
   await page.keyboard.press('Tab');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'large-nav-next-focus',name+' Tab skips href-less cards '+width);
   await page.locator('#large-nav-next-focus').evaluate(el=>el.remove());
   await first.focus();
   assert.ok(await first.evaluate(el=>el===document.activeElement&&parseFloat(getComputedStyle(el).outlineWidth)>=2));
   await first.hover();
   await page.waitForFunction(el=>getComputedStyle(el.querySelector('img')).transform!=='none',await first.elementHandle());
   await page.emulateMedia({reducedMotion:'reduce'});
   assert.equal(await first.locator('img').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
   await page.mouse.move(0,0);
   await first.evaluate(el=>el.blur());
   if(width===375||width===1380)await fixture.screenshot({path:out+'/'+name+'-'+width+'-large-navigation.png'});
   await fixture.evaluate(el=>el.remove());
   report.push({name,width,largeNavigation:geometry});
 }

 // Small Navigation: existing ACF block layout and Human catalog cases.
 // The parts Figma only specifies Large; preserve the Small design owner.
 for(const width of [320,375,767,768,1380]){
   await page.setViewportSize({width,height:900});
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.evaluate(()=>{
     const fixture=document.createElement('div');
     fixture.id='small-nav-parts';
     fixture.className='block-editor_wrap';
     fixture.style.cssText='width:min(calc(100% - 40px),960px);margin-inline:auto';
     fixture.innerHTML='<ul class="module_navigation --small"><li class="navigation"><a href="#end"><div class="image"><img src="/images/top/img_course-preschool.webp" alt=""></div><div class="content"><h2 class="title">タイトルタイトル</h2><div class="text">テキスト</div></div></a></li><li class="navigation"><a href="#end" target="_blank" rel="noopener"><div class="image"><img src="/images/top/img_course-elementary.webp" alt=""></div><div class="content"><h2 class="title">長いタイトル LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890</h2><div class="text">長い本文 LongEditableTextWithoutSpaces1234567890LongEditableTextWithoutSpaces1234567890</div></div></a></li><li class="navigation"><a href="#end"><div class="content"><h2 class="title">画像が無い場合</h2><div class="text">テキストテキストテキスト</div></div></a></li><li class="navigation"><a class="is-disabled"><div class="content"><h2 class="title">リンク未設定</h2></div></a></li></ul>';
     document.body.append(fixture);
   });
   const fixture=page.locator('#small-nav-parts');
   for(const image of await fixture.locator('img').all())await image.evaluate(el=>el.decode());
   await page.evaluate(()=>document.fonts.ready);
   const geometry=await fixture.evaluate(el=>{
     const list=el.querySelector('ul'), bounds=list.getBoundingClientRect();
     const rows=[...list.querySelectorAll('a')].map(a=>{
       const rect=a.getBoundingClientRect(),photo=a.querySelector('.image'),copy=a.querySelector('.content');
       const title=a.querySelector('.title'),text=a.querySelector('.text'),cs=getComputedStyle(title);
       const pr=photo?.getBoundingClientRect(),cr=copy.getBoundingClientRect();
       return {width:rect.width,photo:pr?[pr.width,pr.height]:null,copy:cr.width,gap:pr?cr.left-pr.right:null,font:cs.fontSize,textFont:text?getComputedStyle(text).fontSize:null,external:getComputedStyle(title,'::after').content,href:a.hasAttribute('href'),fits:rect.left>=bounds.left-1&&rect.right<=bounds.right+1&&cr.right<=rect.right+1&&title.scrollWidth<=title.clientWidth+1&&(!text||text.scrollWidth<=text.clientWidth+1)};
     });
     return {width:bounds.width,columns:getComputedStyle(list).gridTemplateColumns.split(' ').length,gap:parseFloat(getComputedStyle(list).gap),rows};
   });
   const pc=width>=768;
   assert.equal(geometry.columns,pc?2:1);
   assert.equal(geometry.gap,pc?40:30);
   for(const row of geometry.rows){
     assert.ok(row.fits,JSON.stringify(geometry));
     assert.equal(row.font,pc?'20px':'16px');
     if(row.textFont)assert.equal(row.textFont,pc?'14px':'12px');
     if(row.photo){
       assert.ok(Math.abs(row.photo[0]-Math.min(pc?180:120,row.width*(pc?0.48:0.42)))<=1,JSON.stringify(row));
       assert.ok(Math.abs(row.photo[0]/row.photo[1]-(pc?1.2:1))<0.03,JSON.stringify(row));
       assert.ok(Math.abs(row.gap-(pc?25:15))<=1,JSON.stringify(row));
     }else assert.ok(Math.abs(row.copy-row.width)<=1,JSON.stringify(row));
   }
   assert.notEqual(geometry.rows[1].external,'none');
   assert.equal(geometry.rows[0].external,'none');
   const first=fixture.locator('a[href]').first();
   await first.focus();
   assert.ok(await first.evaluate(el=>el===document.activeElement&&parseFloat(getComputedStyle(el).outlineWidth)>=2));
   await first.hover();
   await page.waitForFunction(el=>getComputedStyle(el.querySelector('img')).transform!=='none',await first.elementHandle());
   await page.emulateMedia({reducedMotion:'reduce'});
   assert.equal(await first.locator('img').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
   assert.equal(await first.locator('.content').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
   assert.equal(await fixture.locator('a:not([href])').evaluate(el=>{el.focus();return el===document.activeElement;}),false);
   await page.mouse.move(0,0);
   await first.evaluate(el=>el.blur());
   if(width===375||width===1380)await fixture.screenshot({path:out+'/'+name+'-'+width+'-small-navigation.png'});
   await fixture.evaluate(el=>el.remove());
   report.push({name,width,smallNavigation:geometry});
 }
 // File icons: plain CSS fallback plus actual shared URL path classifier.
 await page.addScriptTag({ url: url + '/js/file-link-icons.js' });
 for (const width of [320, 375, 767, 768, 1380]) {
   await page.setViewportSize({ width, height: 900 });
   await page.emulateMedia({ reducedMotion: 'reduce' });
   const fixture = await page.evaluateHandle(() => {
     const host = document.createElement('div');
     host.id = 'parts-file-icon-case';
     host.style.cssText = 'width:min(calc(100% - 40px),960px);margin-inline:auto';
     for (const scope of ['block-editor_wrap', 'editor-styles-wrapper']) {
       const container = document.createElement('div');
       container.className = scope;
       const variants = [
         ['#end', '通常リンク'],
         ['/qa/document.pdf', 'PDF'],
         ['/qa/document.PDF', '大文字PDF'],
         ['/qa/image.webp', '添付'],
         ['/qa/image.WeBp', '混在拡張子'],
         ['/qa/page?name=document.pdf&download=1', '通常の新窓リンク'],
         ['/qa/document.PDF?download=1#page=2', 'クエリ付きPDF'],
         ['/qa/image.WeBp#preview', 'フラグメント付き添付'],
         ['/qa/page?name=document.pdf', '通常クエリ末尾'],
         ['#document.pdf', '通常フラグメント末尾']
       ];
       for (const kind of ['inline', 'large', 'small']) {
         const group = document.createElement(kind === 'inline' ? 'p' : 'div');
         if (kind !== 'inline') group.className = 'wp-block-buttons' + (kind === 'small' ? ' small' : '');
         group.dataset.qaKind = kind;
         for (const [index, [href, label]] of variants.entries()) {
           const a = document.createElement('a');
           a.href = href;
           if (index !== 0) a.target = '_blank';
           a.textContent = label;
           if (kind === 'inline') {
             group.append(a, document.createTextNode('　'));
           } else {
             const wrapper = document.createElement('div');
             wrapper.className = 'wp-block-button';
             a.className = 'wp-block-button__link';
             wrapper.append(a);
             group.append(wrapper);
           }
         }
         container.append(group);
       }
       host.append(container);
     }
     document.body.append(host);
     return host;
   });
   try {
     await page.evaluate(() => document.fonts.ready);
     await page.waitForFunction(() => document.querySelectorAll('#parts-file-icon-case [data-jwsnj-file-icon]').length === 12);
     const metrics = await fixture.evaluate(el => [...el.querySelectorAll('[data-qa-kind]')].map(group => {
       const kind = group.dataset.qaKind;
       const links = [...group.querySelectorAll('a')].map(a => {
         const icon = getComputedStyle(a, '::after');
         const circle = getComputedStyle(a, '::before');
         const box = a.getBoundingClientRect();
         return {
           content: icon.content, mask: icon.maskImage,
           font: icon.fontFamily, size: icon.fontSize,
           circle: [circle.width, circle.height],
           fits: box.right <= group.getBoundingClientRect().right + 1,
           color: icon.color
         };
       });
       return { kind, scope: group.parentElement.className, links };
     }));
     for (const { kind, links } of metrics) {
       assert.equal(links.length, 10);
       assert.equal(links[1].content, '"\uf1c1"');
       assert.equal(links[2].content, links[1].content);
       assert.equal(links[3].content, kind === 'inline' ? '"\uf15c"' : '"\uf15b"');
       assert.equal(links[4].content, links[3].content);
       assert.ok(links.slice(1, 5).every(link => link.mask === 'none' && link.fits));
       assert.match(links[5].mask, /ico-blank\.svg/);
       assert.equal(links[6].content, links[1].content);
       assert.equal(links[7].content, links[3].content);
       assert.ok(links.slice(6, 8).every(link => link.mask === 'none' && link.fits));
       assert.match(links[8].mask, /ico-blank\.svg/);
       assert.match(links[9].mask, /ico-blank\.svg/);
       if (kind === 'small') assert.ok(links.every(link => link.circle.join(' ') === '30px 30px'));
     }
     if (width === 375 || width === 1380) await page.locator('#parts-file-icon-case').screenshot({ path: out + '/file-icon-case-' + name + '-' + width + '.png' });
     // Simulate Gutenberg replacing a URL in-place; a previous file marker
     // must disappear and the ordinary new-window SVG must return.
     const edited = page.locator('#parts-file-icon-case [data-qa-kind="inline"] a').nth(6);
     await edited.evaluate(a => a.setAttribute('href', '/qa/page?name=document.pdf'));
     await page.waitForFunction(el => !el.hasAttribute('data-jwsnj-file-icon') && getComputedStyle(el, '::after').maskImage.includes('ico-blank.svg'), await edited.elementHandle());
     await edited.evaluate(a => a.setAttribute('href', '/qa/image.webp#view'));
     await page.waitForFunction(el => el.getAttribute('data-jwsnj-file-icon') === 'file' && getComputedStyle(el, '::after').maskImage === 'none', await edited.elementHandle());
     console.log(JSON.stringify({ fileIconCase: 'PASS', engine: name, width, metrics }));
     report.push({ name, width, fileIconCase: metrics });
   } finally {
     await fixture.evaluate(el => el.remove());
     await fixture.dispose();
   }
 }
 // Small buttons: Figma PC344:969 / SP442:2833. Actual CSS scope,
 // not a Gutenberg iframe or a claim of optical raster equivalence.
 for (const width of [320, 375, 767, 768, 1380]) {
   await page.setViewportSize({ width, height: 900 });
   await page.emulateMedia({ reducedMotion: 'no-preference' });
   await page.evaluate(() => {
     const fixture = document.createElement('div');
     fixture.id = 'small-button-interaction';
     fixture.className = 'block-editor_wrap';
     fixture.style.cssText = 'width:min(calc(100% - 40px),960px);margin-inline:auto';
     fixture.innerHTML = '<button type="button" data-qa-before>前の操作</button><div class="wp-block-buttons small"><div class="wp-block-button"><a class="wp-block-button__link" href="#end">ボタン小</a></div><div class="wp-block-button"><a class="wp-block-button__link" href="#end">テキストが長い時 LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890</a></div><div class="wp-block-button is-style-outline"><a class="wp-block-button__link" href="#end" target="_blank">外部リンク</a></div><div class="wp-block-button"><a class="wp-block-button__link" href="/qa/document.pdf">PDFファイル</a></div><div class="wp-block-button"><a class="wp-block-button__link" href="/qa/image.webp">添付ファイル</a></div></div>';
     document.body.append(fixture);
   });
   const fixture = page.locator('#small-button-interaction');
   const links = fixture.locator('a');
   try {
     await page.evaluate(() => document.fonts.ready);
     await page.mouse.move(0, 0);
     const metrics = await fixture.evaluate(el => {
       const group = el.querySelector('.wp-block-buttons');
       const rect = group.getBoundingClientRect();
       const groupStyle = getComputedStyle(group);
       return {
         direction: groupStyle.flexDirection,
         rowGap: groupStyle.rowGap,
         columnGap: groupStyle.columnGap,
         rows: [...group.querySelectorAll('a')].map(a => {
           const box = a.getBoundingClientRect();
           const before = getComputedStyle(a, '::before');
           const after = getComputedStyle(a, '::after');
           const range = document.createRange();
           range.selectNodeContents(a);
           const lines = [...range.getClientRects()];
           return {
             height: box.height,
             font: getComputedStyle(a).fontSize,
             gap: getComputedStyle(a).gap,
             circle: [before.width, before.height],
             center: [after.left, after.top, after.transform],
             duration: [before.transitionDuration, after.transitionDuration],
             lines: lines.length,
             fits: box.right <= rect.right + 1 && lines.every(line =>
               line.left >= box.left + 37 && line.right <= box.right + 1)
           };
         })
       };
     });
     assert.equal(metrics.direction, width >= 768 ? 'row' : 'column');
     assert.deepEqual([metrics.rowGap, metrics.columnGap], ['20px', '30px']);
     for (const row of metrics.rows) {
       assert.ok(row.fits, JSON.stringify(metrics));
       assert.equal(row.font, '16px');
       assert.equal(row.gap, '8px');
       assert.deepEqual(row.circle, ['30px', '30px']);
       assert.equal(row.center[0], '15px');
       assert.equal(row.duration[0], '0.3s');
       assert.equal(row.duration[1], '0.3s');
     }
     if (width <= 375) assert.ok(metrics.rows[1].lines >= 2 && metrics.rows[1].height > 30);
     const state = link => link.evaluate(el => {
       const a = getComputedStyle(el);
       const circle = getComputedStyle(el, '::before');
       const glyph = getComputedStyle(el, '::after');
       return { label: a.color, background: a.backgroundColor,
         circle: circle.backgroundColor, glyph: glyph.color,
         focus: el === document.activeElement, outline: a.outlineStyle,
         outlineWidth: parseFloat(a.outlineWidth) };
     });
     await fixture.locator('[data-qa-before]').focus();
     await page.keyboard.press('Tab');
     const focused = await state(links.first());
     assert.ok(focused.focus && focused.outline !== 'none' && focused.outlineWidth >= 2, JSON.stringify(focused));
     await links.first().evaluate(el => el.blur());
     for (const index of [0, 2, 3, 4]) {
       const link = links.nth(index);
       const initial = await state(link);
       await link.hover();
       await page.waitForFunction(({ el, initial }) => {
         const circle = getComputedStyle(el, '::before').backgroundColor;
         const glyph = getComputedStyle(el, '::after').color;
         return circle === initial.glyph && glyph === initial.circle;
       }, { el: await link.elementHandle(), initial }, { timeout: 3000 });
       const hovered = await state(link);
       assert.equal(hovered.label, initial.label);
       assert.equal(hovered.background, initial.background);
       if (index === 0 && (width === 375 || width === 1380)) {
         await fixture.screenshot({ path: out + '/small-button-hover-' + name + '-' + width + '.png' });
       }
       await page.mouse.move(0, 0);
       await page.waitForFunction(({ el, initial }) =>
         getComputedStyle(el, '::before').backgroundColor === initial.circle &&
         getComputedStyle(el, '::after').color === initial.glyph,
       { el: await link.elementHandle(), initial }, { timeout: 3000 });
     }
     await page.emulateMedia({ reducedMotion: 'reduce' });
     assert.deepEqual(await links.first().evaluate(el => [
       getComputedStyle(el, '::before').transitionDuration,
       getComputedStyle(el, '::after').transitionDuration
     ]), ['0s', '0s']);
     console.log(JSON.stringify({ smallButtonInteraction: 'PASS', engine: name, width, metrics, focused }));
     report.push({ name, width, smallButtonInteraction: metrics });
   } finally {
     await page.mouse.move(0, 0);
     await fixture.evaluate(el => el.remove());
   }
 }
 // Inline link decoration motion: preserve native text wrapping and glyphs.
 for (const width of [320, 375, 767, 768, 1380]) {
   await page.setViewportSize({ width, height: 900 });
   await page.emulateMedia({ reducedMotion: 'no-preference' });
   await page.evaluate(() => {
     const el = document.createElement('div');
     el.id = 'inline-link-motion';
     el.className = 'block-editor_wrap';
     el.style.cssText = 'width:min(calc(100% - 40px),960px);margin-inline:auto';
     el.innerHTML = '<button type="button" data-qa-before>前の操作</button><p class="wp-block-paragraph">本文 <a href="#end">テキストリンク LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890</a> 本文 <a href="#end" target="_blank">外部リンク</a> 本文 <a href="/qa/document.pdf">PDFファイル</a> 本文 <a href="/qa/image.webp">添付ファイル</a> 本文</p>';
     document.body.append(el);
   });
   const fixture = page.locator('#inline-link-motion');
   const links = fixture.locator('a');
   const state = link => link.evaluate(el => {
     const style = getComputedStyle(el);
     const parent = el.parentElement.getBoundingClientRect();
     const pseudo = getComputedStyle(el, '::after');
     return {
       decoration: style.textDecorationColor, color: style.color,
       line: style.textDecorationLine, duration: style.transitionDuration,
       properties: style.transitionProperty, outline: style.outlineStyle,
       focus: el === document.activeElement,
       rects: [...el.getClientRects()].map(r => [r.x, r.y, r.width, r.height]),
       fits: [...el.getClientRects()].every(r => r.left >= parent.left - 1 && r.right <= parent.right + 1),
       icon: pseudo.content, mask: pseudo.maskImage
     };
   });
   try {
     await fixture.scrollIntoViewIfNeeded();
     await page.evaluate(() => document.fonts.ready);
     await page.mouse.move(0, 0);
     for (let i = 0; i < 4; i++) {
       const link = links.nth(i);
       const initial = await state(link);
       assert.equal(initial.decoration, 'rgba(0, 0, 0, 0)');
       assert.equal(initial.line, 'underline');
       assert.equal(initial.duration, '0.3s, 0.3s');
       assert.ok(initial.properties.includes('text-decoration-color') && initial.fits, JSON.stringify(initial));
       // Use a concrete visible line box for multiline links rather than the
       // bounding box midpoint, which may lie outside actual inline ink.
       const rect = await link.evaluate(el => {
         const r = el.getClientRects()[0];
         return { x: r.x + Math.min(5, r.width / 2), y: r.y + r.height / 2 };
       });
       await page.mouse.move(rect.x, rect.y);
       await page.waitForFunction(el => getComputedStyle(el).textDecorationColor === getComputedStyle(el).color, await link.elementHandle(), { timeout: 3000 });
       const hovered = await state(link);
       assert.deepEqual(hovered.rects, initial.rects);
       assert.deepEqual([hovered.icon, hovered.mask], [initial.icon, initial.mask]);
       if (i === 0 && (width === 375 || width === 1380)) await fixture.screenshot({ path: out + '/inline-link-hover-' + name + '-' + width + '.png' });
       await page.mouse.move(0, 0);
       await page.waitForFunction(el => getComputedStyle(el).textDecorationColor === 'rgba(0, 0, 0, 0)', await link.elementHandle(), { timeout: 3000 });
     }
     await fixture.locator('[data-qa-before]').focus();
     await page.keyboard.press('Tab');
     const focused = await state(links.first());
     assert.ok(focused.focus && focused.outline !== 'none');
     assert.equal(focused.decoration, focused.color);
     await links.first().evaluate(el => el.blur());
     await page.emulateMedia({ reducedMotion: 'reduce' });
     assert.equal((await state(links.first())).duration, '0s');
     console.log(JSON.stringify({ inlineLinkMotion: 'PASS', engine: name, width, focused }));
     report.push({ name, width, inlineLinkMotion: focused });
   } finally {
     await page.mouse.move(0, 0);
     await fixture.evaluate(el => el.remove());
   }
 }
 // User-required 150/200% text enlargement. Set the document root font
 // (not CSS zoom or a claim of physical/browser accessibility zoom).
 for (const width of [375, 768, 1380]) {
   await page.setViewportSize({ width, height: 900 });
   await page.emulateMedia({ reducedMotion: 'reduce' });
   for (const scale of [1.5, 2]) {
     const oldRoot = await page.evaluate(scale => {
       const root = document.documentElement;
       const previous = root.style.fontSize;
       root.style.fontSize = (16 * scale) + 'px';
       const fixture = document.createElement('div');
       fixture.id = 'parts-text-resize';
       fixture.className = 'block-editor_wrap';
       fixture.style.cssText = 'width:min(calc(100% - 40px),960px);margin-inline:auto';
       const long = '長い日本語の見出しを自然に折り返す LongEditableLabelWithoutSpaces1234567890LongEditableLabelWithoutSpaces1234567890';
       for (const level of [2, 3, 4]) {
         const heading = document.createElement('h' + level);
         heading.className = 'wp-block-heading';
         heading.textContent = long;
         const paragraph = document.createElement('p');
         paragraph.append(document.createTextNode('本文 '));
         const link = document.createElement('a');
         link.href = '#end';
         link.textContent = long;
         paragraph.append(link, document.createTextNode(' 本文'));
         fixture.append(heading, paragraph);
       }
       document.body.append(fixture);
       return previous;
     }, scale);
     const fixture = page.locator('#parts-text-resize');
     try {
       await fixture.scrollIntoViewIfNeeded();
       await page.evaluate(() => document.fonts.ready);
       const measured = await fixture.evaluate(el => {
         const width = el.getBoundingClientRect().width;
         const rows = [...el.querySelectorAll('h2,h3,h4,p')].map(node => {
           const box = node.getBoundingClientRect();
           const style = getComputedStyle(node);
           const range = document.createRange();
           range.selectNodeContents(node);
           const lines = [...range.getClientRects()];
           // Range rects describe font metrics, not painted ink or CSS line
           // boxes. Chromium at 48px reports a 70px font rect on a 67.2px
           // line box. Permit only the derived half-leading excess in the
           // vertical axis when the block does not clip; horizontal bounds
           // checks remain strict; vertical scroll extent can also include
           // the same font metrics rounded to integer CSS pixels.
           const lineHeight = parseFloat(style.lineHeight);
           const verticalAllowance = line =>
             style.overflowY === 'visible' ? Math.max(0, (line.height - lineHeight) / 2) : 0;
           return {
             tag: node.tagName, font: parseFloat(style.fontSize),
             lineHeight: parseFloat(style.lineHeight), height: box.height,
             width: box.width, clientWidth: node.clientWidth, scrollWidth: node.scrollWidth,
             clientHeight: node.clientHeight, scrollHeight: node.scrollHeight,
             whiteSpace: style.whiteSpace, lines: lines.length,
             overflow: [style.overflowX, style.overflowY],
             fontFamily: style.fontFamily, letterSpacing: style.letterSpacing,
             textBoxTrim: style.textBoxTrim, box: { left: box.left, right: box.right, top: box.top, bottom: box.bottom },
             outside: lines.flatMap((line, index) => {
               const delta = [box.left - line.left, line.right - box.right,
                 box.top - line.top, line.bottom - box.bottom];
               return delta.some(value => value > 1) ? [{ index, delta,
                 rect: { left: line.left, right: line.right, top: line.top, bottom: line.bottom } }] : [];
             }),
             fontMetricAllowance: lines.map(verticalAllowance),
             scrollHeightAllowance: Math.max(1, Math.ceil(Math.max(0, ...lines.map(line =>
               Math.min(verticalAllowance(line), Math.max(0, line.bottom - box.bottom))
             )))),
             fits: lines.every(line => line.left >= box.left - 1 &&
               line.right <= box.right + 1 &&
               line.top >= box.top - verticalAllowance(line) - 1 &&
               line.bottom <= box.bottom + verticalAllowance(line) + 1)
           };
         });
         return { width, rows, rootFont: parseFloat(getComputedStyle(document.documentElement).fontSize),
           desktop: matchMedia('(min-width: 48rem)').matches };
       });
       // Retain every resize case even when a measurement fails.
       if (measured.rows.some(row => !row.fits || row.scrollWidth > row.clientWidth + 1 ||
           row.scrollHeight > row.clientHeight + row.scrollHeightAllowance)) {
         console.error(JSON.stringify({ partsTextResizeFailure: true, engine: name, width, scale, measured }));
         for (const [index, row] of measured.rows.entries()) {
           if (!row.fits || row.scrollWidth > row.clientWidth + 1 || row.scrollHeight > row.clientHeight + row.scrollHeightAllowance) {
             await fixture.locator('h2,h3,h4,p').nth(index).screenshot({
               path: out + '/parts-text-resize-failure-' + name + '-' + width + '-' + scale + '-' + index + '.png'
             });
           }
         }
       }
       assert.equal(measured.rootFont, 16 * scale);
       const sizes = measured.desktop ? [30, 16, 24, 16, 18, 16] : [24, 16, 22, 16, 18, 16];
       assert.deepEqual(measured.rows.map(row => row.font), sizes.map(size => size * scale));
       for (const row of measured.rows) {
         assert.ok(row.whiteSpace !== 'nowrap' && row.fits && row.width <= measured.width + 1, JSON.stringify(measured));
         assert.ok(row.scrollWidth <= row.clientWidth + 1 && row.scrollHeight <= row.clientHeight + row.scrollHeightAllowance, JSON.stringify(measured));
         assert.ok(row.height >= row.lineHeight - 1, JSON.stringify(row));
       }
       if (width === 375) assert.ok(measured.rows.every(row => row.lines >= 2));
       const link = fixture.locator('a').first();
       await link.focus();
       assert.ok(await link.evaluate(el => el === document.activeElement && getComputedStyle(el).outlineStyle !== 'none'));
       if (scale === 2 && (width === 375 || width === 1380)) {
         await fixture.screenshot({ path: out + '/parts-text-resize-' + name + '-' + width + '.png' });
       }
       console.log(JSON.stringify({ partsTextResize: 'PASS', engine: name, width, scale, measured }));
       report.push({ name, width, scale, partsTextResize: measured });
     } catch (error) {
       const failure = { engine: name, width, scale, error: String(error) };
       resizeFailures.push(failure);
       report.push({ name, width, scale, partsTextResizeFailure: failure });
       console.error(JSON.stringify(failure));
     } finally {
       await fixture.evaluate(el => el.remove());
       await page.evaluate(previous => { document.documentElement.style.fontSize = previous; }, oldRoot);
     }
   }
 }
 // Legacy file presentation must not leak to a generic .file component.
 for (const width of [375, 768, 1380]) {
   await page.setViewportSize({width, height: 900});
   const fileStyles = await page.evaluate(() => {
     const fixture = document.createElement('div');
     fixture.innerHTML = '<div class="file"><label>ordinary</label><input type="file"></div><div class="wpcf7"><div class="file"><label>legacy</label><input type="file"></div></div>';
     document.body.append(fixture);
     const data = [...fixture.querySelectorAll('.file')].map(el => ({
       display: getComputedStyle(el).display,
       labelBefore: getComputedStyle(el.querySelector('label'), '::before').content,
       fileDisplay: getComputedStyle(el.querySelector('input')).display
     }));
     fixture.remove();
     return data;
   });
   assert.notEqual(fileStyles[0].display, 'flex', name + ' ordinary wrapper');
   assert.ok(['none', 'normal'].includes(fileStyles[0].labelBefore), name + ' ordinary label pseudo');
   assert.notEqual(fileStyles[0].fileDisplay, 'none', name + ' ordinary file');
   assert.equal(fileStyles[1].display, 'flex', name + ' legacy wrapper');
   assert.equal(fileStyles[1].labelBefore, '"選択されていません"', name + ' legacy label');
   report.push({name, width, fileStyles});
 }
 // Footer owner locality: actual CSS, preserve the artwork switch and details geometry.
 for (const width of [375, 768, 1079, 1080, 1380]) {
   await page.setViewportSize({width, height: 900});
   const footer = await page.evaluate(() => {
     const fixture = document.createElement('footer');
     fixture.className = 'global_footer';
     fixture.innerHTML = '<div class="gf_brandStatement"><div class="gf_brandStatement-copy">copy</div><div class="gf_brandStatement-left is-sp"></div><div class="gf_brandStatement-right is-sp"><img class="gf_brandStatement-line" alt=""></div><div class="gf_brandStatement-left is-pc"></div><div class="gf_brandStatement-right is-pc"><img class="gf_brandStatement-line" alt=""></div></div><div class="gf_details"><div class="gf_information">identity</div><div class="gf_links-wrap">links</div></div>';
     document.body.append(fixture);
     const style = selector => getComputedStyle(fixture.querySelector(selector));
     const variants = ['.gf_brandStatement-left.is-sp', '.gf_brandStatement-right.is-sp', '.gf_brandStatement-left.is-pc', '.gf_brandStatement-right.is-pc'].map(selector => {
       const s = style(selector);
       return {display: s.display, row: s.gridRowStart, column: s.gridColumnStart, ratio: s.aspectRatio};
     });
     const data = {variants, details: style('.gf_details').display, identity: style('.gf_information').flexBasis, identityJustify: style('.gf_information').justifyContent, links: style('.gf_links-wrap').flexBasis, linksDisplay: style('.gf_links-wrap').display};
     fixture.remove();
     return data;
   });
   const desktop = width >= 1080;
   assert.deepEqual(footer.variants.map(v => v.display), desktop ? ['none', 'none', 'block', 'block'] : ['block', 'block', 'none', 'none'], name + ' footer variants ' + width);
   const shown = desktop ? footer.variants.slice(2) : footer.variants.slice(0, 2);
   assert.deepEqual(shown.map(v => v.row), desktop ? ['1', '1'] : ['2', '2']);
   assert.deepEqual(shown.map(v => v.column), desktop ? ['1', '3'] : ['1', '2']);
   assert.equal(footer.details, desktop ? 'flex' : 'grid');
   assert.equal(footer.identity, 'auto');
   assert.ok(desktop ? ['flex-start', 'flow-start'].includes(footer.identityJustify) : footer.identityJustify === 'center', name + ' footer identity ' + width + ' ' + footer.identityJustify);
   assert.equal(footer.links, desktop ? '541px' : 'auto');
   assert.equal(footer.linksDisplay, desktop ? 'block' : 'none');
   report.push({name, width, footer});
 }
  // Footer identity Figma 114:487 / 279:2769; existing site-name owner, exact saved mark.
  // The markup is rendered by the actual template with explicit isolated WP stubs.
  const footerTemplate = resolve(root, 'template-parts/_footer.php');
  const footerStub = 'function get_template_directory_uri(){return "";} function home_url($p){return $p;} function esc_url($v){return htmlspecialchars($v,ENT_QUOTES);} function esc_html($v){return htmlspecialchars($v,ENT_QUOTES);} function get_bloginfo($k){return $GLOBALS["argv"][2];} function get_privacy_policy_url(){return $GLOBALS["argv"][3] ?? "";} function esc_attr($v){return htmlspecialchars($v,ENT_QUOTES);} function get_template_part($name,$variant=null,$args=[]){if($name!=="template-parts/_sp-fixed-cta" || $args!==["space"=>true]){throw new RuntimeException("unexpected footer template part");} require dirname($GLOBALS["argv"][1])."/_sp-fixed-cta.php";} class Custom_Footer_Walker_Nav_Menu {} function wp_nav_menu($a){return "<ul><li>Menu fixture</li></ul>";} require $argv[1];';
  const footerMarkup = execFileSync('php', ['-r', footerStub, footerTemplate, 'ニュージャージー補習授業校 学校案内'], {encoding:'utf8'});
  const linkedFooterMarkup = execFileSync('php', ['-r', footerStub, footerTemplate, 'ニュージャージー補習授業校', 'https://example.test/qa-privacy'], {encoding:'utf8'});
  for (const width of [320, 375, 768, 1080, 1380]) {
    await page.setViewportSize({width, height: 900});
    const footerLogo = await page.evaluate(async markup => {
      const host = document.createElement('div');
      host.id = 'footer-contact-qa';
      host.innerHTML = markup;
      document.body.append(host);
      const fixture = host.querySelector('.global_footer');
      const img = fixture.querySelector('.gf_logo img');
      // Load every used local face before taking a single geometry snapshot.
      await img.decode();
      const phoneFaces = await document.fonts.load('900 13px "Font Awesome 6 Pro"', String.fromCodePoint(0xf095));
      const brandFaces = await document.fonts.load('400 12px "Font Awesome 6 Brands"', String.fromCodePoint(0xf16d));
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const name = fixture.querySelector('.gf_logo-name');
      const style = getComputedStyle(name);
      const box = name.getBoundingClientRect();
      const logo = fixture.querySelector('.gf_logo').getBoundingClientRect();
      const parent = fixture.querySelector('.gf_information').getBoundingClientRect();
      const mark = img.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(name);
      const rects = [...range.getClientRects()];
      const data = {
        size: style.fontSize, weight: style.fontWeight, lineHeight: style.lineHeight,
        tracking: style.letterSpacing, family: style.fontFamily,
        natural: [img.naturalWidth, img.naturalHeight], displayed: [mark.width, mark.height],
        gap: box.left - mark.right, lines: rects.length,
        fits: logo.left >= parent.left - 1 && logo.right <= parent.right + 1 &&
          rects.every(rect => rect.left >= box.left - 1 && rect.right <= box.right + 1)
      };
      const information = fixture.querySelector('.gf_information');
      const identity = fixture.querySelector('.gf_identity');
      const contact = fixture.querySelector('.gf_contact');
      const english = fixture.querySelector('.gf_logo-en');
      const sns = fixture.querySelector('.gf_sns');
      const snsLink = sns.querySelector('a');
      const phone = fixture.querySelector('.gf_contact-phone');
      const icon = sns.querySelector('.gf_sns-icon');
      const iconStyle = getComputedStyle(icon, '::before');
      const phoneStyle = getComputedStyle(phone, '::before');
      const fits = node => {
        const r = node.getBoundingClientRect();
        const p = information.getBoundingClientRect();
        return r.left >= p.left - 1 && r.right <= p.right + 1 && node.scrollWidth <= node.clientWidth + 1;
      };
      data.contact = {
        englishFont: getComputedStyle(english).fontSize,
        contactFont: getComputedStyle(contact).fontSize,
        phoneGlyph: phoneStyle.content, brandGlyph: iconStyle.content,
        loaded: phoneFaces.length > 0 && brandFaces.length > 0 && [...phoneFaces, ...brandFaces].every(f => f.status === 'loaded'),
        identityGap: contact.getBoundingClientRect().top - logo.bottom,
        geometry: {logoBottom:logo.bottom, contactTop:contact.getBoundingClientRect().top,
          identityGapCSS:getComputedStyle(identity).rowGap, scrollY:window.scrollY,
          fontsStatus:document.fonts.status},
        snsGap: sns.getBoundingClientRect().top - identity.getBoundingClientRect().bottom,
        iconSize: [snsLink.getBoundingClientRect().width, snsLink.getBoundingClientRect().height],
        fits: [identity, contact, sns].every(fits),
        href: snsLink.getAttribute('href'),
        interactive: snsLink.matches('[href],[tabindex],[role]')
      };
      snsLink.focus();
      data.contact.focused = document.activeElement === snsLink;
      return data;
    }, footerMarkup);
    assert.deepEqual([footerLogo.size, footerLogo.weight, footerLogo.lineHeight], ['18px', '500', '27px']);
    assert.match(footerLogo.family, /Zen Kaku Gothic New/);
    assert.deepEqual(footerLogo.natural, [51, 48]);
    assert.ok(Math.abs(footerLogo.displayed[0] - 51) <= 0.1 && Math.abs(footerLogo.displayed[1] - 48) <= 0.1);
    assert.ok(Math.abs(footerLogo.gap - 12) <= 0.1 && footerLogo.fits, JSON.stringify(footerLogo));
    if (width === 320) assert.ok(footerLogo.lines >= 2);
    const contact = footerLogo.contact;
    assert.deepEqual([contact.englishFont, contact.contactFont], ['12px', '13px']);
    assert.ok(contact.loaded && contact.phoneGlyph.includes(String.fromCodePoint(0xf095)) &&
      contact.brandGlyph.includes(String.fromCodePoint(0xf16d)), JSON.stringify(contact));
    if (!contact.fits || Math.abs(contact.identityGap - 20) > 1 || Math.abs(contact.snsGap - 24) > 1) {
      await page.locator('#footer-contact-qa .gf_information').screenshot({path:out+'/footer-contact-'+name+'-'+width+'-failure.png'});
    }
    assert.ok(contact.fits && Math.abs(contact.identityGap - 20) <= 1 && Math.abs(contact.snsGap - 24) <= 1, JSON.stringify({name,width,contact}));
    assert.ok(contact.iconSize.every(n => Math.abs(n - 32) <= 1), JSON.stringify(contact));
    assert.equal(contact.href, null);
    assert.equal(contact.interactive, false);
    assert.equal(contact.focused, false);
    if (width === 375 || width === 1380) await page.locator('#footer-contact-qa .gf_information').screenshot({path:out+'/footer-contact-'+name+'-'+width+'.png'});
    const bottom = await page.locator('#footer-contact-qa .gf_bottom').evaluate(el => {
      const rect = n => { const r = n.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom }; };
      const copy = el.querySelector('.gf_copyright');
      const privacy = el.querySelector('.gf_privacy');
      const link = privacy.querySelector('a');
      const top = el.querySelector('.gf_pageTop a');
      const row = rect(el);
      const c = rect(copy);
      const p = rect(privacy);
      const t = rect(top);
      const range = document.createRange();
      range.selectNodeContents(copy);
      const lines = [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0);
      link.focus();
      const desktop = matchMedia('(min-width:67.5rem)').matches;
      return {
        copy: copy.textContent, copySize: getComputedStyle(copy).fontSize,
        padding: [getComputedStyle(copy).paddingLeft, getComputedStyle(privacy).paddingRight],
        copyEndPadding: getComputedStyle(copy).paddingRight,
        copyLines: lines.length,
        textFits: lines.every(r => r.left >= c.x - 1 && r.right <= c.right + 1 && r.top >= c.y - 1 && r.bottom <= c.bottom + 1),
        privacy: { text: link.textContent, size: getComputedStyle(privacy).fontSize, display: getComputedStyle(privacy).display,
          href: link.getAttribute('href'), focused: document.activeElement === link },
        top: { width:t.width, height:t.height, right:t.right, glyph:getComputedStyle(top,'::before').content },
        row, fits: copy.scrollWidth <= copy.clientWidth + 1 && c.right <= t.x + 1 &&
          (!desktop || (privacy.scrollWidth <= privacy.clientWidth + 1 && c.right <= p.x + 1 && p.right <= t.x + 1)),
      };
    });
    assert.equal(bottom.copy, 'Copyright © Japanese Weekend School of NJ');
    assert.equal(bottom.copySize, '12px');
    assert.equal(bottom.privacy.text, 'プライバシーポリシー');
    assert.equal(bottom.privacy.href, null);
    assert.equal(bottom.privacy.focused, false);
    assert.equal(bottom.privacy.display, width >= 1080 ? 'flex' : 'none');
    assert.equal(bottom.padding[0], width >= 1080 ? '80px' : '20px');
    assert.equal(bottom.copyEndPadding, width >= 1080 ? '20px' : '0px');
    assert.ok(bottom.textFits, JSON.stringify(bottom));
    if (width >= 375) assert.equal(bottom.copyLines, 1, JSON.stringify(bottom));
    if (width >= 1080) {
      assert.equal(bottom.padding[1], '40px');
      assert.equal(bottom.privacy.size, '13px');
    }
    assert.ok(bottom.fits && Math.abs(bottom.top.width - 60) <= 1 && bottom.top.height >= 59 &&
      Math.abs(bottom.top.right - (bottom.row.x + bottom.row.width)) <= 1 &&
      bottom.top.glyph.includes(String.fromCodePoint(0xf341)), JSON.stringify(bottom));
    if (width === 375 || width === 1380) await page.locator('#footer-contact-qa .gf_bottom').screenshot({path:out+'/footer-bottom-'+name+'-'+width+'.png'});
    const host = page.locator('#footer-contact-qa');
    const snsLink = host.locator('.gf_sns-link');
    const snsState = () => snsLink.evaluate(el => {
      const s = getComputedStyle(el);
      return {color:s.color, background:s.backgroundColor, transition:s.transitionDuration,
        outline:s.outlineStyle, focusVisible:el.matches(':focus-visible'), focused:document.activeElement===el,
        href:el.getAttribute('href'), size:[el.getBoundingClientRect().width,el.getBoundingClientRect().height]};
    });
    const snsNormal = ['rgb(255, 255, 255)', 'rgb(40, 172, 95)'];
    const snsReverse = [...snsNormal].reverse();
    const colors = state => [state.color,state.background];
    const durations = state => state.transition.split(',').map(v=>parseFloat(v));
    await page.mouse.move(1,1);
    await page.emulateMedia({reducedMotion:'no-preference'});
    assert.ok(durations(await snsState()).every(v=>v===0.3));
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.ok(durations(await snsState()).every(v=>v===0));
    assert.deepEqual(colors(await snsState()),snsNormal);
    await snsLink.evaluate(el=>{
      for(const [id,side] of [['sns-qa-before','before'],['sns-qa-after','after']]){
        const button=document.createElement('button');
        button.id=id; button.textContent=id;
        button.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;padding:0;overflow:hidden';
        el[side](button);
      }
    });
    const beforeSns = host.locator('#sns-qa-before');
    const afterSns = host.locator('#sns-qa-after');
    let snsHover = null;
    try {
      await beforeSns.focus();
      await page.keyboard.press('Tab');
      assert.equal(await afterSns.evaluate(el=>document.activeElement===el),true);
      const hoverCapable = await page.evaluate(()=>matchMedia('(any-hover: hover)').matches);
      if(hoverCapable){
        await snsLink.hover();
        const hovered = await snsState();
        assert.deepEqual(colors(hovered),snsReverse);
        assert.ok(hovered.size.every(n=>Math.abs(n-32)<=1), JSON.stringify(hovered));
        await page.mouse.move(1,1);
        assert.deepEqual(colors(await snsState()),snsNormal);
      }
      await page.mouse.move(1,1);
      // Same-document test target exists only in this isolated fixture.
      await snsLink.evaluate(el=>el.setAttribute('href','#sns-qa-after'));
      if(hoverCapable){
        await snsLink.hover();
        assert.deepEqual(colors(await snsState()),snsReverse);
        await page.mouse.move(1,1);
        assert.deepEqual(colors(await snsState()),snsNormal);
      }
      await beforeSns.focus();
      await page.keyboard.press('Tab');
      const keyboard = await snsState();
      assert.ok(keyboard.focused&&keyboard.focusVisible&&keyboard.outline==='solid',JSON.stringify(keyboard));
      assert.deepEqual(colors(keyboard),snsReverse);
      assert.ok(keyboard.size.every(n=>Math.abs(n-32)<=1));
      if(width===375||width===1380) await host.locator('.gf_sns').screenshot({path:out+'/footer-sns-focus-'+name+'-'+width+'.png'});
      await page.keyboard.press('Shift+Tab');
      assert.equal(await beforeSns.evaluate(el=>document.activeElement===el),true);
      snsHover = {hoverCapable,keyboard};
    } finally {
      await page.mouse.move(1,1);
      await snsLink.evaluate(el=>el.removeAttribute('href'));
      await beforeSns.evaluate(el=>el.remove());
      await afterSns.evaluate(el=>el.remove());
    }
    assert.equal((await snsState()).href,null);
    assert.deepEqual(colors(await snsState()),snsNormal);
    console.log(JSON.stringify({footerSnsInteraction:'PASS',engine:name,width,...snsHover}));
    let privacyStates = null;
    if (width >= 1080) {
      await page.emulateMedia({reducedMotion:'reduce'});
      const placeholder = host.locator('.gf_privacy a');
      const state = link => link.evaluate(el => {
        const s = getComputedStyle(el);
        return { color:s.color, opacity:s.opacity, href:el.getAttribute('href'), focused:el === document.activeElement,
          outline:s.outlineStyle, outlineColor:s.outlineColor, focusVisible:el.matches(':focus-visible'),
          transition:s.transitionDuration };
      });
      await placeholder.hover();
      const emptyHover = await state(placeholder);
      assert.deepEqual([emptyHover.color, emptyHover.opacity, emptyHover.href, emptyHover.focused], ['rgb(255, 255, 255)', '1', null, false]);
      await host.evaluate((el, markup) => { el.innerHTML = markup; }, linkedFooterMarkup);
      const linked = host.locator('.gf_privacy a');
      await page.mouse.move(1, 1);
      const normal = await state(linked);
      assert.deepEqual([normal.color, normal.opacity, normal.href], ['rgb(255, 255, 255)', '1', 'https://example.test/qa-privacy']);
      await linked.hover();
      const hover = await state(linked);
      assert.deepEqual([hover.color, hover.opacity], ['rgb(255, 255, 255)', '0.7']);
      await page.mouse.move(1, 1);
      assert.equal((await state(linked)).opacity, '1');
      await host.locator('.gf_logo a').focus();
      await page.keyboard.press('Tab');
      const keyboard = await state(linked);
      assert.ok(keyboard.focused && keyboard.focusVisible && keyboard.outline === 'solid' && keyboard.outlineColor === 'rgb(255, 255, 255)', JSON.stringify(keyboard));
      await page.emulateMedia({reducedMotion:'no-preference'});
      assert.equal((await state(linked)).transition, '0.3s');
      await page.emulateMedia({reducedMotion:'reduce'});
      assert.equal((await state(linked)).transition, '0s');
      privacyStates = {emptyHover, normal, hover, keyboard};
      if (width === 1380) await host.locator('.gf_bottom').screenshot({path:out+'/footer-privacy-focus-'+name+'.png'});
    }
    await host.evaluate(el => el.remove());
    report.push({name, width, footerLogo, footerBottom: bottom, privacyStates});
  }

  // Figma PC221:335 / SP506:1632: actual PHP artwork and text, not empty boxes.
  for (const width of [320, 375, 768, 1079, 1080, 1380, 1600]) {
    await page.setViewportSize({width, height:900});
    const host = await page.evaluateHandle(markup => {
      const el = document.createElement('div');
      el.id = 'footer-brand-art-qa';
      el.innerHTML = markup;
      document.body.append(el);
      return el;
    }, linkedFooterMarkup);
    try {
      await page.evaluate(() => document.fonts.ready);
      const brand = await host.evaluate(async el => {
        const section = el.querySelector('.gf_brandStatement');
        const copy = section.querySelector('.gf_brandStatement-copy');
        const en = copy.querySelector('.gf_brandStatement-en');
        const ja = copy.querySelector('.gf_brandStatement-ja');
        const desktop = matchMedia('(min-width:67.5rem)').matches;
        const variant = desktop ? '.is-pc' : '.is-sp';
        const left = section.querySelector('.gf_brandStatement-left' + variant);
        const right = section.querySelector('.gf_brandStatement-right' + variant);
        const rect = node => {
          const r = node.getBoundingClientRect();
          return {x:r.x, y:r.y, width:r.width, height:r.height, right:r.right, bottom:r.bottom};
        };
        const inside = (a,b) => a.x >= b.x-1 && a.y >= b.y-1 && a.right <= b.right+1 && a.bottom <= b.bottom+1;
        const images = [];
        for (const img of [left, ...right.querySelectorAll('img')]) {
          await img.decode();
          const box = rect(img);
          images.push({file:img.getAttribute('src').split('/').pop(), natural:[img.naturalWidth,img.naturalHeight], box,
            alt:img.getAttribute('alt'), inside:inside(box, img === left ? rect(section) : rect(right))});
        }
        const text = [en,ja].map(node => {
          const range = document.createRange();
          range.selectNodeContents(node);
          const box = rect(node);
          const lines = [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0);
          return {value:node.textContent, lang:node.getAttribute('lang'), family:getComputedStyle(node).fontFamily, size:parseFloat(getComputedStyle(node).fontSize),
            lines:lines.length, fits:lines.every(r=>inside({x:r.x,y:r.y,right:r.right,bottom:r.bottom},box))};
        });
        const s = rect(section), c = rect(copy), l = rect(left), r = rect(right);
        const extensions = ['::before','::after'].map(pseudo => {
          const style = getComputedStyle(section,pseudo);
          return {content:style.content,width:style.width,top:style.top,height:style.height};
        });
        return {desktop,section:s,copy:c,left:l,right:r,images,text,extensions,
          hidden:[...section.querySelectorAll(desktop?'.is-sp':'.is-pc')].every(n=>n.getClientRects().length===0),
          fits:[c,l,r].every(box=>inside(box,s)),
          ordered:desktop ? l.right <= c.x+1 && c.right <= r.x+1 : c.bottom <= l.y+1 && c.bottom <= r.y+1};
      });
      const desktop = width >= 1080;
      const suffix = desktop ? '' : '-sp';
      assert.equal(brand.desktop,desktop);
      assert.deepEqual(brand.images.map(i=>i.file),['img_footer-left','img_footer-line','img_student-01','img_puzzle-02'].map(n=>n+suffix+'.svg'));
      assert.ok(brand.hidden && brand.fits && brand.ordered && brand.images.every(i=>i.alt==='' && i.inside &&
        i.natural.every(n=>n>0) && i.box.width>0 && i.box.height>0),JSON.stringify(brand));
      assert.equal(brand.text[0].lang,'en');
      assert.match(brand.text[0].family,/Roboto Condensed.*local Roboto/);
      assert.match(brand.text[1].family,/Zen Kaku Gothic New.*local Noto Sans JP/);
      assert.equal(brand.text[1].size,desktop?15:13);
      assert.ok(brand.text.every(t=>t.fits),JSON.stringify(brand));
      assert.ok(brand.text[0].size >= 22 && brand.text[0].size <= (desktop?46:28),JSON.stringify(brand));
      if (desktop) {
        assert.ok(Math.abs(brand.copy.width-500)<=1 && Math.abs(brand.copy.x-brand.left.right-32)<=1 &&
          Math.abs(brand.right.x-brand.copy.right-32)<=1,JSON.stringify(brand));
      }
      if (width === 1600) {
        assert.ok(Math.abs(brand.left.width-408)<=1 && Math.abs(brand.right.width-408)<=1,JSON.stringify(brand));
        assert.ok(brand.extensions.every(e=>e.content!=='none' && parseFloat(e.width)>0 && parseFloat(e.height)===1),JSON.stringify(brand));
      }
      if ([375,1380,1600].includes(width)) {
        await page.locator('#footer-brand-art-qa .gf_brandStatement').screenshot({path:out+'/footer-brand-art-'+name+'-'+width+'.png'});
      }
      report.push({name,width,footerBrandArt:brand});
      console.log(JSON.stringify({name,width,footerBrandArt:'PASS',brand}));
    } finally {
      await host.evaluate(el=>el.remove());
      await host.dispose();
    }
  }

  // Separate connected-font check. Keep the main CSS probe offline and deterministic.
  // The URL is the existing approved WordPress enqueue, not a new font dependency.
  const fontPage = await browser.newPage({viewport:{width:375,height:900},reducedMotion:'reduce'});
  try {
    await fontPage.goto(url);
    const fontSource = readFileSync(resolve(root,'inc/front.php'),'utf8').match(/https:\/\/fonts\.googleapis\.com\/css2\?family=Roboto\+Condensed[^']+/)?.[0];
    assert.ok(fontSource,'approved WordPress font enqueue missing');
    const fontStatus = await fontPage.evaluate(async ({source,markup}) => {
      const host = document.createElement('div');
      host.id = 'footer-font-qa';
      host.innerHTML = markup;
      document.body.append(host);
      const timeout = (promise, ms) => new Promise(resolve => {
        const timer = setTimeout(()=>resolve({status:'DEFERRED_FONT_NETWORK',reason:'deadline'}),ms);
        promise.then(value=>{clearTimeout(timer);resolve(value);},error=>{clearTimeout(timer);resolve({status:'DEFERRED_FONT_NETWORK',reason:String(error)});});
      });
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = source;
      const stylesheet = await timeout(new Promise((resolve,reject)=>{
        link.onload=()=>resolve({status:'loaded'});
        link.onerror=()=>reject(Error('approved stylesheet failed to load'));
        document.head.append(link);
      }),10000);
      if (stylesheet.status !== 'loaded') { link.remove(); return stylesheet; }
      return timeout(Promise.all([
        document.fonts.load('500 46px "Roboto Condensed"','LEARN IN JAPANESE. CONNECT WITH JAPAN.'),
        document.fonts.load('700 15px "Zen Kaku Gothic New"','土曜日、日本とつながる学びの時間')
      ]).then(groups=>{
        const faces=groups.map(group=>group.map(face=>({family:face.family,status:face.status})));
        return {status:groups.every(group=>group.length>0&&group.every(face=>face.status==='loaded'))?'loaded':'DEFERRED_FONT_NETWORK',faces};
      }),10000);
    },{source:fontSource,markup:linkedFooterMarkup});
    console.log(JSON.stringify({name,footerOfficialFont:fontStatus}));
    report.push({name,footerOfficialFont:fontStatus});
    if (fontStatus.status==='loaded') {
      for (const width of [375,1380]) {
        await fontPage.setViewportSize({width,height:900});
        const metric=await fontPage.locator('#footer-font-qa .gf_brandStatement-en').evaluate(el=>{
          const range=document.createRange();
          range.selectNodeContents(el);
          const box=el.getBoundingClientRect();
          const lines=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0);
          const s=getComputedStyle(el);
          const canvas=document.createElement('canvas');
          const ctx=canvas.getContext('2d');
          ctx.font=s.fontWeight+' '+s.fontSize+' '+s.fontFamily;
          const text=[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent.trim());
          const widths=text.map(t=>ctx.measureText(t).width+parseFloat(s.letterSpacing)*t.length);
          return {lines:lines.length, fits:lines.every(r=>r.left>=box.left-1&&r.right<=box.right+1),size:s.fontSize,
            family:s.fontFamily, copyWidth:box.width, intrinsicWidths:widths, tracking:s.letterSpacing};
        });
        await fontPage.locator('#footer-font-qa .gf_brandStatement').screenshot({path:out+'/footer-official-font-'+name+'-'+width+'.png'});
        assert.ok(metric.lines===2&&metric.fits,JSON.stringify({name,width,metric}));
        assert.ok(Math.abs(parseFloat(metric.size)-(width===1380?46:28))<=0.1,JSON.stringify(metric));
        report.push({name,width,footerOfficialFontGeometry:metric});
        console.log(JSON.stringify({name,width,footerOfficialFontGeometry:'PASS',metric}));
      }
    }
  } finally {
    await fontPage.close();
  }

  // Figma PC344:917/SP442:2775 — use actual Theme opt-in Group/Columns rules.
  // The isolated fixture does not load Core Columns CSS; only measure Theme
  // padding, gap, heading, text wrapping and official blossom in both scopes.
  for (const width of [320, 375, 767, 768, 1380]) {
    await page.setViewportSize({ width, height: 900 });
    const fixture = await page.evaluateHandle(() => {
      const fixture = document.createElement('div');
      fixture.id = 'parts-text-boxes';
      fixture.style.cssText = 'width:min(calc(100% - 40px),960px);margin-inline:auto';
      for (const scope of ['block-editor_wrap', 'editor-styles-wrapper']) {
        const host = document.createElement('div');
        host.className = scope;
        host.innerHTML = '<div class="wp-block-columns is-layout-flex is-style-jwsnj-background-boxes"><div class="wp-block-column"><div class="wp-block-group is-style-jwsnj-background-box"><h4 class="wp-block-heading">背景付きテキストボックス</h4><p>宿題というのは、単にその日に学習したことの復習や定着、習熟等だけにねらいがあるわけではありません。</p></div></div><div class="wp-block-column"><div class="wp-block-group is-style-jwsnj-background-box"><div class="wp-block-group__inner-container"><h4 class="wp-block-heading">背景付きテキストボックス 長い見出し LongEditableLabelWithoutSpaces1234567890</h4><p>長い本文 LongEditableTextWithoutSpaces1234567890LongEditableTextWithoutSpaces1234567890</p></div></div></div></div><div class="wp-block-group is-style-jwsnj-bordered-box"><p>通常の枠付きテキスト</p></div>';
        fixture.append(host);
      }
      document.body.append(fixture);
      return fixture;
    });
    try {
      await page.evaluate(() => document.fonts.ready);
      const metrics = await fixture.evaluate(async el => {
        const icon = new Image();
        icon.src = '/images/common/ico_blossom.svg';
        await icon.decode();
        return [...el.children].map(host => {
          const columns = host.querySelector('.wp-block-columns');
          const boxes = [...host.querySelectorAll('.is-style-jwsnj-background-box')].map(box => {
            const h = box.querySelector('h4');
            const p = box.querySelector('p');
            const b = box.getBoundingClientRect();
            const hr = h.getBoundingClientRect();
            const pr = p.getBoundingClientRect();
            const s = getComputedStyle(box);
            const hs = getComputedStyle(h);
            return {
              padding: s.padding, radius: s.borderRadius, background: s.backgroundColor,
              headingFont: hs.fontSize, headingWeight: hs.fontWeight,
              headingInset: hs.paddingLeft, blossom: hs.backgroundImage, blossomSize: hs.backgroundSize,
              gap: pr.top - hr.bottom, height: b.height,
              fits: hr.left >= b.left && hr.right <= b.right + 1 &&
                pr.left >= b.left && pr.right <= b.right + 1 && p.scrollWidth <= p.clientWidth + 1 &&
                h.scrollWidth <= h.clientWidth + 1 && pr.bottom <= b.bottom + 1
            };
          });
          const border = getComputedStyle(host.querySelector('.is-style-jwsnj-bordered-box'));
          return { scope: host.className, gap: getComputedStyle(columns).gap, boxes,
            border: [border.padding, border.borderRadius, border.borderTopWidth],
            icon: [icon.naturalWidth, icon.naturalHeight] };
        });
      });
      for (const metric of metrics) {
        const padding = width >= 768 ? '40px' : '32px';
        assert.equal(metric.gap, width >= 768 ? '40px' : '24px');
        assert.deepEqual(metric.border, [padding, '5px', '1px']);
        assert.ok(metric.icon.every(value => value > 0));
        for (const box of metric.boxes) {
          assert.equal(box.padding, padding);
          assert.equal(box.radius, '5px');
          assert.equal(box.background, 'rgb(245, 253, 235)');
          assert.equal(box.headingFont, '18px');
          assert.equal(box.headingWeight, '500');
          assert.equal(box.headingInset, '26px');
          assert.match(box.blossom, /ico_blossom\.svg/);
          assert.equal(box.blossomSize, 'auto 17px');
          assert.ok(Math.abs(box.gap - 20) <= 1 && box.fits, JSON.stringify({ name, width, metric }));
        }
      }
      if (width === 375 || width === 1380) {
        await page.locator('#parts-text-boxes').screenshot({ path: out + '/text-boxes-' + name + '-' + width + '.png' });
      }
      report.push({ name, width, textBoxes: metrics });
      console.log(JSON.stringify({ textBoxCSS: 'PASS', engine: name, width, metrics }));
    } finally {
      await fixture.evaluate(el => el.remove());
      await fixture.dispose();
    }
  }

  // Native Separator: Figma PC344:1134/SP442:2939.
  // The isolated CSS fixture measures real adjoining blocks, not Core/editor UI.
  for (const width of [320, 375, 767, 768, 1380]) {
    await page.setViewportSize({ width, height: 900 });
    const fixture = await page.evaluateHandle(() => {
      const host = document.createElement('div');
      host.id = 'parts-separator';
      host.style.cssText = 'width:min(calc(100% - 40px),960px);margin-inline:auto';
      for (const scope of ['block-editor_wrap', 'editor-styles-wrapper']) {
        const body = document.createElement('div');
        body.className = scope;
        body.innerHTML = '<h2 class="wp-block-heading">区切り線</h2><hr class="wp-block-separator has-alpha-channel-opacity"><p>次の段落 LongEditableTextWithoutSpaces1234567890LongEditableTextWithoutSpaces1234567890</p>';
        host.append(body);
      }
      document.body.append(host);
      return host;
    });
    try {
      await page.evaluate(() => document.fonts.ready);
      const metrics = await fixture.evaluate(async el => {
        const icon = new Image();
        icon.src = '/images/common/ico_blossom.svg';
        await icon.decode();
        return [...el.children].map(host => {
          const heading = host.querySelector('h2');
          const hr = host.querySelector('hr');
          const p = host.querySelector('p');
          const rect = hr.getBoundingClientRect();
          const s = getComputedStyle(hr);
          return {
            scope: host.className, height: rect.height, width: rect.width,
            hostWidth: host.getBoundingClientRect().width,
            headingGap: rect.top - heading.getBoundingClientRect().bottom,
            nextGap: p.getBoundingClientRect().top - rect.bottom,
            padding: [s.paddingTop, s.paddingBottom],
            border: s.borderTopWidth, margin: [s.marginTop, s.marginBottom],
            origin: s.backgroundOrigin, clip: s.backgroundClip,
            art: s.backgroundImage, size: s.backgroundSize, opacity: s.opacity,
            icon: [icon.naturalWidth, icon.naturalHeight],
            fits: p.scrollWidth <= p.clientWidth + 1
          };
        });
      });
      const pc = width >= 768;
      for (const m of metrics) {
        assert.ok(Math.abs(m.height - (pc ? 65 : 81)) <= 1, JSON.stringify(m));
        assert.ok(Math.abs(m.width - m.hostWidth) <= 1, JSON.stringify(m));
        assert.ok(Math.abs(m.headingGap - (pc ? 40 : 32)) <= 1, JSON.stringify(m));
        assert.ok(m.nextGap >= 0 && m.fits, JSON.stringify(m));
        assert.deepEqual(m.padding, pc ? ['25px', '23px'] : ['32px', '32px']);
        assert.deepEqual(m.margin, ['0px', '0px']);
        assert.equal(m.border, '0px');
        assert.ok(m.origin.split(',').every(v => v.trim() === 'content-box'));
        assert.ok(m.clip.split(',').every(v => v.trim() === 'content-box'));
        assert.match(m.art, /ico_blossom\.svg/);
        assert.match(m.size, /auto 17px, 8px 8px, 100% 1px/);
        assert.equal(m.opacity, '1');
        assert.ok(m.icon.every(n => n > 0));
      }
      if (width === 375 || width === 1380) {
        await page.locator('#parts-separator').screenshot({ path: out + '/separator-' + name + '-' + width + '.png' });
      }
      console.log(JSON.stringify({ separatorCSS: 'PASS', engine: name, width, metrics }));
      report.push({ name, width, separator: metrics });
    } finally {
      await fixture.evaluate(el => el.remove());
      await fixture.dispose();
    }
  }
 await page.emulateMedia({reducedMotion:'reduce'});
 // Feature proof separate from production layout: actual cascade and containment.
 // Approved Applicants link visuals: actual theme CSS, isolated fixture.
 for (const width of [320, 375, 768, 1080, 1380]) {
   await page.setViewportSize({width,height:900});
   await page.evaluate(() => {
     const section = document.createElement('section');
     section.className = 'jwsnj_topApplicants';
     section.innerHTML = '<div class="global_inner jwsnj_topApplicants_inner"><div class="jwsnj_topApplicants_content"><ul class="jwsnj_topApplicants_topics">' +
       ['入学・編入手続きの流れ','学費','学校見学のお問い合わせ LongEditableTitleWithoutSpaces1234567890'].map((title,i) =>
         '<li><a class="jwsnj_topApplicants_link"><img src="/images/top/'+['ico_flow.svg','ico_fee.svg','ico_visit.svg'][i]+'" alt=""><span>'+title+'</span><span class="jwsnj_topApplicants_arrow" aria-hidden="true"></span></a></li>').join('') +
       '</ul></div></div>';
     document.querySelector('main.global_contents').append(section);
   });
   const section = page.locator('.jwsnj_topApplicants');
   const links = section.locator('.jwsnj_topApplicants_link');
   for (const img of await section.locator('img').all()) await img.evaluate(el => el.decode());
   const metrics = await links.evaluateAll(elements => elements.map(el => {
     const r = el.getBoundingClientRect(), icon = el.firstElementChild, label = el.children[1], arrow = el.lastElementChild;
     const a = arrow.getBoundingClientRect(), t = label.getBoundingClientRect(), s = getComputedStyle(el);
     return { height:r.height, icon:icon.getBoundingClientRect().width, arrow:[a.width,a.height],
       right:r.right-a.right, vertical:a.top+a.height/2-r.top-r.height/2,
       glyph:getComputedStyle(arrow,'::before').content, color:getComputedStyle(arrow).backgroundColor,
       gap:s.columnGap, fits:el.scrollWidth<=el.clientWidth+1 && label.scrollWidth<=label.clientWidth+1 && t.right<=a.left+1 };
   }));
   for (const [i,m] of metrics.entries()) {
     assert.ok(m.fits && m.height >= (width>=1080?100:80),JSON.stringify(m));
     assert.ok(Math.abs(m.arrow[0]-24)<1 && Math.abs(m.arrow[1]-24)<1 && Math.abs(m.vertical)<1,JSON.stringify(m));
     assert.ok(Math.abs(m.right-(width>=1080?20:16))<1,JSON.stringify(m));
     assert.ok(Math.abs(m.icon-(width>=1080?56:36))<1,JSON.stringify(m));
     assert.equal(m.color,'rgb(64, 179, 189)');
     assert.ok(m.glyph.includes('\uf061'),JSON.stringify(m));
   }
   await links.first().focus();
   assert.equal(await links.first().evaluate(el=>document.activeElement===el),false);
   await links.first().evaluate(el=>el.setAttribute('href','#end'));
   await page.emulateMedia({reducedMotion:'no-preference'});
   await links.first().hover();
   const arrow = links.first().locator('.jwsnj_topApplicants_arrow');
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.jwsnj_topApplicants_arrow')).backgroundColor==='rgb(255, 255, 255)');
   assert.ok((await arrow.evaluate(el=>getComputedStyle(el).transitionDuration)).split(', ').every(v=>v==='0.3s'));
   await page.emulateMedia({reducedMotion:'reduce'});
   assert.ok((await arrow.evaluate(el=>getComputedStyle(el).transitionDuration)).split(', ').every(v=>v==='0s'));
   await links.first().evaluate(el=>el.removeAttribute('href'));
   await page.mouse.move(0,0);
   if(width===375||width===1380) await section.screenshot({path:out+'/applicants-'+name+'-'+width+'.png'});
   console.log(JSON.stringify({applicantsArrow:'PASS',engine:name,width,metrics}));
   await section.evaluate(el=>el.remove());
   report.push({name,width,applicantsArrow:metrics});
 }
 // Actual TOP About heading markup structure; prevent global image sizing
 // from overriding the 12px official decorative SVG inside the flex subtitle.
 for (const width of [320,375,768,1080,1380]) {
   await page.setViewportSize({width,height:900});
   const fixture = await page.evaluateHandle(() => {
     const section = document.createElement('section');
     section.className = 'jwsnj_topAbout';
     section.innerHTML = '<div class="global_inner jwsnj_topAbout_inner"><div class="jwsnj_topAbout_copy"><h2 class="jwsnj_topAbout_title"><span class="jwsnj_topAbout_en" lang="en">About us</span><span class="jwsnj_topAbout_ja"><img src="/images/common/ico_blossom.svg" width="12" height="12" alt="">ニュージャージー補習授業校とは</span></h2></div></div>';
     document.querySelector('main.global_contents').append(section);
     return section;
   });
   try {
     const subtitle = page.locator('.jwsnj_topAbout_ja');
     await subtitle.locator('img').evaluate(img=>img.decode());
     for (const long of [false,true]) {
       if (long) await subtitle.evaluate(el=>el.append(' 長い日本語とLongEditableHeadingWithoutSpaces1234567890'));
       const metrics = await subtitle.evaluate(el=>{
         const image=el.querySelector('img'), r=image.getBoundingClientRect(), style=getComputedStyle(el);
         return {size:[r.width,r.height],natural:[image.naturalWidth,image.naturalHeight],gap:style.columnGap,
           fits:el.scrollWidth<=el.clientWidth+1, documentFits:document.documentElement.scrollWidth<=innerWidth+1};
       });
       assert.ok(metrics.natural.every(n=>n>0),JSON.stringify(metrics));
       assert.ok(metrics.size.every(n=>Math.abs(n-12)<0.5),JSON.stringify(metrics));
       assert.equal(metrics.gap,'8px');
       assert.ok(metrics.fits && metrics.documentFits,JSON.stringify(metrics));
       if (!long && (width===375||width===1380)) await page.locator('.jwsnj_topAbout_title').screenshot({path:out+'/about-heading-'+name+'-'+width+'.png'});
       console.log(JSON.stringify({aboutHeadingBlossom:'PASS',engine:name,width,long,metrics}));
       report.push({name,width,long,aboutHeadingBlossom:metrics});
     }
   } finally {
     await fixture.evaluate(el=>el.remove());
     await fixture.dispose();
   }
 }
 // Course heading uses the same official 12px blossom contract as About.
 // The card photograph stays width:100% inside its crop; only the heading icon is fixed.
 for (const width of [320,375,768,1080,1380]) {
   await page.setViewportSize({width,height:900});
   const fixture = await page.evaluateHandle(() => {
     const section = document.createElement('section');
     section.className = 'jwsnj_topCourse';
     section.innerHTML = '<h2 class="jwsnj_topCourse_title"><span class="jwsnj_topCourse_en" lang="en">Course</span><span class="jwsnj_topCourse_ja"><img src="/images/common/ico_blossom.svg" width="12" height="12" alt="">各部紹介</span></h2><div class="jwsnj_topCourse_crop"><img src="/images/top/img_course-preschool.webp" alt=""></div>';
     document.querySelector('main.global_contents').append(section);
     return section;
   });
   try {
     const subtitle = page.locator('.jwsnj_topCourse_ja');
     await subtitle.locator('img').evaluate(img=>img.decode());
     const metrics = await subtitle.evaluate(el=>{
       const image=el.querySelector('img'), photo=el.closest('.jwsnj_topCourse').querySelector('.jwsnj_topCourse_crop img');
       const r=image.getBoundingClientRect(), p=photo.getBoundingClientRect(), style=getComputedStyle(el);
       return {size:[r.width,r.height],natural:[image.naturalWidth,image.naturalHeight],gap:style.columnGap,
         photo:[p.width,p.height], fits:el.scrollWidth<=el.clientWidth+1, documentFits:document.documentElement.scrollWidth<=innerWidth+1};
     });
     assert.ok(metrics.natural.every(n=>n>0),JSON.stringify(metrics));
     assert.ok(metrics.size.every(n=>Math.abs(n-12)<0.5),JSON.stringify(metrics));
     assert.ok(metrics.photo[0]>100&&metrics.photo[1]>60,JSON.stringify(metrics));
     assert.equal(metrics.gap,'8px');
     assert.ok(metrics.fits && metrics.documentFits,JSON.stringify(metrics));
     if (width===375||width===1380) await page.locator('.jwsnj_topCourse_title').screenshot({path:out+'/course-heading-'+name+'-'+width+'.png'});
     console.log(JSON.stringify({courseHeadingBlossom:'PASS',engine:name,width,metrics}));
     report.push({name,width,courseHeadingBlossom:metrics});
   } finally {
     await fixture.evaluate(el=>el.remove());
     await fixture.dispose();
   }
 }
 // Full fixed TOP sections from production PHP: heading, badge, photo/shadow,
 // responsive catch artwork and actual accessible names, not handwritten clones.
 for (const width of [320, 375, 768, 1079, 1080, 1380]) {
   await page.setViewportSize({width,height:900});
   const fixture = await page.evaluateHandle(markup => {
     const range = document.createRange();
     const main = document.querySelector('main.global_contents');
     range.selectNodeContents(main);
     const fragment = range.createContextualFragment(markup);
     const nodes = [...fragment.children];
     main.append(fragment);
     return nodes;
   }, fixedTopMarkup);
   const applicants = page.locator('.jwsnj_topApplicants');
   const catchphrase = page.locator('.jwsnj_topCatchphrase');
   try {
     await page.locator('.jwsnj_topApplicants img, .jwsnj_topCatchphrase img:visible').evaluateAll(images =>
       Promise.all(images.map(img => { img.loading = 'eager'; return img.decode(); })));
     await page.evaluate(() => document.fonts.ready);
     const measure = () => page.evaluate(() => {
       const rect = node => {
         const r = node.getBoundingClientRect();
         return { x:r.left, y:r.top, width:r.width, height:r.height, right:r.right, bottom:r.bottom };
       };
       const fits = node => node.scrollWidth <= node.clientWidth + 1;
       const app = document.querySelector('.jwsnj_topApplicants');
       const inner = app.querySelector('.jwsnj_topApplicants_inner');
       const content = app.querySelector('.jwsnj_topApplicants_content');
       const intro = app.querySelector('.jwsnj_topApplicants_intro');
       const topics = app.querySelector('.jwsnj_topApplicants_topics');
       const photo = app.querySelector('.jwsnj_topApplicants_photo');
       const image = photo.querySelector('img');
       const badge = app.querySelector('.jwsnj_topApplicants_badge');
       const flower = app.querySelector('.jwsnj_topApplicants_blossom');
       const shadow = getComputedStyle(photo, '::before');
       const c = document.querySelector('.jwsnj_topCatchphrase');
       const pcArt = c.querySelector('.jwsnj_topCatchphrase_artPc');
       const spArt = c.querySelector('.jwsnj_topCatchphrase_artSp');
       const visible = el => el.getClientRects().length > 0;
       return {
         viewport: {inner:innerWidth,client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,body:rect(document.body).width,main:rect(app.parentElement).width},
         docFits: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
         applicants: { section:rect(app),inner:rect(inner),content:rect(content),intro:rect(intro),topics:rect(topics),photo:rect(photo),
           image:rect(image),badge:rect(badge),flower:rect(flower),mask:getComputedStyle(flower).maskImage,
           shadow:[parseFloat(shadow.width),parseFloat(shadow.height),shadow.backgroundColor],
           padding:parseFloat(getComputedStyle(app).paddingTop),gap:parseFloat(getComputedStyle(inner).columnGap),
           loaded:[...app.querySelectorAll('img')].every(img=>img.complete&&img.naturalWidth>0),
           fits:[app,inner,content,topics,badge,photo].every(fits),
           rows:[...topics.querySelectorAll('a')].map(a=>({href:a.hasAttribute('href'),fits:fits(a),
             arrow:rect(a.lastElementChild), label:rect(a.children[1])})),
           badgeText:badge.textContent.trim(),imageSrc:image.getAttribute('src'),
           badgeGap:parseFloat(getComputedStyle(badge.parentElement).rowGap) },
         catchphrase: { box:rect(c),pc:visible(pcArt),sp:visible(spArt),pcArt:rect(pcArt),spArt:rect(spArt),
           font:parseFloat(getComputedStyle(c.querySelector('p')).fontSize),
           loaded:[...c.querySelectorAll('img')].filter(visible).every(img=>img.complete&&img.naturalWidth>0),
           fits:[c,c.querySelector('p'),c.querySelector('.jwsnj_topCatchphrase_first')].every(fits) }
       };
     });
     const result = await measure();
     console.log(JSON.stringify({topFixedSections:'MEASURED',engine:name,width,result}));
     const near = (a,b,tolerance=1.5)=>Math.abs(a-b)<=tolerance;
     const pc = width >= 1080;
     const a = result.applicants, c = result.catchphrase;
     if(width===375||width===1380) {
       await applicants.screenshot({path:out+'/applicants-full-'+name+'-'+width+'.png'});
       await catchphrase.screenshot({path:out+'/catchphrase-full-'+name+'-'+width+'.png'});
     }
     assert.ok(result.docFits && a.fits && c.fits && a.loaded && c.loaded,JSON.stringify(result));
     assert.equal(a.imageSrc,'/images/top/img_applicants.webp');
     assert.ok(near(a.image.width/a.image.height,0.8,0.02),JSON.stringify(a));
     assert.ok(near(a.shadow[0],a.image.width) && near(a.shadow[1],a.image.height),JSON.stringify(a));
     const expectedOffset = a.photo.width * 0.0698;
     assert.ok(near(a.photo.right-a.image.right,expectedOffset)&&near(a.photo.bottom-a.image.bottom,expectedOffset),JSON.stringify(a));
     assert.ok(near(a.image.x,a.photo.x)&&near(a.image.y,a.photo.y)&&near(a.image.width,a.photo.width*0.9302),JSON.stringify(a));
     assert.ok(near(a.flower.width,12)&&near(a.flower.height,12)&&a.mask.includes('ico_blossom.svg'),JSON.stringify(a));
     assert.equal(a.padding,pc?100:64);
     assert.equal(a.gap,pc?90:40);
     assert.equal(a.badgeGap,pc?10:4);
     assert.equal(a.badgeText,'お気軽にお問い合わせください');
     assert.equal(a.rows.length,3);
     for(const row of a.rows) assert.ok(!row.href&&row.fits&&near(row.arrow.width,24)&&near(row.arrow.height,24)&&row.label.right<=row.arrow.x+1,JSON.stringify(row));
     assert.ok(pc?near(a.photo.x-a.content.right,90)&&near(a.photo.y,a.content.y):near(a.photo.y-a.content.bottom,40),JSON.stringify(a));
     if(width===1380) {
       assert.ok(near(a.content.width,440)&&near(a.photo.width,430)&&near(a.image.width,400)&&near(a.image.height,500),JSON.stringify(a));
     } else if(width===375) {
       // A reserved scrollbar gutter can narrow the layout even when the root
       // clientWidth reports the full viewport. Check the actual main owner.
       const available = result.viewport.main - 60;
       assert.ok(near(a.section.width,result.viewport.main)&&near(a.inner.width,result.viewport.main)&&near(a.content.x-a.inner.x,30)&&
         near(a.inner.right-a.content.right,30)&&near(a.content.width,available)&&
         near(a.photo.width,available)&&near(a.image.width,available*0.9302)&&
         near(a.image.height,available*0.9302/0.8),JSON.stringify(result));
     }
     assert.equal(c.pc,pc);assert.equal(c.sp,!pc);
     assert.equal(c.font,pc?48:28);
     assert.ok(pc?near(c.pcArt.width,291)&&near(c.pcArt.height,105):near(c.spArt.width,192)&&near(c.spArt.height,64),JSON.stringify(c));
     if(width===375||width===1380) {
       // Root text enlargement stress without forcing one-line copy or fixed row height.
       for(const scale of [1.5,2]) {
         await page.evaluate(scale=>{document.documentElement.style.fontSize=(16*scale)+'px';},scale);
         const stress=await measure();
         console.log(JSON.stringify({topFixedSectionsStress:'MEASURED',engine:name,width,scale,stress}));
         assert.ok(stress.docFits&&stress.applicants.fits&&stress.catchphrase.fits,JSON.stringify(stress));
         assert.ok(stress.applicants.rows.every(row=>row.fits&&row.label.right<=row.arrow.x+1),JSON.stringify(stress));
         const photo=stress.applicants.photo, image=stress.applicants.image;
         assert.ok(near(photo.right-image.right,photo.width*0.0698)&&near(photo.bottom-image.bottom,photo.width*0.0698),JSON.stringify(stress));
       }
     }
     console.log(JSON.stringify({topFixedSections:'PASS',engine:name,width}));
     report.push({name,width,topFixedSections:result});
   } catch(error) {
     fixedTopFailures.push({engine:name,width,message:String(error)});
     console.error(JSON.stringify({topFixedSections:'FAIL',engine:name,width,message:String(error)}));
     await applicants.screenshot({path:out+'/applicants-failure-'+name+'-'+width+'.png'}).catch(()=>{});
     await catchphrase.screenshot({path:out+'/catchphrase-failure-'+name+'-'+width+'.png'}).catch(()=>{});
   } finally {
     await page.evaluate(()=>document.documentElement.style.removeProperty('font-size'));
     await fixture.evaluate(nodes=>nodes.forEach(node=>node.remove()));
     await fixture.dispose();
   }
 }
 // About cards are presentation-only until CMS and destinations are accepted.
 const homeSource = readFileSync(resolve(root,'js/home.js'),'utf8');
 const aboutInit = homeSource.match(/  const initAboutCards = function \(root\) \{[\s\S]*?\n  \};/)?.[0];
 assert.ok(aboutInit, 'production About initializer must be found');
 for (const width of [320,375,768,1079,1080,1280,1380]) {
   await page.setViewportSize({width,height:900});
   for (const withCards of [false,true]) {
     const fixture = await page.evaluateHandle(markup => {
       const main = document.querySelector('main.global_contents');
       const range = document.createRange();
       range.selectNodeContents(main);
       const fragment = range.createContextualFragment(markup);
       const section = fragment.firstElementChild;
       main.append(fragment);
       return section;
     },aboutMarkup[Number(withCards)]);
     const section = page.locator('.jwsnj_topAbout');
     const buttons = section.locator('[data-about-select]');
     const near = (a,b,tolerance=1.5)=>Math.abs(a-b)<=tolerance;
     try {
       await section.locator('img').evaluateAll(images=>Promise.all(images.map(img=>{img.loading='eager';return img.decode();})));
       const measure = () => section.evaluate(el=>{
         const rect = node=>{const r=node.getBoundingClientRect();return {x:r.left,y:r.top,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
         const fits = node=>node.scrollWidth<=node.clientWidth+1;
         const map=el.querySelector('.jwsnj_topAbout_map'), shape=map.querySelector('.jwsnj_topAbout_shape');
         const list=el.querySelector('[data-about-cards]'), copy=el.querySelector('.jwsnj_topAbout_copy');
         return {
           viewport:rect(el.parentElement),section:rect(el),copy:rect(copy),map:rect(map),
           mapPosition:getComputedStyle(map).position,shape:rect(shape),
           pins:[...map.querySelectorAll('img:not(.jwsnj_topAbout_shape)')].map(rect),
           icon:rect(copy.querySelector('.jwsnj_topAbout_ja img')),
           gap:parseFloat(getComputedStyle(copy).rowGap),
           leadFont:parseFloat(getComputedStyle(copy.querySelector('.jwsnj_topAbout_lead')).fontSize),
           docFits:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,
           copyFits:fits(copy),loaded:[...el.querySelectorAll('img')].every(img=>img.complete&&img.naturalWidth>0),
           cards:list?[...list.children].map(li=>{
             const b=li.querySelector('button'),photo=b.querySelector('.jwsnj_topAbout_cardPhoto'),label=b.querySelector('.jwsnj_topAbout_cardLabel');
             const img=photo.querySelector('img'), imageStyle=getComputedStyle(img), photoStyle=getComputedStyle(photo);
             return {box:rect(li),width:li.offsetWidth,photoRatio:photo.clientWidth/photo.clientHeight,
               crop:{width:parseFloat(imageStyle.width),height:parseFloat(imageStyle.height),x:parseFloat(imageStyle.left),y:parseFloat(imageStyle.top),
                 boxWidth:parseFloat(photoStyle.width),boxHeight:parseFloat(photoStyle.height),fit:imageStyle.objectFit,overflow:photoStyle.overflow},
               image:photo.querySelector('img').getAttribute('src'),
               natural:[photo.querySelector('img').naturalWidth,photo.querySelector('img').naturalHeight],
               title:label.firstElementChild.textContent,
               arrowWidth:label.lastElementChild.offsetWidth,transform:getComputedStyle(li).transform,
               z:getComputedStyle(li).zIndex,disabled:b.disabled,pressed:b.getAttribute('aria-pressed'),
               fits:[b,label].every(fits)};
           }):[]
         };
       });
       const initial=await measure();
       console.log(JSON.stringify({topAbout:'MEASURED',engine:name,width,withCards,initial}));
       assert.ok(initial.docFits&&initial.copyFits&&initial.loaded,JSON.stringify(initial));
       assert.ok(near(initial.icon.width,12)&&near(initial.icon.height,12));
       const pc=width>=1080;
       assert.equal(initial.gap,pc?24:20);
       assert.equal(initial.leadFont,pc?32:28);
       assert.equal(initial.mapPosition,pc&&!withCards?'relative':'absolute');
       assert.ok(near(initial.shape.width/initial.shape.height,280/534,0.015));
       assert.equal(initial.cards.length,withCards?4:0);
       if (withCards) {
         assert.deepEqual(initial.cards.map(c=>c.title),['学校概要','教育環境','教育内容','交通アクセス']);
         assert.deepEqual(initial.cards.map(c=>c.image),['img_about-overview.webp','img_mv-05.webp','img_about-education.webp','img_mv-06.webp'].map(n=>'/images/top/'+n));
         // Independent Figma source rectangles (normalized image coordinates).
         const expectedCrops = [{"file":"img_about-overview.webp","sp":[0.341071874,0.356105953,0.205410421,0.213987723],"pc":[0.341071874,0.624965966,0.205630675,0.213899478],"natural":[1080,720]},{"file":"img_mv-05.webp","sp":[0.401275873,0.418963701,0.208340928,0.331894428],"pc":[0.401275873,0.735281289,0.208340928,0.132034898],"natural":[2149,1399]},{"file":"img_about-education.webp","sp":[0.426490813,0.445290148,0.173350468,0.435207635],"pc":[0.3,0.549707592,0.256000042,0.252384633],"natural":[1080,810]},{"file":"img_mv-06.webp","sp":[0.505867004,0.528165102,0.121582814,0.161367178],"pc":[0.401275873,0.735281289,0.056264307,0],"natural":[1280,960]}];
         for(const [i,card] of initial.cards.entries()) {
           const expected=expectedCrops[i], [w,h,x,y]=pc?expected.pc:expected.sp;
           assert.deepEqual(card.natural,expected.natural);
           const crop=card.crop;
           assert.equal(crop.fit,'fill');
           assert.equal(crop.overflow,'hidden');
           assert.ok(near(crop.width,crop.boxWidth/w,2)&&near(crop.height,crop.boxHeight/h,2)&&
             near(crop.x,-crop.boxWidth*x/w,2)&&near(crop.y,-crop.boxHeight*y/h,2),JSON.stringify({i,crop,expected}));
           assert.ok(card.disabled&&card.pressed==='false'&&card.fits,JSON.stringify(card));
           assert.ok(near(card.arrowWidth,24)&&near(card.photoRatio,pc?280/351:260/186,0.02),JSON.stringify(card));
           assert.ok(card.box.x>=initial.viewport.x-1.5&&card.box.right<=initial.viewport.right+1.5,JSON.stringify(card));
         }
         if (!pc) {
           for(let i=1;i<4;i++) assert.ok(near(initial.cards[i].box.y-initial.cards[i-1].box.bottom,20));
         } else {
           assert.ok(initial.cards[0].transform!=='none'&&initial.cards[2].transform!=='none');
           assert.ok(initial.cards[0].box.right>initial.cards[1].box.x&&initial.cards[2].box.right>initial.cards[3].box.x);
         }
         if(width===375||width===1380) {
           await section.screenshot({path:out+'/about-full-'+name+'-'+width+'.png'});
           // A different supplied photo is not assigned a design crop by card order.
           const image=buttons.first().locator('.jwsnj_topAbout_cardPhoto img');
           const original=await image.getAttribute('src');
           try {
             await image.evaluate(async img=>{img.src='/images/top/img_applicants.webp';await img.decode();});
             const generic=(await measure()).cards[0].crop;
             assert.equal(generic.fit,'cover');
             assert.ok(near(generic.width,generic.boxWidth)&&near(generic.height,generic.boxHeight)&&near(generic.x,0)&&near(generic.y,0),JSON.stringify(generic));
           } finally {
             await image.evaluate(async (img,src)=>{img.src=src;await img.decode();},original);
           }
         }
         await section.locator('[data-about-cards]').evaluate((root,source)=>new Function('root',source+'\ninitAboutCards(root);')(root),aboutInit);
         assert.equal(await buttons.evaluateAll(bs=>bs.filter(b=>b.disabled).length),0);
         // Actual mouse hit testing: never use force or programmatic clicks.
         const wasReduced = await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
         try {
           await page.emulateMedia({reducedMotion:'no-preference'});
           const first = buttons.first();
           const neutral = await first.evaluate(b=>getComputedStyle(b).color);
           assert.equal(await first.evaluate(b=>getComputedStyle(b).transitionDuration),'0.3s');
           const hitPoint = async button => {
             await button.scrollIntoViewIfNeeded();
             return button.evaluate(b=>{
               const r=b.getBoundingClientRect();
               for(const fy of [0.5,0.3,0.7,0.15,0.85]) {
                 for(const fx of [0.5,0.3,0.7,0.15,0.85]) {
                   const x=r.left+r.width*fx,y=r.top+r.height*fy;
                   if(document.elementFromPoint(x,y)?.closest('button')===b) return {x,y};
                 }
               }
               return null;
             });
           };
           const point = await hitPoint(first);
           assert.ok(point,'first card has no visible mouse target');
           await page.mouse.move(point.x,point.y);
           await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-about-select]')).color==='rgb(40, 172, 95)');
           await page.mouse.move(0,0);
           await page.waitForFunction(color=>getComputedStyle(document.querySelector('[data-about-select]')).color===color,neutral);
           await page.emulateMedia({reducedMotion:'reduce'});
           assert.equal(await first.evaluate(b=>getComputedStyle(b).transitionDuration),'0s');
           await page.emulateMedia({reducedMotion:'no-preference'});
           for(let i=0;i<4;i++) {
             const button=buttons.nth(i);
             const target=await hitPoint(button);
             assert.ok(target,'card '+i+' has no exposed mouse target');
             await page.mouse.click(target.x,target.y);
             assert.deepEqual(await buttons.evaluateAll(bs=>bs.map(b=>b.getAttribute('aria-pressed'))),[0,1,2,3].map(n=>String(n===i)));
             // #869 keeps hover in front until the pointer actually leaves the card.
             assert.equal(await button.evaluate(b=>b.closest('li').matches(':hover')),true);
             assert.equal(await button.evaluate(b=>getComputedStyle(b.closest('li')).zIndex),pc?'7':'6');
             await button.evaluate(b=>b.blur());
             const outside=await page.evaluate(()=>{
               for(const y of [1,innerHeight-2,Math.floor(innerHeight/2)]) {
                 for(const x of [1,innerWidth-2,Math.floor(innerWidth/2)]) {
                   const hit=document.elementFromPoint(x,y);
                   if(hit&&!hit.closest('.jwsnj_topAbout_card'))return {x,y};
                 }
               }
               return null;
             });
             assert.ok(outside,'no point outside the cards');
             await page.mouse.move(outside.x,outside.y);
             assert.equal(await button.evaluate(b=>b.closest('li').matches(':hover')),false);
             assert.equal(await button.evaluate(b=>getComputedStyle(b.closest('li')).zIndex),'5');
           }
           console.log(JSON.stringify({topAboutMouse:'PASS',engine:name,width}));
         } finally {
           await page.mouse.move(0,0);
           await page.emulateMedia({reducedMotion:wasReduced?'reduce':'no-preference'});
         }
         for(let i=0;i<4;i++) {
           const button=buttons.nth(i);
           await button.focus();
           assert.equal(await button.evaluate(b=>document.activeElement===b),true);
           if(pc) assert.equal(await button.evaluate(b=>getComputedStyle(b.closest('li')).zIndex),'6');
           await button.press(i%2===0?'Enter':'Space');
           assert.deepEqual(await buttons.evaluateAll(bs=>bs.map(b=>b.getAttribute('aria-pressed'))),[0,1,2,3].map(n=>String(n===i)));
           assert.equal(await button.evaluate(b=>getComputedStyle(b.closest('li')).zIndex),'6');
         }
         await buttons.nth(0).focus();
         await page.keyboard.press('Tab');
         assert.equal(await buttons.nth(1).evaluate(b=>document.activeElement===b),true);
         await buttons.nth(1).press('Enter');
         if(width===375||width===1380) await section.screenshot({path:out+'/about-selected-'+name+'-'+width+'.png'});
         // Stress the real labels at large text sizes, not the production copy.
         if(width===375||width===1380) {
           await buttons.nth(1).locator('.jwsnj_topAbout_cardLabel > span').first().evaluate(el=>{el.append(' 長い教育環境の説明LongEditableLabel1234567890');});
           for(const scale of [1.5,2]) {
             await page.evaluate(scale=>{document.documentElement.style.fontSize=(16*scale)+'px';},scale);
             const stress=await measure();
             console.log(JSON.stringify({topAboutStress:'MEASURED',engine:name,width,scale,stress}));
             assert.ok(stress.docFits&&stress.copyFits&&stress.cards.every(c=>c.fits),JSON.stringify(stress));
           }
         }
       }
       console.log(JSON.stringify({topAbout:'PASS',engine:name,width,withCards}));
       report.push({name,width,withCards,topAbout:initial});
     } catch(error) {
       aboutFailures.push({engine:name,width,withCards,message:String(error)});
       console.error(JSON.stringify({topAbout:'FAIL',engine:name,width,withCards,message:String(error)}));
       await section.screenshot({path:out+'/about-failure-'+name+'-'+width+'-'+Number(withCards)+'.png'}).catch(()=>{});
     } finally {
       await page.evaluate(()=>document.documentElement.style.removeProperty('font-size'));
       await fixture.evaluate(el=>el.remove());
       await fixture.dispose();
     }
   }
 }
 // Notice single and multiple rows with the real template and stylesheet.
 for(const width of [320,375,768,1079,1080,1380]) {
   await page.setViewportSize({width,height:900});
   for(const multiple of [false,true]) {
     const fixture=await page.evaluateHandle(markup=>{
       const wrapper=document.createElement('div');
       wrapper.className='top_mainVisual';
       wrapper.innerHTML=markup;
       document.querySelector('main.global_contents').before(wrapper);
       return wrapper;
     },noticeMarkup[Number(multiple)]);
     const notice=page.locator('#top_notice-01');
     const link=notice.locator('a');
     try {
       await page.evaluate(()=>document.fonts.ready);
       const measure=()=>notice.evaluate(el=>{
         const rect=node=>{const r=node.getBoundingClientRect();return {x:r.left,y:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
         const fits=node=>node.scrollWidth<=node.clientWidth+1;
         const box=el.querySelector('.jwsnj_topNotice_box'),title=box.querySelector('h2'),bell=title.firstElementChild,list=box.querySelector('ul');
         const bs=getComputedStyle(box),glyph=getComputedStyle(bell,'::before'),label=title.querySelector('.jwsnj_topNotice_label');
         return {box:rect(box),title:rect(title),bell:rect(bell),label:rect(label),labelLineHeight:parseFloat(getComputedStyle(label).lineHeight),labelFits:fits(label),list:rect(list),direction:bs.flexDirection,gap:parseFloat(bs.gap),
           padding:[bs.paddingTop,bs.paddingRight,bs.paddingBottom,bs.paddingLeft].map(parseFloat),
           titleSize:getComputedStyle(title).fontSize,titleGap:parseFloat(getComputedStyle(title).columnGap),
           bellGlyph:glyph.content,bellSize:glyph.fontSize,bellWeight:glyph.fontWeight,bellFamily:glyph.fontFamily,
           margin:parseFloat(getComputedStyle(el).marginTop),
           fits:[el,box,title,list,...list.querySelectorAll('li,.jwsnj_topNotice_text')].every(fits),
           docFits:document.documentElement.scrollWidth<=innerWidth+1,
           rows:[...list.children].map(li=>{const t=li.querySelector('time'),body=li.querySelector('.jwsnj_topNotice_text'),style=getComputedStyle(li);
             return {rect:rect(li),date:t?rect(t):null,datetime:t?.dateTime??null,dateFont:t?getComputedStyle(t).fontSize:null,body:rect(body),font:getComputedStyle(body).fontSize,gap:parseFloat(style.gap),text:body.textContent};})};
       });
       const data=await measure(),wide=width>=768;
       console.log(JSON.stringify({topNotice:'MEASURED',engine:name,width,multiple,data}));
       const near=(a,b,tolerance=1.5)=>Math.abs(a-b)<=tolerance;
       assert.ok(data.fits&&data.docFits,JSON.stringify(data));
       assert.equal(data.direction,wide?'row':'column');
       assert.equal(data.gap,wide?32:16);
       assert.deepEqual(data.padding,wide?[12,31,12,23]:[19,19,19,19]);
       assert.equal(data.margin,wide?48:24);
       assert.equal(data.titleSize,'15px');
       assert.equal(data.titleGap,10);
       assert.ok(data.labelFits&&near(data.label.x-data.bell.right,10)&&near(data.label.height,data.labelLineHeight),JSON.stringify(data));
       assert.ok(near(data.bell.width,20)&&near(data.bell.height,20),JSON.stringify(data.bell));
       assert.ok(data.bellGlyph.includes('\uf0f3')&&data.bellSize==='10px'&&data.bellWeight==='900'&&/awesome/i.test(data.bellFamily));
       assert.equal(data.rows.length,multiple?3:1);
       assert.equal(data.rows[0].datetime,'2026-01-27');
       assert.equal(data.rows[0].dateFont,wide?'14px':'13px');
       assert.equal(await link.count(),1);
       assert.equal(await link.getAttribute('href'),'#end');
       assert.ok(data.rows.every(r=>r.font===(wide?'15px':'14px')&&r.gap===(wide?16:10)));
       if(multiple) assert.ok(data.rows.slice(1).every(r=>r.date===null)&&!data.rows.some(r=>r.text.includes('Hidden row')));
       if(wide) assert.ok(near(data.list.x-data.title.right,32)&&data.box.height>=60);
       else assert.ok(near(data.list.y-data.title.bottom,16)&&near(data.rows[0].body.y-data.rows[0].date.bottom,10));
       const wasReduced=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
       try {
         await page.emulateMedia({reducedMotion:'no-preference'});
         await page.mouse.move(0,0);
         await link.evaluate(el=>el.blur());
         const neutral=await link.evaluate(el=>getComputedStyle(el).textDecorationColor);
         assert.equal(await link.evaluate(el=>getComputedStyle(el).transitionDuration),'0.3s');
         await link.hover();
         await page.waitForFunction(()=>getComputedStyle(document.querySelector('#top_notice-01 a')).textDecorationColor==='rgba(0, 0, 0, 0)');
         assert.equal(await link.evaluate(el=>getComputedStyle(el).textDecorationLine),'underline');
         await page.mouse.move(0,0);
         await page.waitForFunction(color=>getComputedStyle(document.querySelector('#top_notice-01 a')).textDecorationColor===color,neutral);
         await link.focus();
         await page.keyboard.press('Tab');
         await page.keyboard.press('Shift+Tab');
         assert.ok(await link.evaluate(el=>document.activeElement===el&&el.matches(':focus-visible')&&getComputedStyle(el).outlineStyle==='solid'));
         await page.emulateMedia({reducedMotion:'reduce'});
         assert.equal(await link.evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
       } finally {
         await link.evaluate(el=>el.blur());
         await page.mouse.move(0,0);
         await page.emulateMedia({reducedMotion:wasReduced?'reduce':'no-preference'});
       }
       if(width===375||width===1380) {
         await notice.screenshot({path:out+'/notice-'+name+'-'+width+'-'+Number(multiple)+'.png'});
         for(const scale of [1.5,2]) {
           await page.evaluate(scale=>{document.documentElement.style.fontSize=(16*scale)+'px';},scale);
           const stress=await measure();
           console.log(JSON.stringify({topNoticeStress:'MEASURED',engine:name,width,multiple,scale,stress}));
           assert.ok(stress.fits&&stress.docFits&&stress.labelFits&&stress.label.x>=stress.bell.right,JSON.stringify(stress));
         }
       }
       console.log(JSON.stringify({topNotice:'PASS',engine:name,width,multiple}));
       report.push({name,width,multiple,topNotice:data});
     } catch(error) {
       noticeFailures.push({engine:name,width,multiple,message:String(error)});
       console.error(JSON.stringify({topNotice:'FAIL',engine:name,width,multiple,message:String(error)}));
       await notice.screenshot({path:out+'/notice-failure-'+name+'-'+width+'-'+Number(multiple)+'.png'}).catch(()=>{});
     } finally {
       await page.evaluate(()=>document.documentElement.style.removeProperty('font-size'));
       await fixture.evaluate(el=>el.remove());
       await fixture.dispose();
     }
   }
 }
 // The existing Human-approved stand-in must match the PC/SP crop, not
 // just decode. Use the real saved image and PHP, without CMS or a new workflow.
 const bannerPage=await browser.newPage({viewport:{width:375,height:900},reducedMotion:'reduce'});
 try {
   await bannerPage.goto(url);
   await bannerPage.evaluate(markup=>{
     document.body.innerHTML='<main class="global_contents">'+markup+'</main><div id="banner-after">次のコンテンツ</div>';
   },standinMarkup);
   const standin=bannerPage.locator('.top_banner-01.is-standin');
   const image=standin.locator('img');
   assert.equal(await standin.locator('a,button,[tabindex]').count(),0);
   await image.evaluate(img=>img.decode());
   // Measure the existing layout without the banner before each viewport/state.
   // The stable scrollbar gutter can make clientWidth differ from the actual
   // content box (e.g. 320 vs 305); existing body min-width is not this owner's.
   const baselineLayout=()=>standin.evaluate(el=>{
     const originalDisplay=el.style.display;
     el.style.display='none';
     const root=document.documentElement;
     const box=el.parentElement.getBoundingClientRect();
     const baseline={left:box.left,right:box.right,width:box.width,
       scrollWidth:root.scrollWidth,clientWidth:root.clientWidth,
       layoutWidth:root.getBoundingClientRect().width};
     el.style.display=originalDisplay;
     return baseline;
   });
   const metrics=baseline=>standin.evaluate((el,baseline)=>{
     const img=el.querySelector('img');
     const b=el.getBoundingClientRect(),r=img.getBoundingClientRect();
     const style=getComputedStyle(img);
     const parent=getComputedStyle(el);
     return {source:[img.naturalWidth,img.naturalHeight],file:new URL(img.currentSrc).pathname,
       frame:[b.width,b.height],crop:[b.width/r.width,b.height/r.height,(b.left-r.left)/r.width,(b.top-r.top)/r.height],
       clip:parent.overflowX==='hidden'&&parent.overflowY==='hidden',fit:style.objectFit,
       covers:r.left<=b.left+1&&r.right>=b.right-1&&r.top<=b.top+1&&r.bottom>=b.bottom-1,
       baseline,scrollWidth:document.documentElement.scrollWidth,
       fullWidth:Math.abs(b.left-baseline.left)<=1&&Math.abs(b.right-baseline.right)<=1&&Math.abs(b.width-baseline.width)<=1,
       noOverflow:document.documentElement.scrollWidth<=baseline.scrollWidth+1,
       nextGap:document.querySelector('#banner-after').getBoundingClientRect().top-b.bottom,
       opacity:Number(style.opacity),duration:style.transitionDuration,
       desktop:matchMedia('(min-width:67.5rem)').matches};
   },baseline);
   const verify=m=>{
     const expected=m.desktop?[1,.3285024166107178,0,.3511565029621124]:[.545901894569397,.38815006613731384,.3190450966358185,.28684255480766296];
     const ratio=m.desktop?1380/340:375/200;
     assert.deepEqual(m.source,[2760,1841]);
     assert.equal(m.file,'/images/top/img_banner.webp');
     assert.ok(m.crop.every((v,i)=>Math.abs(v-expected[i])<.0005),JSON.stringify(m));
     assert.ok(Math.abs(m.frame[1]-m.frame[0]/ratio)<1&&m.clip&&m.covers&&m.fullWidth&&m.noOverflow&&Math.abs(m.nextGap)<1&&m.fit==='fill',JSON.stringify(m));
   };
   for(const width of [320,375,767,768,1079,1080,1380]){
     await bannerPage.setViewportSize({width,height:900});
     await bannerPage.mouse.move(0,899);
     const baseline=await baselineLayout();
     const m=await metrics(baseline);
     verify(m);
     assert.equal(m.duration,'0s');
     if(width===375||width===1380){
       await standin.screenshot({path:out+'/standin-banner-'+name+'-'+width+'.png'});
       await bannerPage.emulateMedia({reducedMotion:'no-preference'});
       await standin.hover();
       await bannerPage.waitForFunction(()=>Math.abs(Number(getComputedStyle(document.querySelector('.is-standin img')).opacity)-.7)<.005);
       const hover=await metrics(baseline);
       verify(hover);
       assert.equal(hover.duration,'0.3s');
       await bannerPage.mouse.move(0,899);
       await bannerPage.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.is-standin img')).opacity)===1);
       await bannerPage.emulateMedia({reducedMotion:'reduce'});
       await bannerPage.evaluate(()=>document.documentElement.style.fontSize='32px');
       const stress=await metrics(await baselineLayout());
       verify(stress);
       assert.equal(stress.duration,'0s');
       await bannerPage.evaluate(()=>document.documentElement.style.removeProperty('font-size'));
       console.log(JSON.stringify({standinBannerStress:'PASS',engine:name,width,stress}));
     }
     console.log(JSON.stringify({standinBannerCrop:'PASS',engine:name,width,metrics:m}));
     report.push({name,width,standinBannerCrop:m});
   }
 } finally {await bannerPage.close();}
 // Real banner presentation, not a substitute for the watermarked Figma photo.
 for (const width of [320,375,768,1080,1380]) {
   for (const [variant,markup] of bannerMarkup.entries()) {
     await page.setViewportSize({width,height:900});
     const host=await page.evaluateHandle(markup=>{
       const el=document.createElement('div');
       el.id='editor-banner-qa';
       el.innerHTML=markup;
       document.querySelector('main.global_contents').append(el);
       return el;
     },markup);
     const banner=page.locator('#editor-banner-qa .top_banner-01');
     try {
       const items=banner.locator('.jwsnj_topBanner_item');
       assert.equal(await items.count(),variant===0?1:4);
       assert.equal(await banner.getByRole('link').count(),variant===0?1:2);
       assert.equal(await banner.locator('li._noImage').count(),1);
       if (variant===1) {
         await banner.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
         const imageLink=banner.getByRole('link',{name:'QA image label',exact:true});
         assert.equal(await imageLink.count(),1);
         assert.equal(await imageLink.getAttribute('target'),'_blank');
         assert.equal(await imageLink.getAttribute('rel'),'noopener noreferrer');
         assert.equal(await items.nth(1).evaluate(el=>el.tagName),'DIV');
         assert.equal(await items.nth(1).getAttribute('href'),null);
         assert.equal(await items.nth(3).evaluate(el=>el.tagName),'DIV');
       }
       for (const fontSize of [16,32]) {
         await page.evaluate(size=>document.documentElement.style.fontSize=size+'px',fontSize);
         await page.evaluate(()=>document.fonts.ready);
         const metrics=await banner.evaluate(el=>{
           const rect=n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
           const inside=(a,b)=>a.x>=b.x-1&&a.y>=b.y-1&&a.right<=b.right+1&&a.bottom<=b.bottom+1;
           const fits=n=>n.scrollWidth<=n.clientWidth+1;
           const list=el.querySelector('.list');
           return {section:rect(el),list:rect(list),fits:fits(el)&&fits(list)&&document.documentElement.scrollWidth<=innerWidth+1,
             items:[...list.children].map(li=>{
               const item=li.firstElementChild,title=item.querySelector('.title'),img=item.querySelector('img');
               const box=rect(item);
               return {box,li:rect(li),fits:fits(li)&&fits(item)&&(!title||fits(title)&&inside(rect(title),box)),
                 image:img?{decoded:img.naturalWidth>0,inside:inside(rect(img),box),fit:getComputedStyle(img).objectFit}:null};
             })};
         });
         console.log(JSON.stringify({editorBanner:'MEASURED',engine:name,width,variant,fontSize,metrics}));
         assert.ok(metrics.fits&&metrics.items.every(m=>m.fits&&m.box.width>0&&m.box.height>0&&(!m.image||m.image.decoded&&m.image.inside&&m.image.fit==='cover')),JSON.stringify(metrics));
         const boxes=metrics.items.map(m=>m.li);
         for(let i=0;i<boxes.length;i++) for(let j=i+1;j<boxes.length;j++){
           const a=boxes[i],b=boxes[j];
           assert.ok(a.right<=b.x+1||b.right<=a.x+1||a.bottom<=b.y+1||b.bottom<=a.y+1,JSON.stringify(metrics));
         }
         if(variant===1&&(width===375||width===1380)){
           await banner.screenshot({path:out+'/editor-banner-'+name+'-'+width+'-root'+fontSize+'.png'});
         }
         console.log(JSON.stringify({editorBanner:'PASS',engine:name,width,variant,fontSize}));
         report.push({name,width,editorBanner:{variant,fontSize,metrics}});
       }
       await page.evaluate(()=>document.documentElement.style.removeProperty('font-size'));
       if(variant===1){
         await page.keyboard.press('Tab');
         const first=banner.getByRole('link').first();
         await first.focus();
         await page.keyboard.press('Tab');
         const last=banner.getByRole('link').last();
         assert.equal(await last.evaluate(el=>document.activeElement===el),true);
         assert.equal(await last.evaluate(el=>getComputedStyle(el).outlineStyle),'solid');
       }
     } finally {
       await page.evaluate(()=>document.documentElement.style.removeProperty('font-size'));
       await host.evaluate(el=>el.remove());
       await host.dispose();
     }
   }
 }
 const mechanism=await page.evaluate(()=>{
   const root=document.documentElement;
   root.style.fontSize='20px';
   const enhanced=document.getElementById('rem').getBoundingClientRect().width;
   root.style.setProperty('--to-rem-func','0.0625rem');
   const fallback=document.getElementById('rem').getBoundingClientRect().width;
   root.style.removeProperty('--to-rem-func');root.style.removeProperty('font-size');
   const style=document.createElement('style');
   style.textContent='@layer cssqa-demo { #cssqa-layer { color: rgb(10, 20, 30); } } #cssqa-layer { color: rgb(40, 50, 60); } .cssqa-container { container-type:inline-size; width:200px; } .cssqa-grid { display:grid; grid-template-columns:1fr; @container (min-width:300px) { grid-template-columns:1fr 1fr; } }';
   document.head.append(style);
   const fixture=document.createElement('div');
   fixture.innerHTML='<div id="cssqa-layer">layer</div><div class="cssqa-container"><div class="cssqa-grid"><div>A</div><div>B</div></div></div>';
   document.body.append(fixture);
   const grid=fixture.querySelector('.cssqa-grid'),container=fixture.querySelector('.cssqa-container');
   const columns=()=>getComputedStyle(grid).gridTemplateColumns.split(' ').length;
   const narrow=columns();container.style.width='400px';const wide=columns();
   const layerColor=getComputedStyle(fixture.querySelector('#cssqa-layer')).color;
   fixture.remove();style.remove();
   return {enhanced,fallback,narrow,wide,layerColor,scopeSupported:'CSSScopeRule' in window};
 });
 assert.ok(Math.abs(mechanism.enhanced-125)<0.2,name+' 20px root rem');
 assert.ok(Math.abs(mechanism.fallback-125)<0.2,name+' fallback rem');
 assert.equal(mechanism.narrow,1);assert.equal(mechanism.wide,2);
 assert.equal(mechanism.layerColor,'rgb(40, 50, 60)');
 report.push({name,mechanism});
 }finally{await browser.close();}
}
assert.deepEqual(resizeFailures, [], 'all text enlargement cases must pass');
assert.deepEqual(fixedTopFailures, [], 'all fixed TOP section cases must pass');
assert.deepEqual(aboutFailures, [], 'all TOP About cases must pass');
assert.deepEqual(noticeFailures, [], 'all TOP Notice cases must pass');
}finally{writeFileSync(out+'/browser.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));await new Promise(r=>server.close(r));}
