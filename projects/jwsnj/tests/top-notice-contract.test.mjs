import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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
  assert.match(read('js/home.js'),/rewind:\s*true/);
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
  assert.match(read('images/top/img_about-underline.svg'),/<svg/);
  assert.match(part,/ニュージャージー補習授業校とは/);
  assert.match(part,/すべての生徒が、/);
  assert.match(part,/自分らしく/);
  assert.match(part,/もうひとつの学びの場を提供しています/);
  assert.doesNotMatch(part,/<a\s|have_rows|get_field|figma\.com/);
  assert.match(read('front-page.php'),/_top-about-intro[\s\S]*_top-news/);
  assert.match(read('css/style.css'),/^@import '\.\/project\/top_about\.css';/m);
  const css=read('css/project/top_about.css');
  assert.match(css,/img_about-underline\.svg/);
  assert.match(css,/overflow-wrap: anywhere/);
  assert.doesNotMatch(css,/white-space:\s*nowrap/);
  execFileSync('php',['-l',new URL('../theme/template-parts/_top-about-intro.php',import.meta.url).pathname]);
});

test('TOP Applicants preserves approved fixed copy and exact stored illustration/photo paths without fake links',()=>{
  const part=read('template-parts/_top-applicants.php');
  for(const name of ['ico_flow.svg','ico_fee.svg','ico_visit.svg','img_applicants.webp']){
    assert.ok(part.includes('images/top/'+name));
    assert.ok(readFileSync(new URL('../theme/images/top/'+name,import.meta.url)).length>100);
  }
  assert.match(part,/入学・編入手続きの流れ/);
  assert.match(part,/学校見学のお問い合わせ/);
  assert.doesNotMatch(part,/<button|href=|get_field|have_rows|figma\.com/);
  assert.equal((part.match(/<a class="jwsnj_topApplicants_link">/g)||[]).length,3);
  assert.equal((part.match(/class="jwsnj_topApplicants_arrow" aria-hidden="true"/g)||[]).length,3);
  assert.match(read('front-page.php'),/_top-applicants[\s\S]*_top-news/);
  assert.match(read('css/style.css'),/^@import '\.\/project\/top_applicants\.css';/m);
  const css=read('css/project/top_applicants.css');
  assert.match(css,/min-height: calc\(80/);
  assert.match(css,/min-height: calc\(100/);
  assert.match(css,/aspect-ratio: 4 \/ 5/);
  assert.doesNotMatch(css,/white-space:\s*nowrap|(?<!min-)height:\s*calc/);
  execFileSync('php',['-l',new URL('../theme/template-parts/_top-applicants.php',import.meta.url).pathname]);
});

test('TOP MV uses existing image repeater and renders only valid initial still images',()=>{
  const part=read('template-parts/_top-mv-grid.php');
  function render(rows){
    const stub='$rows=json_decode(base64_decode("'+Buffer.from(JSON.stringify(rows)).toString('base64')+'"),true); function get_field($n){global $rows;return $rows;} function absint($v){return abs((int)$v);} function wp_attachment_is_image($id){return $id>0 && $id<100;} function wp_get_attachment_image_src($id,$s){return ["/media/".$id.".webp",800,600];} function wp_get_attachment_image_srcset($id,$s){return "/media/".$id.".webp 800w";} function wp_get_attachment_image($id,$s,$icon,$attrs){$q=chr(34);return "<img src=".$q."/media/".$id.".webp".$q." fetchpriority=".$q.$attrs["fetchpriority"].$q.">";} function get_theme_file_uri($s){return "/theme/".$s;} function esc_url($s){return htmlspecialchars($s,ENT_QUOTES);} function esc_attr($s){return htmlspecialchars($s,ENT_QUOTES);} ?>';
    return execFileSync('php',['-r',stub+part],{encoding:'utf8'}).trim();
  }
  const still=render([]);
  assert.equal((still.match(/<li class=/g)||[]).length,6);
  assert.match(still,/img_mv-01\.webp/);
  assert.match(still,/img_mv-06\.webp/);
  assert.equal((still.match(/<source /g)||[]).length,4);
  assert.equal((still.match(/<source[^>]*img_mv-0[45]/g)||[]).length,0);
  assert.match(still,/jwsnj_topMv_visit/);
  assert.equal(render([{img_pc:101,img_sp:0}]),'');
  assert.equal(render([{img_pc:-1,img_sp:[2]},{img_pc:1.5,img_sp:true},{img_pc:'2bad',img_sp:'0'},{img_pc:{ID:4},img_sp:-3}]),'');
  const validFallback=render([{img_pc:-1,img_sp:'3'},{img_pc:'4',img_sp:{ID:1}}]);
  assert.match(validFallback,/src="\/media\/3\.webp"/);
  assert.match(validFallback,/src="\/media\/4\.webp"/);
  assert.doesNotMatch(validFallback,/\/media\/1\.webp/);
  const partial=render([{img_pc:1,img_sp:2,text:'sample'},{img_pc:0,img_sp:3}]);
  assert.equal((partial.match(/<li class=/g)||[]).length,2);
  assert.match(partial,/srcset="\/media\/2\.webp 800w"/);
  assert.match(partial,/src="\/media\/3\.webp"/);
  assert.doesNotMatch(partial,/is-complete|sample/);
  const complete=render(Array.from({length:8},(_,i)=>({img_pc:i+1,img_sp:i+11})));
  assert.equal((complete.match(/<li class=/g)||[]).length,6);
  assert.match(complete,/is-complete/);
  assert.equal((complete.match(/fetchpriority="high"/g)||[]).length,1);
  assert.doesNotMatch(complete,/\/media\/7\.webp/);
  assert.match(read('front-page.php'),/_top-mv-grid/);
  assert.doesNotMatch(read('front-page.php'),/tm_swiper-container|swiper-pagination/);
  assert.match(read('css/style.css'),/^@import '\.\/project\/top_mainVisual\.css';/m);
  const css=read('css/project/top_mainVisual.css');
  assert.match(css,/grid-template-areas: "a c" "b c" "f f"/);
  assert.match(css,/grid-template-areas: "a c d e" "b c f f"/);
  assert.doesNotMatch(read('js/home.js'),/tm_swiper-container/);
  execFileSync('php',['-l',new URL('../theme/template-parts/_top-mv-grid.php',import.meta.url).pathname]);
});


test('TOP MV complete-grid responsive sizes reflect PC quarter/half and SP half/full slots',()=>{
  const part=read('template-parts/_top-mv-grid.php');
  function render(count,processor=true){
    const rows=Array.from({length:count},(_,i)=>({img_pc:i+1,img_sp:i+11}));
    const encoded=Buffer.from(JSON.stringify(rows)).toString('base64');
    // Stub the Core tag-processor contract, not its parsing implementation.
    const tagStub=String.raw`class WP_HTML_Tag_Processor {
      private $html;
      function __construct($html){$this->html=$html;}
      function next_tag($query){return $query["tag_name"]==="IMG";}
      function get_attribute($name){return preg_match('/\b'.preg_quote($name,'/').'="([^"]*)"/',$this->html,$m)?$m[1]:null;}
      function set_attribute($name,$value){$this->html=str_replace($name.'="'.$this->get_attribute($name).'"',$name.'="'.$value.'"',$this->html);}
      function get_updated_html(){return $this->html;}
    }`;
    const stub='$rows=json_decode(base64_decode("'+encoded+'"),true); function get_field($n){global $rows;return $rows;} function wp_attachment_is_image($id){return $id>0;} function wp_get_attachment_image_src($id,$s){return ["/media/".$id.".webp",800,600];} function wp_get_attachment_image_srcset($id,$s){return "/media/".$id.".webp 800w";} function wp_get_attachment_image($id,$s,$icon,$attrs){$q=chr(34);$sizes=$id===2?"custom":($attrs["loading"]==="lazy"?"auto, ":"").$attrs["sizes"];return "<img src=".$q."/media/".$id.".webp".$q." srcset=".$q."/media/".$id.".webp 800w".$q." sizes=".$q.$sizes.$q.">";} function get_theme_file_uri($s){return "/theme/".$s;} function esc_url($s){return htmlspecialchars($s,ENT_QUOTES);} function esc_attr($s){return htmlspecialchars($s,ENT_QUOTES);} '+(processor?tagStub:'')+' ?>';
    return execFileSync('php',['-r',stub+part],{encoding:'utf8'});
  }
  const full=render(6);
  const sources=[...full.matchAll(/<source[^>]*\ssizes="([^"]+)"/g)].map(x=>x[1]);
  const images=[...full.matchAll(/<img[^>]*\ssizes="([^"]+)"/g)].map(x=>x[1]);
  assert.deepEqual(sources,['50vw','50vw','50vw','50vw','50vw','100vw']);
  assert.deepEqual(images,['(min-width: 67.5rem) 25vw, 50vw','custom','(min-width: 67.5rem) 25vw, 50vw','auto, (min-width: 67.5rem) 25vw, 50vw','auto, (min-width: 67.5rem) 25vw, 50vw','(min-width: 67.5rem) 50vw, 100vw']);
  const partial=render(3);
  assert.deepEqual([...partial.matchAll(/<source[^>]*\ssizes="([^"]+)"/g)].map(x=>x[1]),['100vw','100vw','100vw']);
  assert.deepEqual([...partial.matchAll(/<img[^>]*\ssizes="([^"]+)"/g)].map(x=>x[1]),['100vw','custom','100vw']);
  const old=render(6,false);
  assert.deepEqual([...old.matchAll(/<img[^>]*\ssizes="([^"]+)"/g)].map(x=>x[1]),['100vw','custom','100vw','auto, 100vw','auto, 100vw','100vw']);
  assert.doesNotMatch(part,/figma\.com|update_field|wp_insert_post/);
});


test('TOP MV uses bundled Swiper instead of a custom animation and keeps static fallback',()=>{
  const part=read('template-parts/_top-mv-grid.php');
  const css=read('css/project/top_mainVisual.css');
  const js=read('js/home.js');
  assert.match(part,/<div class="jwsnj_topMv_viewport">\s*<div class="jwsnj_topMv_track" id="jwsnj_topMv_track">\s*<ul/);
  assert.match(part,/<\?php if \(\$complete\) : \?>\s*<button type="button"[^>]*aria-controls="jwsnj_topMv_track" hidden>/);
  assert.match(css,/&\.is-swiper-prepared \.jwsnj_topMv_track\s*\{[\s\S]*?transition-timing-function: linear/);
  assert.doesNotMatch(css,/@keyframes|animation-play-state|white-space:\s*nowrap/);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\)[\s\S]*?transition-duration: 0ms/);
  assert.match(css,/&\[hidden\] \{ display: none; \}/);
  assert.match(css,/focus-visible/);
  assert.match(js,/new Swiper\(viewport, \{/);
  assert.match(js,/loop: true,\s*speed: desktop\.matches \? 36000 : 18000/);
  assert.match(js,/autoplay: \{ delay: 0, waitForTransition: true, disableOnInteraction: false \}/);
  assert.match(js,/copy\.setAttribute\('aria-hidden', 'true'\)/);
  assert.match(js,/copy\.setAttribute\('inert', ''\)/);
  assert.match(js,/await Promise\.all\(visible\.map/);
  assert.match(js,/instance\.destroy\(true, true\)/);
  const bundled=read('js/swiper-bundle.min.js');
  assert.match(bundled,/Swiper 14\.0\.1/);
  assert.match(bundled,/slideNext:function\([^)]*\)\{[^;]*;if\(!r\|\|i\.destroyed\)return i/);
  assert.match(js,/swiper\.autoplay\.stop\(\);[\s\S]*?swiper\.disable\(\);/);
  assert.match(js,/beforeResize: function \(instance\) \{[\s\S]*?instance\.params\.spaceBetween = parseFloat/);
  assert.match(read('inc/front.php'),/wp_enqueue_script\('swiper-script'/);
  execFileSync('node',['--check',new URL('../theme/js/home.js',import.meta.url).pathname]);
});

test('MV Swiper controller covers init, immediate stop, resume, reduced motion and failure fallback',async()=>{
  const {runInNewContext}=await import('node:vm');
  async function fixture({complete=true,reduced=false,fail=false,available=true,initFail=false}={}){
    const classes=()=>{const s=new Set();return {contains:k=>s.has(k),add:(...k)=>k.forEach(x=>s.add(x)),remove:(...k)=>k.forEach(x=>s.delete(x))};};
    const callbacks={};
    const copies=[];
    let decoded=0, options, instance, cloneCount=0, removed=0, starts=0, stops=0, destroyed=0, position=-40, transition, gap=11, loopMoves=0;
    const imgs=[{loading:'lazy',getClientRects:()=>[{}],decode:async()=>{decoded++;if(fail)throw Error('decode');},removeAttribute:()=>{}},{getClientRects:()=>[]}];
    const grid={classList:classes(),cloneNode:()=>{cloneCount++;const attrs={};const copy={attrs,setAttribute:(k,v)=>attrs[k]=v,removeAttribute:()=>{},querySelectorAll:()=>[],remove:()=>removed++};copies.push(copy);return copy;}};
    const track={classList:classes(),querySelector:()=>complete?grid:null,append:()=>{},querySelectorAll:()=>imgs};
    const viewport={classList:classes()};
    const toggle={hidden:true,textContent:'',addEventListener:(n,fn)=>callbacks[n]=fn};
    const root={querySelector:s=>s.includes('viewport')?viewport:s.includes('track')?track:toggle,classList:classes()};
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
      this.disable=()=>{this.enabled=false;};
      this.enable=()=>{this.enabled=true;};
      // Model bundled slideNext's enabled guard before loopFix.
      this.slideNext=()=>{if(this.enabled)loopMoves++;};
      this.getTranslate=()=>position;this.setTransition=v=>transition=v;this.setTranslate=v=>position=v;
      this.on=(n,f)=>callbacks[n]=f;this.off=n=>delete callbacks[n];
      this.slideTo=(idx,speed)=>{assert.equal(idx,1);assert.ok(speed>0);return true;};
      this.transitionEnd=()=>{};
      this.destroy=()=>{this.destroyed=true;destroyed++;};
    }
    runInNewContext(read('js/home.js'),{jQuery:fn=>{if(typeof fn==='function')fn();},window:{matchMedia:s=>s.includes('reduced')?mq:desktop,getComputedStyle:()=>({columnGap:gap+'px'})},document:{querySelectorAll:selector=>selector==='.jwsnj_topMv'?[root]:[]},Swiper:available?Swiper:undefined});
    await new Promise(resolve=>setImmediate(resolve));
    return {root,toggle,mq,callbacks,copies,options:()=>options,instance:()=>instance,setGap:v=>{gap=v;},stats:()=>({cloneCount,removed,decoded,starts,stops,destroyed,position,transition,loopMoves})};
  }
  const ready=await fixture();
  assert.equal(ready.root.classList.contains('is-swiper-ready'),true);
  assert.equal(ready.toggle.hidden,false);
  assert.equal(ready.options().loop,true);
  assert.equal(ready.options().spaceBetween,11);
  assert.equal(ready.options().speed,18000);
  assert.equal(ready.stats().cloneCount,2);
  assert.deepEqual(ready.copies[0].attrs,{'aria-hidden':'true',inert:''});
  ready.callbacks.click();
  assert.equal(ready.stats().stops,1);
  assert.equal(ready.stats().transition,0);
  assert.equal(ready.stats().position,-40);
  assert.equal(ready.instance().enabled,false);
  ready.instance().slideNext(); // simulate a queued zero-delay frame after stop
  assert.equal(ready.stats().loopMoves,0);
  ready.setGap(15);
  ready.options().on.beforeResize(ready.instance());
  assert.equal(ready.instance().params.spaceBetween,15);
  ready.options().on.resize(ready.instance());
  assert.equal(ready.instance().enabled,false);
  assert.equal(ready.toggle.textContent,'写真の動きを再開');
  ready.callbacks.click();
  assert.equal(ready.instance().enabled,true);
  ready.callbacks.transitionEnd();
  assert.equal(ready.stats().starts,1);
  ready.instance().slideNext();
  assert.equal(ready.stats().loopMoves,1);
  assert.equal(ready.toggle.textContent,'写真の動きを停止');
  ready.mq.matches=true;
  ready.callbacks.reduced();
  assert.equal(ready.stats().destroyed,1);
  assert.equal(ready.stats().removed,2);
  assert.equal(ready.toggle.hidden,true);
  assert.equal(ready.root.classList.contains('is-swiper-prepared'),false);
  for(const opts of [{complete:false},{reduced:true},{available:false},{fail:true},{initFail:true}]){
    const f=await fixture(opts);
    assert.equal(f.toggle.hidden,true);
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
  assert.doesNotMatch(read('template-parts/_top-applicants.php'),/<button|href=/);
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
