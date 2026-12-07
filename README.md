# Samagra Shiksha PAB 2026-27 Explorer — Haryana, MP, UP, Karnataka, Maharashtra, Telangana

An interactive dashboard over the Project Approval Board (PAB) minutes for the
2026-27 AWP&B of **Haryana**, **Madhya Pradesh**, **Uttar Pradesh**, **Karnataka**, **Maharashtra**
and **Telangana**. The state buttons in the header choose which states every tab compares.

**Live:** https://bhatjunaids.github.io/pab-2026-27-explorer/

## What's in it

Four tabs, written for people making decisions:

| Tab | What it answers |
|---|---|
| Summary | One state on one page: new money, how much is in our focus areas, what needs attention and a suggested step for each, every focus area (asked / approved / spent last year) with the items and the board's reasons inside |
| Compare states | Focus areas side by side (₹ crore, share of new money, approved vs asked, last year's spending) and the rate each state is paid per unit |
| Ask | Plain-English questions → a validated filter → figures computed on the page |
| Full details | The in-depth pages: cuts, last year's spending, unfinished work, schools and districts, full budget, any item, state indicators, funding, data checks and CSV downloads |

`#home/UP` (or `Haryana`, `MP`, `KN`, `MH`, `TG`) links straight to one state's summary.

### Changing the focus areas

Edit `docs/focus.js`: each area lists national activity codes or a rule on the budget head. No rebuild is
needed, but raise the `?v=` number on the scripts in `docs/index.html` so browsers fetch the new file. The page
refuses to load if a budget line is claimed by two areas. Areas cover classes up to 8, plus all teacher education.

### How "What needs attention" is decided (`docs/simple.js`)

* SNA-SPARSH account not open at the PAB meeting.
* A focus budget head spent under 60% last year and has ₹1 crore or more this year. 2025-26 spending is published
  only for whole heads, so it can be wider than the focus area.
* FLN material rate below 60% of the highest rate among the other states.
* ₹1 crore or more cut from focus areas; ₹10 crore or more of older focus-area work unfinished.
* A quarter or more of DIET academic posts vacant.

The suggested steps are the dashboard's prompts, not PAB decisions.

## Data and checks

`pipeline/` rebuilds everything from the three PDFs (kept out of git in `pdfs/`):

```
cd pipeline
python3 extract_items.py     # Annexure III line items (geometry-based table read)
python3 extract_summary.py   # PRABANDH summary tables in Annexure III
python3 validate.py          # 1,158 reconciliation checks; exits non-zero on any failure
python3 extract_spill.py     # Annexure II spill-over + its own checks
python3 extract_schools.py   # Annexure IV school lists (parallel; ~10 s)
python3 build_data.py        # minutes-vs-annexure reconciliation, writes docs/data.json + docs/schools.json
```

or simply `./build.sh`.

* **1,473 line items** reconcile with every printed subtotal, every sub-component and major-component row, the scheme totals and the FLN row, on both the proposal and recommendation side (2,300 checks); qty × unit cost = amount on all 2,946 sides.
* **554 spill-over works** reconcile with the Annexure II scheme table and major-component pivot.
* **77,725 school-list rows** (MP, UP, Karnataka, Telangana) — for 93 works the listed quantity equals the recommended physical quantity exactly.
* **Minutes Section II** (the financial table) is recomputed from the annexures: every row matches to within rounding.
* The minutes' narrative is transcribed in `pipeline/minutes.py`. Only Haryana has a usable text layer. **MP, UP and Maharashtra have unreliable OCR and Karnataka and Telangana have none, so their figures were read from rendered page images.** Every figure carries its PDF page.
* **Two PRABANDH templates.** Maharashtra's sheet is a newer layout (12 columns, no R/NR column). `extract_items.py` reads both; Maharashtra's R/NR flag is taken from the national activity code (or wording, for 62 codes seen nowhere else) and then verified against Maharashtra's own recurring / non-recurring totals for every major component.

### Findings from the cross-check

1. **MP**, **UP** and **Maharashtra** (PDF p.12 in each): para (i) of Section II states central and state shares that do not add up to the approved total with the opening balance; para (ii) of the same section does. The dashboard uses para (ii).
2. **UP** (PDF p.5): para 1 gives government enrolment share as 52.3%, para 3 as 39.1%; 39.1% is consistent with the unaided share and is used.
3. The minutes define "spill-over" differently: Haryana, MP, UP and Maharashtra print Annexure II's *Balance Remaining* (before cancellations); Karnataka and Telangana print its *Actual Spillover* (after). `build_data.py` detects the basis per state and reconciles each on its own.
4. PRABANDH names the vocational sub component differently in line items and summary; UP's "Opening of New School" is rolled into "Opening of New / Upgraded Schools". Both are aliased (`SUB_ALIAS` in `pipeline/common.py`) only after the totals were shown to match.
5. **Maharashtra's approval is interim** — Samagra Shiksha 3.0 is pending and a supplementary PAB will follow. Its minutes' index lists an Annexure IV school list that the PDF does not contain.

## Ask — how it stays honest

A model may choose *what to look at*, never *what the number is*. A question becomes a
FilterSpec (dataset, states, name terms, conditions, grouping, measure). `coerceSpec()`
drops anything invalid and says so; `execute()` computes every figure from `data.json`;
the spec that ran is always shown. Two translators produce the same spec:

* a **built-in parser** (no key, always available), and
* **Claude** via structured outputs, using the reader's own API key stored only in their
  browser's local storage and sent only to `api.anthropic.com` (Opus 5 default; Sonnet 5 / Haiku 4.5 selectable).

## Units

The PDFs report ₹ lakh; the site shows ₹ crore (1 crore = 100 lakh) and unit costs in rupees.
"Per govt child" uses the government-school enrolment share quoted in each minutes
(Haryana 38%, MP 53.6%, UP 39.1%, Maharashtra 24%, Telangana 35.3%; Karnataka's minutes do not state it) and is approximate.

Source: PAB minutes for AWP&B 2026-27 — Haryana (05.06.2026), Madhya Pradesh (03.06.2026),
Uttar Pradesh (14.05.2026), Karnataka (10.06.2026), Maharashtra (20.05.2026), Telangana (10.06.2026),
Department of School Education & Literacy, Ministry of Education.

To add a state: put its PDF in `pdfs/` as `<CODE>.pdf`, add a row to `STATES` in `pipeline/common.py`
(page ranges for Annexure III detail tables, Annexure II and Annexure IV), transcribe its narrative in
`pipeline/minutes.py`, and run `./build.sh` — it stops on any total that fails to reconcile.
