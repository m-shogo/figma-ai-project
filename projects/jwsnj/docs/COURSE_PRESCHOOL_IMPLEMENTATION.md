# New course preschool — implementation evidence

## Authority / scope

- Current Figma: `GDdZXhlpKbjkcC2uRQjQah` only. PC `664:4816`, SP `825:3917`. No use of superseded file.
- Source base: `ce2931a7ebea20548cbeb91593821d3d1a270198`, includes latest 12/11 Codex theme commit `240521584dfb00cc8536d097ec187c388192dfd9` and both authority decisions. #924 is not merged into so; its CI must be resolved independently.
- Original page presentation first. No new ACF field, schema, URL, post type, production dummy or automatic fixed-page assignment. Existing shared Gutenberg heading/FAQ/button/grade CSS and JS owners and legacy course template are untouched.

## Section inventory

| Section | PC node | SP node | Status |
|---|---|---|---|
| Intro | 842:1953 / 664:4819 | 842:3360 / 825:4212 | Source assembled; image/icons pending |
| Features | 664:4889 | 825:4227 | Source assembled; artwork/badge pending |
| Schedule | 685:5614 | 836:4524 | Source assembled; photos pending |
| Annual events / timetable | 664:5089 | 839:4691 | Source assembled; photos pending |
| FAQ | 664:5123 | 839:4753 | Source assembled; 5 answers absent |
| Applicants CTA | 689:5796 | 839:4904 | Source assembled; background/URLs pending |

## Schedule section

High-fidelity context and screenshot of both PC/SP reviewed. PC max content 960, timeline 400, photos 480, column gap 80, heading to content 56, section padding block 100. SP content 335 at 375, time/dot/text widths 60/9/240 at reference, row gap 24, heading gap 40, section padding block 72, note to photos 48. Color #f0fffe / #2aaab5. PC four staggered images with decoration; SP 2x2. Text is in normal grid flow, line segments are decorative and follow intrinsic row heights. Design time typography PC 24 / SP 16, text PC 16 / SP 15; normal text line heights >=1.3, no nowrap or fixed text height. Heading line-height 1.4 is an implementation choice; verify actual font metrics. Photo 3 exact crop geometry and narrow/intermediate widths need render review.

The component accepts explicit entries, photos, note. The new opt-in original-page template calls all six renderers. Existing course template and assigned pages remain unchanged; no automatic assignment. The page-level data file contains approved Figma text, with image references and ACF deferred. Test fixture only uses design text and a fake URL; it is not used by theme. The timeline line/dot are CSS primitives (not fabricated pictorial artwork).

Asset downloads via the provided Figma URL failed DNS (curl error 6). Exact four photos (PC nodes 803:2803, 803:2800, 803:2797, 803:2794; SP nodes 836:4603, 836:4600, 836:4597, 836:4594) remain unverified/unavailable; no short-lived URL or production placeholder committed. Confirm original bytes and crop before visual acceptance. Section is not visually complete; no actual WordPress or browser pass claimed.

## Acceptance

- PHP lint and isolated render contract via `node --test projects/jwsnj/tests/parts-course-schedule-contract.test.mjs`.
- Actual WP preview: all 8 entries, no malformed rows, four real photos; long copy, one/zero photos, PC/SP/mid-widths and 1080 boundary. Check real font, dot/line alignment, crop/offset, no unintended horizontal scroll, full-page section transitions.
- Page-level source assembly is complete but asset, runtime and visual acceptance remain pending. Human reviews the page before ACF fields are decided. #523/#524 remain open. Do not merge while #924 or relevant checks fail.

## 2026-12-11 follow-up — source assembly and scoped fixes

