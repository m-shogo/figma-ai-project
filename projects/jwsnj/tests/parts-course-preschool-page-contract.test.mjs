import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const project = p => new URL('../' + p, import.meta.url);
const render = (...args) => execFileSync('php', [fileURLToPath(project('qa/render-course-preschool-qa.php')), ...args], {encoding: 'utf8'});
const count = (html, pattern) => [...html.matchAll(pattern)].length;
test('all six actual preschool parts render with isolated QA-only missing data', () => {
  for (const p of ['_intro.php', '_features.php', '_schedule.php', '_annual.php', '_faq.php', '_cta.php', 'preschool-content.php']) {
    execFileSync('php', ['-l', fileURLToPath(project('theme/template-parts/course/' + p))]);
  }
  execFileSync('php', ['-l', fileURLToPath(project('theme/templates/template-course-preschool.php'))]);
  const html = render();
  assert.equal(count(html, /<h1\b/g), 1);
  assert.equal(count(html, /class="jwsnj_courseIntro_copy"/g), 1);
  assert.equal(count(html, /<h2\b/g), 5);
  assert.equal(count(html, /<details\b/g), 6);
  assert.equal(count(html, /<details[^>]* open>/g), 1);
  assert.equal(count(html, /class="jwsnj_courseSchedule_entry"/g), 8);
  assert.equal(count(html, /class="jwsnj_courseAnnual_event"/g), 4);
  assert.equal(count(html, /class="jwsnj_courseAnnual_row"/g), 5);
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
  assert.match(html, /楽しみながら、<br class="jwsnj_courseIntro_descriptionBreak">ことばの力と豊かな心を育みます。/);
});
test('official-only data contains no QA assets, links or invented answers and honors password gate', () => {
  const html = render('--official-only');
  assert.equal(count(html, /<details\b/g), 1);
  for (const name of ['ico_flow.svg', 'ico_fee.svg']) {
    assert.ok(readFileSync(project('theme/images/top/' + name)).length > 0);
    assert.ok(html.includes('src="/images/top/' + name + '"'));
  }
  assert.doesNotMatch(html, /__course-qa-image|表示検証専用|href="\/qa\/(?:admission|contact)"|href=""/);
  const protectedHtml = render('--password');
  assert.equal(count(protectedHtml, /<h1\b/g), 1);
  assert.match(protectedHtml, /type="password"/);
  assert.doesNotMatch(protectedHtml, /jwsnj_courseIntro_inner|<details\b/);
});
test('new course overrides the legacy body minimum and adapts link columns to text size', () => {
  const intro = readFileSync(project('theme/css/project/course_intro.css'), 'utf8');
  assert.match(intro, /body:has\(\.jwsnj_coursePreschool\)\s*\{\s*min-width: 0/);
  assert.match(intro, /repeat\(auto-fit, minmax\(min\(100%, calc\(150 \* var\(--to-rem-func\)\)\), 1fr\)\)/);
  const breadcrumb = readFileSync(project('theme/css/project/news_archive.css'), 'utf8');
  assert.match(breadcrumb, /\.jwsnj_courseIntro \{[\s\S]*?\.jwsnj_breadCrumb_homeIcon/);
  assert.doesNotMatch(intro, /white-space:\s*nowrap/);
  assert.match(intro, /\.jwsnj_courseIntro_copy\s*\{\s*display: contents;/);
  assert.doesNotMatch(intro, /grid-row:\s*1\s*\/\s*span\s*5/);
});
