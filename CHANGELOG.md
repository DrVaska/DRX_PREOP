# Changelog

## `v0.35` (2026-12-19) — Hybrid Visual Polish & Clinical Scannability Upgrade

- **Clinician Dashboard Scannability:**
  - Added 4-tile Core Metrics Strip (`BMI`, `SNAQ`, `STOP-Bang`, `METs`) and branded `#e8f1fa` Dosing & Protective Ventilation strip (`IBW`, `VT 6–8 mL/kg`, `LBW`, `AdjBW` + ASA badge + `ibwNote`) at the top of the clinician panel, removing the duplicate box in Group 4.
  - Added `level` and non-prescriptive Georgian `rec` (only when `status === 'complete'`, zero drug-stopping commands) to all 8 calculators, plus `scoreColor(level)` / `scoreBadgeColor(level)` helpers.
  - Added compact 3-column Risk Summary Grid (`#clinRiskGrid`) and color-coded inline calculator cards.
  - Upgraded Group 1 and Group 2 alerts to individual icon-badged cards (`alert-octagon` / `alert-triangle`).
- **Patient Mode Polish (Calm & Accessible):**
  - Restored official Form №IV-300-7/ა `"პაციენტის საყურადღებოდ"` legal/confidentiality notice with `shield-alert` icon on Step 0, plus calm live BMI category pill (no red alarm badges).
  - Applied teal (`#0d9488`) visual accent to Modern Annex header, badges, cards, and reused №34 chips; styled `SNAQ` block with dashed border (score stays hidden from patient).
  - Color-coded the 4 ASA/ESAIC 8–6–2 fasting cards (`red`, `amber`, `sky`, `teal`) inside a branded `#e8f1fa` container with white confirmation bar.
  - Restored subtle desktop auto-save status indicator (`ავტომატური შენახვა ჩართულია`) in the footer when the missing-items button is hidden.
- **Lactation Annex Addition (`gyn.lactating`):**
  - Added optional `3. ხართ თუ არა ლაქტაციაზე (ძუძუთი კვება)?` question for females `≤ 52` (or unspecified age) — excluded from Official Form №IV-300-7/ა print and completion count, cleared on `sex → male`, surfaced in Group 2, EMR text report, and full Anesthesiology Annex (`G3`).
- **Print & Offline Assets:**
  - Upgraded Anesthesiology Annex (`buildPrintArea('full')`) to a 3-column clinical summary table (`შკალა / პარამეტრი | შედეგი / სტატუსი | ფაქტორები და კლინიკური მითითება`) including an `IBW / LBW / AdjBW / VT` row.
  - Added 4 inline SVG icons (`alert-octagon`, `clock`, `shield-alert`, `wind`) and offline CSS utility subset rules (preserving `.hidden` cascade order).
- **Housekeeping & QA:**
  - Added `.claude/` to `.gitignore` (`F9`).
  - Expanded `tests/run_60_patient_simulations.js` from 100 to **106/106** passing tests.

## `v0.34` (2026-12-19) — Clinical QA Fixes from 50 Anesthesiology Simulations

- **Anthropometrics & Age Safety:**
  - Enforced plausible weight (`20–300 kg`) and height (`100–230 cm`) validation in `calcAnthropometrics()` (prevents meter-typed `1.70` or `500/30` bogus BMI).
  - Added severe cachexia (`BMI < 16`) `ibwNote` + Group 1 alert, super-obesity (`BMI >= 40`) Group 1 alert, and pediatric/adolescent (`age < 18`) Group 2 warning.
- **`calcASA()` Severity Priority:** Sorted `≥ ASA III` hints (`BMI >= 40`, `dialysis`, `home_o2`, `copd`, `liver`, `<4 METs`, `ICD`, `stroke/TIA`) ahead of `≥ ASA II` hints so severe conditions are never masked.
- **Expanded Group 1 (Immediate) Red Flags:**
  - Added nocturnal angina/dyspnea (`q1_c`/`q2_c`, PND), syncope (`q7`), headache with vomiting (`q6_b`), `<4 METs` due to `chest_pain`/`dyspnea`, purulent sputum (`q12_b`), dysphagia (`q10`), and narcotics (`q41`).
  - Split `A2` (`m2_cied`) into specific alerts for `PM/ICD` (interrogation/magnet), `stent` (date/DAPT), and `valve` (bridging/endocarditis), appending patient free text.
  - Split `A7` (`dialysis` with K+/last dialysis vs `mastectomy`), appending patient free text; appended `texts.m11_prev_anesth` to `A12` alerts.
