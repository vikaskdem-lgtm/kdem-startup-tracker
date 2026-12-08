# KDEM Startup Ecosystem Tracker

Live, multi-user tracker for Startup Karnataka Policy 2025-30 — built for the
Karnataka Digital Economy Mission. Runs free on **Vercel + Supabase**.

**What it does**
- Dashboard: cluster-wise, district-wise and source-wise, with day-by-day growth.
- Every startup: all master-sheet fields, founders, remarks log, change history.
- **KITS Coordination** section per startup (action needed, status, response, action taken).
- Dropdowns you manage yourself; bulletproof duplicate detection + merge.
- Import / update from any Excel/CSV with automatic column matching.
- **Live Google-Form sync** — new responses appear instantly, de-duplicated.
- **Admin-approved email** — nothing sends until the admin approves from their inbox.
- Weekly summary + overdue-follow-up email (automatic).
- Excel export anytime. Realtime: everyone sees changes live.

Admin: **Vikas Vishwakarma** (`vikaskdem@gmail.com`).

---

## One-time setup (~30–40 min, no coding)

You'll use three free accounts: **Supabase** (database + logins), **Vercel**
(hosting), **Resend** (email). You already created the Supabase project.

### 1 · Supabase — database

1. Open your project → **SQL Editor** → **New query**.
2. Paste all of **`supabase/schema.sql`**, click **Run**.
3. New query again, paste **`supabase/seed.sql`** (your 460 startups), **Run**.
4. **Database → Replication** → make sure `startups` is in the `supabase_realtime`
   publication (the schema adds it; confirm it's on).
5. Get your keys: **Settings → API** — copy the **Project URL**, the **anon public**
   key, and the **service_role** key (keep this one secret).

### 2 · Create your login

**Authentication → Users → Add user → Create new user.**
Use `vikaskdem@gmail.com` and a password — this account becomes **admin**
automatically. (Add teammates the same way; see *Managing people* below.)
Under **Authentication → Providers → Email**, you may turn **Confirm email** off
for internal use so new users can sign in immediately.

### 3 · Vercel — deploy

1. Go to vercel.com → **Add New → Project** → **Import** this GitHub repo
   (`vikaskdem-lgtm/kdem-startup-tracker`).
2. Framework preset: **Other**. No build command needed.
3. **Environment Variables** — add these (from `.env.example`):

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | your Project URL |
   | `SUPABASE_ANON_KEY` | anon public key |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role key (secret) |
   | `ADMIN_EMAIL` | `vikaskdem@gmail.com` |
   | `APP_URL` | leave blank now, set after first deploy |
   | `FORM_WEBHOOK_SECRET` | any long random string |
   | `RESEND_API_KEY` | from step 4 |
   | `EMAIL_FROM` | `KDEM Tracker <onboarding@resend.dev>` |
   | `CRON_SECRET` | any long random string |

4. **Deploy.** When it's live, copy the URL (e.g.
   `https://kdem-startup-tracker.vercel.app`), set it as **`APP_URL`**, and redeploy.
5. Open the URL → sign in with your admin email. You should see all 460 startups.

### 4 · Resend — email

1. Sign up at resend.com (free). **API Keys → Create** → copy into `RESEND_API_KEY`.
2. For quick start, send from `onboarding@resend.dev` (works immediately to your
   own address). To email founders from your own domain later, verify a domain in
   Resend and change `EMAIL_FROM`.

### 5 · Live Google-Form sync

For **each** form (registration, surveys, event RSVPs, incentive trackers):

1. Open the form → ⋮ → **Script editor**.
2. Paste **`google-apps-script.gs`**, set `WEBHOOK_URL` to
   `https://YOUR-APP.vercel.app/api/form-webhook` and `WEBHOOK_SECRET` to the same
   `FORM_WEBHOOK_SECRET` you set in Vercel.
3. **Triggers → Add Trigger** → function `onFormSubmit`, event **On form submit** → save & authorize.

That's it — every new submission lands in the tracker within a second, matched to
an existing startup (by DPIIT no / email / name) or added as new, with possible
duplicates flagged.

---

## How the key features work

- **Roles.** `admin` (Vikas) = everything. `editor` = add/edit/import. `viewer` =
  read + export. Row-level security enforces this in the database.
- **Admin-approved email.** Anyone (editor+) clicks *Email status* on a startup →
  the message is queued and an approval email goes to the admin → admin clicks
  **Approve & send** (or **Reject**) → only then does it send. Weekly summaries go
  straight to the admin (no approval needed to email yourself).
- **Duplicates.** Server-side on every form submission and client-side on import,
  matched by DPIIT number, company email, any founder's email, phone, exact name,
  and name similarity. Review and merge on the Duplicates page.
- **Realtime.** Any change (form, import, edit) pushes to every open browser.

## Managing people

Add a user in **Supabase → Authentication → Users**. New users start as `viewer`.
To promote someone, run in SQL Editor:
```sql
update public.profiles set role = 'editor' where email = 'teammate@example.com';
```
(`admin` for a second administrator.) Share the Vercel URL with your team — they
sign in with the email/password you created.

## Scaling note

Supabase's free tier holds far more than your 22,000 DPIIT startups (500 MB; your
data is ~40 MB). Generated, indexed columns (`dpiit_no`, `email`, `name_norm`,
`cluster`) keep dedup and search fast at that size.

## Troubleshooting

- **Blank page / "Server not configured":** env vars missing — check
  `SUPABASE_URL` and `SUPABASE_ANON_KEY` in Vercel, redeploy.
- **Can sign in but can't edit:** your profile is `viewer` — promote it (above).
- **Form responses not appearing:** check the Apps Script trigger exists and the
  `WEBHOOK_SECRET` matches Vercel exactly; see the form's Apps Script → Executions.
- **Email not sending:** verify `RESEND_API_KEY`; free Resend sends to your own
  address until you verify a domain.

## Local files

