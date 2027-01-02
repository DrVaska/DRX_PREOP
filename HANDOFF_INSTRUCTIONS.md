# Preop Clinic Preoperative Questionnaire (Form №IV-300-7/ა) — Antigravity Handoff Guide (v0.94)

**Project Owner:** Dr. Vasil Khachiashvili — Chief of Anesthesiology & Operation Theatres, Todua Clinic (Tbilisi, Georgia)  
**Scope:** Elective and semi-elective surgeries at Todua Clinic  
**Current Version:** `v0.94` (`schemaVersion: 3`, 260/260 automated clinical, integrity, offline & print tests passing)
**Core Philosophy:** **Minimal Patient Input — Maximum Clinical Value** (and Minimal Clinician Clicks)

**Test server (`v0.84`, `server/`):** the owner asked for the simplest way: testers finish the form on preop.drx.ge, the server keeps it, the clinician sees it. No links for patients and no e-mail login yet, do not add them unasked. `callServer()` is the only place that uses the network and `SERVER_URL` is empty outside preop.drx.ge. Since `v0.85` `sendUnsent()` sends finished forms that have not arrived (reload, `online`, page visible again). Since `v0.87` the clinician's entries go as a difference (`changedNotes()`), the Worker puts them over the saved ones; `reviewedOf` = `savedAt` of the reviewed version; `dasiSeen` = the patient's answers the clinician saw, to the items of DASI and since `v0.90` to everything the clinician denied (`PATIENT_SAYS`): a newer "yes" of the patient counts; a tick in Caprini and a "no" in RCRI saved from two devices: the tick counts; the Worker keeps `saved_at` when the same form comes again. Since `v0.92` the form signed last counts, not the one that arrives last (`signature.signedUtc`; a refused older form gets a `savedAt` of its own, so the next refresh brings the newer one), and a deleted visit leaves `{}` with the time of deletion, so an older copy does not bring it back; a form signed after that does. This relies on the clocks of the devices. `tests/server_test.mjs` checks the Worker on an in-memory SQLite. Deploy the Worker before the page: the old one would replace all entries by the difference. The reading code is the Worker's secret `PANEL_CODE`: never write it into the repository. Before real patients: encryption, own logins, a log, retention and the clinic's consent. Deploy: `cd server && wrangler deploy`.

**v0.74 clinical audit:** what was fixed in `v0.75` and what the owner left as it is, see [the table](#clinical-audit-v074).

**Codex audit of 100 invented patients (v0.76, 2026-12-29):** eight of its 16 findings are fixed in `v0.77` (see `CHANGELOG.md`). Left as they are, do not raise again: STOP-Bang without the neck size, the clinic's DASI version, fasting counted from the arrival, calendar colours, CPAP as the O point of STOP-Bang, SGLT-2 "72–96 სთ", general source line, GLP-1 wording (the owner's).

**Second audit of 100 invented patients (v0.76–v0.77, 2026-12-29):** seven points are done in `v0.78` (see `CHANGELOG.md`). Left as they are by the owner's decision, do not raise again: creatinine for apixaban / rivaroxaban, ACE inhibitors, sartans and diuretics; ECG by ESC 2022 and for methadone (everyone in Georgia has an ECG); troponin; ASA rules; RCRI percentages; phentermine and Reduxin (not registered). Wrong in the audit: lithium (UpToDate says continue), aspirin 7 days (ESC 2022: at least 3), arthroscopy missing in Caprini, `html lang`. Open: fondaparinux time, advice for Parkinson and rheumatology medicines.

**Gemini's audit of 100 invented patients (v0.76, 18 of them again on v0.78, 2026-12-29):** four points are done in `v0.79` (see `CHANGELOG.md`). Do not raise again: creatinine for apixaban / rivaroxaban (owner), aspirin 5–7 days, lithium, pentoxifylline (UpToDate: last dose on the morning of surgery), a low-risk line for daily GLP-1. Open: pyridostigmine and fondaparinux (not in the owner's sources), fasting of infants.

**Audit of 150 invented patients (v0.80, ASA II / III / IV, 2026-12-29):** all scores were right; its five findings and two of ours are done in `v0.81` (see `CHANGELOG.md`). ASA IV that is written only in free text (EF 25%, severe stenosis, stent < 3 months, decompensated cirrhosis, irregular dialysis) and COPD on home oxygen stay III automatically: the clinician confirms the class. The rule "ASA rules unchanged" is lifted only for the additions named under ASA-PS, `v0.81`.

**Codex audit of 150 invented patients (v0.81, 2026-12-29):** 13 of its 15 findings are done in `v0.82` (see `CHANGELOG.md`). Left as they are by the owner's decision, do not raise again: one time (6 h) for unfractionated heparin by any route and dose; PDE-5 inhibitors stopped 24 h before, also in pulmonary hypertension.
- **Caprini and RCRI (`CAPRINI_IN_RCRI`, `ihdNow()`, `hfNow()`, `strokeNow()`):** infarction, heart failure or stroke (< 1 month) ticked in Caprini is the same fact in RCRI, ASA, the tests and the red list. The clinician's last word counts: the tick takes away an earlier "no" in RCRI (`setClinicianBool()`), a later "no" takes away the tick (`v0.83`, owner); a "no" taken back returns it, and a tick taken back returns the "no" (`v0.88`).
- **`state.q34Drugs`:** substances behind the buttons of A13 / A14, so that the time of the last dose goes away with another substance or form (Eliquis, then Pradaxa), not with a corrected spelling. Not part of the signature.
- **A13 for the clinician (`chipText()`):** the name from №34 instead of the label of the button; the patient's screen is unchanged.
- **Local forms (`quietLocalForms()`):** a gel, ointment or drops of heparin, NSAID or steroid go to "other medicines" without advice, ASA class or tests. Other groups are not touched: hormone gels and sprays act on the whole body.

**Codex, 200 edge cases (v0.82, 2026-12-29):** six of its seven findings and its three questions are done in `v0.83` (see `CHANGELOG.md`). Left by the owner's decision, do not raise again: a record begun in v0.81 and changed in v0.82 keeps the old time of the last dose (records live only in `sessionStorage`).
- **Last dose:** a new substance under the same button clears its time. A combined pill (DuoPlavin) has one question for both its buttons (`doseTwins()`, `setChipDose()`).
- **Forms:** each name joined in one row has its own form (`joinedParts()`); `formBeside()` reads several words in brackets if all are about the form.
- **Valve stenosis:** only the diagnosis itself may be denied; any other words after "not" leave the line in the red list.
- **Menopause:** a question mark or a word of doubt is not menopause.

**Check of 1000 invented patients with heart disease (v0.87, 2026-12-30):** all scores, ASA classes and calendar colours were right. Five defects and three small ones are done in `v0.88` (see `CHANGELOG.md`).
- **Insulin:** `confirmedInsulin` yes / no counts in RCRI, ASA, the tests, the red list and the medicines; a name the patient wrote in №34 stays in the list of medicines.
- **Valve stenosis:** before the search, the stenosis of an artery or of the spine is taken out of the text together with the "and" after it.
- **Names of medicines:** `registeredMedAt()` first looks for the name as it is written, then without the dose written on to it, then without the Georgian "-ს". In `nearestMed()` a blood thinner comes first among equally near names.

---

## 1. Non-Negotiable Legal & Clinical Constraints (NEVER VIOLATE)

