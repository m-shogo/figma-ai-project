import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const read=p=>readFileSync(new URL('../theme/'+p,import.meta.url),'utf8');
test('normal single reuses hero and blocks; legacy routing remains before new branch',()=>{
  const single=read('single.php'), part=read('template-parts/_news-single.php');
  assert.ok(single.indexOf("get_field('post_type') === 'file'")<single.indexOf("get_template_part('template-parts/_news-single')"));
  assert.match(part,/_news-archive-visual/);
  assert.match(part,/post_password_required\(\)/);
  assert.match(part,/the_content\(\)/);
  assert.doesNotMatch(part,/get_post_thumbnail_id|_label-category|figma\.com\/api\/mcp\/asset/);
  assert.match(read('template-parts/_news-archive-visual.php'),/news_single[\s\S]*sectionTitle/);
  for(const p of ['single.php','template-parts/_news-single.php','template-parts/_news-single-pager.php','template-parts/_news-archive-visual.php','template-parts/_breadCrumb.php']) execFileSync('php',['-l',new URL('../theme/'+p,import.meta.url).pathname]);
});
test('detail pager emits only valid existing destinations and decorative icons are hidden',()=>{
  const part=read('template-parts/_news-single-pager.php');
  for(const [prev,next,back] of [[0,0,''],[0,0,'/news/'],[1,0,''],[1,0,'/news/'],[0,2,''],[0,2,'/news/'],[1,2,''],[1,2,'/news/']]){
    const stub='function get_adjacent_article_post($dir){$id=$dir==="previous"?'+prev+':'+next+';return $id?(object)["ID"=>$id]:null;} function get_permalink($id){return "/post/".$id;} function esc_url($s){return $s;} $args=["posts_url"=>'+JSON.stringify(back)+']; ?>';
    const html=execFileSync('php',['-r',stub+part],{encoding:'utf8'});
    assert.equal(html.includes('class="prev"'),Boolean(prev));
    assert.equal(html.includes('class="next"'),Boolean(next));
    assert.equal(html.includes('class="back"'),Boolean(back));
    assert.equal((html.match(/<a\s+class=/g)||[]).length,Number(Boolean(prev))+Number(Boolean(next))+Number(Boolean(back)));
    if(!prev&&!next&&back)assert.match(html,/<nav[^>]*>\s*<a class="back"[^>]*>[\s\S]*?<\/a>\s*<\/nav>/);
    if(!prev&&!next&&!back)assert.equal(html,'');
    else assert.match(html,/aria-hidden="true"/);
  }
  const css=read('css/project/news_single.css');
  assert.match(css,/min-height: calc\(50 \* var\(--to-rem-func\)\)/);
  assert.match(css,/overflow-wrap: anywhere/);
  assert.match(css,/:focus-visible/);
  assert.match(css,/\.back\s*\{[\s\S]*?transition: background-color var\(--transition-duration\), color var\(--transition-duration\);\s*@media \(prefers-reduced-motion: reduce\)\s*\{\s*transition: none;/);
  assert.doesNotMatch(css,/white-space:\s*nowrap|(?<!min-)height:\s*calc\(50/);
});


test('single return link occupies the first grid row without a phantom mobile row',()=>{
  const css=read('css/project/news_single.css');
  assert.match(css,/\.back\s*\{\s*grid-column: 1 \/ -1;\s*grid-row: 2;[\s\S]*?&:only-child\s*\{\s*grid-row: 1;\s*\}/);
  assert.match(css,/\.prev\s*\{\s*grid-column: 1;\s*grid-row: 1/);
  assert.match(css,/\.next\s*\{\s*grid-column: 2;\s*grid-row: 1/);
  assert.match(css,/\.back\s*\{[\s\S]*?@media \(calc\(768 \* \(1 \/ 16 \* 1rem\)\) <= width\)\s*\{\s*grid-column: 2;\s*grid-row: 1;\s*\}/);
  assert.match(css,/gap: calc\(40 \* var\(--to-rem-func\)\) calc\(16 \* var\(--to-rem-func\)\)/);
});

test('detail list return follows actual WordPress Reading settings without fabricating a destination', () => {
  const part = read('template-parts/_news-single.php');
  const cases = [
    [['posts', 5, '/school/', 'publish'], 0, '/school/'],
    [['posts', 0, '/', 'publish'], 0, '/'],
    [['page', 5, '/news/?a=1&b=2', 'publish'], 5, '/news/?a=1&amp;b=2'],
    [['page', 0, '/', 'publish'], 0, ''],
    [['page', 1, '/', 'publish'], 0, ''],
    [['page', 5, '/news/', 'draft'], 0, ''],
    [['page', 5, 'javascript:alert(1)', 'publish'], 0, ''],
    [['posts', 5, 'javascript:alert(1)', 'publish'], 0, '']
  ];
  const stub = '$fixture=json_decode($argv[1],true); function get_option($k){global $fixture;return ["show_on_front"=>$fixture[0],"page_for_posts"=>$fixture[1],"page_on_front"=>1][$k];} function home_url($p){global $fixture;return $fixture[2];} function get_post_type($id){return "page";} function get_post_status($id){global $fixture;return $fixture[3];} function get_permalink($id){global $fixture;return $fixture[2];} function esc_url($s){return str_starts_with($s,"javascript:")?"":htmlspecialchars($s,ENT_QUOTES);} function esc_attr($s){return htmlspecialchars($s,ENT_QUOTES);} function get_the_time($f){return "2026-12-02";} function get_the_modified_date($f){return "2026-12-02";} function the_time($f){echo "2026-12-02";} function the_title(){echo "Test";} function the_content(){echo "Body";} function post_password_required(){return false;} function get_template_part($p,$n=null,$a=[]){echo "<!--".$p." ".json_encode($a,JSON_UNESCAPED_SLASHES)."-->";} ?>';
  for (const [fixture, id, url] of cases) {
    const html = execFileSync('php', ['-r', stub + part, JSON.stringify(fixture)], {encoding:'utf8'});
    const pager = JSON.parse(html.match(/<!--template-parts\/_news-single-pager (.*?)-->/)[1]);
    const context = JSON.parse(html.match(/<!--template-parts\/_breadCrumb (.*?)-->/)[1]);
    assert.equal(pager.posts_url, url, JSON.stringify(fixture));
    assert.equal(context.posts_page_id, id);
    assert.equal(context.posts_page_url, url);
  }
});
