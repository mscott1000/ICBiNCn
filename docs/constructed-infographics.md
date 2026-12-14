# Constructed Infographics

Text Builder's Constructed Message screen displays editable infographics beside the message for these Post-Research Reply paths:

- **CanDo: Everything:** eligible infographic.
- **CanDo + Can’tDo:** eligible and ineligible infographics. After the eligible summary, select one or more reasons and enter each reason's summary. Confirm each entry, then complete Address as before.
- **Can'tDo: Multiple Reasons:** ineligible infographic with the selected reason subsections.
Select **Only Upcoming Dates Found** in the shared reason picker and paste the upcoming-date section from Summary, with or without the section heading.

**Initial Text** includes a separate **Initial Infographic** with the Tap In Center logo and the courts where Tap In can assist. Staff can copy it as a PNG or download it as a JPG.

The eligible image contains “Cases we CAN request.” Court headings come from the entered Summary. The ineligible image contains “Cases we CANNOT request,” with reason headings in this order:

1. Repeat Attempt
2. Initial Warrant
3. Private Attorney
4. St. Louis County Municipal Court, followed on a new line by `| Fresh Start Fridays - (314) 615-8760 |` (Fresh Start Friday)
5. Recent FTA, Not a Warrant Yet
6. Eligible Court - Not a Warrant
7. Out of TIC Network (Out of Network)

Use **Eligible Court - Not a Warrant** for holds, fines, or open cases without a warrant in a court Tap In works with. Select it in the shared reason picker.

Both images have no surrounding editor headings or card frames, and both section headings are centered. Each case heading has a thin text-width underline. Each next-step heading has a full-width demarcation below it, without a direct text underline. Both layouts use larger bold headings, muted uppercase court labels, and fine separators between groups. The eligible case panel is pale green; the ineligible panel is pale blush.

Images contain entered summaries rather than the message's added greeting, explanation, or closing. Each court heading has its own table beneath it, including when there is only one court. Court groups retain first-appearance order from Summary; repeated headings within the same reason are merged into that court's table. Ineligible reason groups retain their existing order.

Eligible case tables have a single **Case Number** column. Ineligible case tables have **Case Number**, **Warrant Found?**, and **License Hold?**. If any case in the ineligible image has a fine in the form `, 120.00 fine` after its status, case tables in that image add **Fines** at the far right. Rows without a matching fine leave the cell blank. Case Number contains the case number and charge text before the status suffix, without the bullet or license-hold annotation. Case-number/charge cells always occupy one line: the actual loaded-font width is measured and, only if necessary, enough characters are removed to fit a final literal `...` in that same line. Short entries are unchanged. This shortening affects the image only, not the original summary/message.

Table cells all use the same white background. Headers are vertically centered; Case Number stays left aligned, while Warrant Found? and License Hold? are horizontally centered and fit on one line. In ineligible case tables, `- open (no warrant found)` maps to **No**, `- warrant` maps to **Yes**, and the open marker takes precedence if both occur. Missing/unrecognized warrant status shows **—**. License Hold? is **Yes** when `hold placed on license` occurs, otherwise **No**. Matching is case-insensitive.

Lines beginning with `|`, such as `| Court Clerk: (314) 615-1539 |`, stay with the preceding court heading and appear immediately below it, never as a case-number cell. Subsection titles and court heading blocks are centered above their tables.

### Fresh Start Friday

Fresh Start Friday inputs use the fixed, centered two-line subsection heading above. The summary marker `ST. LOUIS COUNTY MUNICIPAL - (314) 615-8760 | FRESH START FRIDAYS*` identifies the following cases; it is not repeated as a court heading or placed in a case cell. Extracted court/clerk heading blocks are suppressed for this subsection because its fixed heading already supplies that information. Case rows still populate Case Number, Warrant Found?, and License Hold? normally. Applies to the individual path, Multiple Reasons, and CanDo + Can’tDo. Other reason sections retain their normal court headings.

### Upcoming Court Dates

In an ineligible summary, a line beginning `Upcoming Court Dates:` starts a separate subsection titled **Upcoming Court Dates**. Its white table has **Court Date** and **Location** columns. Each location line applies to subsequent `MM/DD/YYYY; time (for case numbers)` lines until the next location. Multiple dates produce separate rows repeating the location. The location retains the title entered by staff and shows the court contact number when the lookup finds one. Date/time/case strings are copied intact and may wrap in their cells; they do not use case-description truncation. Upcoming-date content is excluded from the ordinary case tables. When multiple reason inputs contain upcoming dates, their date rows appear in one subsection after the reason sections.

## Editing and exporting

Case content and headings are read-only. A single **Next Steps** section appears below the case listings. It appears on the ineligible image when both images are present. Eligible-only images default to “TIC will update you after the Court's decision.” Ineligible images default to “Contact the Court clerk for the above” and add the Fresh Start Friday or Florissant seatbelt instructions when those sections are present.

Type directly into a step, use **Add next step** to add a blank field, or click the **x** at the upper right of a step to remove it. Step fields expand to fit their content.

**Copy Image**, and **Download as JPG**. The latter downloads a JPEG for attaching to an email; it does not send email.

**Copy Image** copies a rendered PNG through the browser's image clipboard. Browser clipboard permission may be required; errors appear below the controls. **Download as JPG** downloads the edited image as a high-resolution JPEG. Entry-field placeholders and editing controls are omitted from exports. Images render locally using the bundled Inter typeface: regular for case text and next steps, bold for headings and court labels. Inter loads from embedded font bytes before layout or export; no network font request or locally installed Inter is required. If loading fails, the UI reports the error instead of generating an image with a substitute font. The preview protects Inter typography from host-page CSS so font family, size, weight, and spacing match Canvas exports.

**Reset image**, to the right of **Reset message**, restores the default next steps and removes extra steps while keeping the current case summaries and message text. In Walk-In with two message panes, each button resets its corresponding image. With a single message and two images, the button resets both.

Each image has an independent draft. Edits survive message rerendering, such as toggling case-data display. Changing the source summaries regenerates the affected image. Drafts last for the current Text Builder session and are not persisted across page reloads.

## Validation

Run `node --test tests/*.test.cjs` for data routing, table status parsing, court/clerk grouping, measured ellipsis, upcoming-date parsing, layout models, and existing behavior. Run `node tests/constructed-infographics.browser.cjs` with Playwright and Chromium installed for the mixed flow, direct next-step editing, fixed field positions, image encoding, download, clipboard, and panel checks. Set `INFOGRAPHIC_TEST_SCREENSHOT` to save an optional browser screenshot.

## Bundled typeface

`assets/fonts/Inter-Variable.ttf` is derived from Google Fonts’ Inter variable font, with optical size pinned to 14 for consistent SVG and Canvas measurement. Weight remains variable, with 400 and 700 used by the infographic. The original source is https://github.com/google/fonts/tree/main/ofl/inter and the SIL Open Font License is included at `assets/fonts/OFL-Inter.txt`. The userscript embeds the same font bytes directly in its infographic module.

The Initial Infographic headings use Barlow Semi Condensed Bold and ExtraBold. The userscript embeds printable-ASCII subsets for offline export. See [the SIL Open Font License](../assets/fonts/OFL-Barlow-Semi-Condensed.txt).
