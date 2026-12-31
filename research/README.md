# Jerusalem landmark research

[Historical facts](historical-facts/) cover the Old City and surrounding areas, including sites beyond the current viewer. Each record describes one phase in a landmark’s history. Construction, dedication, destruction and rebuilding may have separate entries.

## Scope and evidence

The collection includes archaeological interpretations, architectural details and documented changes in use as well as building campaigns. Several records can describe different features of the same structure. A start year may mark the beginning of a reign or the earliest plausible date for a feature. Avoid treating every entry as a new building or an exact date.

Many records draw on a single Wikipedia article. Use its bibliography to check the underlying evidence before presenting a disputed date as settled. Sources also include excavation reports, museum catalogues, religious institutions and architectural surveys. Image links include file pages, plans, photographs and illustrated pages in PDFs. A later photograph can identify a site without documenting its appearance during an earlier phase.

## Reading a record

- `startYear` and `endYear` are inclusive. Negative numbers mean BCE, positive numbers mean CE. There is no year zero. Equal years mark a single year.
- `information` identifies the landmark and explains the event. A range may describe a building campaign or the window in which an event probably occurred. Check the wording before using either endpoint as a construction date.
- Records describing a loss include `destructionYear` or an inclusive `destructionYearRange` using the same BCE convention. The loss can fall outside the event dates. For example, the Jaffa Gate clock tower record dates its construction to 1907–1908 and its dismantling to 1922.
- `destructionScope` identifies the affected structure or part. Read any `destructionQualification` alongside it, especially for disputed accounts, partial damage or demolition orders. Other records about the same site may describe different phases. Missing fields make no claim about survival.
- `sources` gives one-based positions in [sources.json](sources.json).
- `links` gives one-based positions in [image-links.json](image-links.json). For example, image reference 1 resolves to `imageLinks[0]` in JavaScript.

Check the date, credit and license on the linked page before reuse.

## Adding research

1. Reuse existing reference numbers. **Only append new URLs** to either list. Never sort, replace or remove existing entries. If a URL breaks, append its replacement and update the affected facts.
2. File each record once, by the century of its start year. For example, 20 BCE to 63 CE belongs in `01-bce.json`, 1900 in `19-ce.json` and 1901 in `20-ce.json`. Create a file when a century gets its first record.
3. Keep each array sorted by ascending `startYear`. To combine centuries, sort all records numerically by start year.
4. From the repository root, run `python3 scripts/check-research.py` before committing. Use `--base origin/main` to compare a branch with the published reference lists. The check validates structure and reference numbers offline.

Source 35 is retired. The former Enjoy Jerusalem PDF redirects to a hosting suspension notice. Use the replacement references in the sixteenth-century records.