- PR #925 on `jwsnj/course-preschool-new-design-20261211` retains the latest Codex theme base. #924 static CI passed after isolating fixture variable names, but its original commit still fails Guard for CSS indentation churn and missing ACF approval metadata. The initial clean-history operation was interrupted, then completed using ordinary branch/update/commit operations. Replacement #926 head 84d2a885 has exactly the same final root tree e6cd9d3008f1c991f193b39710056f6902a5ef49 as original #924 head c804d3f; formatting split and existing approved TOP ACF metadata only. No existing branch rewritten or force-pushed. #926 CI pending; #924 and #925 remain unmerged.
- Figma high-fidelity context and rendered screenshot reviewed for all six sections. Features SP max 300 / PC 1040 with 3 columns (320 + 40 gap), illustrations 200×156 within 4:3 card, original art and blossom badge required. FAQ same 32px left inset open/closed on PC/SP, 24px card gap, heading gap SP40/PC48. Reuses `custom_render_details_block`, existing native details motion and group styles. Five closed FAQ answers were not exposed by Figma; their exact questions are retained in data but not rendered as empty interactive controls. Only the visible answer is currently rendered/open; this is not final content.
- Annual PC width840, 2×400 cards, gap40/48; SP 32px inset, vertical cards; label overlay and flexible timetable rows, 2 photo slots. Intro mobile heading and lead then photo then description; PC 520/440 columns, 80 gap, marker follows highlighted phrase, grades reuse native group styles. CTA PC960 / SP315 inner, 32 gap, shared large button owner with local teal/coral variants and conditional href; background crop values taken from Figma, source image still absent. No fabricated illustrations, image paths, URL or answers.
- New explicit `templates/template-course-preschool.php` calls six template parts using `template-parts/course/preschool-content.php`. No automatic assignment, slug, new ACF JSON or old course template change. Protected pages retain password form.
- Local isolated PHP lint passed on exact Git-blob-matched schedule (80a7b2c), FAQ (4483594), features (4c6d449). 12 targeted isolated PHP checks passed (valid/invalid input, empty output, escaping, shared details callback, initial open state, missing artwork). Not full WP/browser QA. New annual, intro, CTA, data and page template lint/runtime acceptance remain to be checked separately. New parts test files added; no full CI pass claim. #925 originally passed Guard/Audit only; latest head needs recheck.
- Next: get actual Figma exports and compare local asset bytes/crop, complete 5 FAQ answers when supplied, check real WP template assignment, all six sections at SP375, narrow/intermediate widths, 1080 boundary, PC1380 and actual browser, text stress, keyboard/hover/reduced motion. Verify shared cascade, overall spacing, 1 H1, mobile/desktop layout and no fake links. Review complete page with Human before any ACF changes.

## 2026-12-11 follow-up — responsive correction and full-page QA

- Latest #926 initial CI: Guard, REF001, static and CSS browser succeeded. Disposable WordPress run 48728685082 initially failed navigation due to a local REST stamp access-control error. Retried the failed job only; navigation and subsequent Group/Columns and fiscal archive checks passed on attempt 2 as of this update; remaining checks pending. No check disabled.
- Fresh new-file FAQ context SP839:4753 reconfirmed six questions and one visible answer. Figma download_assets SP836:4522 returned original-image/export URLs; sandbox curl DNS error 6, no actual asset bytes obtained, feedback sent. No temporary URL in theme. Existing TOP course photo is not established as the identical intro asset and was not substituted.
- Code corrections: opt-in body min-width override (legacy 1280 minimum begins at 768), shared breadcrumb style attached to the new intro, responsive intro link grid falls back to one column at narrow/enlarged sizes, feature number image width explicit, FAQ question/answer inset synchronized with adequate specificity. Source corrections only until browser proof.
- Added `qa/render-course-preschool-qa.php` and `tests/parts-course-preschool-page-contract.test.mjs`: actual new page and parts, shared Details callback, isolated CMS helper doubles. Fixture-only image and five clearly labeled dummy answers are outside deployable theme, official-only and protected-page variants tested by contract. Added `qa/course-preschool-browser-probe.mjs` to existing CSS probe: six viewport widths at normal text plus 375/1380 at 150/200% with long copy, 3 engines, native keyboard Enter/Space, overflow, decoded fixture images, columns, badge and breadcrumb; screenshots and JSON artifact. These checks are authored, not yet executed/accepted. They do not prove actual WP or physical-device/Figma fidelity.
- #925 remains original stacked draft, no force-push. A clean course integration candidate may use #926 exact equivalent tree as parent to run existing so-targeted CI; keep both originals until verified. No new ACF, no production dummy or new schedule.

