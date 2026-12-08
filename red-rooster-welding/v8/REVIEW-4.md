# Red Rooster Welding v8 · Review 4

## Critique and plan

1. **Copy.** The shop heading and its first sentence repeat each other. The services intro promises “any project,” while the existing jobs give customers a much clearer sense of what to bring in. Lead with actual work, make the photo request concrete, and preserve the job list, qualifications, original promise and contact details.
2. **Type.** The oversized work, gallery and contact headings compete with the hero. The long promise is set in display type, and the About title is smaller than several lower-priority headings. Keep the local Oswald and Archivo pairing, give section titles a common scale, and set longer text in Archivo with controlled line lengths.
3. **Navigation.** All three links disappear below 681 px, and About has no destination. Put Services, Work, About and Contact in page order and show all four in a dedicated phone row. Use native anchors, visible keyboard focus and a current-location indicator.
4. **Rhythm.** The tall quarry crop and photo diptych extend the scroll, and the About layout leaves a broad gap between its heading and proof. Tighten those sections, promote the existing “over 23 years” fact, and bring Services ahead of the gallery so a visitor can get an answer before browsing examples.

The critique uses the incumbent HTML and CSS. The sandbox refused loopback socket creation and Chromium startup during the baseline attempt. No prior REVIEW files were present under v8.

## Results

- Rewrote the services, shop, gallery and contact copy around the work shown. Edited the job list for consistency and dropped the broad “any project” promise. The original customer promise, technical qualifications and contact links are intact.
- Kept Oswald for display and Archivo for reading. The hero leads the scale, section headings share a size range, qualifications sit beneath Services, and the long quote uses a narrower reading measure.
- Added sticky Services, Work, About and Contact links and a dedicated four-link row at phone widths. Links use native fragment navigation. JavaScript tracks location during scroll, and CSS highlights the fragment target with JavaScript disabled. Focus outlines and sticky-header offsets are defined in CSS.
- Moved Services up, reduced section spacing and photo heights, gave the shop/field heading its own space above the photos, and used “Over 23 years” as the focal point beside the original promise.

## Verification

- Passed JavaScript syntax, whitespace and static HTML checks. Verified unique IDs, fragment and label targets, local assets and responsive image sources, unchanged phone and email links, key facts and noindex.
- Impeccable’s source detector emitted four padding warnings on full-width section wrappers. Their existing frame/inner elements provide text insets. Rendering still needs inspection.
- The kit QA command exited with a setup failure both before and after the edits. The sandbox denied the audit server’s loopback socket. The direct Python server hit the same restriction.
- Chromium failed before loading the file URL, initially at Crashpad socket setup and then at browser socket shutdown with Crashpad disabled. The planned full-page captures in `review-4/` at 390×844 and 1440×900 could not be generated. Rendered type, photo crops, keyboard and touch navigation, active section tracking, reduced motion and no-JS behavior remain unverified in a browser.
- Git staging failed because the linked worktree’s index lock is on a read-only filesystem. No commit was created.

## Review round 1

Claude reported that kit QA passed at 390 and 1440 px, including all rough-edge checks, before this follow-up. The About section now pairs the restored round seal with the tenure stat in one compact row on phones. The original promise is back in Oswald at 22–30 px with a 37 rem maximum measure. The tenure stat uses brand red and gives “23” the largest type while keeping the wording intact.

Static checks passed for the restored image paths and unchanged promise and tenure wording. Claude will verify this follow-up in the browser.
