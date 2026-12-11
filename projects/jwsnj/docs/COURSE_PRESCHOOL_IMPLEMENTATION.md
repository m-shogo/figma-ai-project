# New course preschool — implementation evidence

## Authority / scope

- Current Figma: `GDdZXhlpKbjkcC2uRQjQah` only. PC `664:4816`, SP `825:3917`. No use of superseded file.
- Source base: `ce2931a7ebea20548cbeb91593821d3d1a270198`, includes latest 12/11 Codex theme commit `240521584dfb00cc8536d097ec187c388192dfd9` and both authority decisions. #924 is not merged into so; its CI must be resolved independently.
- Original page presentation first. No new ACF field, schema, URL, post type, production dummy or automatic fixed-page assignment. Existing shared Gutenberg heading/FAQ and legacy course template are untouched.

## Section inventory

| Section | PC node | SP node | Status |
|---|---|---|---|
| Intro | 842:1953 / 664:4819 | 842:3360 / 826:4452 | Pending |
| Features | 664:4889 | 825:4227 | Pending |
| Schedule | 685:5614 | 836:4524 | Partial source |
| Annual events / timetable | 664:5089 | 839:4691 | Pending |
| FAQ | 664:5123 | 839:4753 | Pending |
| Applicants CTA | 689:5796 | 839:4904 | Pending |

## Schedule section

High-fidelity context and screenshot of both PC/SP reviewed. PC max content 960, timeline 400, photos 480, column gap 80, heading to content 56, section padding block 100. SP content 335 at 375, time/dot/text widths 60/9/240 at reference, row gap 24, heading gap 40, section padding block 72, note to photos 48. Color #f0fffe / #2aaab5. PC four staggered images with decoration; SP 2x2. Text is in normal grid flow, line segments are decorative and follow intrinsic row heights. Design time typography PC 24 / SP 16, text PC 16 / SP 15; normal text line heights >=1.3, no nowrap or fixed text height. Heading line-height 1.4 is an implementation choice; verify actual font metrics. Photo 3 exact crop geometry and narrow/intermediate widths need render review.

The component accepts explicit entries, photos, note. No caller is wired yet; existing production course page unchanged. A later page-level caller owns approved Figma content and image references, with ACF deferred. Test fixture only uses design text and a fake URL; it is not used by theme. The timeline line/dot are CSS primitives (not fabricated pictorial artwork).

Asset downloads via the provided Figma URL failed DNS (curl error 6). Exact four photos (PC nodes 803:2803, 803:2800, 803:2797, 803:2794; SP nodes 836:4603, 836:4600, 836:4597, 836:4594) remain unverified/unavailable; no short-lived URL or production placeholder committed. Confirm original bytes and crop before visual acceptance. Section is not visually complete; no actual WordPress or browser pass claimed.

## Acceptance

- PHP lint and isolated render contract via `node --test projects/jwsnj/tests/parts-course-schedule-contract.test.mjs`.
- Actual WP preview: all 8 entries, no malformed rows, four real photos; long copy, one/zero photos, PC/SP/mid-widths and 1080 boundary. Check real font, dot/line alignment, crop/offset, no unintended horizontal scroll, full-page section transitions.
- Complete all other sections with new PC/SP evidence before page-level assembly. Human reviews the page before ACF fields are decided. #523/#524 remain open. Do not merge while #924 or relevant checks fail.