## 2026-12-11 evening — course-only refinement

- Start so b58209bd751437d96278bc1334a70cf0f7a8744a; checked AGENTS, project authority/SPEC/foundation/learning/handoff, #523/#524 open, #664 held, #924–927 unmerged. Latest Human scope is new preschool only; the old file ID in the recurring prompt is superseded by CURRENT_AUTHORITY (GDdZXhlpKbjkcC2uRQjQah, PC664:4816/SP825:3917). No TOP, common-part independent work, new ACF, schedules or Figma writes.
- Official design-to-code skill/session 3e23442f-edf1-454f-baee-77fd0cfa48b0. Fresh high-fidelity contexts and images: intro PC664:4819/SP825:4212, features PC664:4889/SP825:4227, schedule PC685:5614/SP836:4524, FAQ SP839:4753. No old design read. Feature copy and dimensions confirmed; intro SP button text12px/5% tracking, PC16px/5%, marker10px and PC breadcrumb no top border. Third schedule photo differs (PC240×157, SP148.263×96.988), others 3:2; fix third only. Original assets still not available after previously documented DNS failure; do not repeat unchanged download or substitute. Real photos/art/crops and actual new WP page visual acceptance not certified.
- Prior #927 b3d9a9a CSS run48734395956/job149811159619: all 30 preschool isolated fixture cases PASS from actual logs, screenshot artifact16495818525 available but images not reviewed here. Static run48734395862/job149811159015: 148 parts tests PASS; 64/65 other tests PASS, one false negative on course breadcrumb selector list because old assertion required the coursePage selector to be last. Keep old owner assertion and accept comma in shared selector list, no gate weakening or unrelated page change.
- Course-only commits 35b05c2 (intro typography, marker, breadcrumb, static regression, measured style assertions), b933f77 (third-photo ratios and measurements). First commit static/Guard/REF001 passed; exact second head CI pending at time of this entry. #926 prior head all 5 workflows green but includes TOP/editor changes outside this run; do not merge it on course-only authority. #927 remains stacked draft, #925 retained; do not merge unrelated changes or incomplete course. No original branch rewritten.
- Next READY: review exact latest CI logs and existing artifact captures if accessible, correct any proven course-only mismatch; confirm stored asset identity against the new Figma, transfer official photos/illustrations/icons/background through an available authorized environment, then actual WordPress template and full page with official assets. Preserve unknown FAQ answers/URLs as unresolved, ACF deferred until Human identifies fields. Continue in #927 rather than making another competing branch.

## 2026-12-11 continuation — course-only cascade and annual/CTA/FAQ refinement

