# VoiceOver review

## Status

The native Chrome accessibility tree was inspected on the local Arabic synthetic site. It exposed the Arabic skip link, navigation landmark, unique page links, level-one heading, descriptive image alternative and contextual action labels. Automated keyboard, focus and axe checks cover the rendered sites separately.

A spoken VoiceOver session remains unverified. The interactive tool could not record computer audio with the current model. A keyboard activation attempt did not establish that VoiceOver was running. Do not count the accessibility-tree inspection as a completed screen-reader speech test.

## Manual procedure

1. Open the isolated synthetic preview in Chrome on a Mac. Start with `/tests/design-qa/synthetic-preview.html?site=10` locally, or `/qa-design/synthetic-preview.html?site=10` on the isolated QA service.
2. Record macOS, browser, VoiceOver version, language and initial VoiceOver state. Enable VoiceOver with Command-F5 if it is off. Use Control-Option as the VoiceOver modifier.
3. Navigate from the skip link through the navigation landmark and headings with Control-Option-Right. Check that names, image alternatives, heading levels and landmark order are meaningful in Arabic.
4. Open the links and headings rotor with Control-Option-U. Check for duplicate navigation names, mixed-direction text and clear link purpose. Repeat with site 11 and an English site.
5. Activate the journey and contact links with VoiceOver. Verify focus moves to the new main content, the heading is announced once and the navigation remains usable. Check the collapsed mobile navigation with keyboard and Escape.
6. On a configured isolated test account, review the contact, booking and checkout form labels, errors, status messages and focus restoration. Use test data only.
7. Record pass, fail or blocked for each step, spoken output and browser/device details. Restore the initial VoiceOver state. Escalate Arabic wording to a fluent reviewer where needed.

## Structural review follow-up

On a procedural site, open the journey and verify each contextual step label is announced with its heading and body. Confirm the heading and its introductory paragraph are adjacent in reading order. On the contact page, confirm the page heading precedes guidance and form fields. Repeat in Arabic with a fluent listener, including numeral pronunciation and right-to-left navigation. Record spoken output and any unexpected repeated labels. These listening checks remain pending.