```
index.html              the whole app (static) — talks to Supabase
api/                    serverless functions (form sync, email, cron)
lib/                    shared server code (column mapping, dedup, email)
supabase/schema.sql     database tables, roles, security, realtime
supabase/seed.sql       your 460 startups
google-apps-script.gs   paste into each Google Form
.env.example            the environment variables to set in Vercel
```

---

## Excel round-trip (download → edit → re-upload)

**Export Excel** produces the full KDEM master-tracker workbook:

| Sheet | What it is |
|---|---|
| Master Tracker | every startup, 63 columns, in the exact KDEM layout (title block, coloured section bands, headings on row 5, frozen panes, filters, dropdowns) |
| Lists | the allowed dropdown values — edit here to change them |
| Dashboard | KPI summary + cluster breakdown |
| READ ME | instructions for whoever you send the file to |

Columns 1–47 match the original KDEM master tracker exactly, except four headings
that the original repeated word-for-word (two "If applied, mention application date"
and two "KITS team to confirm (Yes/No)"). Those are now
**SK Application Date / Fiscal Incentive Application Date** and
**KITS to Confirm — Registration / KITS to Confirm — Incentive**, so each one can be
matched back unambiguously. Columns 48–63 add Company Details, the KITS
Coordination block, the Remarks Log and **Startup ID**.

**How the round-trip works**
1. Export Excel and send the file to KITS or your team.
2. They edit it in Excel — dropdowns are built in, grey columns are calculated.
3. Upload the file back under **Import / Update**.
4. Each row is matched by **Startup ID** (exact), then DPIIT number, email, name.
   Edits land on the right startup and are written into its change history.
   Rows typed at the bottom with no Startup ID are added as new startups, after a
   duplicate check.

Never delete, move or retype the **Startup ID** column — it is what makes the
matching exact.

**Importing other files.** Any Excel or CSV still works: every sheet is read, the
header row is found automatically even when it sits under a title block, and
columns are matched by name. Tick columns (✓) set the incentives.


---

## What's new in this build

- **Instant updates.** Every save is applied on screen immediately and pushed to
  everyone else through Supabase realtime. Changes arrive row-by-row rather than by
  refetching the whole table, so nothing needs a page refresh. A green **Live** dot
  in the header shows the connection is active.
- **Fast bulk import.** Large files are written in batches of 200 with a progress
  bar, instead of one row at a time. A 1,000-row import takes seconds.
- **Custom fields.** If an uploaded file has a column the tracker doesn't know,
  pick **"Create as a new field in the tracker"** on the matching screen. It becomes
  a real field — visible on every startup, editable in the form, included in the
  Excel export, and matched automatically the next time that column appears.
  Manage them later under **Dropdowns → Custom Fields**.
- **Unmatched-column warning.** The preview tells you exactly which columns are
  still unmatched before you apply anything, so no data is silently dropped.

## Pushing changes from VS Code

```bash
# one-time, if you don't have the repo locally yet
git clone https://github.com/vikaskdem-lgtm/kdem-startup-tracker.git
cd kdem-startup-tracker

# copy the new files in (replacing the old ones), then:
git add -A
git commit -m "Excel round-trip, instant updates, custom fields"
git push origin main
```

Vercel redeploys automatically within about a minute of the push. If git asks for a
password, use a GitHub **personal access token** (Settings → Developer settings →
Personal access tokens) as the password, not your account password.

**Keep the Vercel Root Directory setting as it is.** If the files live in a
`kdem-app/` folder in the repo, Root Directory must stay `kdem-app`. If you put them
at the repo root, clear that field.

## Database

No SQL changes are needed for this build. Every field — including custom fields —
is stored inside the existing `data` JSONB column, so your schema and your existing
startups are untouched.


---

## Build 3 — calling workflow, inline editing, and the row-count fix

### The 1,000-startup bug (fixed)
Supabase returns a maximum of **1,000 rows per request**, so the app was only ever
loading the first 1,000 startups no matter how many existed. Your import of 860 new
startups *did* save correctly — the screen just couldn't see past 1,000. The app now
pages through the table 1,000 rows at a time, so the real total always shows.

### KDEM Calling
- Every startup has a **Call Status**: Not Called · Called · No Response ·
  Call Back Later · Wrong Number · Not Reachable.
- It sits right next to the startup name in **All Startups**, with the date and the
  person who called shown underneath.
- Filter the list by call status to work through "Not Called" like a call sheet.
- The dashboard shows **Startups Called by KDEM** and **Still to Call**, plus a
  calling-progress breakdown.
- Changing the status stamps the date and caller automatically and writes a line into
  that startup's remarks log.

### Edit in the row, or in the panel
Call Status, SK Registration, Fiscal Incentive and Priority are now **dropdowns
inside the table** — change one and it saves instantly, no panel needed. Click
anywhere else on the row (or the **Open** button) for the full profile when you need
everything. Both work; use whichever is faster.

### All Startups table
Now shows **S.No · Startup · KDEM Call · Email · Mobile · Cluster · SK Reg · FI ·
Priority**, with a live "x called / y not called" count above it.

### Excel
Three new columns — **KDEM Call Status, Last Called On, Called By** — in their own
green "KDEM CALLING" band, with a dropdown on the status. They round-trip back on
re-upload like every other field.

### SQL to run (once)
Open **Supabase → SQL Editor → New query**, paste **`supabase/02-call-status.sql`**,
and press Run. It marks the original 460 startups as *Called* and everything else as
*Not Called*, then prints the totals so you can confirm. Nothing in the schema
changes.


---

## Build 4 — speed, undo, notes in the list, multi-select filters

### Why it was lagging, and what changed

| Cause | Fix | Effect |
|---|---|---|
| De-duplication scanned every startup for every imported row | Lookup maps + a token index built once per import | **58x faster** (5.9s → 0.1s on 1,065 rows vs 1,320 startups) |
| The list drew 800 rows at once, each with dropdowns | Draws 150 with a **Load more** / **Show all** button | Far lighter page, instant filtering |
| Nothing showed until every page of data had loaded | Each 1,000-row page paints as it arrives | Startups appear in about a second |
| Every realtime change redrew the whole screen | Redraws only the table, and pauses entirely during an import | No stutter while saving |
| No index on `updated_at`, so Postgres sorted the whole table each load | `supabase/03-performance.sql` | Quicker first connection |