- Start so b58209bd751437d96278bc1334a70cf0f7a8744a; course start 362358b38698412d0809a00123b52b6bdab15613. Reviewed latest authority and relevant AGENTS/SPEC/Foundation/LEARNINGS/WORKFLOW_LEARNING/handoff, PRs #924–927 and open #523/#524. New Figma only, official design-to-code skill and fresh session acd57aba-36f5-492a-91e8-17736f5ec566; annual PC664:5089/SP839:4691, CTA PC689:5796/SP839:4904, FAQ PC664:5123/SP839:4753 high-fidelity context and images. No original asset download repeated after known DNS failure.
- Prior exact course head 362358b: static/Guard/REF001 success; browser run48784334458 job149980646736 actual logs 24/30 PASS, six desktop failures across all three engines (1080 and 1380 at 100%, expected breadcrumb border 0px, actual 1px). Shared native nested selector list has greater specificity. bfe8deb narrows higher-specificity override to new preschool only; no weakening of assertion, no shared-owner change.
- d2eaa51 annual: per-slot label inset PC [17.39,20,17.39,20], SP [17.39,20,14.57,16.75], first photo top crop alignment (exact raw image crop still to verify), SP timetable heading-to-body gap24 vs PC32; added computed style assertions. No fixed text height.
- 013ceaf CTA: preserve exact mobile title line break via escaped plain text newline and responsive br, desktop remains single-line where space permits; browser assertions for title break, button font16/18, actual QA link hover colors and focus outline. Official href not invented.
- 646a47c FAQ: preserve 32px inset at standard widths, shrink only when necessary (12% cap instead of 10%); add absolute inset assertion as well as existing question/answer equality. No new FAQ answers or placeholder controls.
- Diff review from 362358b to 646a47c: four commits, seven files, all within new course or isolated course probe. bfe8deb/d2eaa51 static, Guard and REF001 success; browser/WP in progress, latest 646a47c workflows pending when recorded. Final combined CI/actual WordPress/official assets not accepted. No merge, no TOP/ACF/schedule/old design changes. #926 has unrelated changes; do not merge on course-only instruction. Next: inspect exact head browser logs for new geometry/hover/focus assertions, fix any actual defects, and obtain official assets and unresolved FAQ answers/links in an authorized environment. Keep #927 as sole current integration candidate.

## 2026-12-11 continuation — regression cleared and real WordPress gate

- Start so b58209bd751437d96278bc1334a70cf0f7a8744a; start course 7b2c356d8f491b143b5ae8a3cd1066b19bd37c9c. Rechecked latest authority, relevant project docs, recurring preflight, #523/#524 and #924–927. New Figma only, design-to-code skill and fresh session 42f97bd8-fa2b-4682-9732-903ef7f17ed0; SP FAQ839:4753 high-fidelity context and screenshot confirm 32px inset. No design mutation or repeated asset download.
- Exact 7b2c356 isolated CSS browser run 48785835280 / job149985833401 now 30/30 PASS in actual logs. At 1380px in all engines: breadcrumb border0, annual timetable gap32, FAQ inset32, CTA font18. At 375px: border1, gap24, inset32, CTA font16. Includes previous new photo proportions, hover/focus and native keyboard tests. This resolves previous six desktop failures; not actual WordPress or official asset visual acceptance.
- Exact 7b2c356 static run48785835279/job149985833172: 147/148 parts tests passed, one stale 10% FAQ inset literal assertion after earlier design correction to 12% cap. Commit 837b66c updates the expectation (not loosening the 32px browser assertion). Static run48786831775/job149989259544 success; Guard and REF001 success. No deployable theme changes this round.
- Commit 45f4b107 adds disposable WP-only seed (CLI + local + loopback + explicit fixture flag, two marked pages, registered template check and assignment verification), real WP Playwright course probe, and dedicated step in existing runtime workflow. Uses actual theme/content and JS, no injected dummy answers/assets; 6 sections, one supplied FAQ answer, PC/SP and intermediate widths, 150/200% root font, local overflow, Escape/Space, password-protected page gate, screenshots/metrics. Reports full document overflow separately so out-of-scope header/footer does not get changed. Fixture slug/title/password solely disposable. This gate is newly authored, execution result not yet available. No actual production assignments, ACF, menu changes or external scheduled tasks.
- Learning: when changing exact CSS contract values, search dependent static assertions in the same commit; confirm computed style separately. Isolated fixture green cannot prove theme boot/enqueue/template selection, so test it through actual disposable WordPress instead of endlessly adjusting synthetic fixtures.
- READY: inspect exact new WP and static/CSS CI logs; fix course-only failures. BLOCKED: official image bytes still unavailable in this execution lane; closed FAQ answers and formal hrefs not supplied; actual visual acceptance remains. #927 draft contains upstream #926 TOP/editor scope; no merge on course-only instruction. Continue existing candidate, don't create duplicate PRs.

## 2026-12-11 continuation — copy rhythm, annotation, asset export map