1. **100% Preservation of Official Form №IV-300-7/ა:**
   - Approved by Order №108/ნ of 19 March 2009 (`docs/official_form_iv_300_7a_reference.pdf`).
   - **Zero items may be removed, merged, or reworded** from the official form:
     - `43` numbered items (`q1`–`q43`)
     - `17` sub-questions (`q1`×3, `q2`×3, `q6`×4, `q8`×2, `q9`×3, `q12`×2)
     - `4` Preop Clinic SNAQ items (`snaq1`–`snaq4`, printed right after №31)
     - `2` Gynecology items (`lastCycle`, `pregnant`)
     - Separate metadata fields for `ბარათის ნომერი` (`cardNumber`) and `პალატის ნომერი` (`wardNumber`); since `v0.45` staff enter them (with `department`) in the clinician panel, they stay in both prints
     - Official header, confidentiality notice, and patient signature line.
   - **Official PDF Answers = STRICTLY `დიახ` / `არა` ONLY.** Never add `"არ ვიცი"` (Unknown) to official Form №IV-300-7/ა questions. `"არ ვიცი"` / `"ვერ ვცდი"` is allowed **only** on modern anesthesiology annex questions (`A1`–`A17`).
   - **Never fabricate `"no"` for unanswered conditional sub-questions** in JSON or print output. `q8` (vision) and `q9` (oral/dentures) sub-questions are always visible; `q1`, `q2`, `q6`, `q12` sub-questions expand conditionally on parent `"yes"` and print as `— (მშობელი: არა)` when parent is `"no"`. Flipping `დიახ → არა` or `female → male` cleanly clears dependent sub-answers, chips, last-dose entries, free text, and gynecology values.
   - **Depersonalized Reference PDF:** `docs/official_form_iv_300_7a_reference.pdf` has had patient name, 11-digit personal ID, visit timestamp, and internal record ID metadata redacted. **Never hardcode real patient PII** into code, tests, or demo mode.