### Undo an import
After any upload the Import page shows what the last import did and an **Undo this
import** button (click twice to confirm). It deletes the startups that import
created and restores the previous version of the ones it changed. The record
survives a page reload, so you can undo later as well.

### Action Notes / Remarks in the list
Now a column in **All Startups**, after Priority, and **editable right in the row** —
type a note, press Enter or click away, and it saves. The change is written into that
startup's history like any other edit.

### Multi-select filters
Every filter is now a checkbox dropdown: tick several clusters, several call
statuses, several stages at once. Within one filter the choices are OR'd; across
filters they are AND'd. Each dropdown has its own **Clear this filter**, and the
button shows how many you picked.

### SQL to run (once)
Supabase → SQL Editor → paste **`supabase/03-performance.sql`** → Run.
(If you have not run it yet, `supabase/02-call-status.sql` marks your original 460
startups as *Called*.) Neither changes the schema.


---

## Build 5 — merge fixed, uploaded-file registry

### Why Merge felt broken
The Duplicates page compared **every startup against every other one** — about
870,000 pairs at 1,300 startups — rebuilding word-sets and arrays for each pair.
Worse, every merge click re-ran that whole scan before redrawing. So the button
worked, but the page froze for a long time afterwards.

Now duplicates are found by bucketing records on the things that actually make
them duplicates (DPIIT number, email, phone, exact name) and running the fuzzy
name check only inside small buckets, joined with union-find.

**2,600 ms → 12 ms (217x faster)**, and it is *more* thorough: it found 12 duplicate
groups where the old scan found 6. Results are cached, so merging no longer
rescans — the button also shows "Merging…" while it works, and there is a
**Rescan** button when you want a fresh pass.

### Files you have uploaded
The Import page now lists **every Excel/CSV you have imported**: file name, date,
who uploaded it, how many startups it added and updated, and how many of those are
still live.

**Delete these** removes the startups a particular file created. Before anything
happens you get a warning that spells out the consequence — the startups disappear
from All Startups, the dashboard counts, the cluster report and every export, and it
cannot be undone — and you must type a **reason**. The entry stays in the list
afterwards, greyed out, showing who removed it, when, how many, and why.

Updates that an upload made to startups which already existed are not reversed by
this; only the records that upload created are removed. (For a complete rollback of
the most recent import, use **Undo this import** instead.)

### No SQL needed for this build.

---

## Build 6 — trimmed to the called list, and a much faster database

This build was done with the Supabase connector wired directly into Claude, so
the database was inspected and tuned live rather than through hand-run scripts.

### What the database actually contained

Before anything was changed, here is what was in `startups`:

| | rows |
|---|---|
| Original startups your team has called (ids `s0001`–`s0460`) | **436** |
| Imported rows from the 13-Oct upload, called / No Response | **3** |
| Imported rows never called | **883** |
| **Total** | **1322** |

Two things worth knowing:

**It is 436 originals, not 460.** The other 24 are not lost — they were
duplicates that got absorbed when you ran **Merge**. 76 records in the table
carry a merge entry in their history. So 436 is the correct de-duplicated count
of the original 460, and re-adding the missing 24 would just put the duplicates
back. Nothing was dropped.

**The 883 deleted rows were all from the 13-Oct import** and none of them had
ever been called. This was checked before deleting: the number of records with
a pre-October date that had never been called was **zero**, so no genuine
original record was inside the delete set.

### Everything is recoverable

A complete copy of all 1322 rows was taken first, into
`public.startups_backup_20261013` (admin-read only, RLS on). The restore
command is at the bottom of `supabase/04-final-cleanup.sql`. Drop the table
once you are confident, in a few weeks.

### Why loading was slow, and what changed

Four separate causes, all now fixed:

**1. Every read was also running a permission check, per row.** The
`startups_write` policy was declared `FOR ALL`, and in Postgres `ALL` includes
`SELECT`. So every row returned by a dashboard load was being checked against
`is_editor()`, which queries the `profiles` table. Loading 1000 rows meant 1000
permission lookups on top of the actual read. It is now split into separate
INSERT / UPDATE / DELETE policies, so reads evaluate one `true` and stop. This
was the largest single cause.

**2. The read was sorting the whole table.** Added a composite index on exactly
the order the app pages in, `(updated_at desc, id asc)`. The sort step
disappeared from the query plan:

```
before:  Incremental Sort -> Index Scan     Execution Time: 6.347 ms
after:   Index Scan using startups_page_idx Execution Time: 2.063 ms
```

**3. Pages were fetched one after another.** Supabase caps any single response
at 1000 rows, so the app has to page. It used to wait for each page before
asking for the next. It now asks for the row count first, then fetches the
remaining pages four at a time. At 22,000 startups that is ~6 waves instead of
22 sequential round-trips. Paging also got a stable tiebreak (`id asc`) and
de-duplication by id, so a row can never appear twice or be skipped if someone
edits during a load.

**4. The first paint waited for the network.** The rows you last saw are now
kept in your browser and painted immediately on open, then refreshed from the
server in the background. Opening the dashboard shows data straight away
instead of an empty table. The cache is per-browser, never shared, capped at
3 MB, and every read and write of it is guarded — in a private window, or with
storage blocked, the app simply loads from the network as before.

Also added: the table refreshes when you switch back to the tab, and two
duplicate indexes were dropped (duplicates cost write time and buy nothing).

### Security findings fixed

The Supabase linter flagged these; all are now closed:

- `handle_new_user()` is a trigger function but was callable by **anyone, signed
  in or not**, over the REST API as a `SECURITY DEFINER` function. `EXECUTE`
  revoked from `anon` and `authenticated`.
- `is_editor()` was callable by `anon`. Revoked; signed-in users only.
- `email_queue` had RLS on but no policy at all. Admins can now read it; writes
  stay service-role only.
