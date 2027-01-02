# Jerusalem landmark research

[Historical facts](historical-facts/) cover the Old City and surrounding areas, including sites beyond the current viewer. Each record describes one phase in a landmark’s history. Construction, dedication, destruction and rebuilding may have separate entries.

## Scope and evidence

The collection includes archaeological interpretations, architectural details and documented changes in use as well as building campaigns. Several records can describe different features of the same structure. A start year may mark the beginning of a reign or the earliest plausible date for a feature. Avoid treating every entry as a new building or an exact date.

Many records draw on a single Wikipedia article. Use its bibliography to check the underlying evidence before presenting a disputed date as settled. Sources also include excavation reports, museum catalogues, religious institutions and architectural surveys. Image links include file pages, plans, photographs and illustrated pages in PDFs. A later photograph can identify a site without documenting its appearance during an earlier phase.

## Reading a record

- `startYear` and `endYear` are inclusive. Negative numbers mean BCE, positive numbers mean CE. There is no year zero. Equal years mark a single year.
- `information` identifies the landmark and explains the event. A range may describe a building campaign or the window in which an event probably occurred. Check the wording before using either endpoint as a construction date.
- `is_destruction` is present and true when the event removes or replaces an existing structure or component. Omit it on other records. The model catalogue identifies the affected part, any replacement view, the loss date and historical qualifications. A flag alone does not imply the entire building disappeared.
- `sources` gives one-based positions in [sources.json](sources.json).
- `links` gives one-based positions in [image-links.json](image-links.json). For example, image reference 1 resolves to `imageLinks[0]` in JavaScript.

Check the date, credit and license on the linked page before reuse.

## Adding research

1. Reuse existing reference numbers. **Only append new URLs** to either list. Never sort, replace or remove existing entries. If a URL breaks, append its replacement and update the affected facts.
2. File each record once, by the century of its start year. For example, 20 BCE to 63 CE belongs in `01-bce.json`, 1900 in `19-ce.json` and 1901 in `20-ce.json`. Create a file when a century gets its first record.
3. Keep each array sorted by ascending `startYear`. To combine centuries, sort all records numerically by start year.
4. From the repository root, run `npm test` before committing. To validate research alone, run `npm run test:research`. Both compare the reference lists with `HEAD`. Use `npm run test:research -- --base origin/main` to compare with your local copy of the published lists.

Source 35 is retired. The former Enjoy Jerusalem PDF redirects to a hosting suspension notice. Use the replacement references in the sixteenth-century records.
