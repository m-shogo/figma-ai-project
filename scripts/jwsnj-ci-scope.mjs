#!/usr/bin/env node
// Map changed jwsnj files to the CI jobs that must run.
// Shared owners expand the set. Unrelated runtime suites stay off.
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const JOBS = [
  'form', 'nav', 'gallery', 'boxes', 'tables', 'heading',
  'blocks', 'editor', 'news', 'fiscal', 'preschool',
  'css_static', 'css_probe', 'button_probe',
];

const SHARED_ALL = [
  /^projects\/jwsnj\/theme\/css\/style\.css$/,
  /^projects\/jwsnj\/theme\/css\/all\.min\.css$/,
  /^projects\/jwsnj\/theme\/css\/add\.css$/,
  /^projects\/jwsnj\/theme\/css\/base\//,
  /^projects\/jwsnj\/theme\/css\/global\//,
  /^projects\/jwsnj\/theme\/css\/layout\/global_wrapper\.css$/,
  /^projects\/jwsnj\/theme\/css\/layout\/global_inner\.css$/,
  /^projects\/jwsnj\/theme\/css\/layout\/global_contents\.css$/,
  /^projects\/jwsnj\/theme\/functions\.php$/,
  /^projects\/jwsnj\/theme\/inc\/css-assets\.php$/,
  /^\.github\/workflows\/jwsnj-formidable-runtime\.yml$/,
  /^\.github\/workflows\/jwsnj-css-quality\.yml$/,
  /^\.github\/workflows\/jwsnj-course-preschool-runtime\.yml$/,
  /^\.github\/actions\/jwsnj-runtime-qa-setup\//,
  /^scripts\/jwsnj-ci-scope\.mjs$/,
];

const RULES = [
  { jobs: ['form'], css: [], test: /(?:theme\/(?:css\/wordpress\/form\.css|js\/(?:form|file-link-icons|editor-file-link-icons)\.js|inc\/(?:form|front)\.php|templates\/template-form\.php|template-parts\/_head_contents\.php)|qa\/(?:formidable-browser-qa\.mjs|form-render-shortcode\.php|seed-css-form-qa\.php))$/ },
  { jobs: ['nav'], css: ['header'], test: /(?:theme\/(?:js\/common\.js|inc\/menu\.php|page\.php|404\.php|sidebar\.php|templates\/template-sidebar\.php|template-parts\/(?:_header|_footer|_breadCrumb|_sp-fixed-cta)\.php|css\/layout\/global_(?:header|navigation|footer)\.css)|qa\/(?:navigation-browser-qa\.mjs|seed-navigation-qa\.php))$/ },
  { jobs: ['gallery'], css: [], test: /(?:theme\/css\/(?:blocks\/wp-(?:block-(?:gallery|image|media-text)-style|lightbox-overlay)\.css|module\/module_zoom-button\.css)|qa\/(?:parts-gallery-browser-qa\.mjs|seed-parts-gallery-qa\.php))$/ },
  { jobs: ['boxes'], css: [], test: /(?:theme\/css\/blocks\/wp-block-(?:columns|group|hidden)-style\.css|qa\/(?:parts-text-boxes-browser-qa\.mjs|seed-parts-text-boxes-qa\.php|fixtures\/parts-catalog-text-boxes\.html))$/ },
  { jobs: ['tables'], css: [], test: /(?:theme\/(?:css\/(?:blocks\/wp-block-table-style\.css|module\/module_table\.css)|js\/table-scroll-hint\.js)|qa\/(?:parts-tables-browser-qa\.mjs|seed-parts-tables-qa\.php|fixtures\/parts-catalog-tables\.html))$/ },
  { jobs: ['heading'], css: [], test: /(?:theme\/css\/blocks\/wp-block-heading-style\.css|qa\/(?:native-heading-support-browser-qa\.mjs|seed-native-heading-support-qa\.php))$/ },
  { jobs: ['blocks'], css: [], test: /(?:theme\/(?:page\.php|css\/blocks\/wp-block-(?:text|list|buttonLink|details|inPageLink)-style\.css)|qa\/(?:native-parts-|native-details-|native-text-list-support-browser|inpage-|seed-native-parts|seed-inpage|seed-native-text-list|fixtures\/parts-catalog-native))/ },
  { jobs: ['editor'], css: [], test: /(?:theme\/(?:inc\/(?:field|editor)\.php|css\/editor-)|qa\/(?:native-parts-editor-qa\.mjs|native-text-list-support-editor-qa\.mjs))$/ },
  { jobs: ['news'], css: ['news'], test: /(?:theme\/(?:template-parts\/(?:_top-news|_list-news_article|_label-category|_news-)|css\/project\/(?:top_news|news_)|css\/module\/module_news|front-page\.php|archive\.php|single\.php)|qa\/(?:top-news-browser-qa\.mjs|seed-top-news-qa\.php))$/ },
  { jobs: ['fiscal'], css: ['news'], test: /(?:theme\/(?:archive\.php|css\/project\/news_archive\.css|template-parts\/_news-archive)|qa\/(?:fiscal-archive-qa\.mjs|seed-fiscal-qa\.php))$/ },
  { jobs: ['preschool'], css: ['course'], preschool: 'full', test: /(?:theme\/(?:templates\/template-course\.php|template-parts\/course\/|css\/project\/course_|acf\/json\/group_jwsnj_course_preschool\.json)|qa\/(?:course-preschool|seed-course-preschool|render-course-preschool))/ },
  { jobs: ['preschool'], css: ['header', 'footer'], preschool: 'chrome', test: /(?:theme\/(?:js\/common\.js|inc\/menu\.php|template-parts\/(?:_header|_footer|_breadCrumb)\.php|css\/layout\/global_(?:header|navigation|footer)\.css|css\/blocks\/wp-block-details-style\.css))$/ },
  { jobs: ['css_static'], css: [], test: /(?:theme\/css\/|qa\/(?:css-browser-probe|button-link-state-probe)\.mjs|scripts\/css-token-|config\/stylelint-native-css\.mjs)/ },
  { jobs: ['button_probe'], css: [], test: /(?:theme\/css\/blocks\/wp-block-buttonLink-style\.css|qa\/button-link-state-probe\.mjs)$/ },
  { jobs: ['css_probe'], css: ['mv'], test: /theme\/css\/(?:project\/top_mainVisual\.css|module\/global_mainVisual\.css)$/ },
  { jobs: ['css_probe'], css: ['cta'], test: /theme\/template-parts\/_sp-fixed-cta\.php$/ },
  { jobs: ['css_probe'], css: ['footer'], test: /theme\/(?:css\/layout\/global_footer\.css|template-parts\/_footer\.php)$/ },
  { jobs: ['css_probe'], css: ['header'], test: /theme\/(?:css\/layout\/global_header\.css|template-parts\/_header\.php)$/ },
  { jobs: ['css_probe'], css: ['about'], test: /theme\/(?:css\/project\/top_about\.css|template-parts\/_top-about)/ },
  { jobs: ['css_probe'], css: ['notice'], test: /theme\/(?:css\/project\/top_notice\.css|template-parts\/_top-notice\.php)$/ },
  { jobs: ['css_probe'], css: ['applicants'], test: /theme\/css\/project\/top_applicants\.css$/ },
  { jobs: ['css_probe'], css: ['banner'], test: /theme\/css\/project\/top_banner\.css$/ },
  { jobs: ['css_probe'], css: ['course'], test: /theme\/css\/project\/course_/ },
  { jobs: ['css_probe'], css: ['all'], test: /qa\/css-browser-probe\.mjs$/ },
];