- The admin policies re-evaluated `auth.uid()` once per row. Wrapped in
  `(select auth.uid())` so it runs once per query.

One finding is left for you, because it is a dashboard toggle and not SQL:
**leaked-password protection is off.** Turn it on at Authentication → Policies
in the Supabase dashboard; it checks new passwords against known-breached lists.

### SQL to run (once) — required

Open `supabase/04-final-cleanup.sql`, paste the whole thing into Supabase →
SQL Editor → New query → **Run**.

The indexes, the new policies, the permission revokes and the backup table are
**already applied** — they were done live over the connector. What that file
still has to do is the parts that need your approval: the **delete of the 883
uncalled rows**, dropping the two old `FOR ALL` policies, and dropping the
redundant indexes. It is safe to re-run end to end, and it prints a before
count, then a verification report at the end.

Expect the final report to read: `remaining 439, originals 436, called 437,
no_response 2, not_called 0, backup_rows 1322`.

### Tests

93 automated tests across five suites, all passing — the 64 from earlier builds
plus 29 new ones covering the loader: paging at 22,000 rows, parallelism capped
at 4, no duplicate or skipped rows across page boundaries, instant paint from
cache while the network is still pending, storage-blocked browsers, missing row
count falling back to sequential paging, a failed page not taking the rest down,
realtime insert/update/delete reconciliation, refresh on tab refocus, and clean
unsubscribe.

---

## Build 7 — four new admins, and a hardening pass

### New accounts

Four admin accounts were created. All four are email-confirmed and ready to
sign in immediately; each password was verified against the stored hash.

| Email | Role |
|---|---|
| suvin@karnatakadigital.in | admin |
| bharath.chandra@karnatakadigital.in | admin |
| omar.saud@karnatakadigital.in | admin |
| associate.kan@karnatakadigital.in | admin |

Passwords follow the pattern agreed: first name + `123@kdem`. **Please read the
password note at the end of this section.**

### A bug this surfaced

The app decided who counts as an admin by comparing against a single hardcoded
email (`ADMIN_EMAIL`). Anyone else made admin in the database would still have
been shown as "Editor" in the header. Worse, the app force-set the displayed
name to "Vikas Vishwakarma" for anyone it considered an owner — so once the
four new admins were recognised, all four would have appeared under Vikas's
name in the header and the activity log.

Both are fixed. `isOwner()` now reflects the actual role in the `profiles`
table, and display names are derived from the email when an account has no
full name set (`bharath.chandra@…` → "Bharath Chandra"). A real name in the
account metadata still wins.

### Security fixes

**The weekly-email endpoint was open to the public.** `api/cron-weekly.js`
guarded itself with `if (CRON_SECRET && supplied !== CRON_SECRET)`. The leading
`CRON_SECRET &&` meant that whenever the variable was not configured, the check
was skipped entirely and anyone who knew the URL could run the job, read the
whole startup table and trigger an email to the admin. It now refuses with 503
when the secret is missing, and compares in constant time.

> **Action needed:** make sure `CRON_SECRET` is set in Vercel → Settings →
> Environment Variables. The endpoint now fails closed, so if it is missing the
> weekly email stops rather than running unprotected. Vercel sends the value
> automatically as a Bearer token once it is defined.

**The form webhook could become an open endpoint.** `FORM_WEBHOOK_SECRET` being
blank would have let a blank incoming header match it. It now refuses unless
the secret is actually configured.

**The weekly summary only counted the first 1000 startups**, because it never
paged past Supabase's response cap. It pages now — harmless at 439, wrong at
22,000.

`api/email-request.js` was already correct: it rejects unauthenticated callers
and viewers, and validates the JWT server-side.

### Database hardening

Applied live:

- `handle_new_user()` was callable over the REST API by **anyone, signed in or
  not**, as a `SECURITY DEFINER` function. `EXECUTE` revoked.
- `is_editor()` was callable by `anon`. Revoked.
- `email_queue` had RLS enabled with no policy at all. Admins can read it now;
  writes stay service-role only.
- Admin policies re-evaluated `auth.uid()` once per row. Wrapped in
  `(select auth.uid())`.
- A `private` schema was added with `private.is_editor()` in it.

### SQL to run (once)

`supabase/05-harden.sql` — repoints the policies at `private.is_editor()` and
drops the public copy, so it is no longer published as an API endpoint at
`/rest/v1/rpc/is_editor`. It needs `DROP`, which is why it is a file rather
than already applied. No `VACUUM`, so it runs as one transaction safely.

That file also carries, commented out, the statement to demote the intern
account and the statement to change any password later.

### Still to do by hand

- **`CRON_SECRET` in Vercel** (above) — otherwise the weekly email stops.
- **Leaked-password protection** — Supabase → Authentication → Policies. It
  checks new passwords against known-breached lists. Dashboard toggle only.

### A note on the passwords

`firstname123@kdem` is predictable: the first name is already in the email
address, so anyone who learns the pattern from one account can derive the other
three. These are **admin** accounts — each can delete all 439 startups and
change everyone else's role. They were also typed into a chat.

Recommended, in order of value:

1. Have each person change their password on first sign-in.
2. Give `editor` rather than `admin` to anyone who only needs to record calls
   and edit records. Editors can do all the day-to-day work; they just cannot
   delete the dataset or change roles. `intern.si@karnatakadigital.in`
   currently has admin and is the clearest candidate — the SQL is in
   `05-harden.sql`.
3. Turn on leaked-password protection before the next account is made.

### Tests

132 automated tests, all passing: the 93 from earlier builds, 24 new ones for
role and display-name resolution (each new admin is a real admin, nobody is
mislabelled as Vikas, editors and viewers are correctly held back), and 15 for
the endpoint guards (unset secret refuses, wrong secret refuses, truncated
secret refuses, correct secret passes, unauthenticated email requests refused).

---

## Build 8 — duplicates, districts, Beyond Bengaluru, and a login fix

### Login was broken for the four new accounts