- **Expanded Group 2 (Verify) & Drug Timing:**
  - Added `cpap`, `q3` (arrhythmia), `q9_a` (loose teeth), `q18` (GERD), `q27` (thyroid), `q8_a` (glaucoma), `q40` (alcohol), `A8` (`spine_fixation`, `metal_implant`, `difficult_iv`), and `A13` (`no_escort`, `accessories`).
  - Fixed non-diabetic `SGLT-2` (`q26=no + sglt2`) to show a neutral indication check instead of a false contradiction.
  - Split `>3 days ago` in `LAST_DOSE_OPTIONS` into `4–7 days ago` (`4_7_days`) and `>7 days ago` (`gt_7_days`), preserving legacy `gt_3_days` rendering.
  - Deduplicated `m1_mets = 'unknown'` (`"ვერ ვცდი"`) in Group 2.
  - Kept `VTE / Caprini` card active when `clinician.thrombophiliaConfirmed === true` or `vteSurgeryBand !== null`.
- **QA:** Expanded `tests/run_60_patient_simulations.js` from 80 to **100/100** passing simulations.

## `v0.33` (2026-12-19) — 100% Offline Pilot Package

- **Version Standardization:** Updated app version label to `v0.33` (`APP_VERSION = 'v0.33'`), preserving `SCHEMA_VERSION = 3` for JSON compatibility.
- **100% Offline & Accessibility:** Removed external Tailwind CSS and Lucide CDN dependencies; embedded a self-contained CSS utility subset and 16 inline SVG icons; removed zoom-locking (`user-scalable=no` / `maximum-scale=1.0`).
- **Clinical Safety & Calculator Integrity:**
  - Kept `Immediate Verification` red flags visible even when completion is `<20%` (banner shown above list instead of replacing it).
  - Added clinician override toggles (`confirmedInsulin`, `confirmedPonvMotion`, `confirmedSnore`, `confirmedTired`, `confirmedApnea`, `confirmedDvtPe`) and fixed `confirmedCVA = false` / `respInfection30d = false` overriding patient chips.
  - Fixed `calcCFS()` handling for `SNAQ >= 3` and manual overrides; updated `VTE` age trigger to `>= 61`, required BMI, and handled `A3 unknown`; kept `STOP-Bang` incomplete when `yes` has zero chips.
  - Triggered Immediate Verification for unclassified reused `med:...` chips on `A11`, stripped raw `med:` prefixes in UI/print, and localized allergy labels to Georgian.
  - Added `home_o2` and `recent_uri` to Group 1 and `m3_vte`, `opioids_psych`, `herbal`, and `prolonged_wake` to Group 2.
  - Cleanly deleted dependent sub-answers, chips, doses, texts, and gynecology values on `Yes → No` or `female → male` switches.
  - Preserved mandatory `SNAQ` scoring across all ages with an explicit `65+` / missing-age applicability note.
- **UX & Reporting:**
  - Separated blood transfusion refusal into dedicated `A14` (`m13_blood_refuse`).
  - Added per-drug-group last-dose selectors on `A10`/`A11` and oral GLP-1 (`რიბელსუსი`) mention.
  - Added `A1` (`m1_mets`) limitation reason chips and `"ვერ ვცდი"` (`unknown`) option.
  - Added `"კოპირება EMR-ში"` (`buildPlainTextReport()`), live BMI/progress updates on Step 0, auto-confirming valid drawn signatures on completion, and `#incompleteModal`.
- **Print, Migration & Privacy:**
  - Added mandatory warning & confidentiality notice to printed official Form №IV-300-7/ა; fixed `q35` duplication/nowrap clipping; hid gynecology for male patients; validated PNG signature data URLs (XSS protection).
  - Canonicalized `computePayloadHash()` (including `patient.date` and `modernChipLastDose`); expanded `migrateV2toV3()` to preserve all legacy v2 keys without silent drops and verify v3 import signatures.
  - Depersonalized `docs/official_form_iv_300_7a_reference.pdf` (removed patient name, personal ID, visit timestamp, and internal metadata).
  - Removed internal LAN IP reference from `HANDOFF_INSTRUCTIONS.md`.
- **Build & QA:**
  - Upgraded `scripts/build_standalone.py` with automated zero-CDN, accessibility, icon, and CSS checks (LF output).
  - Expanded `tests/run_60_patient_simulations.js` from 60 to **80/80** passing simulations.
  - Added GitHub readiness files (`.gitignore`, `.gitattributes`, `README.md`, `CHANGELOG.md`, `package.json`, `requirements.txt`, GitHub Actions CI).

## `v3.2` (Baseline)

- Initial two-mode preoperative questionnaire (Form №IV-300-7/ა + smart trigger-driven inline calculators, 60/60 tests passing).
