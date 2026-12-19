# Changelog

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