"Database error querying schema" on sign-in. Cause was mine: creating the
accounts with direct SQL left four token columns (`confirmation_token`,
`recovery_token`, `email_change`, `email_change_token_new`) as `NULL`, where
the two working accounts had empty strings. Supabase Auth is written in Go and
cannot read `NULL` into a string field, so every sign-in failed. Fixed in the
database; passwords unchanged.

### Why one duplicate group had 62 records

Duplicates were being matched on DPIIT number, and hundreds of records have no
DPIIT number but wrote something in the box. The live table contains `NA` ×27,
`N/A` ×8, `No` ×8, `no` ×7, `NO` ×6, `na` ×5, `nill` ×3, `0` ×3, `-` ×3,
`Na` ×3, `Not Registered` ×3, `Nil` ×2, `Nill` ×2. Every one of those was
treated as a real identifier. The largest single placeholder bucket held **35
records**, which then chained through shared buckets into the group of 62.

A second cause: fuzzy "similar name" scoring linked *Green Energy Solutions*
to *Green Energy Systems*, and because groups merge transitively, one weak
link pulled whole chains of unrelated startups together.

### What duplicate matching does now

Three signals, exactly as asked: **startup name, email, phone**. An exact match
on any one of them is a duplicate. Everything is compared after cleaning:

- **Case and spacing ignored** — `BANGALORE`, `Bangalore` and `bangalore` are
  one value; `ACME TECHNOLOGIES PVT LTD` matches `Acme Technologies Private
  Limited`.
- **Phone formatting ignored** — `+91 98765 43210` matches `9876543210`.
- **Placeholders are not values** — `NA`, `N/A`, `Nil`, `Nill`, `No`, `None`,
  `0`, `000`, `-`, `--`, `Not Registered`, `TBD`, `xxx`, `unknown` and blanks
  never match anything, in any field.
- **No fuzzy matching.** Similar-but-different names stay separate.
- **DPIIT number is no longer used for grouping** — it was the direct cause of
  the 62-record group. (It is still used for import matching, but only when it
  is a real number: at least 5 characters and containing a digit.)

On your current 883 records this gives **0 duplicate names, 5 duplicate emails,
7 duplicate phones** — about a dozen small, genuine groups instead of one
unusable pile.

### Keep all now actually sticks

"Keep all (not duplicates)" recorded a flag that the scan never checked, so
dismissed groups came straight back. It now stores a signature of that exact
set of records. The group never returns — but if one of those startups later
matches a *different* record, that new pairing is still flagged.

### Merge

- **Merge all into primary** on groups of three or more, instead of clicking
  through them one at a time.
- **Make primary** to pick which record survives before merging.
- A failed merge re-enables the button and says why, instead of sitting on
  "Merging…" forever.
- Merging now also carries across call status, website, LinkedIn, company
  profile and the other profile fields, and recomputes the cluster.

### Districts: one spelling each

`Bengaluru Urban` 381, `Bengaluru` 118, `Bangalore` 30, `BENGALURU` 16,
`BANGALORE` 2, `bengaluru` 2, `bangalore` 1, `Bengaluru urban` 1,
`BENGALURU URBAN` 1, `Banglore` 1 — ten rows on the dashboard for one district.

Every district now resolves to one canonical name, covering case, spelling,
old names and typos: Mysore→Mysuru, Mangalore→Dakshina Kannada, Hubli and
Hubballi→Dharwad, Belgaum→Belagavi, Gulbarga→Kalaburagi, Bijapur→Vijayapura,
Shimoga→Shivamogga, Tumkur→Tumakuru, and so on. Free-text addresses are read
too — *"52, 9th Main Rd, Banashankari Stage II Bengaluru, Karnataka 560070"*
resolves to Bengaluru Urban, and taluk names like Anekal, Gokak and
Ramanagaram map to their districts.

Across the live table this turns **66 distinct district strings into 33 real
districts**.

**Bengaluru Rural stays separate** and counts as Beyond Bengaluru, matching the
cluster mapping this app already used (Bengaluru Rural sits in the Tumakuru
cluster). Places outside Karnataka are kept as written, not guessed at.

### Bengaluru vs Beyond Bengaluru

Two new tiles on the dashboard, a split card, and a **District Summary** table
listing every district with its count, its share, and whether it is Bengaluru
or Beyond Bengaluru. On the current data: **Bengaluru 567 · Beyond Bengaluru
295**.

### Uploads could overwrite the wrong startup

The import matched incoming rows on DPIIT number *first*. A row whose DPIIT
number was "NA" matched the first existing startup that also had "NA" — and
updated it. With 27 records holding "NA", every upload risked silently
overwriting unrelated startups.

Matching now runs in order: Startup ID → real DPIIT number → email → phone →
exact name → founder email or phone. Every key goes through the same cleaning,
so a placeholder matches nothing and the row is correctly treated as new.
Names and districts are canonicalised on import, and normalisation is
idempotent — a download → edit → re-upload cycle does not drift.

### New: Settings → Data Cleanup

Records added before these rules existed still hold the old values. Settings
now opens with a **Data Cleanup** card that shows exactly what will change
(grouped, e.g. "118 × Bengaluru → Bengaluru Urban") and applies it on one
click. It reuses the same tested code the app runs on every save, rather than a
second copy of the logic in SQL that could drift out of step.

Run it once after deploying.

### Tests

**256 automated tests, all passing**, up from 132. The 92 new duplicate tests
and 30 cleanup tests run against the real values from the live database,
including:

- 60 startups all carrying placeholder DPIIT numbers produce **zero** groups
- the three real signals still catch duplicates across case, Pvt/Ltd and +91
- similar-but-different names are not merged
- Keep all suppresses that exact group but not a new pairing
- every Bengaluru spelling in the live table collapses to one district, and the
  totals reconcile
- Bengaluru Rural is never swallowed by Bengaluru Urban
- an uploaded row with DPIIT "NA" matches nothing; a real DPIIT number matches
- 22,000 rows scanned for duplicates in ~400 ms
- no record appears in two groups, and no group of one

---

## Build 9 — clusters corrected, and an "Other" bucket

