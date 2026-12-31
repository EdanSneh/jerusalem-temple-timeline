# Jerusalem landmark research

[Historical facts](historical-facts/) cover the Old City and nearby sites visible in the viewer. Each record describes one phase in a landmark’s history. Construction, dedication, destruction and rebuilding may have separate entries.

## Reading a record

- `startYear` and `endYear` are inclusive. Negative numbers mean BCE, positive numbers mean CE. There is no year zero. Equal years mark a single year.
- `information` identifies the landmark and explains the event. A range may describe a building campaign or the window in which an event probably occurred. Check the wording before using either endpoint as a construction date.
- `sources` gives one-based positions in [sources.json](sources.json).
- `links` gives one-based positions in [image-links.json](image-links.json). For example, image reference 1 resolves to `imageLinks[0]` in JavaScript.

Images may show models, later alterations or present-day remains. Check the date, credit and license on the linked page before reuse.

## Adding research

1. Reuse existing reference numbers. **Only append new URLs** to either list. Never sort, replace or remove existing entries. If a URL breaks, append its replacement and update the affected facts.
2. File each record once, by the century of its start year. For example, 20 BCE to 63 CE belongs in `01-bce.json`, 1900 in `19-ce.json` and 1901 in `20-ce.json`. Create a file when a century gets its first record.
3. Keep each array sorted by ascending `startYear`. To combine centuries, sort all records numerically by start year.
4. From the repository root, run `python3 scripts/check-research.py` before committing. Use `--base origin/main` to compare a branch with the published reference lists. The check validates structure and reference numbers offline.

Source 35 is retired. The former Enjoy Jerusalem PDF redirects to a hosting suspension notice. Use the replacement references in the sixteenth-century records.