2. **Patient UX Rules:**
   - **Neutral calm styling in Patient Mode:** Selected `დიახ` is dark navy, `არა` a lighter blue, `არ ვიცი` pale blue with a thick navy frame (at least 3:1 between them), never alarming red.
   - **Look (`v0.60`, taken from the clinic's printed brochure; owner's decisions):** all colours are variables in `:root`; do not write raw colours in the markup. Yellow (`--yellow`) only on navy and never in the clinician panel, where it would read as "moderate risk". Red (`#C8102E`) only for risk, delete, a wrong PIN and the DrX logo. Questions are rows on one white sheet (`.sheet`, `.q-item`, `.q-num`) with no box around each. The navy band (`renderCover()`) is on step 1, step 8, the final screen and `#prep` only.
   - **Cards (`v0.89`, the owner chose this one of three designs, for all screens):** light header, white cards with round corners and a soft shadow instead of frames, one navy main button on a page, the clinician's list rows filled with the colour of their risk. It is one block at the end of the styles (`@media screen and (forced-colors: none)`): first what all screens share (`:root …`), then the sizes of a tablet (`.w-sm`) and of a computer (`.desk`, set by `applyTextScale()` from 1000px). Change the look there. The rules above it still draw the print, the high contrast mode and all sizes that the block does not name. Same colours, texts, order and yes/no buttons as before; the printed papers and the saved picture did not change.
   - **Capitals (Mtavruli):** class `.caps`, weight 700, short headings only, never questions or buttons. The letters come from the font feature `case`, so the text in the HTML stays in ordinary letters; do not type U+1C90–1CBF characters.
   - **Header buttons (owner's request):** one height (1.85em), one light fill without a frame, one text size (13px) for the language, text size, doctor, new patient and step buttons. No button may be larger than in `v0.59`.
   - **Signs (owner's choice, for now):** DrX everywhere (`#drxMark` in the header, reused by the patient's sheet; `paintPrepPicture()` draws the same tile). The clinic's sunburst will replace it on patient pages once the clinic agrees. Until then it stays out of this public repository: the traced shape is only on the owner's computer, in `clinic_sign.svg`, which git ignores.
   - **Compact `32px` Yes/No buttons beside the question** (`min-height: 2rem`; owner's choice, do not enlarge), zero scroll-jump on tap (`render(false)`). Rows use `.q-row` / `.q-text` / `.yn-group`. Questions with a third answer (`"არ ვიცი"` / `"ვერ ვცდი"`) use `.q-row-below`: buttons below the text. With enlarged text the buttons may also drop below when there is no room.
   - **Font (owner's choice, `v0.52`):** FiraGO, licence SIL OFL 1.1, cut down to the needed characters and named "Preop Sans" because "Fira" is a reserved name. Files: `app/assets/fonts/` (weights 400–700, 24 KB each); the build puts them inside the standalone file, never load a font from the internet. If a new symbol looks different from the text around it, add it to `UNICODES` in `scripts/make_font.py` and run the script. `☐ ☑ ✓ ✕` are not in FiraGO and use the device font.
   - **Text size buttons `ა−` / `ა+`** (`TEXT_SCALES`, `applyTextScale()`) change the root font size. Therefore: write sizes in `rem`, never in `px`; never use `@media (min-width: …)` for layout, use `sm:` classes, which follow the `.w-sm` class on `<html>` (screen width divided by the text size). Header and footer sizes are in `em` inside `.bar`.
   - **Desktop layout (`v0.53`):** classes on `<html>`, set by `applyTextScale()`. `.with-side` (patient, from 1000px wide and about 550px high): the steps with their names stay on the left; the same `#patientProgressWrap` element moves from the header to `#sideNav`. `.w-lg` (from 1180px): the calendar stands beside the patient list, and the patient summary (`#clinLeft`) stays beside the calculators. Phones and tablets below these widths keep the old layout.
   - **Mouse wheel:** no `type="number"` fields (the wheel changes the value), no `behavior: 'smooth'` (the browser ignores the wheel until it ends), no lists with their own scroll inside the page.
   - **Clinician panel, position on the page (`v0.61`):** a calculator opened from the list at the bottom is brought into view (`showCalcCard()`), and the tapped button stays in its place when lines above it change (`rememberTapped()`). Each calculator card has the id `calc_<key>`.
   - **Keyboard:** `render()` gives the focus back to the same button after an answer; keep `data-*` attributes unique per button.
   - **Zero `"ყველა არა"` (All-No) button** — replaced with `"დარჩა N"` jump-to-first-missing navigation.
   - **ASA/ESAIC 8–6–2 Fasting Card:** Informational only (no last-food/last-drink time inputs), using the 4 custom minimalist white-background 3D illustrations (`app/assets/fasting_*.jpg`) + acknowledgment checkbox. Since `v0.47` it is the last screen, opened after the signature is confirmed (owner's decision); the checkbox is therefore not bound to the signature.
   - **Rules to take home (`v0.56`):** `renderPrepRules()` is shared by step 8 and by the page `#prep` (`isPrepPage()`), which shows the rules alone. `PREP_QR` holds one QR code per language (`#prep`, `#prep-ru`, `#prep-en`); if an address changes or a language is added, make a new code (test 164 reads every code back). The code shows from 600 px screen width (`.big-screen`), a phone gets only the picture button. `paintPrepPicture()` draws the picture on a canvas from the same `PREP_*` texts; `savePrepPicture()` opens the share menu on iPhone and downloads elsewhere. No patient data in the code, the page or the picture.
   - **Take back / fill in again (`v0.56`)** — `answerTap()` handles every yes/no button. A second tap takes the answer back, a double tap within 600 ms counts as one, and the details below come back with the same answer. `restartAnswers()` retains the first page, clinician entries and visit link. `resetSession()` starts a separate blank form and keeps the calendar.
   - **Fasting pictures (`v0.55`):** size follows the screen (`.food-grid`, `.food-card`, `.food-pic`, `.food-txt`): beside the text on a phone, above it with large text, on a tablet (two by two) and on a desktop (four in a row). The picture files are cut to 3:2 (960×640) without empty margins and with a pure white edge; a new picture needs the same shape.
   - **Preparation rules and patient sheet (`v0.54`):** step 8 also holds the updated text of the clinic's old leaflet. `PREP_FASTING*` and `PREP_SECTIONS` are the only place of this text: `renderNpoStep()` shows it, `buildPatientSheet()` prints it (`buildPrintArea('sheet')`, button `#btnPrintSheet`). Fasting times are counted back from the arrival at the clinic (owner's decision); the old "no food from 21:00" rule was dropped, do not bring it back. The sheet must stay on one A4 page and must not print medical answers or `visitDate` (that is the visit to the anesthesiologist, not the day of surgery).
   - **No clinical scores or Red Flags shown to the patient.** After stroke-validated, hash-bound signing, the patient sees a calm completion screen.
   - **Patient i18n (`v0.57`–`v0.58`, KA / RU / EN):** `SUPPORTED_LANGS = ['ka', 'ru', 'en']`, `LANG_META`, and `TRANSLATIONS` translate Patient Mode, Step 8 / `#prep(-ru|-en)`, `paintPrepPicture()`, and `buildPatientSheet()` without mutating `OFFICIAL_ITEMS`/`SNAQ_ITEMS`/`DASI_ITEMS`/`MODERN_ITEMS`. Deep links support `?lang=ka|ru|en` and `#prep-ka|ru|en` (updated on `hashchange`). `state.lang` is excluded from `computePayloadHash()` so switching language never invalidates a signature. Embedded FiraGO (`Preop Sans`) includes Cyrillic (`U+0400-04FF`). When `lang !== 'ka'`, `#p_personalId` accepts up to 20 alphanumeric characters (`inputmode="text"`). Clinician Dashboard, Calendar Queue, EMR plain-text report, Official Form №IV-300-7/ა (`official`), and Anesthesiology Annex (`full`) remain 100% Georgian, showing subtle language badges (`ენა: РУ` / `ენა: EN`, `შევსების ენა: რუსული` / `ინგლისური`).

   - **Languages, what to keep in mind (`v0.59`):** `getMissingItems()` gives Georgian labels; pass `forPatient = true` only for text the patient reads. The header switcher hides (`.no-lang`) when large text leaves no room on a phone; the full names on step 1 and on the rules page stay. `keepLangInUrl()` keeps a language chosen by hand after a reload of a `?lang=` or `#prep-xx` link. A new header button or a longer label must pass `npm run test:browser` **before the push**: the simulation suite does not see widths, and the site is published even when CI is red.

3. **Clinical Safety & Calculator Integrity Rules:**
   - **All clinician inputs default to `null`** (never pre-filled `postopOpioids: true`, `vteSurgeryBand: 'major45'`, `spo2Band: 'ge96'`, etc.).
   - **Incomplete scales return `{ status: 'incomplete', score: null, missingFields: [...] }`** — never assign `ASA I` or `"no critical risk found"` on an empty/incomplete form. `buildClinicianSummary().unanswered` lists the open questions; the panel, the text report and the annex print name them in one line.
   - **Drug advice only in one place (owner's decision, `v0.62`):** the clinician's table "წამლები ოპერაციამდე" says what the standard advises (continue / skip in the morning / stop earlier / clinician decides). Everywhere else use non-prescriptive verification language. No doses anywhere, and the patient never sees the table.
     - Data: `MED_GUIDE` (one entry per group: action, label, text, `stems` in Georgian, Latin and Russian) and `MED_COMBOS` (one pill, several groups). `ANTICOAG_GROUPS` and `HIGH_RISK_Q34_DRUGS` are reused, so a brand added there is known here too. Sources: UpToDate "Perioperative medication management" (2026) and Miller's Anesthesia, 10th ed., ch. 28; where they differ, UpToDate. Do not add a group or a time that is not in these sources. Since `v0.77` (owner's decision): with a stent in A2 aspirin shows only "გაგრძელდეს" (`medicationSections()`), and Pradaxa with eGFR < 30 says that a neuraxial block is not recommended (ASRA). Since `v0.79` (owner's decision) metamizole has its own group: need not be stopped. A combined pill gets one row with one advice for the whole pill (`wholePill()`, `combinedPills()`; rule approved by the owner, worked out from the substances, not in UpToDate): never list what to do with its substances, the patient cannot divide it.
     - **One format for times (owner's decision):** "შეწყდეს 24 სთ-ით ადრე". Hours up to 96, days from 5 on, never weeks or "last dose on day 2". `text` is a list of lines: the usual case first, then "condition: შეწყდეს 72 სთ-ით ადრე". Drugs with different times are separate groups, so each shows only its own. Test 172 checks this.
     - **GLP-1 (owner's wording):** weekly forms "განიხილეთ შეჩერება 7 დღით ადრე"; daily forms are left out on the morning; every form: 24 h of liquids only and a gastric ultrasound (also at low risk, owner's decision). Since `v0.78` weekly forms begin with who may go on with it (`GLP1_LOW_RISK`). Source: multisociety guidance 2024 (ASA, AGA, ASMBS, ISPCOP, SAGES), doi 10.1007/s00464-024-11263-2.
     - `recognizeMeds()` reads the whole №34 text; close Georgian consonants (ქ/კ/ყ, თ/ტ, ფ/პ, წ/ც, ჭ/ჩ) count as one letter. Nothing the patient wrote is dropped: unknown names are listed in one line. A new name must match only its own group; test 172 compares the whole dictionary with itself.
     - **Registered medicines (`v0.65`):** `app/assets/meds_ge.tsv`, one line for each substance: groups, substance in Latin and Georgian, then the names. Never edit it by hand: `scripts/make_meds.py` makes it from the national register's Excel files (how to download them is written at the top of the script; the files themselves stay out of the repository). The group comes from the active substance and the form, not from the sound of the name. To correct a group change `GROUPS`, an everyday name goes to `ALIASES`, a medicine the register lacks to `EXTRA`. The build puts the list into `MEDS_RAW`.
     - `recognizeMeds()`: a whole registered name decides its groups. `MED_GUIDE` / `MED_COMBOS` answer for everything else, and also when the register knows no group or fewer groups than they do. `soundKey()` gives one spelling for Georgian, Latin and Cyrillic; if two medicines of different groups sound the same, nothing is guessed.
     - **№34 rows:** `state.texts.q34` is still the only record (hash, prints, reports). `state.medRows` only remembers how it is divided into name and dose and is ignored when it does not match the text (`medRows()`); write with `setMedRows()`. `bindMedList()` works on the rows in place, without `render()`, so that the phone's keyboard stays open. Leaving a name field must never write old rows into the state: drawing another record also takes the cursor away (the browser smoke test checks this).
     - **№34 and A13 / A14 (owner's request, `v0.68`):** a recognised medicine is never asked about again. When the patient answers "yes", `syncQ34Chips()` ticks the buttons known from №34 (`q34For()`); medicines that belong there without a button of their own (metformin, dipyridamole) are ticked by name; only names the program does not know are offered. `state.q34Ticked` remembers what was ticked, so a button the patient takes off does not come back and one whose medicine leaves №34 goes away; it is not part of the signed answers. The yes / no question itself stays, because the last dose is asked under it. `detectHighRiskMedsInQ34()` now uses the same groups as the medicines table (`groupsForQuestions()`), not letters; ointments, gels and drops do not count there.
     - **Several medicines in one row (`v0.68`):** `recognizeMeds()` returns as `unknown` also the names left beside a recognised medicine (`leftNames()`); `BESIDE_MED` lists the words that are not a name (form, time, reason, maker): add a word there if the program asks about it for nothing. `LOCAL_FORM` works on each part of a row (`MED_JOIN`).
     - **Caprini (`v0.68`, owner's request):** +1 in women for estrogen of any kind, tamoxifen, raloxifene, toremifene, anastrozole, letrozole found in №34 (`estrogenMeds()`; Cronin et al. 2019, doi 10.1177/1076029619838052). Progestogen alone, exemestane and testosterone do not count. The clinician can change it (`confirmedEstrogen`).
     - **Misspelled names (`v0.69`):** `nearestMed()` finds the registered name one letter away (two from nine letters on) and `unknownMedText()` shows it to the clinician only ("ვარფრინი (იქნებ „ვარფარინი“…?)"). It is a hint: no group, no advice, no change of A13 / A14. Medicines not registered in Georgia (Contrave, Subutex, Jumex, Reduxin) may stay unrecognised (owner's decision).
     - **BNP (`v0.69`, owner's request):** `suggestedTests()` offers "BNP ან NT-proBNP" with known cardiovascular disease, at 65 and older, or at 45 and older with chest pain, dyspnea or arrhythmia; not before minor surgery, not under 18 (AHA/ACC 2024, class 2a; within ESC 2022, class IIa). ESC also counts risk factors alone (hypertension, diabetes, smoking); they are left out on purpose.
     - **The clinic's cardiac algorithm (`v0.85`, the clinic's own recommendation, details decided by the owner, do not raise again):** step 1 (`cardiacStep()`) = RCRI ≥ 3, or RCRI 2 with a cardiovascular disease (`knownHeartDisease()`, hypertension alone does not count) or from the age of 65, or any other RCRI 2 only when `highRiskSurgery` is yes ("ifHighRisk" while it is not answered). Age ≥ 65 alone is not enough. Step 1 or DASI ≤ 34 alone = cardiologist; DASI ≤ 34 = echo, BNP and "consider" troponin; step 1 with an empty DASI = "fill in DASI", never an automatic echo. High BNP is only a text, without a field for the result. Exertional symptoms, arrhythmia, stent, valve, pacemaker and ICD = cardiologist whatever the scores are; №7 (syncope) alone is not. Before minor surgery (`vteSurgeryBand === 'minor'`) only symptoms and valve stenosis count. Nothing of it applies under 18. The picture says DASI < 34; the program keeps ≤ 34 (AHA/ACC 2024).
     - **ECG (`v0.70`, owner's request):** the same known diseases as for BNP plus a pacemaker, not before minor surgery; symptoms (№1, №2, №3, №7, A1) before any surgery; never for age alone.
     - **Menopause (`v0.70`):** `menopauseReported()` reads the field for the last cycle; it removes the pregnancy test and the breast-feeding question (`lactationAsked()`).
     - **`maoiB` (`v0.70`)** is a group of its own only because of the word "ნევროლოგთან"; the times are those of `maoi`. **`maoiA` (`v0.93`)** is moclobemide alone: reversible, 24 hours (UKCPA). Tramadol beside any of the three moves from "keep" to "decide" (`combinedPills()`).
     - **`maybeThinners()` (`v0.93`):** names in №34 that only look like a blood thinner. They give the red line and the test (INR, creatinine), never a line of advice: a guess is not a recognised medicine.
     - **`recognizeMeds().named` (`v0.94`):** other medicines of a row typed without commas ("Synthroid 88 mcg Toprol 50 mg"). `nameStarts()` finds where each begins: a word with its own dose in a row of several doses, a word like a registered name, or the only word between two known medicines. They are cut out of `drug` and always listed as unknown; the other left words are remarks and stay in the dose.
     - **`isThinnerInWords()` (`v0.94`):** "სისხლის გამათხელებელი", "blood thinner" without a name: the red line of A13, no guess. Words about sputum are left out.
     - **Child's BMI (`v0.69`):** `calcAnthropometrics().underweight` (BMI < 16) is for adults only; use it, not `bmiExact < 16`.
     - **Visit identity (`v0.73`):** only an explicit local `encounterId` links a form to an existing record. Never merge on name, personal ID, age, sex or date. Reopening a calendar row, reloading the tab and restarting answers keep the link. A new patient or JSON import gets a fresh link. A legacy form without a link creates a separate record on its next save.
     - **Contraceptives (`v0.68`):** `contraceptive` (with estrogen; UpToDate, Miller) and `progestogen` (without; US MEC 2024, CDC: surgery is category 1) are separate groups. Do not merge them: the advice about stopping is only for estrogen.
     - `suggestedTests()` lists tests only with a reason from the answers. It adds no input fields and changes no score.
   - **Recent stroke (`v0.62`):** the A4 chip `stroke_recent` counts as a stroke in every score (in ASA it gives IV, `v0.70`); use `strokeReported()`, not the chip.
   - **Exact clinical formula guardrails:**
     - **ASA-PS (automatic suggestion, rule approved by the owner in `v0.49`):** №5 = at least III; №1, №2, №36 and epilepsy = at least II; №35 and №37 set no class but are named on the card instead of "no systemic illness". The clinician's yes / no (stroke, insulin, COPD, DVT/PE, cancer, pregnancy, sleep symptoms) replaces the patient's answer; confirmed IHD / HF = III, creatinine > 2 = II. ASA I is given only when all health questions (official, `A1`–`A17`, pregnancy) are answered. `asaConfirmed` always wins. Since `v0.50` (owner's decision) also at least II: №10, №12a, №17, №40, №41, steroids, GLP-1, SGLT-2 (`A14`), CFS 5, DASI ≤ 34. Since `v0.77` also №12b (purulent sputum); `A8` sets no class.
     - **ASA-PS, additions approved by the owner in `v0.70`:** №43, A17 anemia and a medicine for a long-term disease (`longTermMeds()`, used only when no other factor is found) = at least II; `stroke_recent` = at least IV; A1 "no" with only `joint_leg` = II; when the class would be I but A1–A5, A13, A14 or A17 is "არ ვიცი", or A4, A7, A11, A14 is "yes" without a chip, the class is `incomplete` ("კლასი დასაზუსტებელია"). A new substance for a long-term disease without advice goes into `LONG_TERM_SUBSTANCES`.
     - **ASA-PS, additions approved by the owner in `v0.81`:** at least IV with heart pain at rest (№1b) and ischemic heart disease (`ihdNow()`: the clinician's yes or a stent in A2); pain at rest without it stays III. At least IV also when the clinician ticks sepsis, infarction or stroke (< 1 month) in the Caprini card; sepsis is in the red list too.
     - **Clinician's correction:** every patient answer that is scored and has a `confirmed…` field shows its yes / no buttons in the card when the patient said yes or left it unclear.
     - **Stroke, pregnancy (`v0.75`):** where the clinician's word matters use `strokeNow()`, `recentStrokeOpen()`, `pregnantNow()`: a "no" of the clinician clears the alert too.
     - **Pregnancy:** the gynecology part is shown only when the chosen sex is female (owner's decision, `v0.51`). Use `pregnancyReported()` / `lactationAnswer()`; older records can hold these answers without a sex, so only "male" excludes them.
     - **Calendar row:** RCRI ≥ 2, ARISCAT ≥ 45, Caprini ≥ 5, CFS ≥ 5, Mini-Cog ≤ 2 and DASI ≤ 34 are named in the row and make it at least yellow. By themselves they do not make it red (owner's decision: Caprini ≥ 5 is too common). Since `v0.75` an unfinished RCRI, ARISCAT or Caprini whose known points already reach that limit is named too ("ARISCAT ≥47"); the score itself stays `null`. Short reasons name what was ticked: night pain and night dyspnea apart, "ანტიაგრეგანტი" for aspirin / clopidogrel (`bloodThinnerLabel()`).
     - **RCRI / DASI cards:** `A10` hemodialysis is a reason to open them like №19 (`v0.72`); it adds no point, creatinine > 2 is the clinician's.
     - **`A7` chips:** `copd` is COPD only; `inhaler` is separate, opens ARISCAT and gives no points.
     - **Open cards (`v0.75`):** `active` = the scale counts (score, ASA, calendar, EMR, print): it has a reason, was added by hand or holds data entered by the clinician. `open` = its card is on the screen. ✕ (`manualScales[key] = false`) only folds the card; entered data keep counting. Results are never tied to `open`.
     - **RCRI:** Epilepsy ≠ CVA/TIA; GLP-1/SGLT-2 ≠ insulin; patient symptoms (e.g. chest pain) trigger RCRI but require clinician confirmation of IHD/HF/Cr>2. A stent in A2 counts as IHD (`ihdReported()`, owner's rule, `v0.64`); the clinician's no replaces it. Since `v0.77` a defibrillator does not (owner's decision: it is also implanted in nonischemic cardiomyopathy): it opens RCRI and DASI, the clinician answers about IHD. Pacemaker and valve do not count.
     - **Apfel PONV:** Difficult intubation does NOT add a point; PONV + motion sickness combined = max `+1`. Since `v0.77` 1–2 factors = medium, two medicines; ≥ 3 = high (`apfelAdvice()`).
     - **Caprini (`v0.75`, owner's request): the full 2005 version**, the one validated in surgical patients (doi 10.1097/PRS.0b013e3182589e49); the extra factors of the 2013 version (smoking, insulin, BMI > 40, chemotherapy, transfusion, > 2 h) were not tested in validation studies (doi 10.1177/1076029619838052) and are left out on purpose. What the questionnaire does not ask is ticked by the clinician: `CAPRINI_EXTRA` (one place for field, points, label). Not ticked = absent, as on the paper form. After `stroke_recent` (3 months) the card asks whether it was within a month (`capStroke`, +5).
     - **Caprini, patient items:** `q43` bleeding ≠ thrombophilia (`+3`); A11 "yes" is `+2` with or without a chip (`v0.71`: malignancy present or past). `pastCancerReported()` = the chip `past_cancer` or `mastectomy` without `active_cancer`. For ASA and tests only `activeCancer()`.
     - **STOP-Bang:** Requires all 8 items including clinician neck circumference (`>40 cm`) to mark `complete`. `stopBangRisk()`: 5–8 = high; 3–4 = high with ≥ 2 STOP items plus male sex, BMI > 35 or neck > 40 cm (Chung 2014, 2016), otherwise moderate. CPAP ticked by the patient = "OSA უკვე დადგენილია", never "low", unless the clinician answers "no" to apnea / CPAP.
     - **OBESE (BMV):** Partial denture (`q9_b`/`q9_c`) triggers clinician check but NEVER auto-marks `edentulous`.
     - **CFS (1–9):** Never auto-filled from age; clinician taps one of nine picture tiles (a second tap clears it). Texts are our own short Georgian wording and pictures are original drawings from `scripts/cfs_figures.mjs`; neither is the official chart. Dalhousie University's permission for CFS use and translation has not been obtained yet.
     - **Mini-Cog (0–5):** `calcMiniCog()` = recalled words `miniCogWords` (0–3) + clock `miniCogClock` (0 or 2); 0–2 = higher likelihood of cognitive impairment. Recommended at age ≥ 70, or under 70 with CFS ≥ 5 or stroke/TIA (`A4` chip, or `confirmedCVA`, which overrides the chip); otherwise opened by hand. It does not change any other score, the summary or the signature.
     - **DASI (0–58.2):** `DASI_ITEMS` is the clinic's own Georgian version (item 10 is a family gathering, 5.25); do not reword it or change the points. The patient gets the questions as a separate step `6+` (`STEP_DASI`, before the signature) only with a cardiac risk marker (age ≥ 65, №1–5, №19, №26, №39, `A2`, stroke/TIA, insulin) **and** `A1` = no / could not try; since `v0.48` also with chest pain on exertion (№1) or dyspnea on stairs (№2), and since `v0.76` with a coronary stent or a defibrillator (`A2`), whatever the answer to `A1`; since `v0.85` also whenever `cardiacStep()` is "yes". It is optional ("შემდეგი" goes on without answers; the owner wants the text to end with "შევსება სასურველია", without "not mandatory"): never add it to `getMissingItems()`, `computeCompletion()` or the signing conditions, and never show the score to the patient. `calcDASI()` gives a score only when all 12 are answered; ≤ 34 = reduced. Above 34 the text must not say "low risk". `dasiAnswers` (patient) is in the signature hash only when not empty, so older signatures stay valid; `clinicianDasi` (clinician's corrections) and `dasiStatus` are not in the hash. The DASI licence question is still open.
     - **IBW / LBW / AdjBW:** tidal volume was removed in `v0.75` (owner's decision), do not add it back. Devine IBW + Janmahasatian LBW; displays clinical caution note when height `< 152.4 cm`. Since `v0.77` not calculated under 18 (`anthro.child`).

4. **Privacy, Persistence & Signature Integrity:**
   - Uses `sessionStorage` for the active form (`todua_preop_iv300_7a_v3`) and calendar (`todua_preop_queue_v1`). **"ახალი პაციენტი"** clears the active form and its link while retaining the calendar. Signing and finishing require both writes to succeed before advancing. A failed save leaves the form open for retry.
   - Apply visit parameters only to a blank, unlinked form. Check the signature against the payload on reload, import, calendar load, completion and print. An invalid signature also clears completion.
   - Demo mode is isolated (`isDemo: true`) inside Clinician Mode (prototype PIN: `1234`) with a red/amber banner and `DEMO` print watermark.
   - JSON export filename (`todua_preop_v3_YYYYMMDD_HHMM.json`) **never** contains `personalId` or `fullName`.
   - Signature requires real stroke length (`>= 45 px`, `>= 10` points), is confirmed by the footer button `"დადასტურება"` on step 7, which also saves the patient to the calendar and opens the fasting rules, validates PNG data URLs on print, and binds to canonicalized `signedPayloadHash` (including `patient.date` and `modernChipLastDose`; `cardNumber`, `wardNumber` and `department` are not bound, because staff fill them in after signing; the fasting tick is not bound either: the hash holds a constant `npoAcknowledged: true`, which keeps older signatures valid); any subsequent patient edit or tampered import automatically invalidates the signature (`signature.valid = false`).
   - Includes `migrateV2toV3(raw)` which preserves official answers, maps `m_blood_refuse → m13_blood_refuse`, and flags **all** remaining bundled/legacy v2 keys in `legacyUnverified[]` without silently dropping data or auto-scoring.

5. **Annex numbering (changed in `v0.45`):** old `A8` (implants, difficult IV) and `A13` (help with moving, lenses, escort) were removed by the owner; do not add them back. Old → new: `A9→A8`, `A10→A9`, `A11→A10`, `A12→A11`, `A14→A12`. Item ids (`m9_anticoag`, `m13_blood_refuse`, …) did not change. `A17` (`m14_anemia`, `v0.62`) is a new question about anemia and earlier transfusion. Sections 4+ below and older `CHANGELOG.md` entries use the old numbers.
   - **`v0.71` (owner's request): one subject in one question, `A1`–`A17`.** The old A6 became `A6` neck / mouth opening (`m_neck_mouth`), `A7` chronic lung disease, inhaler, home oxygen (`m_lung_chronic`), `A8` cold or COVID in the last month (`m_resp_infection`); the old A7 became `A9` liver (`m_liver_chronic`), `A10` hemodialysis / fistula (`m_hemodialysis`), `A11` cancer, now or in the past (`m_cancer`). Then `A8→A12` (allergy), `A9→A13` (blood thinners), `A10→A14` (diabetes, weight, steroids), `A11→A15` (earlier anesthesia), `A12→A16` (refusal of blood), `A13→A17` (anemia); their ids did not change. The Port-a-Cath button is gone. `splitOldQuestions()` reads older records: a "no" answers all parts except cancer, what was not ticked stays open, a signature is asked for again. Do not merge the questions again.

---

## 2. Current State (v0.38 — Auto-Scoring + 100% Offline Pilot + GitHub Pages)

- **100% Offline & Accessible:** Zero external CDN dependencies (`tailwind` & `lucide` CDNs replaced with a self-contained CSS utility subset and inline SVG icons); zoom-friendly viewport (no `user-scalable=no`).
- **Two-Mode Single-File App (`todua_preop_questionnaire_standalone.html`, ~890 KB):**
  - **Patient Mode:** 8 steps, plus `6+` for selected patients; `visibleSteps()` gives the steps of the current patient (Demographics with live progress, no BMI shown → Cardio/Neuro with `A1` METs limitation reasons + `"ვერ ვცდი"` → Airway/Sleep → Organs (№15–30) → Allergies/Meds/Past illnesses (№31–38) and earlier anesthesia with №34 medication chip reuse & per-drug-group last doses including oral GLP-1 → Habits (№39–43)/SNAQ/Gyn + dedicated `A16` blood refusal and `A17` anemia / earlier transfusion → Pre-Sign Review, incomplete-form modal & Signature → Preparation rules with the 8–6–2 fasting card) + Calm Completion Screen (no red flags shown to patient). The official questions keep the numbers and the order of the paper form through all the steps (owner's request, `v0.67`); test 180 checks this.
  - **Clinician Mode (PIN `1234`):** 4-Group Summary + `"კოპირება EMR-ში"` plain-text report:
    1. *Immediate Preop Verification* (always shown even when `<20%` complete, alongside an incomplete warning banner; includes invalid signature, allergies with Georgian labels, anticoagulants + last dose, GLP-1/SGLT-2/insulin + per-chip last dose, unclassified reused `med:` chips on `A14`, CIED, MH/difficult intubation, AV fistula/lymphedema, blood refusal, pregnancy, rest angina/dyspnea, myasthenia, limited neck/mouth, `home_o2`, `recent_uri`, hemoptysis, melena).
    2. *Preop Verification & Conflicts* (`"არ ვიცი"`/`"ვერ ვცდი"` answers, `legacyUnverified`, contradictions `q26` vs insulin/SGLT-2, `q34` vs anticoag/A14, `q9` vs denture, `q43`, `DVT/PE`, `<4 METs` with reason (chest pain or dyspnea: only in the red list since `v0.93`), chronic steroids, prolonged wake, cirrhosis/liver, `"yes"` without chips).
    3. *Patient Positives, Meds & SNAQ* (mandatory and scored across all ages, with explicit `65+` / missing-age applicability note).
    4. *Two-Tier Inline Calculators (with clinician override toggles for `"არ ვიცი"` & false-positive patient entries):*
       - **Always On:** `IBW/LBW/AdjBW` (0 clicks), `ASA-PS` (1 click), `Apfel PONV` (3/4 auto-filled, 1 click).
       - **Trigger-Driven:** `RCRI`, `ARISCAT`, `Caprini / VTE` (`age >= 61` or a surgery type chosen by the clinician at the top of the panel, `renderSurgerySelect()`, `v0.78`, plain words since `v0.86`, where `arthroscopy` became a choice of its own: +2 in Caprini, minor for the heart and closed ARISCAT (`minorSurgery()`), by the owner's decision; the owner declined a larger operation block as too complicated; since `v0.81` a major operation or arthroplasty there opens `ARISCAT` too, a minor one does not; requires BMI & resolves `A3 unknown`), `STOP-Bang`, `OBESE`, `CFS` (65+; under 65 only by hand, a high SNAQ asks for the nutritional status instead, `v0.77`) — each opens automatically only when triggered, displays *"რატომ გაიხსნა"*, and embeds only the remaining clinician controls directly inside the card.
       - **Collapsed Drawer (`+` buttons):** 1-click surgical override for any non-triggered calculator.
- **Dual Print Output:**
  1. *Official Form №IV-300-7/ა Only* (includes exact PDF warning & confidentiality notice, wrapped `q35` with no duplication, male gynecology hidden, PNG signature validated).
  2. *Full Package* (Official Form + page-break Anesthesiology Annex with `A1`–`A17`, `SNAQ` age note, and only active/completed calculators).

---

## 3. Repository Structure & Commands

```text
todua_preop_handoff/
├── HANDOFF_INSTRUCTIONS.md                     # This file
├── app/
│   ├── todua_preop_questionnaire_source.html   # Editable source HTML (references app/assets/)
│   ├── todua_preop_questionnaire_standalone.html # Self-contained built HTML (base64 images inlined)
│   └── assets/
│       ├── fasting_8h_heavy.jpg                # ≥8h khinkali & mtsvadi
│       ├── fasting_6h_light.jpg                # ≥6h toast, oatmeal, milk
│       ├── fasting_2h_clear.jpg                # ≥2h clear water & clear tea
│       ├── fasting_meds.jpg                    # Daily meds + small sip of water
│       └── meds_ge.tsv                         # Medicines registered in Georgia (made by make_meds.py)
├── docs/
│   ├── Todua_Preop_Gemini_Brief_KA.md          # Clinical & technical audit brief
│   └── official_form_iv_300_7a_reference.pdf   # Depersonalized Form IV-300-7/a reference PDF
├── scripts/
│   ├── make_meds.py                            # National register (Excel) → app/assets/meds_ge.tsv
│   ├── build_standalone.py                     # Rebuilds standalone HTML + offline/icon/CSS checks
│   └── cfs_figures.mjs                         # Source of the nine CFS pictures (prints CFS_FIGURES)
└── tests/
    ├── run_60_patient_simulations.js           # 260-case automated clinical, integrity, offline & print suite
    ├── edge_v082_200.cjs                       # 200 edge cases by Codex, expectations of v0.83. Run: AUDIT_PIN=<panel PIN> node tests/edge_v082_200.cjs --strict
    └── browser_smoke.mjs                       # Real-browser test: Chromium, Firefox, WebKit
```

### Build & Test Commands
```bash
# 1. Rebuild standalone HTML (verifies 0 external CDNs, 0 missing icons/classes, zoom unlocked)
python3 scripts/build_standalone.py

# 2. Run the 260-case clinical, integrity, offline & print simulation suite
node tests/run_60_patient_simulations.js

# 3. Real-browser test (first time: npm ci && npx playwright install chromium firefox webkit)
npm run test:browser
```

---

## 4. Code Review Findings & Status

### Clinical audit v0.74

**Status after `v0.75` (cases 203–208):**

| ID | Status |
|---|---|
| P0 01 | FIXED: ✕ folds the card, results stay |
| P0 02 | FIXED: tidal volume removed. IBW, LBW and AdjBW are not shown under 18 since `v0.77`; adult Apfel in children unchanged, the panel says that adult scales are not valid under 18 |
| P1 03 | FIXED for RCRI, ARISCAT and Caprini. Partial SNAQ unchanged: such a form is incomplete and at least yellow already |
| P1 04 | OPEN: needs a hand-edited JSON file |
| P1 05 | FIXED in `v0.77`: a stent is IHD, a defibrillator is not. Insulin of №34 against A14: FIXED |
| P1 06 | FIXED: full Caprini 2005 |
| P1 07 | Owner's decision: leave as it is. The card, EMR and print already say that the neck is missing |
| P1 08 | FIXED for stroke and pregnancy. Open: snoring confirmed in one card does not open the other; the opening reason "№25 (+1)" stays after the clinician's "no" |
| P1 09 | FIXED |
| P1 10 | FIXED |

The numbers match the [clinical audit report in Georgian](docs/clinical-audit-v074.md), independently of the historical F-series below. The [baseline JSON](docs/clinical-audit-v074.json) records the audited v0.74 build, 133 trigger scenarios and 55 observations. All cases use synthetic data. On `v0.75` the audit script reports 84 differences, all of them the removed tidal volume.

| ID | Reproduction or problem | Expected outcome and regression coverage |
|---|---|---|
| P0 01 | On a completed 35-year-old male record with no automatic ARISCAT trigger, open the card manually. Select SpO₂ ≤90%, Hb ≤10, >3 h, peripheral incision, elective surgery and no infection. Close with ✕. ARISCAT 58 disappears, triage changes from moderate to low and stays low after reload. Closing DASI 0 also changes automatic ASA II to I. | Separate visibility from assessment state. Across all eight conditional cards, preserve clinical results, ASA, calendar priority and reasons, EMR and full annex through collapse, reload, reopen and removal of an automatic trigger when entered data remain. Test explicit assessment removal separately if introduced. |
| P0 02 | A 5-year-old girl at 110 cm / 20 kg and a 35-year-old woman at 140 cm / 45 kg both receive IBW 45.5 kg and VT 273–364 mL. A 200 cm / 40 kg man gets LBW 41.9 kg. | Suppress unsupported automatic VT for unknown age, children and out-of-range inputs across screen, EMR and print. Flag LBW above actual weight. Review adult Apfel probabilities in children. Document the clinical method and population before introducing any replacement formula. |
| P1 03 | SpO₂ ≤90% and duration >3 h already imply ARISCAT ≥47, yet missing inputs allow low triage. Also reproduce partial VTE ≥5 and partial SNAQ ≥3. | Keep the final score null. Show a known lower bound only when remaining inputs cannot reduce it. Preserve the review signal and test downstream triage and CFS activation. |
| P1 04 | Import accepts ASA XYZ, CFS 12/9, invalid codes and string booleans. Some malformed scales appear complete at zero. F17 only covered demographics. | Validate clinical types, enums and ranges before import. Name invalid fields. Treat malformed saved values as unresolved on restore, including queue, signature handling and reports. Preserve signed answers. |
| P1 05 | ICD alone implies IHD in RCRI. Lantus in №34 with A14 and №26 negative can yield a complete RCRI of 0 despite a conflict. | Reconcile the documented ICD rule with the clinical owner. Separate a reason to review from a confirmed diagnosis. Test ICD and stent separately. Allow clinician resolution of conflicting insulin information. |
| P1 06 | A 45-year-old smoker on insulin undergoing surgery >45 min scores 3 on the local VTE subset. Some outputs imply a full Caprini assessment. | Identify the abbreviated screen consistently in triage, EMR and print. Document omitted factors and route to full assessment when needed. Do not infer uncollected time windows or silently add points. |
| P1 07 | Fatigue and hypertension in a 35-year-old woman give STOP-Bang 2/7 low with unknown neck size, then 3/8 high with neck >40 cm. | Show uncertainty when the missing factor changes category. Cover unknown, exactly 40 and >40 cm. Review CPAP, witnessed apnea and known OSA as separate inputs. |
| P1 08 | Clinician corrections diverge across triggers, scales, immediate alerts and suggested tests. See report 08 for both directions of stroke and pregnancy conflicts, shared snoring and denied varicose veins. | Use consistent resolved facts across modules. Keep conflicting patient reports visible for review without editing the signed payload or presenting disputed facts as confirmed. |
| P1 09 | With a minor procedure, RCRI 2 and DASI 0, both 10- and 60-year-old cases get a BNP or troponin suggestion through `poorReserve`. | Apply eligibility checks to every biomarker path in `suggestedTests()`. Test provisional RCRI too. Distinguish cardiac procedural risk from VTE bands and document the agreed biomarker criteria. |
| P1 10 | Isolated nocturnal chest pain (№1 and №1გ yes, №2 no) becomes orthopnea/PND. Aspirin or clopidogrel alone becomes an anticoagulant. Snoring alone appears as OSA. | Derive calendar labels from the selected facts. Test symptom, diagnosis and medication class separately against the full clinician summary. |

**P2 review.** The report covers all 12 calculation functions. Track local adaptations and unresolved thresholds separately, including DASI item 10, SNAQ item 4, ARISCAT infection and 120-minute boundary, CFS applicability, ASA minima and Apfel with unknown opioids. Section 1 describes current owner decisions. Document any agreed clinical changes there and preserve the official form.

**How to verify the fixes**

1. Reproduce the baseline with `node tests/clinical_audit_v074.cjs` and [the Chrome reproduction](tests/clinical_audit_browser_v074.cjs) via `node tests/clinical_audit_browser_v074.cjs`. Omit `--write` to preserve the v0.74 JSON. The [audit script](tests/clinical_audit_v074.cjs) matched 11,016 local expectations. Its observations and browser output are diagnostic and do not fail the run when these defects occur.
2. Add failing assertions to the regular regression suites before fixing each issue. Include real browser checks for 01 through reload. Rebuild the standalone HTML before testing changes. Keep the historical audit snapshot intact and explain any differences from old local rules.
3. Run `npm run build`, `npm test`, `npm run test:browser` and both audit scripts. Record the version, regression IDs, results and any untested browsers for each resolved item. The original audit reproduced 01 in Chrome only. Clinical validation on real patients remains outside this audit.

### Fixed in v0.74

- **F17. FIXED (cases 197–199).** Validate the entire age, weight and height field. Age takes whole years only. Weight and height allow a single decimal comma or point. Malformed values block progression, signing, completion and JSON import. Empty fields follow the existing incomplete-form flow.
- **F18. FIXED (cases 200–202).** The new-patient dialog explains calendar retention. Only the clinician detail view offers confirmed deletion of a specific visit. The calendar offers a separate confirmed session reset. Persist an empty queue to avoid seeding demo records on reload. Cancel or failed writes must preserve the current form and records.

### Fixed in v0.73

- **F14. FIXED (case 193).** A new unsigned form could replace a signed namesake on PIN entry. Explicit visit links supersede the demographic matching rules in the older F11 notes below.
- **F15. FIXED (case 194).** A failed calendar or session write could show success. Both failure paths and a successful retry are covered.
- **F16. FIXED (cases 195–196).** A visit link could alter signed data. Only a new form accepts the link, and stale signatures cannot be printed or keep a record marked complete.

**Status: F1–F7 and F9 are FIXED in `v0.36` (115/115 tests passing).** F8 (prototype PIN) remains deferred. F10 (browser smoke test) is done in `v0.43`.
Evidence: **[run]** = reproduced by executing the standalone script in the Node test sandbox; **[read]** = found by reading the code, not executed. Nothing was checked in a real browser.
Line numbers refer to `app/todua_preop_questionnaire_source.html` at commit `4ff248e`; they will shift as you edit, so search by function name.

### Critical

**F1. FIXED (`v0.36`, Cases 107–108) — №34 free-text drugs are never cross-checked against A10/A11 [run]** — `buildClinicianSummary()`, `detectHighRiskMedsInQ34()`, `HIGH_RISK_Q34_DRUGS`
- Added Georgian & Latin generic/brand dictionary (anticoagulants/antiplatelets, GLP-1, SGLT-2, insulin, steroids; Dr. Khachiashvili should review local brands). Emits non-prescriptive Group 1 alerts without mutating patient answers or scores, and ensures reused `med:` chips on `A11` are never suppressed by `hasKnownClass`.

**F2. FIXED (`v0.36`, Case 109) — An old signature drawing is re-bound to changed answers [run]** — `clearSignatureDrawing()`, `invalidateSignatureIfEdited()`, `confirmSignature()`
- Invalidating or tampering now clears `dataUrl`, `strokeLengthPx`, `strokePoints`, `signedAt`, and `signedPayloadHash` (keeping `invalidatedReason`), clears on-screen canvas state, and requires a valid PNG `dataUrl` before confirming.

**F3. FIXED (`v0.36`, Case 110) — The previous patient's printed form survives "ახალი პაციენტი" [run]** — `resetSession()`, `clearPrintArea()`, `beforeprint`/`afterprint`
- `#printArea` is wiped on reset, demo load, JSON import, and `afterprint`, and rebuilt using `lastPrintMode` on `beforeprint`.

### Important

**F4. FIXED (`v0.36`, Cases 111–112) — Caprini reports `complete` with unanswered patient items [run]** — `calcVTEScreen()`
- Marks abbreviated Caprini `incomplete` (`score: null`) when `№25`, `A6 (COPD)`, `A3 (DVT/PE)`, `A7 (cancer)`, or female `pregnancy` are unanswered/unresolved, adds clinician overrides (`confirmedVaricose`, `confirmedCopd`, `confirmedPregnant`), and notes the abbreviated caveat on low-risk labels (gone since the full version of `v0.75`).

**F5. FIXED (`v0.36`, Case 113) — Full Package print omits Group 2 [read]** — `buildPrintArea('full')`
- Prints `summary.verify` as its own amber block in the Anesthesiology Annex only (never on Official Form №IV-300-7/ა).

**F6. FIXED (`v0.36`, Case 114) — Implausible values and unbound signatures are accepted [run]** — `validateDemographics()`, `getMissingItems()`, `computeCompletion()`, `migrateV2toV3()`
- Validates age `1–120`, weight `20–300 kg`, and height `100–230 cm` (`v0.93`: under 18 from `5 kg` and `50 cm`; without an age the adult limits) in one shared helper with aligned Step 0 HTML bounds and live inline amber hints; v3 imports require both a matching non-empty `signedPayloadHash` and a valid PNG `dataUrl`.

**F7. FIXED (`v0.36`, Case 115) — Import and demo overwrite the current patient without confirmation [read]** — `validateImportedPayload()`, `hasSessionData()`, `requestLoadDemo()`, `#overwriteModal`
- Rejects unrecognizable JSON payloads (e.g. `{}`) and opens `#overwriteModal` before overwriting a populated session.

### Deferred / housekeeping
- **F8.** PIN `1234` is hardcoded and displayed in the PIN dialog. Known prototype limit; replace with real authentication in Section 5.
- **F9.** **FIXED (v0.35, `.gitignore`)** — Added `.claude/` to `.gitignore` so the local SQLite database is ignored.
- **F10.** **DONE (`v0.43`)** — `tests/browser_smoke.mjs` fills, signs, prints and resets the form in Chromium, Firefox and WebKit; CI runs it on every push. Run it after any change to the signature, print, footer or navigation code.

### Fixed in v0.41 — answer → calculator audit

Six defects fixed (last-dose carry-over, A11 insulin in RCRI/ASA, A12 in Apfel, stale №34 drugs, BMI rounding at thresholds, closed STOP-Bang/OBESE in the calendar). Details: `CHANGELOG.md`; tests `122–127`. F11–F13 below were fixed in v0.42; their quoted code refers to v0.40.

### Fixed in v0.42 — v0.40 stability review (3 code defects, calendar queue)

Reviewed at commit `c44e130`. About 8,900 random UI actions in a real browser produced no errors; only these three defects needed fixing; all are fixed in `v0.42`. **Scope (owner's decision): fix only these. Do not change questions, scoring, triage or clinical texts, and do not add new warnings or dialogs.**

**F11. FIXED (`v0.42`, Case 128) — Two patients with the same name on the same day overwrite each other [run]** — `upsertCurrentPatientIntoQueue()`
- Reproduce: finish patient "გიორგი ბერიძე", ID `111`, visit 2026-12-21 → "ახალი პაციენტი" → finish "გიორგი ბერიძე", ID `222`, same date. The queue holds only `222`.
- Cause: the `fullName` + `visitDate` match is tried even when both records have a personal ID and the IDs differ.
- Fix: if both records have a `personalId`, match on the ID only. Use name + date only when at least one ID is missing.
- Done when: the case above leaves two records, and re-finishing the same patient (same ID) still updates one record.

**F12. FIXED (`v0.42`, Case 129) — Loading a demo or a JSON file replaces the open patient in the list [run, browser]** — `loadDemoPatient()`, `applyImportedPayload()`, `syncActiveQueueRecord()`
- Reproduce: open a patient from the calendar → load demo (or import JSON) inside the detail view → "← დღის სია / კალენდარი". The original record now contains the demo/imported patient.
- Cause: `state` is replaced but `activeQueueId` still points to the previous patient, so the next sync writes over that record.
- Fix: before replacing `state`, call `syncActiveQueueRecord()`, then set `activeQueueId = null`. Add the loaded patient to the queue as its own record, so that it is not lost when the clinician returns to the list.
- Done when: the original record is unchanged and the loaded patient is a separate record, for both demo and import.

**F13. FIXED (`v0.42`, Case 130) — A damaged JSON file permanently blocks the clinician calendar [run, browser]** — `inputImportJsonQueue` handler, `validateImportedPayload()`, `migrateV2toV3()`, `loadQueue()`
- Reproduce: in the calendar, import a v3 file with `"snaqAnswers": null` (same with `modernAnswers` or `texts` = `null`, or a numeric `patient.visitDate`). The toast says the file could not be read, but the record was already saved. The calendar then fails to render after every reload and after "სრულად წაშლა"; only closing the tab helps. `"modernChips": null` is accepted but crashes patient step 5.
- Cause: the v3 branch of `migrateV2toV3()` copies `null` sections over the defaults, and the record is saved before it is rendered.
- Fix: in the v3 branch, replace any missing or non-object section with its default and convert `patient` fields to strings. In `loadQueue()`, pass each stored record through the same clean-up and skip entries that are not usable, so an already blocked tab recovers.
- Done when: each file above either imports and opens normally or is rejected without being saved, and a bad record already in `sessionStorage` no longer blocks the calendar.

### Implementation Recommendations for F11–F13 (Antigravity review)

Verified all three findings (`F11–F13`) directly against `app/todua_preop_questionnaire_source.html` at `c44e130` — all three are confirmed real bugs. Keep these concrete edge cases in mind while implementing `F11 → F13` (strictly within the owner's bug-fix-only scope):

- **F11 (`upsertCurrentPatientIntoQueue()`):**
  - Trim `personalId` and `fullName` (`String(... || '').trim()`) before comparing and never match on empty strings.
  - Add a monotonic sequence suffix to generated record IDs (`'pt_' + Date.now() + '_' + (++queueSeq)`) so rapid back-to-back calls in automated tests never collide within the same millisecond.
- **F12 (`loadDemoPatient()`, `applyImportedPayload()`, `upsertCurrentPatientIntoQueue()`):**
  - **Signature hash preservation pitfall:** `loadDemoPatient()` currently builds `next.patient` without `visitDate`/`visitTime`, and `upsertCurrentPatientIntoQueue()` / `inputImportJsonQueue` currently backfill `patient.visitDate`/`visitTime` *after* signing — which breaks `computePayloadHash()` if that signed record is later exported/re-imported. Set `visitDate`/`visitTime` on `loadDemoPatient()` **before** `computePayloadHash(next)`, and avoid mutating `data.patient.visitDate`/`visitTime` on already-signed records (use queue-level fallback date/time for sorting/grouping instead, keeping signed `data.patient` intact).
  - Explicitly set `clinicianView = 'detail'` in both `loadDemoPatient()` and `applyImportedPayload()` after detaching `activeQueueId` and inserting the loaded record as its own queue entry.
- **F13 (`migrateV2toV3()`, `loadQueue()`, `inputImportJsonQueue`, `validateImportedPayload()`):**
  - Introduce an `isPlainObject(v)` helper (`v !== null && typeof v === 'object' && !Array.isArray(v)`) and explicitly sanitize every v3 section in `migrateV2toV3()` (`officialAnswers`, `snaqAnswers`, `modernAnswers`, `modernChips`, `modernLastDose`, `modernChipLastDose`, `texts`, `gyn`, `signature`, `clinician`, `manualScales`, `legacyUnverified`) instead of spreading raw `null`/primitive fields over defaults with `Object.assign(next, raw, ...)`.
  - Sanitize every entry inside `modernChips` to an array of strings (`Array.isArray(v) ? v.filter(x => typeof x === 'string') : []`) so malformed chip entries cannot crash Step 5 or calculators.
  - Coerce all `patient` string fields via `String(... ?? '')` (keeping `Boolean(npoAcknowledged)`), and normalize non-ISO `patient.visitDate` (e.g. numeric `20261221`) to `''` if it does not match `/^\d{4}-\d{2}-\d{2}$/` (same for `visitTime` vs `/^\d{2}:\d{2}$/`).
  - In `inputImportJsonQueue`, dry-run `computeTriageSummary(migrated)` **before** `queueRecords.unshift(...)` and `saveQueue()` so a broken file is never persisted.
  - In `loadQueue()`, pass every stored record's `data` through `migrateV2toV3()`, validate with `computeTriageSummary()` inside `try/catch`, drop unusable entries, and persist the cleaned queue back to `sessionStorage` so an already-corrupted tab self-heals immediately.
  - Keep `validateImportedPayload({ schemaVersion: 3, patient: {}, officialAnswers: {} })` returning `{ ok: true }` so existing Case `115` stays green.

### Working rules for these fixes
1. Edit the **source** HTML only, then run `python scripts/build_standalone.py`; never hand-edit the standalone file.
2. Start with the [open clinical audit](#open-clinical-audit-v074), P0 before P1, with at least one new regression test per finding. Confirm the test fails before the fix. Do not weaken existing tests.
3. All Section 1 constraints still apply, especially the official form wording.
4. Mark each finding `FIXED (version, test number)` here and update `CHANGELOG.md`.

---

## 5. Recommended Next Steps (Phase 3 — Production / DRX Integration)

1. **Backend / CMS Sync (`DRX Suite` / Clinic CMS API):** Replace `sessionStorage`-only prototype with authenticated API submission (encrypted in transit, server-side audit log, real clinician auth instead of static PIN `1234`).
2. **Server-Side PDF Generation:** Generate pixel-exact Form №IV-300-7/ა PDFs (matching hospital archive margins) and separate Anesthesiology Annex PDFs via headless Chromium or PDF template filling.
3. **QR / Tablet Kiosk Flow:** Patient fills on waiting-room tablet via one-time session token → submits → tablet auto-wipes for next patient → anesthesiologist opens clinician view on workstation (`drx.ge` / OR Dashboard).