### The bug this fixes

`toCluster()` ended with `return 'Bengaluru Urban'` — anything it did not
recognise was counted as Bengaluru. A startup in Visakhapatnam, one in Delhi,
and every record with a blank district were all being reported as Bengaluru
startups. Build 8 inherited that default.

### Cluster membership, as supplied by KDEM

| Cluster | Districts |
|---|---|
| H-D-B | Dharwad (Hubballi), Belagavi, Gadag, Haveri, Bagalkote |
| Mangaluru | Dakshina Kannada (Mangaluru), Udupi, Uttara Kannada, Kodagu |
| Mysuru | Mysuru, Mandya, Ramanagara, Chamarajanagara |
| Shivamogga | Shivamogga, Davanagere, Chikkamagaluru, Hassan |
| Kalaburagi | Bidar, Kalaburagi, Koppal, Raichur, Yadgir, Vijayanagara, Vijayapura, Ballari |
| Tumakuru | Tumakuru, Chitradurga, Chikkaballapura, Bengaluru Rural, Kolar |

Hubballi is a city in Dharwad district and Mangaluru a city in Dakshina
Kannada, so both resolve to their district and land in the right cluster.

Those six lists hold 30 districts. With Bengaluru Urban that is all 31
districts of Karnataka, so anything outside them is genuinely outside the
state — which is what makes a clean "Other" bucket possible.

### Four buckets, never overlapping

- **Bengaluru** — Bengaluru Urban only
- **Beyond Bengaluru** — the 30 districts above, in their six clusters
- **Other** — outside Karnataka, or a place that could not be matched, **listed
  by name** so nothing hides inside a total
- **Not recorded** — district left blank

Cluster assignment is now driven by the canonical district rather than loose
substring matching, so "Hubballi", "HUBLI" and a full Hubballi address all land
in H-D-B.

### On your current 883 records

| | startups |
|---|---|
| Bengaluru | 568 |
| Beyond Bengaluru | **291** | 
| — H-D-B | 68 |
| — Mangaluru | 62 |
| — Tumakuru | 51 |
| — Mysuru | 49 |
| — Kalaburagi | 37 |
| — Shivamogga | 24 |
| Other (outside Karnataka) | 2 |
| District not recorded | 19 |

The two in Other are Visakhapatnam and Delhi. Both were previously counted as
Bengaluru.

### Dashboard

- Tiles for **Bengaluru**, **Beyond Bengaluru** and **Other Location**
- A **Beyond Bengaluru Clusters** card with the six cluster totals
- **District & Cluster Summary** — the four headline figures, a cluster table
  showing which districts make up each cluster and how many startups each
  holds, a full district table with Group and Cluster columns, and a named list
  of everything in Other

If something in Other is really a Karnataka district, correcting the spelling
on the startup moves it automatically — no code change needed.

### Tests

**354 passing.** The 96 new cluster tests check every district against the
supplied list, that all 30 are Beyond Bengaluru, that Bengaluru Rural is in the
Tumakuru cluster and never counted as Bengaluru, that eight other-state cities
land in Other, that blanks are "not recorded" rather than Bengaluru, that the
31 Karnataka districts are fully covered with none listed twice, and that the
six cluster totals sum exactly to Beyond Bengaluru.

One real gap the tests caught: "Shahpur" (a taluk in Yadgir) was falling into
Other. Fixed, along with Shorapur, Surapur and Gurmitkal.

---

## Build 10 — action notes, draft safety, export parity, admin-only delete

### Your typing is no longer lost

Switching browser tabs while filling in **Add Startup** wiped the form. Coming
back to the tab triggers a refresh of the startup list, and the refresh called
`renderMain()`, which empties the page and rebuilds the form from blank. The
refresh-on-refocus added in build 6 made it happen every single time.

Two fixes, so it cannot recur:

1. **A refresh never rebuilds a form that is open.** Incoming data is still
   applied in the background; only the repaint is skipped while you are in Add
   Startup or have an edit drawer open.
2. **The form keeps a draft** as you type. If anything does clear the page —
   an accidental reload, a closed tab — reopening Add Startup restores what you
   had, with a "Start a blank form" button if you would rather not. The draft
   is cleared the moment the startup is saved, and a blank form is never
   stored as a draft.

### Action Notes / Remarks

The notes cell in **All Startups** is now a free-text box with a dropdown of
standard notes underneath. Type anything you like, or pick one of:

Shared the assistance document through the whatsapp. · No response to the
call. · Applied for SK Registration - Waiting for approval. · Shared the KDEM
email for the reimbursement assistance. · Applied for FI - Waiting for
Reimbursement · Will Register/ Apply · Not Reachable. · Will Call back. ·
Wrong Number. · Call back later. · No Support Required. · Startup is 10 Year
old. · Registered in other State. · Startup Closed /  Stopped. · On Track. ·
Others.

Picking one in the table fills the box and saves immediately. In the Add/Edit
form the same dropdown **appends** to whatever you have already typed, so you
can combine a standard note with your own words.

The list is editable: **Settings & Data → Action Notes**. Add, rename or
remove entries and they appear for everyone.

### Export now matches the dashboard exactly

The Excel Dashboard sheet computed its own figures, so it could disagree with
the website. It now calls the very same `kpis()` and `bengaluruSplit()`
functions the on-screen dashboard uses — they cannot drift apart, because
there is only one calculation.

The sheet carries: all 17 headline numbers in the same order as the website,
the calling-progress breakdown, the Bengaluru / Beyond Bengaluru / Other /
not-recorded split with a total, a cluster table, and every district with its
group and cluster.

**A bug this surfaced:** the new district table is headed "District /
Startups / Group / Cluster", and "Startups" reads as a startup-name column.
Re-uploading an exported file would therefore have imported the dashboard's
own rows as startups. Sheets named Dashboard, READ ME, Lists, Summary,
Instructions and similar are now rejected as data outright, whatever their
column headings say.

### Delete is admin-only