const emptyScope = () => ({
  full: false,
  incremental: false,
  preschool_mode: '',
  css_scopes: [],
  jobs: Object.fromEntries(JOBS.map((job) => [job, false])),
});

const enableAll = (scope) => {
  scope.full = true;
  scope.preschool_mode = 'full';
  scope.css_scopes = ['all'];
  for (const job of JOBS) scope.jobs[job] = true;
  return scope;
};

const matches = (file, pattern) => pattern.test(file.replaceAll('\\', '/'));

export function scopeFromFiles(files, { full = false, incremental = false } = {}) {
  const scope = emptyScope();
  scope.incremental = incremental;
  if (full) return enableAll(scope);

  const normalized = [...new Set(files.map((file) => file.replaceAll('\\', '/')))];
  if (normalized.some((file) => SHARED_ALL.some((pattern) => pattern.test(file)))) {
    return enableAll(scope);
  }

  const cssScopes = new Set();
  let preschoolMode = '';
  for (const file of normalized) {
    for (const rule of RULES) {
      if (!matches(file, rule.test)) continue;
      for (const job of rule.jobs) scope.jobs[job] = true;
      for (const css of rule.css) cssScopes.add(css);
      if (rule.preschool === 'full') preschoolMode = 'full';
      else if (rule.preschool === 'chrome' && preschoolMode !== 'full') preschoolMode = 'chrome';
    }
    if (/^projects\/jwsnj\/theme\/css\/.+\.css$/.test(file)) scope.jobs.css_static = true;
  }

  if (scope.jobs.css_probe) {
    if (cssScopes.has('all') || cssScopes.size === 0) scope.css_scopes = ['all'];
    else scope.css_scopes = ['foundation', ...cssScopes];
  }
  if (scope.jobs.preschool) scope.preschool_mode = preschoolMode || 'full';
  return scope;
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

const diffFiles = (range) => git('diff', '--name-only', range).split('\n').filter(Boolean);

export function changedFilesFromGitHub(env = process.env) {
  const eventName = env.GITHUB_EVENT_NAME || '';
  if (eventName === 'workflow_dispatch') {
    return { full: true, incremental: false, files: [] };
  }
  if (eventName !== 'pull_request' || !env.GITHUB_EVENT_PATH) {
    return { full: true, incremental: false, files: [] };
  }
  const payload = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8'));
  const head = payload.pull_request?.head?.sha || env.GITHUB_SHA;
  const base = payload.pull_request?.base?.sha;
  const before = payload.before;
  if (payload.action === 'synchronize' && before && !/^0+$/.test(before) && head) {
    return { full: false, incremental: true, files: diffFiles(`${before}..${head}`) };
  }
  if (base && head) return { full: false, incremental: false, files: diffFiles(`${base}...${head}`) };
  return { full: true, incremental: false, files: [] };
}

export function toGitHubOutput(scope) {
  const lines = [
    `full=${scope.full}`,
    `incremental=${scope.incremental}`,
    `preschool_mode=${scope.preschool_mode}`,
    `css_scopes=${scope.css_scopes.join(',')}`,
    ...JOBS.map((job) => `${job}=${scope.jobs[job]}`),
    `parts=${scope.jobs.gallery || scope.jobs.boxes || scope.jobs.tables || scope.jobs.heading}`,
  ];
  return `${lines.join('\n')}\n`;
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  const args = process.argv.slice(2);
  let scope;
  if (args[0] === '--full') scope = scopeFromFiles([], { full: true });
  else if (args[0] === '--files') scope = scopeFromFiles(args.slice(1));
  else {
    const changed = changedFilesFromGitHub();
    scope = scopeFromFiles(changed.files, changed);
  }
  const output = toGitHubOutput(scope);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, output);
  process.stdout.write(output);
}
