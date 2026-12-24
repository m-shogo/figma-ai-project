import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const project = p => new URL('../' + p, import.meta.url);
const render = (...args) => execFileSync('php', [fileURLToPath(project('qa/render-course-preschool-qa.php')), ...args], {encoding: 'utf8'});
const count = (html, pattern) => [...html.matchAll(pattern)].length;
test('all six actual preschool parts render with isolated QA-only missing data', () => {
  for (const p of ['_intro.php', '_features.php', '_schedule.php', '_annual.php', '_timetable.php', '_faq.php', '_cta.php', 'preschool-content.php', 'preschool-acf.php']) {
    execFileSync('php', ['-l', fileURLToPath(project('theme/template-parts/course/' + p))]);
  }
  execFileSync('php', ['-l', fileURLToPath(project('theme/templates/template-course.php'))]);
  const html = render();
  assert.equal(count(html, /<h1\b/g), 1);
  assert.equal(count(html, /class="jwsnj_courseIntro_copy"/g), 1);
  assert.equal(count(html, /<h2\b/g), 6);
  assert.equal(count(html, /<details\b/g), 6);
  assert.equal(count(html, /<details[^>]* open>/g), 1);
  assert.equal(count(html, /class="jwsnj_courseSchedule_entry"/g), 8);
  assert.equal(count(html, /class="jwsnj_courseAnnual_event"/g), 4);
  assert.equal(count(html, /class="jwsnj_courseAnnual_row"/g), 0);
  assert.match(html, /class="jwsnj_courseTimetable"/);
  assert.match(html, /class="jwsnj_courseTimetable_title">時間割<\/h2>/);
  assert.equal(count(html, /class="jwsnj_courseTimetable_item"/g), 5);
  assert.equal(count(html, /jwsnj_courseTimetable_photos/g), 1);
  assert.doesNotMatch(html, /jwsnj_courseAnnual_editor|ブロックエディタ確認本文|the_content/);
  assert.equal(count(html, /class="jwsnj_courseAnnual_label is-large"/g), 1);
  assert.match(html, /class="jwsnj_courseAnnual_label is-large">秋祭り<\/h3>/);
  assert.equal(count(html, /class="jwsnj_courseFeatures_card wp-block-group"/g), 3);
  assert.equal(count(html, /class="jwsnj_courseSchedule_photo"/g), 4);
  assert.match(html, /href="\/qa\/admission"/);
  const courseSources = [...html.matchAll(/src="(\/images\/course\/[^"]+)"/g)].map(m=>m[1]);
  assert.equal(courseSources.length,18);
  assert.equal(new Set(courseSources).size,16);
  assert.doesNotMatch(html, /__course-qa-image/);
  for (const name of new Set(courseSources)) {
    const theme = readFileSync(project('theme' + name));
    const source = readFileSync(project('src' + name));
    assert.ok(theme.length>0 && theme.equals(source));
  }
  assert.match(html, /aria-current="page"/);
  assert.match(html, /海外で暮らす子どもたちの、<br>\n<span>心とことばの成長<\/span>を支えます。/);
  assert.match(html, /楽しみながら、ことばの力と豊かな心を育みます。/);
});
test('official-only data contains no QA assets, links or invented answers and honors password gate', () => {
  const html = render('--official-only');
  assert.equal(count(html, /<details\b/g), 1);
  for (const name of ['ico_flow.svg', 'ico_fee.svg']) {
    assert.ok(readFileSync(project('theme/images/top/' + name)).length > 0);
    assert.ok(html.includes('src="/images/top/' + name + '"'));
  }
  assert.doesNotMatch(html, /__course-qa-image|表示検証専用|href="\/qa\/(?:admission|contact)"|href=""/);
  assert.equal(count(html, /jwsnj_courseApplicants_button[\s\S]*?<a\b[^>]*\bhref=/g), 0);
  const protectedHtml = render('--password');
  assert.equal(count(protectedHtml, /<h1\b/g), 1);
  assert.match(protectedHtml, /type="password"/);
  assert.doesNotMatch(protectedHtml, /jwsnj_courseIntro_inner|<details\b/);
});
test('preschool ACF group exposes only the Human-approved editor fields', () => {
  const group = JSON.parse(readFileSync(project('theme/acf/json/group_jwsnj_course_preschool.json'), 'utf8'));
  assert.equal(group.key, 'group_jwsnj_course_preschool');
  assert.deepEqual(group.location, [[{param:'page_template', operator:'==', value:'templates/template-course.php'}]]);
  assert.deepEqual(group.fields.map(field => field.name), [
    'course_preschool_mv_visible',
    'course_preschool_mv_heading',
    'course_preschool_mv_heading_en',
    'course_preschool_mv_lead',
    'course_preschool_mv_description',
    'course_preschool_mv_grades',
    'course_preschool_mv_links',
    'course_preschool_mv_photo',
    'course_preschool_features_visible',
    'course_preschool_features_title',
    'course_preschool_features_cards',
    'course_preschool_schedule_visible',
    'course_preschool_schedule_title',
    'course_preschool_schedule_entries',
    'course_preschool_schedule_note',
    'course_preschool_schedule_photos',
    'course_preschool_annual_visible',
    'course_preschool_annual_title',
    'course_preschool_annual_title_en',
    'course_preschool_annual_description',
    'course_preschool_annual_cards',
    'course_preschool_timetable_visible',
    'course_preschool_timetable_title',
    'course_preschool_timetable_items',
    'course_preschool_timetable_photos',
    'course_preschool_faq_visible',
    'course_preschool_faq_items',
    'course_preschool_cta_visible',
    'course_preschool_cta_title',
    'course_preschool_cta_buttons',
  ]);
  for (const name of [
    'course_preschool_mv_visible',
    'course_preschool_features_visible',
    'course_preschool_schedule_visible',
    'course_preschool_annual_visible',
    'course_preschool_timetable_visible',
    'course_preschool_faq_visible',
    'course_preschool_cta_visible',
  ]) {
    const field = group.fields.find(item => item.name === name);
    assert.equal(field.type, 'true_false');
    assert.equal(field.default_value, 1);
    assert.equal(field.ui_on_text, '表示する');
    assert.equal(field.ui_off_text, '表示しない');
  }
  const lead = group.fields.find(field => field.name === 'course_preschool_mv_lead');
  assert.equal(lead.type, 'textarea');
  const faq = group.fields.find(field => field.name === 'course_preschool_faq_items');
  assert.equal(faq.sub_fields.find(field => field.name === 'answer').type, 'wysiwyg');
  const photos = group.fields.find(field => field.name === 'course_preschool_timetable_photos');
  assert.equal(photos.max, 2);
  assert.deepEqual(photos.sub_fields.map(field => field.name), ['img']);
  const items = group.fields.find(field => field.name === 'course_preschool_timetable_items');
  assert.deepEqual(items.sub_fields.map(field => field.name), ['text']);
  const scheduleNote = group.fields.find(field => field.name === 'course_preschool_schedule_note');
  assert.equal(scheduleNote.type, 'wysiwyg');
  assert.equal(scheduleNote.toolbar, 'full');
  assert.equal(scheduleNote.media_upload, 0);
  const links = group.fields.find(field => field.name === 'course_preschool_mv_links');
  assert.deepEqual(links.sub_fields.map(field => field.name), ['icon', 'title', 'url', 'target']);
  assert.equal(group.title, 'コース内容');
  const buttons = group.fields.find(field => field.name === 'course_preschool_cta_buttons');
  assert.deepEqual(buttons.sub_fields.map(field => field.name), ['title', 'url', 'target', 'color']);
  assert.equal(buttons.sub_fields.find(field => field.name === 'url').type, 'text');
  assert.deepEqual(buttons.sub_fields.find(field => field.name === 'color').choices, {contact: '青緑', admission: 'コーラル'});
  for (const field of group.fields) {
    if (['text', 'textarea', 'wysiwyg'].includes(field.type)) {
      assert.equal(field.default_value, '', field.name);
    }
  }
});
test('empty preschool ACF does not restore Figma copy or theme fallback images', () => {
  const php = [
    'define("ABSPATH", __DIR__);',
    'function get_field($name){return null;}',
    'function get_theme_file_uri($path){return "/".$path;}',
    '$course = require $argv[1];',
    'require $argv[2];',
    'echo json_encode(jwsnj_preschool_apply_acf($course), JSON_UNESCAPED_UNICODE);',
  ].join(' ');
  const applied = JSON.parse(execFileSync('php', [
    '-r',
    php,
    fileURLToPath(project('theme/template-parts/course/preschool-content.php')),
    fileURLToPath(project('theme/template-parts/course/preschool-acf.php')),
  ], {encoding: 'utf8'}));
  assert.equal(applied.intro.heading, '');
  assert.equal(applied.intro.lead, '');
  assert.equal(applied.intro.photo, '');
  assert.deepEqual(applied.intro.grades, []);
  assert.deepEqual(applied.features.cards, []);
  assert.deepEqual(applied.schedule.entries, []);
  assert.equal(applied.schedule.note, '');
  assert.deepEqual(applied.annual.events, []);
  assert.equal(applied.timetable.heading, '');
  assert.deepEqual(applied.timetable.items, []);
  assert.deepEqual(applied.timetable.photos, []);
  assert.deepEqual(applied.faq.items, []);
  assert.equal(applied.cta.heading, '');
  assert.deepEqual(applied.cta.links, []);
  assert.equal(applied.cta.description.includes('入学・編入に関する手続き'), true);
  const adapter = readFileSync(project('theme/template-parts/course/preschool-acf.php'), 'utf8');
  assert.match(adapter, /jwsnj_preschool_empty_acf_slots/);
  assert.doesNotMatch(adapter, /Empty values keep the current Figma copy/);
  assert.doesNotMatch(adapter, /\$item\['open'\]\s*=\s*true/);
  const intro = readFileSync(project('theme/template-parts/course/_intro.php'), 'utf8');
  assert.doesNotMatch(intro, /PRESCHOOL/);
  const features = readFileSync(project('theme/template-parts/course/_features.php'), 'utf8');
  assert.doesNotMatch(features, /幼児部の特長/);
  const annual = readFileSync(project('theme/template-parts/course/_annual.php'), 'utf8');
  assert.doesNotMatch(annual, /年間行事|ANNUAL EVENT/);
  const timetable = readFileSync(project('theme/template-parts/course/_timetable.php'), 'utf8');
  assert.doesNotMatch(timetable, /時間割/);
  const schedule = readFileSync(project('theme/template-parts/course/_schedule.php'), 'utf8');
  assert.doesNotMatch(schedule, /幼児部の一日/);
});
test('new course overrides the legacy body minimum and adapts link columns to text size', () => {
  const intro = readFileSync(project('theme/css/project/course_intro.css'), 'utf8');
  assert.match(intro, /body:has\(\.jwsnj_coursePreschool\)\s*\{\s*min-width: 0/);
  assert.match(intro, /repeat\(auto-fit, minmax\(min\(100%, calc\(150 \* var\(--to-rem-func\)\)\), 1fr\)\)/);
  const breadcrumb = readFileSync(project('theme/css/project/news_archive.css'), 'utf8');
  assert.match(breadcrumb, /\.jwsnj_courseIntro \{[\s\S]*?\.jwsnj_breadCrumb_homeIcon/);
  assert.doesNotMatch(intro, /white-space:\s*nowrap/);
  const featuresCss = readFileSync(project('theme/css/project/course_features.css'), 'utf8');
  assert.match(featuresCss, /h3\.jwsnj_courseFeatures_title\.wp-block-heading \{[\s\S]*align-items: flex-start;/);
  assert.match(featuresCss, /padding-block-start: max\(0px, calc\(\(30 \* var\(--to-rem-func\) - 1\.5em\) \/ 2\)\);/);
  assert.match(intro, /\.jwsnj_courseIntro_copy\s*\{\s*display: contents;/);
  assert.doesNotMatch(intro, /grid-row:\s*1\s*\/\s*span\s*5/);
  assert.match(intro, /aspect-ratio: 335 \/ 240/);
  assert.match(intro, /aspect-ratio: 440 \/ 460/);
  assert.match(intro, /\.jwsnj_courseIntro_photo[\s\S]*object-fit: cover/);
});
test('preschool page prints ACF timetable in the former editor slot and keeps 0/1/2 photos', () => {
  const html = render();
  assert.match(html, /class="jwsnj_courseTimetable"/);
  assert.doesNotMatch(html, /jwsnj_courseAnnual_editor|the_content\(/);
  const one = render('--photos1');
  assert.match(one, /data-count="1"/);
  assert.equal(count(one, /jwsnj_courseTimetable_photos[\s\S]*?<img /g), 1);
  const none = render('--photos0');
  assert.match(none, /is-textOnly/);
  assert.doesNotMatch(none, /jwsnj_courseTimetable_photos/);
  const timetableCss = readFileSync(project('theme/css/project/course_timetable.css'), 'utf8');
  assert.match(timetableCss, /\.jwsnj_courseTimetable_photos\[data-count="1"\] > img \{\s*width: 100%;/);
  assert.doesNotMatch(timetableCss, /data-count="1"[\s\S]*max-width: calc\(268/);
  assert.match(timetableCss, /\.jwsnj_courseTimetable_body\.is-textOnly \.jwsnj_courseTimetable_list \{[\s\S]*width: 100%;/);
  const long = render('--long');
  assert.match(long, /長文確認/);
  const template = readFileSync(project('theme/templates/template-course.php'), 'utf8');
  assert.match(template, /_timetable|_annual/);
  assert.match(template, /jwsnj_preschool_timetable_has_content/);
  assert.doesNotMatch(template, /the_content\(|_editor|has_editor_content/);
  assert.doesNotMatch(readFileSync(project('theme/template-parts/course/_annual.php'), 'utf8'), /the_content\(/);
});