| | admin | editor | viewer |
|---|---|---|---|
| View everything | yes | yes | yes |
| Add a startup | yes | yes | — |
| Edit, call notes, status | yes | yes | — |
| Upload / update by Excel | yes | yes | — |
| Mark "Keep all" on duplicates | yes | yes | — |
| **Merge duplicates** (removes a record) | yes | — | — |
| **Delete an uploaded Excel batch** | yes | — | — |
| **Undo an import** (removes records) | yes | — | — |

Enforced in the database, not just hidden in the UI — an editor cannot delete
even by calling the API directly. Editors see "Admin only" where the delete
button would be.

**All six accounts are admin today**, so nothing changes until you demote
some. The statement to do that is at the bottom of
`supabase/07-admin-delete.sql`.

### Staying connected

Two faults left the app stuck on "Connecting to the live database…":

- A failed first read gave up silently and never tried again.
- A dropped realtime socket was never resubscribed, so other people's edits
  stopped arriving while the status dot still looked healthy.

Both now retry with a backoff (2s, 4s, 8s … capped at a minute), the socket is
rebuilt from scratch when it dies, and the app reconnects when the tab regains
focus or the network comes back.

### SQL to run (once)

`supabase/07-admin-delete.sql` — points the delete policies at
`private.is_admin()`. No VACUUM, so it runs safely as one transaction.

### Tests

**466 passing**, up from 354. New: 70 export tests (every headline number in
the sheet equals the dashboard's, the four location buckets reconcile, call
statuses sum to every row, all 40 fields survive export → re-import unchanged,
and the dashboard numbers are identical after a round trip) and 42 draft and
notes tests (a blank form is not a draft, any typed field is, drafts survive
and restore, saving clears them, blocked storage does not crash, an open form
blocks the re-render, and all 16 standard notes are present in order).

---

## Build 11 — the egress outage, and the sync rewrite that fixes it

### What happened

The app went offline with:

> Service for this project is restricted due to the following violations:
> exceed_egress_quota.

That is Supabase cutting the project off for exceeding the free plan's
bandwidth allowance. **The cause was in this app's sync design, not in anything
the team did.**

The loader re-downloaded *every* startup:

- on a timer every 3 minutes,
- again each time anyone switched back to the browser tab,
- and again on every reconnect.

At 1,126 rows averaging 1,730 bytes of JSON, one refresh is **1.86 MB**. Across
six people with the tab open through the working day that is roughly
**1.7 GB a day** — against a 5 GB monthly allowance. It exhausted the quota in
under three days, every cycle.

The background tabs were the worst of it: a tab nobody was looking at still
pulled 1.86 MB every three minutes.

### The fix: fetch what changed, not everything

A full download now happens only on a genuinely first load, or when the row
count disagrees with the server. Everything else is a delta — "rows changed
since this timestamp" — which is normally an empty array.

Deletions cannot appear in a delta, so a HEAD count request (headers only, no
rows) guards against drift and triggers a full reload if it finds any.

Also changed:

- The cache now stores each row's `updated_at` and a sync watermark, so
  reopening a tab resumes with a delta instead of a fresh 1.86 MB pull.
- The safety-net poll went from 3 minutes to 10, **and does not run at all
  while the tab is in the background.**
- Realtime still pushes every change instantly; the poll only covers a missed
  message.

Measured in tests against a simulated 1,126-row table:

| | before | after |
|---|---|---|
| First load | 1.86 MB | 1.86 MB (unchanged) |
| Refresh, nothing changed | 1.86 MB | **122 bytes** |
| One startup edited | 1.86 MB | **318 bytes** |
| Reopening a tab | 1.86 MB | **122 bytes** |
| Projected monthly egress | **12.3 GB** | **0.26 GB** |

That is roughly a 16,000× reduction on an idle refresh, and it brings the
project back inside the free tier with plenty of headroom.

### Two things the outage exposed

**The app lied about being connected.** When the API was cut off it fell back
to the browser cache and kept showing "Live" — so the dashboard displayed
figures from days earlier with nothing to say they were stale. That is the
"numbers look different" problem.

There are now three states. **Live** (green) means connected. **Offline**
(red) means you are looking at a saved copy, with a banner saying how old it
is and why — including, in plain words, when the cause is the Supabase data
limit. A greyed dot means still connecting.

**Saving silently did nothing.** With the database unreachable, `writeStartup`
wrote to memory, returned success, and the app said "Changes saved". The edit
was gone on the next refresh. It now refuses and says so:
*"Not connected — this was NOT saved."*

### Nothing was lost

Checked directly against the database: 1,126 startups, every one with a name,
writes recorded up to 4 December when the service was cut off. No corruption,
nothing missing. Current standing: 699 Called, 335 No Response, 49 Not Called,
33 Not Reachable, 6 Wrong Number, 4 Call Back Later.

### Restoring service

Supabase → the project → Settings → Billing. Either wait for the quota to
reset on the billing date, or upgrade. With this build the free tier should be
enough; if you upgrade anyway, Pro includes 250 GB.

### Tests

**96 passing** — 21 new sync tests that measure the bytes actually transferred
(idle refresh under 1 KB, one-row delta a few hundred bytes, deletions still
detected, a hidden tab transferring nothing, a quota error surfaced rather than
swallowed) and 75 covering the invariants from earlier builds: duplicate rules,
district and cluster mapping, export-to-dashboard parity, round-trip fidelity,
placeholder-safe import matching, drafts, and the action-notes list.

The earlier suites were rebuilt from scratch for this build after the working
container was reset, so they are a fresh implementation of the same checks
rather than the original files.
---

## Rebuilding from scratch

How to recreate the database on an empty Supabase project, as done for the move
from `wxmsxjkkpyrpqsxiavol` to `hgzuhefwlcorakiyrffo` (Mumbai, `ap-south-1`) on
7 December 2026. Run each file in **Supabase → SQL Editor**, or with `psql -1`,
in exactly this order:

