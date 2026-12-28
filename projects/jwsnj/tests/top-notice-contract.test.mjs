import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const read=p=>readFileSync(new URL('../theme/'+p,import.meta.url),'utf8');
const part=read('template-parts/_top-notice.php');
function render(enabled,rows){
  const encoded=Buffer.from(JSON.stringify(rows)).toString('base64');
  const stub='$rows=json_decode(base64_decode("'+encoded+'"),true); $i=-1; function get_field($n){return '+(enabled?'true':'false')+';} function have_rows($n){global $rows,$i;return $i+1<count($rows);} function the_row(){global $i;$i++;} function get_sub_field($n,$format=true){global $rows,$i;return $rows[$i][$n]??null;} function wp_kses_post($s){return strip_tags($s,"<a><br><p>");} function wp_strip_all_tags($s){return strip_tags($s);} function esc_attr($s){return htmlspecialchars($s,ENT_QUOTES);} function esc_html($s){return htmlspecialchars($s,ENT_QUOTES);} ?>';
  return execFileSync('php',['-r',stub+part],{encoding:'utf8'}).trim();
}
test('TOP notice preserves existing ACF display and skips empty/hidden rows',()=>{
  const row={date:'20260127',textarea:'Visible'};
  assert.equal(render(false,[row]),'');
  assert.equal(render(true,[]),'');
  assert.equal(render(true,[{...row,none:['_hide']},{textarea:'<br>'}]),'');
  const html=render(true,[row,{date:'20260231',textarea:'Invalid date'},{date:'',textarea:'No date'},{...row,none:['_hide'],textarea:'Secret'}]);
  assert.match(html,/datetime="2026-01-27">2026\.01\.27/);
  assert.equal((html.match(/<time /g)||[]).length,1);
  assert.match(html,/Invalid date/);
  assert.match(html,/No date/);
  assert.doesNotMatch(html,/Secret|2026-03/);
  assert.equal((html.match(/data-notice-item/g)||[]).length,3);
  assert.match(html,/data-notice-prev/);
  assert.match(html,/data-notice-next/);
  assert.match(html,/aria-label="前のお知らせ"/);
  assert.match(html,/aria-label="次のお知らせ"/);
  const one=render(true,[row]);
  assert.match(one,/Visible/);
  assert.doesNotMatch(one,/data-notice-viewport|data-notice-prev/);
  const hidden=render(true,[row,{...row,none:['_hide'],textarea:'Secret'}]);
  assert.doesNotMatch(hidden,/data-notice-prev|Secret/);
});
test('TOP notice preserves actual links and plain text without invented URLs',()=>{
  const html=render(true,[{textarea:'Plain'},{textarea:'<a href="/real/">Real link</a>'}]);
  assert.equal((html.match(/<a /g)||[]).length,1);
  assert.match(html,/href="\/real\/"/);
  assert.match(html,/data-notice-prev/);
  assert.doesNotMatch(html,/swiper-slide/);
  assert.match(html,/aria-hidden="true"/);
  assert.match(read('front-page.php'),/_top-notice/);
  assert.match(read('css/style.css'),/top_notice\.css/);
  const css=read('css/project/top_notice.css');
  assert.match(css,/min-height: calc\(60/);
  assert.match(css,/focus-visible/);
  assert.match(css,/data-notice|jwsnj_topNotice_viewport/);
  assert.match(read('js/home.js'),/data-notice-viewport/);
  const noticeJs = read('js/home.js').slice(read('js/home.js').indexOf('const initNotice'), read('js/home.js').indexOf('const initAboutCards'));
  assert.match(noticeJs, /loop:\s*true/);
  assert.doesNotMatch(noticeJs, /rewind/);
  assert.doesNotMatch(css,/white-space:\s*nowrap|(?<!min-)height:\s*calc/);
  for(const file of ['front-page.php','template-parts/_top-notice.php']){
    execFileSync('php',['-l',new URL('../theme/'+file,import.meta.url).pathname]);
  }
});

test('TOP fixed catchphrase uses official PC glyphs and distinct SP art',()=>{
  const part=read('template-parts/_top-catchphrase.php');
  for (const file of ['img_catch-493.svg','img_catch-482.svg','img_catch-483.svg','img_catch-480.svg','img_catch-481.svg','img_catchphrase-sp.svg']) {
    assert.ok(part.includes('images/top/'+file));
    const svg=read('images/top/'+file);
    assert.match(svg, /<svg/);
    assert.ok(svg.length>100);
  }
  assert.match(part,/aria-label="ワクワク"/);
  assert.match(part,/alt="ワクワク"/);
  assert.match(part,/最高の土曜日を/);
  assert.match(read('front-page.php'), /_top-catchphrase/);
  assert.match(read('css/style.css'), /^@import '\.\/project\/top_catchphrase\.css';/m);
  const css=read('css/project/top_catchphrase.css');
  assert.match(css,/body\.home \{ min-width: 0; \}/);
  assert.match(css,/flex-wrap: wrap/);
  assert.match(css,/1080/);
  assert.doesNotMatch(css,/white-space:\s*nowrap/);
  execFileSync('php',['-l',new URL('../theme/template-parts/_top-catchphrase.php',import.meta.url).pathname]);
});

test('TOP About fixed copy and official map are connected without CMS or dummy links',()=>{
  const part=read('template-parts/_top-about-intro.php');
  for(const name of ['img_map.svg','img_map-pin-01.svg','img_map-pin-02.svg']){
    assert.ok(part.includes('images/top/'+name));
    assert.match(read('images/top/'+name),/<svg/);
  }
  assert.match(part,/ニュージャージー補習授業校とは/);
  assert.match(part,/すべての生徒が、/);
  assert.match(part,/自分らしく/);
  assert.match(part,/もうひとつの学びの場を提供しています/);
  assert.match(part,/get_field\('top_about_lead'\)/);
  assert.match(part,/get_field\('top_about_description'\)/);
  assert.match(part,/get_field\('top_about_cards'\)/);
  assert.doesNotMatch(part,/figma\.com/);
  assert.match(read('front-page.php'),/_top-about-intro[\s\S]*_top-news/);
  assert.match(read('css/style.css'),/^@import '\.\/project\/top_about\.css';/m);
  const css=read('css/project/top_about.css');
  assert.match(css,/\.jwsnj_topAbout_accentChar\s*\{[\s\S]*?--_about-dot-size: calc\(4 \* var\(--to-rem-func\)\);[\s\S]*?border-radius: 50%;[\s\S]*?--_about-dot-size: calc\(6 \* var\(--to-rem-func\)\);/);
  assert.doesNotMatch(css,/img_about-underline\.svg/);
  assert.match(css,/overflow-wrap: anywhere/);
  assert.doesNotMatch(css,/white-space:\s*nowrap/);
  execFileSync('php',['-l',fileURLToPath(new URL('../theme/template-parts/_top-about-intro.php',import.meta.url))]);
});

test('TOP About accents the spans marked by editors while escaping unrelated markup', () => {
  const render = lead => execFileSync('php', [
    '-r',
    'function get_field($name){return $name==="top_about_lead" ? base64_decode($GLOBALS["argv"][1]) : null;} function get_theme_file_uri($s){return "/theme/".$s;} function esc_url($s){return htmlspecialchars($s,ENT_QUOTES);} function esc_html($s){return htmlspecialchars($s,ENT_QUOTES,"UTF-8",false);} function get_template_part(...$args){} include $argv[2];',
    Buffer.from(lead).toString('base64'),
    fileURLToPath(new URL('../theme/template-parts/_top-about-intro.php', import.meta.url)),
  ], {encoding: 'utf8'}).match(/<p class="jwsnj_topAbout_lead">([\s\S]*?)<\/p>/)?.[1];

  const marks = text => '<span class="jwsnj_topAbout_accent">' +
    Array.from(text, char => '<span class="jwsnj_topAbout_accentChar">' + char + '</span>').join('') + '</span>';
  assert.equal(render('自分らしく<span>学ぶ</span>\n<span class="ignored" onclick="alert(1)">つながる</span>'),
    '自分らしく' + marks('学ぶ') + '<br>\n' + marks('つながる'));
  assert.equal(render('すべての生徒が、自分らしく'), 'すべての生徒が、自分らしく');
  assert.doesNotMatch(read('template-parts/_top-about-intro.php'), /jwsnj_topAbout_first/);
  assert.doesNotMatch(read('css/project/top_about.css'), /jwsnj_topAbout_first/);
  assert.equal(render('自分らしく'), '自分らしく');
  assert.equal(render('<span>学ぶ</span>と<span>つながり続ける</span>'),
    marks('学ぶ') + 'と' + marks('つながり続ける'));
  assert.equal(render('すべての生徒が、<br class="_only-SP"><span>自分らしく</span>輝けるように'),
    'すべての生徒が、<br class="_only-SP">' + marks('自分らしく') + '輝けるように');
  assert.equal(render('すべての生徒が、<br class="_only-SP" /><span>自分らしく</span>輝けるように'),
    'すべての生徒が、<br class="_only-SP">' + marks('自分らしく') + '輝けるように');
  assert.equal(render('すべての生徒が、<br>自分らしく'),
    'すべての生徒が、&lt;br&gt;自分らしく');
  assert.equal((render('<span>か\u3099 👨‍👩‍👧</span>').match(/jwsnj_topAbout_accentChar/g) || []).length, 2);
  assert.equal(render('<img src=x onerror=alert(1)> &lt;span&gt;文字&lt;/span&gt;'),
    '&lt;img src=x onerror=alert(1)&gt; &lt;span&gt;文字&lt;/span&gt;');
  assert.equal(render(''), undefined);
});

test('TOP MV editor groups existing image inputs by device without changing their data contract', () => {
  const group = JSON.parse(read('acf/json/group_top_slider.json'));
  assert.deepEqual(group.fields.map(field => field.name), ['top_slider_pc', 'top_slider_sp']);
  for (const [index, device] of ['pc', 'sp'].entries()) {
    const repeater = group.fields[index];
    assert.equal(repeater.type, 'repeater');
    assert.equal(repeater.layout, 'block');
    assert.equal(repeater.sub_fields.length, device === 'pc' ? 3 : 4);
    repeater.sub_fields.forEach((field, slot) => {
      assert.equal(field.name, 'img_' + device + '_' + (slot + 1));
      assert.equal(field.key, 'field_jwsnj_mv_' + field.name.slice(4));
      assert.equal(field.parent_repeater, repeater.key);
      assert.equal(field.required, 1);
      assert.equal(field.return_format, 'id');
    });
  }
  const fieldPhp = read('inc/field.php');
  assert.match(fieldPhp, /jwsnj_load_legacy_top_mv_rows/);
  assert.match(fieldPhp, /\$row\[\$name\]/);
  assert.doesNotMatch(fieldPhp, /\$row\[\$image\['key'\]\]/);
  assert.match(read('template-parts/_top-mv-grid.php'), /get_field\('top_slider_' \. \$device, \$mv_post_id\)/);
});

test('TOP Applicants preserves approved fixed copy and exact stored illustration/photo paths without fake links',()=>{
  const part=read('template-parts/_top-applicants.php');
  for(const name of ['ico_flow.svg','ico_fee.svg','ico_visit.svg','img_applicants.webp']){
    assert.ok(part.includes('images/top/'+name));
    assert.ok(readFileSync(new URL('../theme/images/top/'+name,import.meta.url)).length>100);
  }
  assert.match(part,/入学・編入手続きの流れ/);
  assert.match(part,/学校見学のお問い合わせ/);
  assert.match(part,/get_field\('top_applicants_topics'\)/);
  assert.match(part,/get_field\('top_applicants_photo'\)/);
  assert.doesNotMatch(part,/<button|figma\.com/);
  const applicantsHtml = execFileSync('php',['-r','function get_theme_file_uri($s){return "/theme/".$s;} function esc_url($s){return htmlspecialchars($s,ENT_QUOTES);} function esc_html($s){return htmlspecialchars($s,ENT_QUOTES);} include '+JSON.stringify(fileURLToPath(new URL('../theme/template-parts/_top-applicants.php',import.meta.url)))+';'],{encoding:'utf8'});
  assert.equal((applicantsHtml.match(/<a class="jwsnj_topApplicants_link">/g)||[]).length,3);
  assert.equal((applicantsHtml.match(/class="jwsnj_topApplicants_arrow" aria-hidden="true"/g)||[]).length,3);
  assert.doesNotMatch(applicantsHtml,/href=/);
  assert.match(read('front-page.php'),/_top-applicants[\s\S]*_top-news/);
  assert.match(read('css/style.css'),/^@import '\.\/project\/top_applicants\.css';/m);
  const css=read('css/project/top_applicants.css');
  assert.match(css,/min-height: calc\(80/);
  assert.match(css,/min-height: calc\(100/);
  assert.match(css,/aspect-ratio: 4 \/ 5/);
  assert.doesNotMatch(css,/white-space:\s*nowrap|(?<!min-)height:\s*calc/);
  execFileSync('php',['-l',new URL('../theme/template-parts/_top-applicants.php',import.meta.url).pathname]);
});

test('TOP MV block is four phone images and three PC images, alternating PC layout',()=>{
  const part=read('template-parts/_top-mv-grid.php');
  function render(sp, pc = sp){
    const fields = {top_slider_sp: sp, top_slider_pc: pc, top_visit_visible: 1, top_visit_text: '編入・学校見学は\nこちら'};
    const stub='$fixture_fields=json_decode(base64_decode("'+Buffer.from(JSON.stringify(fields)).toString('base64')+'"),true); function get_field($n,$id=null){return $GLOBALS["fixture_fields"][$n]??null;} function get_queried_object_id(){return 5;} function get_the_ID(){return 5;} function is_front_page(){return true;} function get_option($n){return $n==="page_on_front"?5:null;} function wp_attachment_is_image($id){return $id>0 && $id<100;} function wp_get_attachment_image($id,$s,$icon,$attrs){$q=chr(34);return "<img src=".$q."/media/".$id.".webp".$q." fetchpriority=".$q.$attrs["fetchpriority"].$q." sizes=".$q.$attrs["sizes"].$q.">";} function get_theme_file_uri($s){return "/theme/".$s;} function esc_url($s){return htmlspecialchars($s,ENT_QUOTES);} function esc_attr($s){return htmlspecialchars($s,ENT_QUOTES);} function esc_html($s){return htmlspecialchars($s,ENT_QUOTES);} ?>';
    return execFileSync('php',['-r',stub+part],{encoding:'utf8'}).trim();
  }
  const block=(start)=>({
    img_sp_1:start,img_sp_2:start+1,img_sp_3:start+2,img_sp_4:start+3,
    img_pc_1:start+4,img_pc_2:start+5,img_pc_3:start+6
  });
  const still=render([]);
  assert.equal((still.match(/<ul class="jwsnj_topMv_grid/g)||[]).length,0);
  assert.doesNotMatch(still,/img_mv-0/);
  assert.match(still,/jwsnj_topMv_visit/);
  const incomplete=render([{img_pc_1:101}]);
  assert.equal((incomplete.match(/<ul class="jwsnj_topMv_grid/g)||[]).length,0);
  assert.doesNotMatch(incomplete,/img_mv-0/);
  const invalid=render([{img_sp_1:-1,img_sp_2:[2],img_sp_3:1.5,img_sp_4:true,img_pc_1:'2bad',img_pc_2:'0',img_pc_3:{ID:4}}]);
  assert.equal((invalid.match(/<ul class="jwsnj_topMv_grid/g)||[]).length,0);
  assert.doesNotMatch(invalid,/img_mv-0/);
  const one=render([block(1)]);
  assert.equal((one.match(/<ul class="jwsnj_topMv_grid/g)||[]).length,2);
  assert.match(one,/is-layout-a/);
  assert.doesNotMatch(one,/is-layout-b/);
  assert.equal((one.match(/<li class=/g)||[]).length,7);
  const two=render([block(1)],[block(11),block(21)]);
  assert.equal((two.match(/is-device-sp/g)||[]).length,1);
  assert.equal((two.match(/is-device-pc/g)||[]).length,2);
  assert.match(two,/is-layout-a is-device-pc[\s\S]*is-layout-b is-device-pc/);
  const skipped=render([{img_sp_1:1,img_sp_2:2,img_sp_3:3,img_sp_4:0},block(20)],[]);
  assert.equal((skipped.match(/<ul class="jwsnj_topMv_grid/g)||[]).length,1);
  assert.doesNotMatch(skipped,/is-device-pc/);
  assert.match(skipped,/\/media\/20\.webp/);
  assert.doesNotMatch(skipped,/is-complete|sample/);
  assert.match(read('front-page.php'),/_top-mv-grid/);
  assert.doesNotMatch(read('front-page.php'),/tm_swiper-container|swiper-pagination/);
  assert.match(read('css/style.css'),/^@import '\.\/project\/top_mainVisual\.css';/m);
  const css=read('css/project/top_mainVisual.css');
  assert.match(css,/width: calc\(375 \* var\(--to-rem-func\)\)/);
  assert.match(css,/width: calc\(680 \* var\(--to-rem-func\)\)/);
  assert.match(css,/grid-template-areas: "a c" "b c" "f f"/);
  assert.match(css,/&\.is-layout-a \{[\s\S]*grid-template-areas: "a c" "b c"/);
  assert.match(css,/&\.is-layout-b \{[\s\S]*grid-template-areas: "d e" "f f"/);
  assert.match(read('js/home.js'),/slidesPerView: 'auto'/);
  assert.doesNotMatch(read('js/home.js'),/tm_swiper-container/);
  execFileSync('php',['-l',fileURLToPath(new URL('../theme/template-parts/_top-mv-grid.php',import.meta.url))]);
});

test('TOP MV block image sizes follow the fixed phone and PC slots',()=>{
  const part=read('template-parts/_top-mv-grid.php');
  const rows=[{
    img_sp_1:1,img_sp_2:2,img_sp_3:3,img_sp_4:4,
    img_pc_1:5,img_pc_2:6,img_pc_3:7
  },{
    img_sp_1:11,img_sp_2:12,img_sp_3:13,img_sp_4:14,
    img_pc_1:15,img_pc_2:16,img_pc_3:17
  }];
  const stub='$rows=json_decode(base64_decode("'+Buffer.from(JSON.stringify(rows)).toString('base64')+'"),true); function get_field($n,$id=null){global $rows;return $rows;} function get_queried_object_id(){return 5;} function get_the_ID(){return 5;} function is_front_page(){return true;} function get_option($n){return $n==="page_on_front"?5:null;} function wp_attachment_is_image($id){return $id>0;} function wp_get_attachment_image($id,$s,$icon,$attrs){$q=chr(34);return "<img src=".$q."/media/".$id.".webp".$q." sizes=".$q.$attrs["sizes"].$q.">";} function get_theme_file_uri($s){return "/theme/".$s;} function esc_url($s){return htmlspecialchars($s,ENT_QUOTES);} function esc_attr($s){return htmlspecialchars($s,ENT_QUOTES);} function esc_html($s){return htmlspecialchars($s,ENT_QUOTES);} ?>';
  const html=execFileSync('php',['-r',stub+part],{encoding:'utf8'});
  const sizes=[...html.matchAll(/sizes="([^"]+)"/g)].map(x=>x[1]);
  assert.deepEqual(sizes,[
    '182px','182px','182px','375px','182px','182px','182px','375px',
    '330px','330px','330px','330px','330px','680px'
  ]);
  assert.doesNotMatch(part,/figma\.com|update_field|wp_insert_post/);
});


test('TOP MV uses bundled Swiper instead of a custom animation and keeps static fallback',()=>{
  const part=read('template-parts/_top-mv-grid.php');
  const css=read('css/project/top_mainVisual.css');
  const js=read('js/home.js');
  assert.match(part,/<div class="jwsnj_topMv_viewport">\s*<div class="jwsnj_topMv_track" id="jwsnj_topMv_track">/);
  assert.match(part,/jwsnj_topMv_grid is-layout-/);
  assert.doesNotMatch(part,/jwsnj_topMv_toggle|写真の動きを停止/);
  assert.match(css,/&\.is-swiper-prepared \.jwsnj_topMv_track\s*\{[\s\S]*?transition-timing-function: linear/);
  assert.doesNotMatch(css,/@keyframes|animation-play-state|white-space:\s*nowrap|jwsnj_topMv_toggle/);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\)[\s\S]*?transition-duration: 0ms/);
  assert.match(css,/focus-visible/);
  assert.match(js,/new Swiper\(viewport, \{/);
  assert.match(js,/loop: true,\s*speed: desktop\.matches \? 36000 : 18000/);
  assert.match(js,/autoplay: \{ delay: 0, waitForTransition: true, disableOnInteraction: false \}/);
  assert.doesNotMatch(js,/autoplay\.stop|userPaused|写真の動きを停止/);
  assert.match(js,/copy\.setAttribute\('aria-hidden', 'true'\)/);
  assert.match(js,/copy\.setAttribute\('inert', ''\)/);
  assert.match(js,/await Promise\.all\(visible\.map/);
  assert.match(js,/instance\.destroy\(true, true\)/);
  const bundled=read('js/swiper-bundle.min.js');
  assert.match(bundled,/Swiper 14\.0\.1/);
  assert.match(bundled,/slideNext:function\([^)]*\)\{[^;]*;if\(!r\|\|i\.destroyed\)return i/);
  assert.match(js,/beforeResize: function \(instance\) \{[\s\S]*?instance\.params\.spaceBetween = parseFloat/);
  assert.match(read('inc/front.php'),/wp_enqueue_script\('swiper-script'/);
  execFileSync('node',['--check',fileURLToPath(new URL('../theme/js/home.js',import.meta.url))]);
});

test('MV Swiper controller keeps moving, follows the gap, and stops only for reduced motion',async()=>{
  const {runInNewContext}=await import('node:vm');
  async function fixture({complete=true,reduced=false,fail=false,available=true,initFail=false}={}){
    const classes=()=>{const s=new Set();return {contains:k=>s.has(k),add:(...k)=>k.forEach(x=>s.add(x)),remove:(...k)=>k.forEach(x=>s.delete(x))};};
    const callbacks={};
    const copies=[];
    let decoded=0, options, instance, cloneCount=0, removed=0, starts=0, stops=0, destroyed=0, gap=11, loopMoves=0;
    const imgs=[{loading:'lazy',getClientRects:()=>[{}],decode:async()=>{decoded++;if(fail)throw Error('decode');},removeAttribute:()=>{}},{getClientRects:()=>[]}];
    const grid={classList:classes(),hasAttribute:()=>false,cloneNode:()=>{cloneCount++;const attrs={};const copy={attrs,setAttribute:(k,v)=>attrs[k]=v,removeAttribute:()=>{},querySelectorAll:()=>[],classList:classes(),remove:()=>removed++};copies.push(copy);return copy;}};
    grid.classList.add('is-device-sp');
    const track={classList:classes(),append:()=>{},querySelectorAll:selector=>String(selector).includes('jwsnj_topMv_grid')?(complete?[grid]:[]):imgs};
    const viewport={classList:classes()};
    const root={querySelector:s=>s.includes('viewport')?viewport:s.includes('track')?track:null,classList:classes()};
    const mq={matches:reduced,addEventListener:(n,fn)=>callbacks.reduced=fn};
    const desktop={matches:false,addEventListener:(n,fn)=>callbacks.desktop=fn};
    function Swiper(el,opts){
      if(initFail)throw Error('init');
      assert.equal(el,viewport);options=opts;
      instance=this;viewport.swiper=this;
      this.params={speed:opts.speed,spaceBetween:opts.spaceBetween};
      this.size=100;this.snapGrid=[0,111,222];this.snapIndex=1;this.activeIndex=1;
      this.autoplay={start:()=>starts++,stop:()=>stops++};
      this.enabled=true;
      this.slideNext=()=>{if(this.enabled)loopMoves++;};
      this.on=(n,f)=>callbacks[n]=f;this.off=n=>delete callbacks[n];
      this.destroy=()=>{this.destroyed=true;destroyed++;};
    }
    runInNewContext(read('js/home.js'),{jQuery:fn=>{if(typeof fn==='function')fn();},window:{matchMedia:s=>s.includes('reduced')?mq:desktop,getComputedStyle:()=>({columnGap:gap+'px'})},document:{querySelectorAll:selector=>selector==='.jwsnj_topMv'?[root]:[]},Swiper:available?Swiper:undefined});
    await new Promise(resolve=>setImmediate(resolve));
    return {root,mq,callbacks,copies,options:()=>options,instance:()=>instance,setGap:v=>{gap=v;},stats:()=>({cloneCount,removed,decoded,starts,stops,destroyed,loopMoves})};
  }
  const ready=await fixture();
  assert.equal(ready.root.classList.contains('is-swiper-ready'),true);
  assert.equal(ready.options().loop,true);
  assert.equal(ready.options().autoplay.delay,0);
  assert.equal(ready.options().spaceBetween,11);
  assert.equal(ready.options().speed,18000);
  assert.equal(ready.stats().cloneCount,2);
  assert.equal(ready.stats().stops,0);
  assert.deepEqual(ready.copies[0].attrs,{'aria-hidden':'true',inert:''});
  ready.instance().slideNext();
  assert.equal(ready.stats().loopMoves,1);
  ready.setGap(15);
  ready.options().on.beforeResize(ready.instance());
  assert.equal(ready.instance().params.spaceBetween,15);
  assert.equal(ready.instance().enabled,true);
  ready.mq.matches=true;
  ready.callbacks.reduced();
  assert.equal(ready.stats().destroyed,1);
  assert.equal(ready.stats().removed,2);
  assert.equal(ready.root.classList.contains('is-swiper-prepared'),false);
  for(const opts of [{complete:false},{reduced:true},{available:false},{fail:true},{initFail:true}]){
    const f=await fixture(opts);
    assert.equal(f.root.classList.contains('is-swiper-ready'),false);
    assert.equal(f.root.classList.contains('is-swiper-prepared'),false);
  }
});


test('TOP fixed-copy rhythm follows the distinct PC/SP Figma group gaps',()=>{
  const about=read('css/project/top_about.css');
  assert.match(about,/\.jwsnj_topAbout_copy \{\s*position: relative;\s*z-index: 1;\s*display: grid;\s*gap: calc\(20 \* var\(--to-rem-func\)\)/);
  assert.match(about,/\.jwsnj_topAbout_title \{\s*display: grid;\s*gap: calc\(8 \* var\(--to-rem-func\)\);\s*margin: 0 0 calc\(4 \* var\(--to-rem-func\)\)/);
  assert.match(about,/\.jwsnj_topAbout_copy \{[^{}]*@media \(calc\(1080 \* \(1 \/ 16 \* 1rem\)\) <= width\) \{\s*gap: calc\(24 \* var\(--to-rem-func\)\);/);
  assert.match(about,/\.jwsnj_topAbout_title \{[^{}]*@media \(calc\(1080 \* \(1 \/ 16 \* 1rem\)\) <= width\) \{\s*gap: calc\(16 \* var\(--to-rem-func\)\);\s*margin-bottom: calc\(8 \* var\(--to-rem-func\)\);/);
  const applicants=read('css/project/top_applicants.css');
  assert.match(applicants,/padding: calc\(12 \* var\(--to-rem-func\)\) calc\(16 \* var\(--to-rem-func\)\) calc\(12 \* var\(--to-rem-func\)\) calc\(20 \* var\(--to-rem-func\)\)/);
  assert.match(applicants,/\.jwsnj_topApplicants_topics li:first-child \.jwsnj_topApplicants_link \{\s*gap: calc\(10 \* var\(--to-rem-func\)\);/);
  assert.match(applicants,/\.jwsnj_topApplicants_topics li:first-child \.jwsnj_topApplicants_link \{[^{}]*@media \(calc\(1080 \* \(1 \/ 16 \* 1rem\)\) <= width\) \{\s*gap: calc\(16 \* var\(--to-rem-func\)\);/);
  assert.match(applicants,/padding-inline: calc\(24 \* var\(--to-rem-func\)\) calc\(20 \* var\(--to-rem-func\)\)/);
  assert.doesNotMatch(read('template-parts/_top-applicants.php'),/<button/);
  assert.match(read('template-parts/_top-applicants.php'),/href=/);
});


test('TOP Course view is ACF-independent and fixture stays outside production',()=>{
  const path=new URL('../theme/template-parts/_top-course-view.php',import.meta.url).pathname;
  const fixture=new URL('./fixtures/top-course.php',import.meta.url).pathname;
  const stub='function esc_html($s){return htmlspecialchars($s,ENT_QUOTES);} function esc_attr($s){return esc_html($s);} function esc_url($s){return preg_match("/^javascript:/i",$s)?"":esc_html($s);} function wp_kses_post($s){return strip_tags($s,"<img>");} function get_theme_file_uri($s){return "/theme/".$s;} ';
  const render=rows=>execFileSync('php',['-r',stub+' $args=["items"=>json_decode(base64_decode("'+Buffer.from(JSON.stringify(rows)).toString('base64')+'"),true)]; include '+JSON.stringify(path)+';'],{encoding:'utf8'}).trim();
  assert.equal(render([]),'');
  assert.equal(render([{title:'  '},null]),'');
  const result=render([{title:'<Long>',text:'<script>',url:'javascript:alert(1)'},{title:'Valid',url:'/provided/',new_tab:true,image_html:'<img src="/provided.webp" alt="">'}]);
  assert.match(result,/&lt;Long&gt;/);
  assert.match(result,/&lt;script&gt;/);
  assert.doesNotMatch(result,/javascript:|href="#"/);
  assert.equal((result.match(/<a class=/g)||[]).length,1);
  assert.match(result,/target="_blank" rel="noopener noreferrer"/);
  const preview=execFileSync('php',['-r',stub+' $args=["items"=>require '+JSON.stringify(fixture)+']; include '+JSON.stringify(path)+';'],{encoding:'utf8'});
  assert.equal((preview.match(/<li class="jwsnj_topCourse_card"/g)||[]).length,5);
  assert.equal((preview.match(/data-course-dot="/g)||[]).length,5);
  assert.doesNotMatch(preview,/<a class=/);
  for(const name of ['preschool','elementary','junior','high','international']){
    assert.match(preview,new RegExp('img_course-'+name+'[.]webp'));
    assert.ok(readFileSync(new URL('../theme/images/top/img_course-'+name+'.webp',import.meta.url)).length>100);
  }
  const view=read('template-parts/_top-course-view.php');
  const adapter=read('template-parts/_top-course.php');
  assert.doesNotMatch(view,/get_field|have_rows|figma[.]com|fixtures/);
  assert.match(read('front-page.php'),/template-parts\/_top-course'/);
  assert.doesNotMatch(read('front-page.php'),/_top-course-view/);
  assert.match(adapter,/get_field\('top_course-01'\)/);
  assert.match(adapter,/_top-course-view/);
  assert.match(adapter,/image_html/);
  assert.doesNotMatch(adapter,/figma[.]com|scroll-snap|top_course_extra/);
  execFileSync('php',['-l',new URL('../theme/template-parts/_top-course.php',import.meta.url).pathname]);
  assert.match(read('css/style.css'),/top_course[.]css/);
  const css=read('css/project/top_course.css');
  assert.doesNotMatch(css,/white-space:\s*nowrap|scroll-snap/);
  assert.match(css,/repeat\(3, minmax\(0, 1fr\)\)/);
  const js=read('js/home.js').split('const initCourse = function')[1];
  assert.match(js,/new Swiper\(viewport/);
  assert.match(js,/loop: true/);
  assert.match(js,/destroy\(true, true\)/);
  assert.match(js,/focusin/);
  assert.doesNotMatch(js,/autoplay|scrollTo\(/);
  execFileSync('php',['-l',path]);
  execFileSync('php',['-l',fixture]);
});

test('Course Swiper stays single-owner across narrow/desktop and respects controls',async()=>{
  const {runInNewContext}=await import('node:vm');
  const classes=()=>{const s=new Set();return {contains:k=>s.has(k),add:(...k)=>k.forEach(x=>s.add(x)),remove:(...k)=>k.forEach(x=>s.delete(x))};};
  const node=()=>({classList:classes(),attrs:{},events:{},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},addEventListener(k,fn){this.events[k]=fn;}});
  const viewport=node(),list=node(),prev=node(),next=node(),controls=node(),cards=[node(),node(),node()],dots=cards.map(node);
  controls.hidden=true;
  controls.querySelector=s=>s.includes('prev')?prev:next;
  controls.querySelectorAll=()=>dots;
  const root={querySelector:s=>s.includes('viewport')?viewport:s.includes('list')?list:controls,querySelectorAll:()=>cards};
  const desktop={matches:false,addEventListener(n,f){this.change=f;}};
  const reduced={matches:false,addEventListener(n,f){this.change=f;}};
  let instance, created=0, destroyed=0;
  function Swiper(el,opts){
    created++;
    instance=this;
    this.params={...opts};
    this.realIndex=opts.initialSlide;
    this.activeIndex=opts.initialSlide;
    this.slideTo=i=>{const n=cards.length;this.realIndex=opts.loop?((i%n)+n)%n:i;this.activeIndex=this.realIndex;opts.on.slideChange(this);};
    this.slideToLoop=i=>this.slideTo(i);
    this.slideNext=()=>this.slideTo(this.realIndex+1);
    this.slidePrev=()=>this.slideTo(this.realIndex-1);
    this.destroy=()=>{destroyed++;this.destroyed=true;};
    this.slideTo(this.activeIndex);
    opts.on.init(this);
  }
  runInNewContext(read('js/home.js'),{jQuery:fn=>{if(typeof fn==='function')fn();},window:{matchMedia:s=>s.includes('reduced')?reduced:desktop},getComputedStyle:()=>({fontSize:'16px'}),document:{documentElement:{},querySelectorAll:s=>s==='[data-course]'?[root]:[]},Swiper});
  assert.equal(created,1);
  assert.equal(controls.hidden,false);
  assert.equal(prev.attrs['aria-disabled'],undefined);
  assert.equal(instance.params.loop,true);
  next.events.click();
  assert.equal(dots[1].attrs['aria-current'],'true');
  dots[2].events.click();
  assert.equal(next.attrs['aria-disabled'],undefined);
  next.events.click();
  assert.equal(instance.realIndex,0);
  prev.events.click();
  assert.equal(instance.realIndex,2);
  list.events.focusin({target:{closest:()=>cards[0]}});
  assert.equal(instance.realIndex,0);
  reduced.matches=true;reduced.change();
  assert.equal(instance.params.speed,0);
  desktop.matches=true;desktop.change();
  assert.equal(destroyed,1);
  assert.equal(controls.hidden,true);
  assert.equal(list.classList.contains('swiper-wrapper'),false);
  desktop.matches=false;desktop.change();
  assert.equal(created,2);
  assert.equal(instance.params.speed,0);
});


test('About card view has exact fixture assets, no invented navigation and opt-in selection',async()=>{
  const {runInNewContext}=await import('node:vm');
  const path=new URL('../theme/template-parts/_top-about-cards.php',import.meta.url).pathname;
  const fixture=new URL('./fixtures/top-about.php',import.meta.url).pathname;
  const stub='function esc_html($s){return htmlspecialchars($s,ENT_QUOTES);} function esc_url($s){return esc_html($s);} function wp_kses_post($s){return strip_tags($s,"<img>");} function get_theme_file_uri($s){return "/theme/".$s;} ';
  const empty=execFileSync('php',['-r',stub+' $args=["items"=>[]]; include '+JSON.stringify(path)+';'],{encoding:'utf8'}).trim();
  assert.equal(empty,'');
  const preview=execFileSync('php',['-r',stub+' $args=["items"=>require '+JSON.stringify(fixture)+']; include '+JSON.stringify(path)+';'],{encoding:'utf8'});
  assert.equal((preview.match(/data-about-select/g)||[]).length,4);
  assert.equal((preview.match(/aria-pressed="false" disabled/g)||[]).length,4);
  assert.doesNotMatch(preview,/<a |href=/);
  for(const name of ['img_about-overview.webp','img_mv-05.webp','img_about-education.webp','img_mv-06.webp']){
    assert.ok(preview.includes(name));
    assert.ok(readFileSync(new URL('../theme/images/top/'+name,import.meta.url)).length>100);
  }
  assert.match(read('template-parts/_top-about-intro.php'),/_top-about-cards/);
  assert.doesNotMatch(read('template-parts/_top-about-cards.php'),/get_field|have_rows|figma[.]com|fixtures/);
  const css=read('css/project/top_about.css');
  assert.match(css,/aspect-ratio: 260 \/ 186/);
  assert.match(css,/aspect-ratio: 280 \/ 351/);
  assert.match(css,/rotate\(-5deg\)/);
  assert.match(css,/rotate\(10deg\)/);
  assert.match(css,/:focus-within/);
  const buttons=Array.from({length:4},()=>({disabled:true,attrs:{},setAttribute(k,v){this.attrs[k]=v;},addEventListener(n,f){this[n]=f;}}));
  const root={querySelectorAll:()=>buttons};
  runInNewContext(read('js/home.js'),{jQuery:fn=>{if(typeof fn==='function')fn();},document:{querySelectorAll:s=>s==='[data-about-cards]'?[root]:[]}});
  assert.ok(buttons.every(b=>!b.disabled));
  buttons[1].click();
  assert.deepEqual(buttons.map(b=>b.attrs['aria-pressed']),['false','true','false','false']);
  buttons[3].click();
  assert.deepEqual(buttons.map(b=>b.attrs['aria-pressed']),['false','false','false','true']);
  execFileSync('php',['-l',path]);
  execFileSync('php',['-l',fixture]);
});

test('About map state is owner-local and matches the actual following sibling',()=>{
  const css=read('css/project/top_about.css');
  const intro=read('template-parts/_top-about-intro.php');
  assert.ok(intro.indexOf('class="jwsnj_topAbout_map"')<intro.indexOf('_top-about-cards'));
  assert.match(read('template-parts/_top-about-cards.php'),/<ul class="jwsnj_topAbout_cards/);
  assert.match(css,/&:has\(~ \.jwsnj_topAbout_cards\)\s*\{\s*position: absolute/);
  assert.doesNotMatch(css,/\.jwsnj_topAbout_inner:has\([^)]*\)\s*>\s*&/);
  assert.match(css,/&:has\(\[aria-pressed="true"\]\) \{ z-index: 5; \}\s*&:focus-within \{ z-index: 6; \}/);
});

test('rem conversion keeps a usable baseline and Course zoom respects reduced motion',()=>{
  const tokens=read('css/global/variables.css');
  assert.match(tokens,/--to-rem-func: 0\.0625rem;\s*@supports \(width: calc\(tan\(atan2\(1px, 16px\)\) \* 1rem\)\) \{\s*--to-rem-func: calc\(tan\(atan2\(1px, var\(--root-font-size, 16px\)\)\) \* 1rem\)/);
  const css=read('css/project/top_course.css');
  assert.match(css,/@media \(any-hover: hover\) and \(prefers-reduced-motion: no-preference\) \{\s*&:hover \.jwsnj_topCourse_crop img \{ transform: scale\(1\.08\); \}/);
  assert.equal((css.match(/transform: scale\(1\.08\)/g)||[]).length,1);
});
