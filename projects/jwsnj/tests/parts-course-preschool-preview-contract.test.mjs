import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, copyFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const project = p => fileURLToPath(new URL('../' + p, import.meta.url));
const script = 
'define("ABSPATH", __DIR__);' +
'$case = json_decode($argv[3], true, 512, JSON_THROW_ON_ERROR); $registered = null;' +
'function wp_get_environment_type() { return $GLOBALS["case"]["environment"]; }' +
'function wp_parse_url($url,$component) { return parse_url($url,$component); }' +
'function home_url() { return $GLOBALS["case"]["home"]; }' +
'function is_page_template($template) { return $template === $GLOBALS["case"]["template"]; }' +
'function post_password_required() { return $GLOBALS["case"]["protected"]; }' +
'function get_theme_file_uri($path) { return "/theme/" . $path; }' +
'function content_url($path) { return "/wp-content/" . $path; }' +
'function add_filter($hook,$callback) { if ($hook !== "jwsnj_preschool_content") throw new RuntimeException("unexpected hook"); $GLOBALS["registered"] = $callback; }' +
'$_GET = $case["query"]; $course = require $argv[2];' +
'if (!empty($case["unsetIntro"])) unset($course["intro"]["photo"]);' +
'require $argv[1];' +
'if ($case["official"]) { require_once dirname($argv[1]) . "/jwsnj-preschool-preview/fixture.php"; $course = jwsnj_preschool_preview_data($course, static fn($name) => "/official/" . $name); }' +
'$result = $registered ? $registered($course) : $course;' +
'echo json_encode(["registered" => $registered !== null, "before" => $course, "after" => $result], JSON_THROW_ON_ERROR);';

const invoke = overrides => {
  const dir = mkdtempSync(join(tmpdir(), 'jwsnj-course-preview-'));
  try {
    const plugin = join(dir, '91-preschool-preview-qa.php');
    const fixtureDir = join(dir, 'jwsnj-preschool-preview');
    mkdirSync(fixtureDir);
    copyFileSync(project('qa/course-preschool-preview-mu.php'), plugin);
    copyFileSync(project('qa/course-preschool-preview/fixture.php'), join(fixtureDir, 'fixture.php'));
    const options = {
      environment:'local', home:'http://127.0.0.1:8088',
      template:'templates/template-course-preschool.php',
      protected:false, query:{jwsnj_preschool_preview:'1'}, official:false,
      ...overrides,
    };
    return JSON.parse(execFileSync('php', ['-r',script,plugin,project('theme/template-parts/course/preschool-content.php'),JSON.stringify(options)],{encoding:'utf8'}));
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
};

test('preschool preview adapter refuses nonlocal environment and non-loopback site', () => {
  for (const options of [
    {environment:'production'}, {environment:'staging'}, {environment:'development'},
    {home:'https://school.example'}, {home:'http://127.0.0.1.example'},
    {home:'http://localhost.example'}
  ]) {
    const r = invoke(options);
    assert.equal(r.registered,false,JSON.stringify(options));
    assert.deepEqual(r.after,r.before);
  }
});

test('preschool preview adapter requires explicit scalar flag, correct template and unprotected page', () => {
  for (const options of [
    {query:{}}, {query:{jwsnj_preschool_preview:'0'}},
    {query:{jwsnj_preschool_preview:1}}, {query:{jwsnj_preschool_preview:['1']}},
    {template:'templates/template-course.php'}, {protected:true},
  ]) {
    const r = invoke(options);
    assert.equal(r.registered,true);
    assert.deepEqual(r.after,r.before,JSON.stringify(options));
  }
});

test('preschool preview fills only missing media in local opt-in and preserves actual content', () => {
  for (const home of ['http://127.0.0.1:8088','http://localhost:8088']) {
    const r = invoke({home});
    assert.equal(r.registered,true);
    const {intro,features,schedule,annual,cta,faq} = r.after;
    const slots = [intro.photo,features.badge,...features.cards.map(c=>c.src),
      ...schedule.photos.map(p=>p.src),...annual.events.map(e=>e.src),
      cta.background];
    assert.equal(slots.length,14);
    assert.equal(new Set(slots).size,14);
    assert.equal(annual.photos, undefined);
    assert.ok(slots.every(src=>src.startsWith('/theme/images/course/')));
    assert.deepEqual(r.after,r.before);
    assert.deepEqual(intro.links,r.before.intro.links);
    assert.deepEqual(cta.links,r.before.cta.links);
    assert.deepEqual(faq,r.before.faq);
  }
  const missing = invoke({unsetIntro:true});
  assert.match(missing.after.intro.photo,/\/intro\.svg$/);
  assert.equal(missing.after.features.badge,missing.before.features.badge);
  // Simulate every source becoming official; the same real fixture callback
  // must leave the entire data object intact instead of overriding new sources.
  const r = invoke({official:true});
  assert.deepEqual(r.after,r.before);
});