| # | File | What it does |
|---|---|---|
| 1 | `supabase/schema.sql` | Tables, generated columns, base indexes, the sign-up trigger, RLS on, realtime publication |
| 2 | `supabase/03-performance.sql` | `startups_page_idx` and the call-status index |
| 3 | `supabase/04-final-cleanup.sql` | Splits the write policies, drops redundant indexes, creates the empty `startups_backup_20261013`. **Run it only on an empty database.** It contains a `DELETE`, which deletes nothing when the table is empty |
| 4 | `supabase/00-functions.sql` | `private.is_admin()`, `private.is_editor()`, and the function privileges. Its number is 00, but it must run after 04 and before 05 |
| 5 | `supabase/05-harden.sql` | Points the policies at `private.is_editor()`, drops `public.is_editor()` |
| 6 | `supabase/07-admin-delete.sql` | Delete is admin-only |
| 7 | `supabase/01-table-grants.sql` | Table privileges for `anon`, `authenticated`, `service_role`. Newer projects do not grant these by default; without them every request fails with "permission denied" |
| 8 | `supabase/08-dashboard-admin.sql` | Only an admin may change which items the dashboard shows |

**Never run** `seed.sql` or `02-call-status.sql` on a database that holds real
data. `02-call-status.sql` rewrites the call status of every row.

Expected result: 5 tables in `public` (including the empty backup table), 12
policies, 3 functions (`handle_new_user`, `private.is_admin`, `private.is_editor`),
10 indexes, RLS on every table, and `public.startups` in `supabase_realtime`.

Then, outside SQL:

- **Data API → Exposed schemas:** `public` only. Never add `private`; keeping the
  helper functions off `/rest/v1/rpc` is the reason they live there.
- **Data API → Max rows:** 1000. The app pages in steps of 1,000.
- **Authentication → URL Configuration:** Site URL and redirect URLs set to the
  Vercel address. Password-reset links are wrong without them, and nothing reports it.
- **Vercel:** `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`
  (the legacy JWT keys; the app pins supabase-js 2.45.4). The service-role key
  belongs only in Vercel, never in git.

**Moving data between projects.** Copy `startups` with `pg_dump --data-only` /
`pg_restore` so that `id`, `data`, `updated_at` and `updated_by` stay exactly as
they were; `updated_at` is the delta-sync watermark. Copy `auth.users` and
`auth.identities` with their password hashes, then set the token columns that
are NULL to `''`: Supabase Auth cannot read NULL there and every sign-in fails
with "Database error querying schema". Inserting users fires the sign-up
trigger, which creates every profile as `viewer`; overwrite each profile by `id`
from the source afterwards. Compare counts and a whole-record fingerprint
(`md5` over `id`, the full `data`, `updated_at` and `updated_by`, ordered by
`id`) on both projects before switching the app over.

Any new SQL file that creates a table must include its own `GRANT` lines, for
the same reason as `01-table-grants.sql`.

---

## Build 12 — staying inside the free tier as the list grows

Measured in Chrome against the live database (1,126 startups), signed in as an editor.

| | Build 11 | Build 12 |
|---|---|---|
| Reopening the tracker | 47,712 bytes | **6,951 bytes** |
| Idle refresh (tab refocus, 10-minute check) | 1,899 bytes | 1,896 bytes |
| First visit on a new computer | ~600 KB | ~560 KB |
| Browser copy of the list | localStorage, capped at 3,000,000 characters | IndexedDB, no cap |

**The browser copy had nearly hit its ceiling.** Build 11 kept the list in
localStorage, capped at 3,000,000 characters to stay inside its ~5 MB limit. At
1,126 startups the copy was already 2,592,620 characters. Past about 1,300
startups it would have stopped being saved, and every page open would have
become a full ~600 KB download. The copy now lives in IndexedDB, which has no
such limit; tested at 2,000 startups (4.4 million characters). Browsers that
still have the build-11 copy use it once and move it across, so nobody
re-downloads the list. localStorage remains the fallback where IndexedDB is
unavailable.

**The undo record of the last import (`config/lastImport`, about 41 KB) is no
longer downloaded on every page open.** It is fetched the first time someone
opens Import / Update, which is the only page that uses it.

**One sync on reopen, not two.** The tracker used to sync when the page opened
and again a moment later when the live connection joined. With a saved copy it
now syncs once, when the connection joins (or after 5 seconds if it does not).
A sync requested while one is running is no longer dropped; it runs once more
afterwards, so an edit made during a first download still arrives.

Also: the browser copy is saved at most once every 1.5 seconds instead of once
per incoming change, so a large import by one person no longer makes everyone
else's browser rewrite 2.6 MB per row.

Unchanged: delta sync, the HEAD count for deletions, the 10-minute check that
never runs in a background tab, realtime, and the Live / Offline banner.

### Tests

`npm test` (or `node tests/sync.test.js`) runs the real sync code from
`index.html` against a fake database: 31 checks covering first load, reopen,
refocus, the hidden-tab poll, realtime edits, deletions, a sync during a sync,
the move from the build-11 copy, 2,000 rows, and browsers without IndexedDB.
Run against build 11, the same suite fails on the cache, the duplicate sync and
the lastImport checks. `.vercelignore` keeps `tests/` off the website.

---

## Build 13 — choose what the dashboard shows

**Settings & Data → Dashboard Items** (admin only) lists every dashboard tile
and card: the 17 headline tiles, the 10 cards, and the "Founders Met" column
of the Cluster-wise Enablement table. Each has **Don't show on dashboard** /
**Show on dashboard**. The choice applies to everyone's dashboard; others see
it the next time they open the tracker.

Hiding only changes what is drawn. No startup data changes, the figures are
calculated exactly as before, and the **Excel export still contains every
figure**, so the KITS report is unaffected.

The setting is stored in `config/dashboard`. Editors and viewers do not see the
card, and `supabase/08-dashboard-admin.sql` makes the database refuse a change
to that row from anyone but an admin (tested: an editor's insert is refused and
an editor's update changes 0 rows; editors can still save dropdowns and the
other settings as before).

Set on 8 December: "Founders Met in Person" tile and the "Founders Met"
column are hidden.
