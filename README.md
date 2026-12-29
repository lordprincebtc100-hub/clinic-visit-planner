# Clinic Visit Planner

[Open calculator](https://clinic-visit-planner.humaneadage4096.chatgpt.site)

**Scenario** · The first step takes 15 extra minutes. The comparison keeps all other inputs fixed. Save plan downloads the current inputs and labels as unencrypted JSON. Open saved plan validates the file and recalculates results. Pinned comparisons are temporary.

Work backwards from a clinic appointment to find when to start getting ready, leave home and check in.

Enter the appointment time and add steps in order, such as getting ready, travel, parking and early check-in. Allow enough minutes for each step. The planner prints a timetable and flags any step that starts the previous day. No patient details are needed.

## Midnight boundary

For a 00:30 appointment, 30 minutes of preparation starts at midnight. One extra minute moves the start to the previous day.

[Calculation](site/engine.js) · [Regression test](tests/engine.test.js) · [Portfolio](https://github.com/lordprincebtc100-hub/data-analysis-portfolio)

## What you can do

Work backwards from an appointment and show each step with explicit day changes. Optionally preview and download a generic personal-preparation calendar block (.ics), using a specified date and IANA time zone. Users can add, remove and edit rows, calculate, clear, load a worked example and print the result.

**Outside v1** — Bookings, patient records, diagnosis, automatic reminders, route lookups and live travel data. No account, cloud sync or third-party integration.

## Acceptance example

Open the app and select **Try example**. These are fictional inputs for checking the calculation. A 00:30 visit with 45 minutes of travel and 15 minutes of check-in requires starting at 23:30 the previous day.

The example passes when the headline reads **Previous day · 23:30**, all rows appear in the breakdown and editing any input hides the previous result. No adoption or impact figures have been assumed.

### Compare two options

Select **Pin for comparison** after calculating. Edit an amount or time, then calculate again. The pinned copy includes the original inputs and results. Print both together or remove the pinned copy. Clear and Try example replace both plans after confirmation. Reloading may discard the session. Check your print preview for clipped fields before sharing.

## Architecture and actual data model

```mermaid
flowchart LR
    User --> Form
    Form --> Validation
    Validation --> Engine
    Engine --> Report
    Report --> Print[Browser print dialog]
    Validation --> Errors[Correct invalid fields]
```

The HTTPS host serves static files only. The DOM holds one editable plan plus an optional read-only comparison with the fields below and 1–50 rows. Each row has an optional 45-character label and the numeric fields listed below. Position determines display order. These are the implemented local form fields. There are no database tables, persistent collections or external schemas.

| Plan field | Input |
|---|---|
| Appointment time | Local HH:MM |

| Row field | Input |
|---|---|
| Minutes needed | 1 to 1440, up to 0 decimal places |

`site/engine.js` parses decimal text to scaled integers, validates ranges and calculates the report. `site/app.js` reads the form and renders text safely. A recalculation visits each row a bounded number of times. Runtime and report space grow linearly with the row count.

**Trust boundary** — No login or backend. Anyone with access to the tab can read the plan. No app storage, analytics or submission endpoints. The host may log page requests. Browser history restoration and print files are outside the app’s control. Use a private device, avoid identifiers and protect printouts.

## Failure handling

Uses a 24-hour clock with equal-length days. For clock changes, time-zone crossings or uncertain journeys, verify times separately. Missing fields, negatives, unsupported precision and out-of-range inputs block calculation. Use a decimal point without grouping separators. Row labels may repeat and each entry counts separately. Removing the last row leaves a blank row. Replacing an edited plan asks for confirmation.

No runtime API calls means no API quota or retry loop. If a static asset fails, restore connectivity and reload before entering data. For host HTTP 429 responses, respect Retry-After and avoid repeated refreshes. A failed print can be retried while the plan is open. Unsaved work can be lost on navigation.

## Phased build and verification

| Phase | Acceptance check |
|---|---|
| Setup | Serve site locally. The form opens on a phone and desktop without credentials. |
| Vertical slice | Run the worked example above, check every row and print preview. |
| Edge cases | Run npm test, clear a required field and check for an error. Cancel a reset and verify the entries remain. |
| Deployment | Publish only site over HTTPS. Repeat the example from the public URL, check the console and confirm the report prints. Roll back by redeploying the previous known good site folder. |

## Run and deploy

Use Node 22+ for tests and Python 3 for local hosting. There are no runtime dependencies.

```sh
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Open http://127.0.0.1:8080. For GitHub Pages select GitHub Actions under Settings → Pages, then run **Test and publish** manually from main. Pushes run tests only.

## Release and privacy

No patient records. Verify dates, time zones, travel conditions and appointment details separately. See the [deployment, data handling and recovery checklist](RELEASE.md).

## Calendar export acceptance check

Choose the existing fictional example (00:30 visit; 60 minutes of preparation).
Enter date 2027-01-02 and zone Europe/London, preview and download the calendar
block. It must run from 2027-01-01 23:30 to 2027-01-02 00:30 local time, with generic
title **Personal preparation** and no names, row labels or medical details.
The file uses UTC start/end and a random non-identifying UID. Non-existent or
ambiguous appointment times at clock changes are rejected; an interval crossing
a clock change uses elapsed minutes and displays a warning. Verify actual
appointment details with the clinic. Import is voluntary, offline file creation
does not share data, and a calendar service may sync imported files or expose
them to shared calendar viewers. The date/time zone are not stored in saved plans.
