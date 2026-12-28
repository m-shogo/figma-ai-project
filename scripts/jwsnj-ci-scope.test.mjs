import assert from 'node:assert/strict';
import test from 'node:test';
import { scopeFromFiles } from './jwsnj-ci-scope.mjs';

test('table-only change runs tables and css static, not news or form', () => {
  const scope = scopeFromFiles([
    'projects/jwsnj/theme/css/blocks/wp-block-table-style.css',
    'projects/jwsnj/theme/js/table-scroll-hint.js',
  ]);
  assert.equal(scope.jobs.tables, true);
  assert.equal(scope.jobs.css_static, true);
  assert.equal(scope.jobs.css_probe, false);
  assert.equal(scope.jobs.form, false);
  assert.equal(scope.jobs.news, false);
  assert.equal(scope.jobs.preschool, false);
});

test('footer chrome expands nav, preschool chrome, and footer probe', () => {
  const scope = scopeFromFiles([
    'projects/jwsnj/theme/css/layout/global_footer.css',
    'projects/jwsnj/theme/template-parts/_footer.php',
  ]);
  assert.equal(scope.jobs.nav, true);
  assert.equal(scope.jobs.preschool, true);
  assert.equal(scope.preschool_mode, 'chrome');
  assert.equal(scope.jobs.css_probe, true);
  assert.ok(scope.css_scopes.includes('footer'));
  assert.equal(scope.jobs.form, false);
  assert.equal(scope.jobs.news, false);
});

test('course template runs full preschool only', () => {
  const scope = scopeFromFiles(['projects/jwsnj/theme/templates/template-course.php']);
  assert.equal(scope.jobs.preschool, true);
  assert.equal(scope.preschool_mode, 'full');
  assert.equal(scope.jobs.form, false);
  assert.equal(scope.jobs.nav, false);
});

test('shared style.css runs the full suite', () => {
  const scope = scopeFromFiles(['projects/jwsnj/theme/css/style.css']);
  assert.equal(scope.full, true);
  assert.equal(scope.jobs.form, true);
  assert.equal(scope.jobs.news, true);
  assert.equal(scope.jobs.css_probe, true);
});

test('docs-only follow-up runs nothing expensive', () => {
  const scope = scopeFromFiles(['projects/jwsnj/LEARNINGS.md'], { incremental: true });
  assert.equal(scope.jobs.form, false);
  assert.equal(scope.jobs.css_probe, false);
  assert.equal(scope.jobs.preschool, false);
});