- Start so b58209bd751437d96278bc1334a70cf0f7a8744a; course start 4b0faaaf00e1d9260ad3a354a86ae469663b188b. Rechecked project authority/doc SHA, #523/#524 open, #924–927 still unmerged and scope diff against #926. New Figma only; official design-to-code skill, fresh session ae009c49-1d0f-41d5-acea-b347c4fa42cd. Fresh high-fidelity PC/SP intro and schedule images, features/annual/CTA context and images; inspected metadata for export slots. Root PC interaction context has no sources; comments empty. No formal href supplied. No old file, no repeated asset download.
- Exact 4b0faaaf: static run48787217664/job149990588050 all five test groups 25+7+148+65+2 = 247 pass; browser run48787217719/job149990588393 30/30 preschool PASS; Guard and REF001 success. Disposable WP runs48787057495 and 48787217667 still had course step pending at check, preceding TOP News step running. No claim that real course WP test passed.
- Commit dd9fdbf: intro PC664:4835 explicitly breaks after 楽しみながら、; SP827:4520 does not. Preserve one paragraph and normal SP wrap with a scoped desktop-only break and separate plain-text tail; no new ACF. Schedule note mark PC803:2730/SP839:4919 =16px, tracking .1em, line-height1.75; body14px, PC centered, SP top-aligned; explicit child spans and malformed/blank note rejection. Added PHP contract and computed typography/break tests in same commit. Eight course files only. New CI not yet accepted.

### Official asset export map (all still pending bytes)
Use new Figma nodes below to export the complete illustration/icon artwork or underlying image fill, not section screenshots or decomposed vector fragments. Compare raw image identity and PC/SP crop before assigning theme data. The intro PC and SP context asset filenames differ; this is not proof of different raw image bytes, so inspect both before deciding whether one original image or responsive sources are needed. Do not assume exported cropped images are interchangeable. Schedule and annual picture context filenames match between PC/SP for each image. No temporary URL stored.

| Slot | PC node | SP node | Expected rendered reference |
|---|---|---|---|
| Intro photo | 664:4888 | 836:4522 | 440x460 / 335x240 |
| Admission icon | 664:4847 | 826:4473 | 24x24 / 20x20 |
| Fee icon | 664:4873 | 826:4498 | 24x24 / 20x20 |
| Feature artwork 1 | 805:2087 | 825:4234 | 200x156 |
| Feature artwork 2 | 807:2115 | 825:4286 | 200x156 |
| Feature artwork 3 | 844:3946 | 844:4052 | 200x156 |
| Feature badge (no numeral) | 807:2102 | 825:4281 | 32x30; repeated instances |
| Schedule bus | 803:2803 | 836:4603 | 300x200 / 150x100 |
| Schedule crafts | 803:2800 | 836:4600 | 300x200 / 150x100 |
| Schedule festival | 803:2797 | 836:4597 | 240x157 / 148.263x96.988 |
| Schedule desk | 803:2794 | 836:4594 | 300x200 / 150x100 |
| Annual entrance | 664:5097 | 839:4700 | 400x266.087 / 311x207 |
| Annual Tanabata | 664:5103 | 839:4707 | 400x266 / 311x207 |
| Annual autumn festival | 664:5109 | 839:4714 | 400x266.087 / 311x207 |
| Annual excursion | 664:5115 | 839:4721 | 400x266 / 311x207 |
| Timetable outdoors | 696:6067 | 839:4747 | 268x238 / 144x128 |
| Timetable classroom | 696:6069 | 839:4748 | 268x238 / 144x128 |
| CTA background fill | 689:5796 | 839:4904 | underlying drawing only; distinct PC/SP crop, same context filename |

- READY: inspect new CI logs for dd9fdbf and actual WP gate; fix proven course-only defects. BLOCKED: source exports need an authorized environment with access to Figma asset bytes; unknown five FAQ answers and destination URLs, visual acceptance. No branch rewrites or merge; #927 remains the current candidate and contains upstream #926 non-course changes. No TOP, other page, ACF or schedule modification.
