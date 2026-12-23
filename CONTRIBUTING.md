# Contributing

The repository is an npm-workspaces monorepo: the library is in `packages/core` and the playground in `apps/web`. Paths
below (`data/`, `src/`, `test/`, `scripts/`) are relative to `packages/core`. Run `npm run check` from the root.

Thanks for helping keep compliance data correct. The most valuable contributions are **data corrections with an
official source**.

## Quick start

```sh
npm install
npm run check      # typecheck, lint (includes the formatting check), tests
npm run test:update  # accept intentional snapshot changes, then review the diff
```

## Correcting or adding state data

1. Edit `data/states/<XX>.json`. Validate with `npm test` (the schema in `schema/state.schema.json` is enforced).
2. Use an **official** source (the state agency's own page or statute). Add the page to the state's registry, `data/state-sources/<XX>.json` (an id to a URL; a short page keeps a readable id, a long
   one gets the host's first word and a hash), and use its id wherever a page is named (`sources`, `links`, `verified.sources`).
   Set `verified.on` to today's date, and remove the field from `verified.unconfirmed` if you confirmed it.
3. Every item states its fee and its penalty. Use `{ "basis": "unknown" }` for either one only while it is unresearched; `free` means the government states no fee or penalty (a free fee has no `amount`; write only the numbers its basis names). A penalty with an amount is `{ "basis": "flat", "amount": 50 }`.
   Write the fee once, in `fee`: the numbers (`amount`, `online`/`paper`, `perUnit`, `min`/`max`, `rate`) and, for
   what numbers cannot say, a short `note` such as `annual tax` or `$0 for nonprofit corporations`. There is no separate fee
   text: it is generated ("$30 online ($45 paper)"), and a test fails if a `note` repeats one of the fee's own numbers.
   `flat` and `none` need an `amount`, `per_partner`/`per_member` a `perUnit`, `percent` a `rate`.
   A `varies` fee may also carry an `amount`: the fixed part every applicant pays on top of what varies (a registration fee beside a license tax). Cost totals count it and still list the item as unknown.
4. Write the schedule as one `schedule` object whose `rrule` is an iCalendar recurrence rule (see "Schedules" below); do not also
   write `frequency` or `text` (the deadline words) when they merely repeat it.
5. Run `npm run test:update` and check the snapshot diff in `test/__snapshots__` shows only what you intended.
6. Add a line to the **Unreleased** section of `CHANGELOG.md`.

## Fields stored once

The file name is the state: state files have no `code`, city and county files have no `state` per entry, and
`wageWithholding` follows from `links.withholding`. A license's page is `businessLicense.url` (required). The unemployment-insurance data year is `data/ui-source.json`, not a per-state field. Allowed values
(entity types, industries, categories, ...) live in `src/enums.ts`; the JSON schemas must list the same values, and a
test checks that.

In a state file the keys follow the order of `schema/state.schema.json` (a test fails otherwise), `workersComp.threshold`
is written only when it says more than the employee count (it is generated from `trigger` otherwise), and
`verified.scope` only when it differs from `data/verification.json`. List a field in `verified.unconfirmed`
by its dotted path; a test checks the path exists, and `dbaFiling` there marks the DBA level as unconfirmed.

## Local data: places, items, sources and shared text

City, county, duty, employer and industry files share one stored format (`schema/local-item.schema.json`):

- **Sources are ids.** Each state has a registry, `data/sources/<XX>.json`, from an id to an official page. An item lists
  `"sources": ["abc-ca-gov-licensing-license-fees"]`; add the page to the registry first. A short page keeps its readable id
  (host and path); a long address or one with a query gets the host's first word and a hash (`accela-1f3a9`).
- **Text is written once.** A description, fee note or place note that several entries share word for word lives in
  `data/texts.json` and is referenced as `{ "ref": "<code>" }`. A test fails if a text is unused or a shared text is
  written out in full somewhere.
- **A place has a name, a status and an id prefix.** `name` is the city (or the county as the ZIP data spells it),
  `verified.on` the date it was checked, `idPrefix` what its item ids start with, and `items` its items; `idPrefix` is added
  to an item's `id` on load (`"id": "business-tax"` under `"idPrefix": "xyz"` is `xyz.business-tax`). A place with
  `"status": "none"` or `"unverified"` has no `items`, and `none` needs `sources` and `verified`.
- **The fee and the penalty are left out until researched.** There is no `unknown` to write; a fee that is really nothing is
  `{ "basis": "free", "amount": 0 }`.
- **One `schedule` object.** `{ "rrule": "FREQ=YEARLY;BYMONTH=9;BYMONTHDAY=30" }`, or `{ "frequency": "once" }` for what
  does not recur, with `text` (the deadline words, only when the rule cannot say it), `note`, `anchor` and `opens` beside it.
- **One `verified` block.** `{ "on": "2026-10-19", "level": "check" }`: the date, and how far it was confirmed (leave `level`
  out for a confirmed requirement; `check` is confirmed but still something to look at; `page_only`, `listing`,
  `link_only`, `search_excerpt` are less than confirmed).

## Translations

Messages live in per-locale folders, so a locale can become its own package: the English in
`packages/core/src/locales/en/messages/*.json` (`{ "<id>": "English text" }`, the one source of the English) and each
locale's translations in `src/locales/<locale>/messages/*.json` (`{ "<id>": { "text": "…", "of": "<hash>" } }`), with the
same topic files and ids in both. Labels, months and the disclaimer are `en.json` and `<locale>/labels.json`; the pattern
templates are `<locale>/patterns*.ts`.

- **Files group messages by topic** and can be as large as they need; add a message to the file of its topic, in both
  folders. An id and an English text each appear once (a test checks it).
- **Rewording English keeps the message.** Change the English in `en/messages`; `of` is a hash of the English a
  translation was written for, so the tests list every translation whose English changed, with both texts. Review it, then
  `npm run i18n:stamp -- es <id>`. A shared text in `data/texts.json` has the same id as its message, and a test fails when
  the two English texts differ. Other data and rule text is matched by its English wording, so reworded text is also
  reported by the "translates every text the engine can show" test, with the message it was probably reworded from.
- **A locale folder stands alone.** It imports only the `Catalog` type, `stringsOf` (both exported from
  `business-obligations`) and the English message files, so it can become its own package; a test checks it.
- **A new locale** is a folder with `messages/<topic>.json` files for the ids it translates.

## Conditions

`appliesWhen` is one tree. A comparison is `{ "field": "annualRevenue", "op": ">=", "value": 50000 }`; `all`, `any` and `not`
combine conditions (`{ "all": [...] }`, `{ "any": [...] }`, `{ "not": {...} }`); `{ "group": "employees" }` names a group of
businesses defined in code. NAICS scope is `{ "field": "naics", "op": "startsWith", "value": ["8111"] }`. `schema/condition.schema.json`
is generated from `src/condition-meta.ts` (run `npm run gen:schema`), so the schema rejects the same conditions the engine
does: an unknown field, an operator the field cannot take, a wrong value type or an `activities` value outside the list in
`src/activities.ts`. Groups are listed in `CONDITION_GROUPS` (`src/enums.ts`) and defined in `src/groups.ts`.

## Schedules

A repeating deadline is stored once, as an iCalendar (RFC 5545) recurrence rule in `rrule`. The frequency, the
machine-readable due rule and the display text ("September 30") are all derived from it, and calendar apps accept
the same string. Every item that recurs has an `rrule`, with no `frequency` or `due` beside it. Only what does not recur (`once`, `ongoing`, `per_event`) keeps `frequency`, and a schema and a test reject anything else. Rules written in code (`ItemDraft`) follow the same split.

| Schedule                                               | `rrule`                                                                                                                            |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Every September 30                                     | `FREQ=YEARLY;BYMONTH=9;BYMONTHDAY=30`                                                                                              |
| Last day of February                                   | `FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1`                                                                                              |
| Quarterly, last day of Jan/Apr/Jul/Oct                 | `FREQ=YEARLY;BYMONTH=1,4,7,10;BYMONTHDAY=-1`                                                                                       |
| Every second year                                      | `FREQ=YEARLY;INTERVAL=2;BYMONTH=4;BYMONTHDAY=1` plus `"anchor": "2026-04-01"` (even years) or `"2027-04-01"` (odd)                 |
| Every second year from formation                       | add `"anchor": "formation_year"` or `"year_after_formation"`                                                                       |
| Anniversary of formation                               | `FREQ=YEARLY` plus `"anchor": "formation"` (`;BYMONTHDAY=1` or `-1` for the first or last day of the anniversary month, no anchor) |
| Twice a year (January 31 and July 31)                  | `FREQ=YEARLY;BYMONTH=1,7;BYMONTHDAY=-1` (`-1` is the last day of the month)                                                        |
| Every month on the 20th                                | `FREQ=YEARLY;BYMONTH=1,2,3,4,5,6,7,8,9,10,11,12;BYMONTHDAY=20`                                                                     |
| Last day of the quarter containing the formation month | `FREQ=YEARLY;BYMONTH=3,6,9,12;BYMONTHDAY=-1` plus `"anchor": "formation_quarter"`                                                  |
| Recurs, but the source gives no date                   | `FREQ=YEARLY` (`;INTERVAL=2` or `5`), `FREQ=MONTHLY` or `FREQ=MONTHLY;INTERVAL=3`: a frequency and no due date                     |

The date is written once, in the `rrule`; the deadline text is generated from it. Add a qualifier with `deadlineNote`
(`"calendar-year filers"` gives "April 15 (calendar-year filers)"), and a filing window's opening day with
`opens: { "month": 1, "day": 1 }` ("January 1 – May 1"). Write a full `deadline` only for what the rule cannot say
("Before the first day of the anniversary month", "15th day of the 4th month after fiscal year end"). Tests fail if a
`deadline` or `deadlineNote` repeats the rule's date, if both are given, or if a late fee is quoted in the text instead
of `penalty`. Other `RRULE` parts are rejected.

Dates: use ISO `YYYY-MM-DD` in every date field (`checkedOn`, `effective`, ...) and spell months out in text
("April 15", not "Apr 15", "4/15" or "April 15th"); a test fails otherwise.

Cite the **specific page** for the obligation, never an agency home page: put it in the state's `links` block (or
the rule's `url`) and run `npm run check:links`. A test fails when an item cites a bare domain.

Do not copy text from commercial compliance-guide sites; summarise the requirement and cite the agency.

## Re-verifying a state

The `Source verification` workflow runs every Monday (and on demand from the Actions tab). It fetches every official page
the data cites (`data/sources`, `data/state-sources` and URLs written inline) and keeps one issue, labelled
`data-freshness`, listing per state what needs a look: **bare domains** and **broken** links (the only things that fail the run; `npm run check:links` runs the same check),
**unreachable** pages (bot protection or a busy server: open them yourself), pages that **moved** to another host, pages
whose text **changed** since the hash stored in `data/source-hashes.json`, and states whose `verified.on` is older than
180 days. Changed pages are noisy (dates, banners), so they are a prompt to read the page, not an error.

To re-verify a state, run `node scripts/check-sources.mjs --state CA` (repeat `--state` for more, `--stale-days N` to change
the threshold, `--report file.md` to write the Markdown), then:

1. Replace each broken link with the new official page; if the page is gone, say so in `verified.unconfirmed`.
2. Open each changed page and compare it with the fee, deadline or requirement the data states. Fix the data if it differs.
3. Set `verified.on` to today's date in the state file, only for what you actually compared.
4. Run `node scripts/check-sources.mjs --state CA --update-hashes` to store the new page hashes, and commit
   `data/source-hashes.json` with the change.

## Recording a rule change

When a fee, deadline, threshold or requirement changes (or is announced), add an entry to `data/changes.json` and bump
`rulesetVersion`:

- `effective` is the date it takes effect; `status` is `enacted` or `proposed` (proposed changes are never applied).
- `scope.state` and `scope.rules` (rule-id prefixes such as `state.annual-report`) decide which items get the notice.
- For an **enacted change in the future**, add `patches` (dotted paths into the loaded state, e.g.
  `llcReport.feeDetail.amount`, not the stored `fee`; the fee text follows the number) so the engine applies it automatically from `effective`. Leave the base data at today's value.
- For a change that already took effect, update the base data and record the entry **without** `patches` (history).
- Include a `source` URL. `npm test` validates the registry against `schema/changes.schema.json`.

## Adding or changing rules

- Rules live in `src/rules/` (`federal`, `state`, `industry`, `local`). Each rule declares `id`, `description`, the
  profile fields it reads (`inputs`), `when` and `items`.
- A rule must be a **pure function of the profile**. If an obligation depends on a fact the profile does not capture,
  add an input (and to `schema/business-profile.schema.json` and the README table) instead of hedging in the output.
- Item ids must be stable. Use `state` and `key` on the draft to keep ids stable across profiles.
- Add tests: a focused test in `test/` for new behaviour (see [What to test](#what-to-test)). Data changes need no test of their own; the per-state snapshots update automatically.

## Adding or correcting a profession board

Edit `data/professions.json` (one entry per state per profession). Use the board's own site for `url`; the
data test requires all 51 jurisdictions for every profession.

## Adding a county

Counties live in `data/counties/<STATE>.json`, one file per state and DC. An entry has `name` (the name as
the ZIP data spells it, without "County"), optional `aliases`, `idPrefix`, and `items` in the same shape as city items. Use
`"status": "none"` (with `sources`) or `"unverified"` (with `note`) and `"verified": { "on": ... }` when the county has no
obligation of its own or you could not confirm one. Cite the county's own page for each obligation, not a bare domain.

A county entry covers **every county-level business obligation**, not only property tax. Check each of these before
you call a county `none`:

- a general business license, business tax or occupational tax (for example Florida's local business tax receipt,
  Tennessee's county business tax, Kentucky and Georgia occupational taxes, Maryland's trader's license);
- a lodging, occupancy or tourism tax, and any registration for it;
- a business personal property return or similar assessor filing;
- county clerk filings (assumed names, publication, certificates) beyond what the state file already records;
- county health, environmental, fire or building permits that apply to businesses generally (record activity-specific
  ones only when they apply to a common business type such as food service);
- county sales or use tax registrations, where the county rather than the state administers them.

`none` means all of these were checked. If you checked only some (for example only the personal property return),
use `unverified` and say in the `note` what was checked and what was not. A test fails if a `none` county's text
mentions only personal property.

## What to test

Test **behaviour and invariants**, not the data itself. A table of "city X has item Y with this title and URL" only
restates the JSON, breaks on every correction and says nothing the data checks do not already say.

- **Data changes (a city, county, fee, date, link):** do not write a test. `npm run check` already validates the schema,
  unique ids, shared texts, sources, dates and translations, and the snapshot diff (`npm run test:update`) shows exactly
  what the change did to the output. Review that diff instead.
- **A new kind of rule, condition or schedule, or a bug in the engine:** add one focused test in `test/` that exercises the
  behaviour with a small profile, ideally against a fixture, not a real place.
- **A new rule about all data** (every item has a source, no bare domains): write it once as an invariant over the whole
  data set, not once per place.
- **A bug that a place exposed:** fix the data, and test the underlying rule only if the engine was wrong.

Do not add per-place or per-state test files (`<place>.test.ts`). If a data change seems to need one, the missing piece is
usually a schema field or a general check; add that.

## Adding a city

Cities live in `data/cities/<STATE>.json` (one file per state and DC). Each entry has `name`, `counties`, optional `aliases`, an `idPrefix` (neighbourhood or borough names that resolve to the city), and `items`:

```json
{
  "id": "business-tax",
  "title": "Pay the XYZ business tax",
  "category": "payment",
  "authority": "City of XYZ Finance Department",
  "description": "One or two sentences, in your own words.",
  "sources": ["xyzgov-business-tax"],
  "schedule": { "rrule": "FREQ=YEARLY;BYMONTH=9;BYMONTHDAY=30" }
}
```

### Repeated items (templates)

An item that many places share (a county's business personal property return, a city's "building permit page" prompt)
is written once in `data/templates.json` and used as `{ "template": "<name>", "sources": [...] }`. The template is a
whole item without `sources`, and `{place}` stands for the place's `name`:

```json
{ "template": "county-tx-business-personal-property", "sources": ["bellcad-982e7"] }
```

A field you write next to `template` replaces the template's whole field (a different `fee`, `title`, `verified`, or an
`id` that carries a place prefix); nothing is merged. Write only what differs: a test fails when an item repeats its
template's value. Use a template when six or more places say the same thing; an item that is only a little like others
stays written out, because a reader has to open the template to see what the item says. A test fails for a template used fewer than six times.

A city that has no general business license or tax of its own is still worth recording, so nobody has to check
again: set `"status": "none"`, `"verified": { "on": "YYYY-MM-DD" }`, `"sources"` (the official pages) and a
short `"note"`, with no `items`, on what the city requires instead.

When the city's rule conflicts with or replaces a state default, record it on the item: `supersedes` lists the ids
(`state.annual-report:TX`) or rule ids (`state.trade-name`) it replaces, and the replaced items come back with
`preemptedBy` set. `appliesWhen` (see "Conditions") is checked against the
business profile: the item is returned only when the condition holds, and a profile that leaves a field out does
not match it (except for `!=`). A list field such as `activities` matches when any entry does, so an obligation that only
lodging operators have is `{ "field": "activities", "op": "in", "value": ["lodging"] }`. `exemptions` lists who is
excluded, in plain text. Activity tags in use: `lodging` (hotels, motels and short-term rentals) and `home_improvement` (residential repair and remodelling work, which several counties license). Cite the ordinance or
page in `sources`.

An item that only some businesses have names the group in `appliesWhen`: `{ "group": "employees" }`, `sells_goods`,
`corporation`, `unincorporated` or `trade_name`. Use the city's own page as the source, run `npm run check`, and add a line to the Unreleased section of `CHANGELOG.md`.

## Adding industry rules

What a state requires of particular industries (a barbershop license, a pesticide business registration) lives in
`data/industries/<STATE>.json`: a list of the same items as a city file, each with an `appliesWhen` that
names NAICS code prefixes (2 to 6 digits, such as `["8111"]` for all automotive repair), `verified` and the official page
in `sources`. An item appears only for a business whose NAICS code starts with one of the prefixes, so it needs the code to be given. Every prefix must
belong to a real 2022 NAICS code (the tests check it), and `npm run check` validates the file against
`schema/industry-items.schema.json`. A new state's file also needs a line in `src/data/industries.ts`.

An item issued by a city or county rather than the state (New York City's DCWP, DOHMH and TLC licences) sets
`"jurisdiction": "city"` and scopes itself with `appliesWhen` on `county`, so it shows only inside that place.

## Adding employer mandates

What a state requires of employers by headcount (state retirement plan registration, E-Verify, harassment training) lives
in `data/employers/<STATE>.json`: the same items as a city file, with `appliesWhen` naming the `employees` group, `verified` and the
official page in `sources`. The headcount goes in the same `appliesWhen` on `employeeCount` (`{ "all": [{ "group":
"employees" }, { "field": "employeeCount", "op": ">=", "value": 5 }] }`), and it is counted in that state, so a multi-state business gets a state's items only when it has enough
employees there. Ids start with the state code (`ca.calsavers-registration`). Phase-in dates that have passed belong in
the description, because the obligation continues for new employers. `npm run check` validates the file against
`schema/employer-items.schema.json`; a new state's file also needs a line in `src/data/employers.ts`.

## Adding state duties

What a state requires of any business that operates there, whatever its size or industry (unclaimed property reporting), lives
in `data/duties/<STATE>.json`: the same items as a city file, with `verified` and the official page in
`sources`; no `appliesWhen`. Items appear for the home state and for every state where the business has employees or property. Ids start with
the state code (`de.unclaimed-property-report`). `npm run check` validates the file against
`schema/duties-items.schema.json`; a new state's file also needs a line in `src/data/duties.ts`.

## Adding a country

Add a rule pack under `src/rules/<country>/`, register it in `RULE_PACKS` in `src/engine.ts`, extend the `Country`
type and the input schema. Open an issue first to agree on the profile shape.

## Style

TypeScript strict mode, Prettier (`npm run format`), ESLint (`npm run lint`). Keep comments for the _why_.

## Reporting problems

Use the issue templates. For security issues see [SECURITY.md](SECURITY.md).

## Node versions

The library, CLI and repository tooling support Node 22.12+. `.nvmrc` pins the current LTS (22) for day-to-day work
(`nvm use`). CI runs the built package on 24 and the
full check on 22.12, so don't add dependencies or syntax that need newer.

## Playground

The playground lives in `apps/web` (Next.js, React, Tamagui). `npm run dev` builds the library and starts it at http://localhost:3000.
Prefer Tamagui's default components and tokens over custom styling.

## Researching a place thoroughly

A place is `unverified` only after a real search came up empty: the jurisdiction's own pages, its codified ordinance
(Municode, American Legal, Code Publishing, eCode360 and similar), and PDFs (fee schedules, applications, ordinances).
`node packages/core/scripts/read-pdf.mjs <https-url> [--find "business license"] [--pages 3-7]` prints a PDF's text
(needs `pdftotext` from poppler). When a page says an ordinance or fee exists but does not give it, find the ordinance
number, the fee schedule or the council minutes that adopted it. The weekly coverage bot follows the same checklist,
lists what it tried in its pull request, and also re-researches the oldest `unverified` entries
(`node packages/core/scripts/missing-local.mjs --revisit 5` lists them).

### Faster parallel source review (Claude, Codex and humans)

After search identifies specific official pages or PDFs, fetch several independent sources in one command:

```sh
node packages/core/scripts/research-sources.mjs \
  --find "annual tax" --find "exemption" --find "renewal" \
  https://www.ftb.ca.gov/file/business/types/limited-liability-company/index.html \
  https://cdtfa.ca.gov/industry/temporary-sellers/
```

Requires Python 3.9+ and Poppler's `pdftotext` for PDFs. No API key, subscription, npm dependency, or stored
documents. Download and extraction stay in memory; output is JSON Lines on stdout, one record as each source
finishes. Defaults: four parallel hosts (one URL at a time per host), 20-second total limit per source,
12 MiB input limit, two context lines around matching literal phrases, and 3,500 excerpt characters per source.
Use `--jobs 4`, `--context 4`, or `--limit 6000` to tune the batch. If your agent is in an environment with
an explicitly trusted, outbound-filtering HTTPS proxy, add `--trusted-proxy`; this mode is limited to government
hostnames and recognized code publishers. Otherwise the script validates and pins public addresses directly.

- `matches`: original and final URLs, focused passages, and PDF page numbers (HTML has no page number).
  Check jurisdiction, effective date, exceptions and the exact fee/deadline in context.
- `no_match` / `unreachable`: use the supplied search queries with Claude WebSearch, Codex web search or your
  usual search tool. Do not treat search snippets as proof. Open the replacement official page, try alternative
  wording, or inspect the PDF/ordinance manually if text is sparse or scanned.
- `truncated`: rerun with narrower terms, more context or a higher limit, or read the full original. Never
  treat a truncated excerpt as an exhaustive statement of the rule.

This is a retrieval aid, not a legal determination. Verify the official source before changing data and
follow the existing source registry, verification and test requirements. Do not save or commit raw HTML, PDF
files, extracted text or responses. No engine or published package code is involved. Run the offline helper
tests from the repository root with `python3 -B -m unittest discover -s scripts/research -v` (the PDF test
is skipped if Poppler is absent).

## Coverage

There is no generated report to refresh: the JSON in `data/` is the record, and `COVERAGE.md` only says where to look.
`npm run coverage` prints counts and a per-state table from the JSON on demand (`-- --json` for machine-readable).

## Bundle size

`npm run build && npm run size` fails when a bundle exceeds its gzip budget (`scripts/size.mjs`). Prefer adding data to
JSON files over code; raise a budget only with a reason in the pull request.

## Local coverage bot

`.github/workflows/local-coverage-bot.yml` runs weekly (or on demand from the Actions tab). It uses
`packages/core/scripts/missing-local.mjs` to find the biggest cities and counties in the ZIP data that have no seed,
asks Claude to research them on official sites, and opens one pull request that a maintainer reviews like any other
data change. It never merges. Prefer `unverified` over guesses: reject bot PRs that cite aggregator sites or
unreadable sources. Places that are not real jurisdictions are recorded in `scripts/local-skip.json` so they are not
proposed again. Run the finder yourself with `node packages/core/scripts/missing-local.mjs --cities 10 --counties 10`.

## Releasing to npm (maintainers)

One-time setup:

1. Create or sign in to an npm account with 2FA enabled. The package name `business-obligations` is currently free.
2. Pick one way for GitHub Actions to publish:
   - **Trusted publishing (recommended, no secret to leak):** publish `0.x` once by hand with
     `npm login && npm publish -w business-obligations --access public`, then on npmjs.com open the package,
     Settings, Trusted Publisher, GitHub Actions, and enter owner `Alisa007`, repository
     `business-obligations`, workflow `release.yml`, environment `npm`.
   - **Token:** create a granular access token (publish rights for this package only, short expiry) and store it as
     the `NPM_TOKEN` secret of the **`npm` environment** (Settings, Environments, npm). The workflow uses it when present.
3. Already configured on this repository: the publish job runs in the `npm` environment, which needs a required
   reviewer's approval, and the build job installs dependencies with scripts disabled and never holds publish rights.
   Tags `v*` cannot be changed or deleted (ruleset "Protect release tags"); pushing a tag does not publish anything.

Releases are automatic and need no extra secrets. Contributing a releasable change is all it takes:

1. **Title your PR as a Conventional Commit** (CI checks it, and squash merge makes it the commit subject):
   `feat(scope): ...` bumps the minor version, `fix(...)`, `perf(...)` and `revert(...)` bump the patch version, and
   `feat!: ...` (or a `BREAKING CHANGE:` footer) is breaking: major, or minor while the version is below 1.0.
   `docs`, `chore`, `ci`, `build`, `test`, `refactor` and `style` do not release by themselves. Only commits that
   touch `packages/core` count, so playground-only changes never release the library.
2. Right after such a PR merges, the Release workflow opens (or updates) **one** pull request,
   `chore(release): vX.Y.Z`, that sets the version in `packages/core/package.json` and adds the generated section to
   `CHANGELOG.md`. Hand-written notes under Unreleased are kept and merged into that section. Its CI run starts on
   its branch and, when it passes, the same job merges it and dispatches the release.
3. Merging that PR publishes: the workflow runs the checks, packs and smoke-tests the tarball, waits for approval of the
   `npm` environment, publishes to npm with provenance and creates the `vX.Y.Z` GitHub release (which creates the tag
   at the release commit). Version, changelog, tag and npm always agree.
4. Merging, releasing and deploying are event-driven (no polling). A push made by the Actions token starts no
   workflows, so the workflow that merges also dispatches Release and Playground itself: the Auto-merge workflow does
   it for pull requests from people and Dependabot (when their CI run succeeds), and the Release and coverage-bot jobs
   do it for the pull requests they open (`.github/scripts/merge-when-green.sh`). Add the label `no-automerge` to keep a PR from merging by itself.
5. Rehearse any time: Actions, Release, Run workflow with "dry run" on prints the version it would release; turn dry
   run off to open the release pull request on demand.
6. To publish without waiting for approval, remove the required reviewer from the `npm` environment (Settings,
   Environments, npm).

Other one-time setup: enable GitHub Pages (Settings, Pages, Source: GitHub Actions) so the playground deploys on each
push to `main`.
