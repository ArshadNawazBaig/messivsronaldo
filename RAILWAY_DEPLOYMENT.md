# Railway deployment

## Production since 13 December 2026

The `production` environment of `luminous-optimism` hosts
https://messivsronaldo17.com. Both services deploy from `main`.

| Service | Railway ID | Purpose |
| --- | --- | --- |
| `messivsronaldo` | `7a0e1569-22a2-4307-ad4f-6e7bb7ade3a8` | One always-on web replica |
| `daily-sync` | `f79ffd74-bcba-4953-bf63-a7d1a2598ad2` | Daily statistics sync at 08:00 UTC |

The web service still deploys from `main`. Railway watches `/Dockerfile.cron`,
`/.dockerignore` and `/scripts/run-daily-sync.mjs` for the scheduler. If its
Dockerfile starts copying another file, add that path to the scheduler's
watch list too. The scheduler calls the live app, so updating match logic
only requires the website deployment.

The site serves English. Former language URLs redirect to the equivalent
English path. The October measurements below cover an older release.

Run `sh scripts/start-railway.sh` on Railway. It validates the environment,
then replaces the shell with Node using `--optimize-for-size`. This keeps npm
out of the running service and favors lower memory use without a hard heap cap.
The build pre-renders known comparisons, profiles, seasons, API scopes and
the social image. Keep on-demand rendering enabled so publication can refresh
these pages. Run `npm run test:cache` with an isolated test database to verify
that changes appear immediately and warmed requests avoid database queries.

Use `railway metrics --service messivsronaldo --since 24h` to check runtime
usage, `railway usage projects --project luminous-optimism` for the project
cost and `railway usage` for the shared workspace bill.

### Daily PitchAPI results

Set the optional private `PITCH_API_KEY` on the `messivsronaldo` web service only.
The existing `daily-sync` service calls `/api/admin/daily-sync` at 08:00 UTC.
That request includes the PitchAPI check for the previous UTC date, under
the existing database lock and daily run guard. The cron service needs no
additional credentials. No background timer runs in the web process.
Remove the variable to keep only the existing API-Football update.

### Page loads and database work

The shared public route renders each tool on the server and splits its
interactive JavaScript by tool. The search dialog and menu icons load on
demand. Keep public form labels and vote defaults separate from server
validation schemas. Fixed unknown paths use the global 404 after static file
resolution. Keep on-demand rendering enabled for valid slugs so published
changes regenerate correctly.

Each date check reads the revision and matching records in one query. The
database writes only added, edited and removed matches under the revision
lock. Postgres saves the full undo snapshot within the same transaction.
Run `npm test` with a fresh `TEST_DATABASE_URL` to exercise Postgres as well
as SQLite. The integration suite checks new publications and missing URLs.

Compared with `5fe6130`, nine fresh local Chromium visits transferred
3.61 MB across 273 requests, down from 4.77 MB across 307 requests. These
runs measured first-party response bodies with advertising disabled, using
one fresh context per page. They covered the homepage, About, Quick Answers,
match history, season comparison, goals, Messi’s profile, Insights and records.
Production traffic mix, CDN hits and repeat visits will change the result.

### Runtime and transfer costs

The in-process Next.js cache is 2 MiB. Disk-backed regeneration and tagged
invalidation stay enabled. Keep `next.config.mjs` in the TypeScript check.
The build uses `tsx` to resolve the route catalogs, and the production server
reads the compiled routes without loading the TypeScript compiler.

The shared stats payload stores repeated definitions
once per publication. The match archive indexes team, opponent and competition
names once per page. Both render in the initial HTML and keep interactive
filters local to the browser.

The build creates responsive WebP files under `/images/portraits/` from the
approved illustration. Keep this path within the public image CDN rule. The
original PNG files remain available for exports, crawlers and fallback.
Run `node scripts/check-railway-cdn.mjs` after release to verify caching.

In the December 13 test with warm image caches, 101 local requests used 191 MiB of resident
memory after idle before the change and 164 MiB afterwards. Server CPU time
including startup fell from 7.89 s to 5.49 s. Gzipped responses plus binary
assets fell from 3.45 MB to 2.99 MB. This sample included 81 page and API
requests, ten missing URLs, nine portrait requests and one social image.
Compare Railway usage over equal traffic windows before projecting savings.

## October 2026 migration history

Production migration: 3 October 2026. The canonical website is
https://messivsronaldo17.com on Railway Hobby. The domain stays registered at
GoDaddy; Vercel DNS provides the apex ALIAS needed to reach Railway directly.
Cloudflare and Namecheap are not used. Nameserver handover, apex ownership
verification and trusted HTTPS passed. Railway is configured to build with the
apex canonical origin and redirect `www` while preserving paths and queries. GitHub CLI is
connected as `erushbaig` and Railway as `erushbaig@gmail.com`.

Railway project: `luminous-optimism` (`baf7eb9a-c51c-4b44-a442-f8447acb807e`),
environment `production`. Web service: `messivsronaldo`
(`891a9749-7286-4557-a224-6807a077383e`). Generated service URL:
https://messivsronaldo-production.up.railway.app.
Daily job: `daily-sync` (`87bda577-9333-4de3-a8be-bc4919c4d21c`).
Both services deploy `ArshadNawazBaig/messivsronaldo`, branch `main`. The migration
branch was fast-forwarded onto `main`; both Railway sources were then switched
to that branch and deployed successfully.
The initial preview was non-indexable. The first cutover used `www`; the owner
then requested the apex without `www`. The apex build uses
`NEXT_PUBLIC_SITE_URL=https://messivsronaldo17.com` and `SITE_INDEXABLE=true`.
The old Vercel cron was removed in the transition deployment. Railway's daily
job is enabled, scheduled at 08:00 UTC (1 PM Pakistan), and its manual execution
completed with `Daily sync finished: partial.` Existing API-Football subscription
restrictions leave ten historical dates pending; this is not a deployment error.
Keep the existing Neon database; no production data migration
or schema change is required.

Local validation on 3 October 2026 passed: production build with Railway
environment variables, lint, TypeScript, 189 unit tests, the separate PostgreSQL
integration test, and seven smoke-check groups through a synthetic HTTPS reverse
proxy. Those checks covered browser sign-in, secure cookies, support, voting,
origin rejection, locale redirects, hosting disclosures, generated images and
readiness failure/recovery. Logs are under `.artifacts/railway-migration/`.
The Railway Linux build and all seven hosted smoke-check groups also passed
against isolated Postgres. Spoofed `X-Real-IP`, `X-Forwarded-For`, and
`X-Vercel-Forwarded-For` could not change the actual-client rate-limit keys in
either voting or support. Hosted receipts are in the same artifact directory.
A private Neon backup was taken before connecting production data. The saved
encryption secret decrypts the existing provider settings, and the saved health
token authenticates successfully against current production.
The preview is now connected to Neon. Twelve read-only checks passed with actual
production data, including authenticated database health, editor/publisher
settings, public routes, generated media, and browser rendering. Health remained
successful after deleting the temporary test database. The cron image built
successfully and its manual execution exited with
`Daily sync is disabled for this deployment.`

Initial enabled deployments: web `edd52ffa-5a6e-4f35-a0da-99f650b9eeb3`, cron
`e892e2d4-0d72-4cc1-9df7-28130f24e3dd`. Eight final checks against the actual
Railway custom-domain ingress passed with trusted TLS, including metadata,
localized content, sitemap, publisher verification, readiness, authenticated
Neon health, and query-preserving locale redirects. The default-branch
[production-health workflow](https://github.com/ArshadNawazBaig/messivsronaldo/actions/runs/37134036492)
also passed. Its report was healthy with today's daily-sync state marked
`partial`; deployment validation does not claim all provider dates are available.

## AdSense activation — 4 October 2026

The owner confirmed AdSense approval, published Google's European regulations
message and saved Auto ads settings. A production read found both
`ADSENSE_SCRIPT_ENABLED` and `ADSENSE_ADS_ENABLED` set to `false`, despite the
older pre-migration notes. The publisher ID was already correct.

Both flags are now `true` on the `messivsronaldo` web service. Loader deployment
`ef4e264c-8bf5-4fd6-9fa8-a562d42a2e7b` first enabled the script while keeping ad
requests paused. After browser consent tests passed, activation deployment
`ca8f3c02-19a7-4268-8b72-9fe5e1348049` enabled ad requests. Both use the existing
source commit `3e771cc6cf2f2756213ef0227da8a39e99a9da9f`; no application code,
database, cron service or website redesign was deployed for this change.

Google's published consent message is tested with its documented
`?fc=alwaysshow&fctype=gdpr` preview parameters, which override region for testing.
Desktop (1440px) and mobile (390px) checks cover refusal, acceptance and revocation
through the automatically added Privacy and cookie settings link. Refusal and
revocation leave TCF purpose 1/3/4 consent false; acceptance records them true.
These forced-message tests do not substitute for observing real regional traffic
or establish ad fill, earnings or a general legal-compliance conclusion.

Receipts, consent screenshots, live-route checks and a public-config rollback
record are stored in `.artifacts/adsense-activation/`. To pause ad requests, set
`ADSENSE_ADS_ENABLED=false` on this web service and redeploy. To restore the
previous fully disabled state, set both activation flags to `false` and redeploy.
Do not change the publisher ID or database credentials.

### Ads after navigating to another page

Live diagnosis reproduced the homepage-only report: following a client-side link
to `/goals` removed all six homepage Auto ads placements and did not request ads
for `/goals`. Loading `/goals` directly created five placements and requested ads
with that page's URL. `/world-cup` also initialized correctly on a direct visit.
The test browser received unfilled inventory; these counts describe placements,
not paid impressions.

With ad requests enabled, public links and year/season selectors now perform a
document navigation when changing pages. Google initializes normally for each
destination. Same-page filters and anchors keep their interactive behavior;
paused/disabled advertising retains Next.js client navigation. Admin pages are
outside the override. This deliberately trades client-side route transitions for
reliable Auto ads initialization without reinjecting or refreshing the SDK.

Validation: production build, lint, 193 passing unit tests (one unrelated skipped
integration test), and nine browser checks across desktop Chromium, mobile
Chromium and mobile WebKit. Browser checks stub the advertising SDK and cover
English/French links, Back, year selection and filter preservation. Diagnostic
receipts are in `.artifacts/adsense-navigation/`.

## Web service

### Memory tuning — 14 October 2026 rollout

The measurements in this section predate the subsequent removal of the public
poster creator. Poster creation is now restricted in the implementation to the
authenticated admin exporter. The additional production cost effect of removing
public poster requests has not been measured.

The CDN optimization rollout includes these locally validated changes:

- Next.js keeps 16 MiB of page/data cache in memory instead of 50 MiB. Its
  disk-backed ISR/data cache and publication invalidation remain enabled.
- Page modules load on demand instead of all being preloaded at startup. Modules
  remain loaded after use; this is primarily a startup saving.
- The Node instrumentation hook disables Sharp's intermediate operation cache
  and sets one processing thread per image. This covers both `next/image` and
  the Sharp renderer used by `next/og`; completed images still use their existing
  response caches. This does not serialize all requests or reduce image quality.
- `start:railway` defaults `MALLOC_ARENA_MAX` to `2` before Node starts, following
  [Sharp's Linux allocator guidance](https://sharp.pixelplumbing.com/performance/).
  An explicit Railway value overrides the default. No service memory limit or
  JavaScript heap cap was lowered.

The controlled local comparison used separate production builds, empty runtime
page/poster/image caches, the same isolated SQLite fixture, 75 page/API requests
across nine languages, 12 image transformations, eight poster/social renders,
33 repeated requests, and a 20-second idle period. Both runs used Node 22.22.2
on macOS. All requested responses returned 200 and PNG signatures were checked.

| Measurement (MiB RSS) | Before | After |
| --- | ---: | ---: |
| Startup | 139 | 130 |
| Peak during poster rendering | 1,575 | 1,381 |
| After the final idle period | 1,447 | 1,244 |

This is a 14% reduction in final resident memory for this workload, not a
production billing measurement. Page, image and poster timings were similar
in this run; different workloads and Linux allocation behavior can differ.
The allocator setting's effect cannot be measured on macOS.

Railway's observed preceding-hour average was approximately 1,204 MiB, with
one web replica. If its billable average falls by the same 14%, the previous
$13.70 project projection would become roughly $12 per full billing period,
saving about $2/month. Further allocator savings are not included. After
deployment, compare at least 24–48 hours of average RAM, CPU, errors and request
latency, including uncached poster generation, before revising that estimate.
The Hobby minimum remains $5 for the account; other projects also count.

Benchmark scripts, samples and build/check logs are saved locally in
`.artifacts/memory-optimization/`. Validation passed: production build, lint,
203 unit tests (one skipped), and the existing PostgreSQL cache integration
test. The latter verified publication refresh, unchanged-cache reuse, image
privacy and health authorization against a fresh local database and build.
Run this test from a fresh build: reusing ISR response files from a benchmark
with a different database can contaminate its initial versions and images.
Rollback consists of removing these config,
instrumentation and start-command changes and redeploying; no data migration is
involved.

### CDN caching — 14 October 2026 rollout

Railway's built-in CDN is configured for public assets on the `messivsronaldo`
web service. The allowlist is checked in at `deployment/railway-edge-rules.json`;
its single rule bypasses the edge cache for every path except `/_next/static/*`,
`/_next/image`, `/images/*`, `/fonts/*`, `/icon.svg` and `/favicon.ico`.
Railway's API validation accepted this rule with no diagnostics.

The CDN settings are HTML caching **Never**, fallback TTL **1 day**, honor SWR
**On**, and purge on successful deployment **All**. Install the bypass rule
before enabling caching. These settings apply to all three existing domains;
DNS, the Hobby plan, one replica and the existing Neon database stay in place.
The ruleset is stored through `updateServiceEdgeRules`; inspect and preserve any
other existing rules before applying it. Configuration is service state and is
not automatically applied from the JSON file by a GitHub deployment.

Public HTML and statistics still use the existing daily Next.js ISR/data cache,
which publication invalidates immediately. They bypass the CDN because the edge
can retain old publications after `revalidateTag`. This also keeps RSC navigation, voting,
maintenance mode, feeds, CMS media, admin sessions and authenticated exports out
of the shared edge cache. No Railway API credentials are added to the app.

Next's hashed JavaScript/CSS/font files retain their immutable cache policy.
Checked-in `/images/` and `/fonts/` files use a one-hour browser lifetime and a
one-day shared lifetime. Optimized images use at least one day and accept only
checked-in `/images/` inputs (plus Next's built-in static-import paths), without
source query strings. CMS media stays unoptimized with publication/auth checks;
it cannot enter the public image optimizer. Use a new filename when replacing an
asset that must change immediately for browsers with a cached copy.

Before rollout, a fresh mobile-browser sample of `/`, `/goals` and `/assists`
transferred 653,996 bytes from the site, of which 543,061 (83%) were eligible
assets. Homepage assets alone represented 91% of its first-party transfer. This
is potential egress offload for those visits after cache warm-up, not a measured
site-wide hit rate or total-bill reduction. Third-party advertising traffic is
excluded. Railway does not provide a CDN hit-rate dashboard; compare origin
egress over representative traffic and inspect `x-cache`/`age` headers.

Run the read-only hosted check after rollout:

```sh
node scripts/check-railway-cdn.mjs
```

It verifies asset cache hits, unchanged asset bytes, origin-served mutable
content, private responses, redirects from former language URLs, removal of public
posters, and rejection of CMS media through the image optimizer. Local tests
exercise publication and unpublication against synthetic data only. Deployment
and benchmark receipts live in `.artifacts/cdn-optimization/`.

To roll back the CDN immediately, run
`npx @railway/cli@5.68.0 cdn disable --service messivsronaldo`.
Do not enable whole-page edge caching without implementing publication purges
and testing RSC cache separation first.

### Runtime settings

Use Railpack, Node 22, and a single replica in the US East region
nearest the existing Neon `iad1` database. Settings are stored on the Railway
service via the dashboard/API. Railway rejects legacy Config as Code for new
services, so do not add `railway.json` or `railway.toml`.

| Web setting | Value |
| --- | --- |
| Builder | Railpack |
| Build command | `npm run build` |
| Start command | `sh scripts/start-railway.sh` |
| Health check | `/api/ready`, timeout 120 seconds |
| Restart policy | On failure, maximum 5 retries |
| Replicas | 1 |
| Public domain target port / `PORT` | 3000 |

The start command binds to `0.0.0.0`
and Railway's `PORT`. `/api/ready` checks initialized database access and returns
only an HTTP status plus `ok`; detailed monitoring remains at authenticated
`/api/health`.

Use the saved production values for `DATABASE_URL`, `ADMIN_EMAIL`,
`ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET`, and
`HEALTHCHECK_SECRET`. Preserve the session secret exactly: stored football API
credentials are encrypted with it. Do not print or commit any private values.
The web service uses `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and
`CLOUDINARY_API_SECRET` for the [admin media library](docs/blog-editor.md#media-library).
Keep the credentials server-side and scoped to the web service. Article backups
contain Cloudinary URLs. Keep separate copies of the original images.

Railway's web and cron services share a newly generated `CRON_SECRET`.
The existing Vercel secret is retained for rollback; its scheduler is disabled.
Copy the current public publisher/editor/AdSense/Search Console configuration
from the production deployment as well. Do not copy `VERCEL`, `VERCEL_ENV`,
`ADMIN_DATABASE_PATH`, or other Vercel-generated variables.

The application uses `NEXT_PUBLIC_SITE_URL` for Railway origin validation and
public redirects, because self-hosted Next.js request URLs can contain an
internal bind address. The preview must use its own configured HTTPS origin.

For the initial preview use its Railway HTTPS URL in `NEXT_PUBLIC_SITE_URL`,
`SITE_INDEXABLE=false`, `DAILY_SYNC_ENABLED=false`, and `MAINTENANCE_MODE=false`.
Use isolated Postgres and synthetic credentials for write tests. Only connect
the production database after these checks, then use read-only verification
until cutover. Do not run database setup/migration scripts against the existing
Neon production database as part of deployment.

On Railway, a missing database URL fails closed instead of creating temporary
SQLite storage. Support and voting use Railway's documented `X-Real-IP` header.
Verify on the actual ingress that client-supplied headers cannot spoof this value
before switching production. Keep the web process behind Railway HTTP ingress;
do not expose its port through a public TCP proxy. Any additional reverse proxy
requires its own verified client-IP trust configuration.

Keep one application replica initially: Next.js cache invalidation is local to
the running application. Shared cache storage/invalidation is required before
running multiple replicas or regions. Avoid administrative publication during
DNS propagation because the old Vercel cache and new Railway cache are separate.

## Daily sync service

Use a second service from the same repository with Dockerfile path
`Dockerfile.cron`, start command `node run-daily-sync.mjs`, cron schedule
`0 8 * * *` UTC, and restart policy `NEVER`. It exits
after calling the web service's existing authenticated daily-sync endpoint.
Calling the web service also invalidates its Next.js caches. The cron image has
no application dependencies and needs only these variables:

- `SYNC_SITE_URL=https://messivsronaldo-production.up.railway.app`: use the
  generated Railway HTTPS origin so the job always reaches the Railway web
  process, including while custom-domain DNS caches still point to Vercel.
- `CRON_SECRET`: the same private token as the web service.
- `DAILY_SYNC_ENABLED=true` on both current production services. Use `false`
  while preparing a separate preview or disabling the Railway scheduler.

Set `DAILY_SYNC_ENABLED=true` on the web service only after configuring and
verifying this scheduler. Disable the old Vercel schedule during handover.
The database lock and date deduplication prevent double processing, but running
two schedulers is not the intended permanent configuration. The updated GitHub
production-health workflow calls the canonical apex directly so its Authorization
header is not lost across a cross-origin redirect. It must be present on the default
branch for its hourly schedule to run.

## DNS and account prerequisites

The owner requested the apex without `www`, Cloudflare or Namecheap. Use the
existing Vercel account for DNS, with GoDaddy remaining the registrar:

- `ns1.vercel-dns.com`
- `ns2.vercel-dns.com`

The apex ALIAS resolves the Railway hostname dynamically; do not hard-code a
Railway edge IP in an A record. Website requests then reach Railway directly,
without passing through Vercel hosting. The owner confirmed that only this
website uses the domain. Public DNS had no MX, AAAA or DNSSEC DS records.
The existing Google verification TXT, DMARC TXT and Domain Connect CNAME were
copied to Vercel. Fourteen checks passed against both prepared nameservers.
The owner then changed nameservers at GoDaddy. The `.com` registry now delegates
to Vercel, and public DNS resolvers return the Railway edge address
and the correct apex verification TXT. Railway reports apex ownership verified
and a valid certificate; trusted TLS was also checked directly against its ingress.

GoDaddy's built-in domain forwarding was tested and rejected: its HTTPS homepage
redirect returned 301, but `/goals`, `/fr/goals`, and `/robots.txt` returned 404;
the homepage query string was also dropped. These results were reproduced on
both forwarding IPs. Do not enable it for this site, since existing search and
shared article links use apex paths. The owner removed that forwarding. The
initial workaround retained a Vercel apex redirect to Railway `www`; the current
apex DNS migration replaces that workaround.

Both custom domains now belong to the Railway web service:

- `messivsronaldo17.com` uses `73e35b32-1508-4fc7-891d-c51ae7c62ea9`.
- `www.messivsronaldo17.com` uses `8f688fc0-c196-460b-9eec-63fd408e6669`.

Configure these records in **Vercel DNS**. The two ownership TXT records have
different values; retrieve each current value from its Railway domain settings.

| Type | Name | Value |
| --- | --- | --- |
| ALIAS | `@` | `2vjy0rj4.up.railway.app` |
| CNAME | `www` | `swcznkp0.up.railway.app` |
| TXT | `_railway-verify` | Railway apex ownership token |
| TXT | `_railway-verify.www` | Retrieve the current public verification value from Railway's domain settings |
| TXT | `@` | Existing Google Search Console verification |
| TXT | `_dmarc` | Existing GoDaddy DMARC policy |
| CNAME | `_domainconnect` | `_domainconnect.gd.domaincontrol.com` |

Wait for apex ownership verification and trusted HTTPS before enabling the
Railway build's `www`-to-apex redirect. Check deep article paths, language paths,
query strings, robots, sitemap and authenticated health. The generated Railway
origin remains the cron target so DNS propagation cannot send daily sync to the
rollback host.

Paid Hobby activation was verified on 3 October 2026: `isTrialing: false`,
`isUsageSubscriber: true`, `state: ACTIVE`, and an active subscription. The plan
label alone is insufficient to verify billing; these customer fields confirm it.
The `www` cutover build passed ten hosted checks, including canonical tags,
indexable robots/sitemap, language redirects preserving the query string,
authenticated Neon health, and cross-origin rejection. The `www` CNAME
and verification TXT were copied to Vercel DNS, and Railway reports ownership verified and a
valid certificate. Direct custom-domain checks passed for the homepage,
French goals page, robots, sitemap and database readiness.

The Vercel fallback was rebuilt with the apex origin and promoted as
`dpl_3qRp32Cd2aNURM1L6SeHxfUM79eR`. Cached apex requests are served normally;
cached `www` requests redirect to the apex with the path/query preserved.
Readiness, homepage metadata and these redirects passed checks before the
nameserver handover. This avoids an opposite-direction redirect loop while DNS
caches expire. Vercel reports no cron jobs. Keep its DNS zone; the application
deployment is only a propagation fallback and rollback option.

Original apex A records were `216.198.79.1` and `64.29.17.1`; original `www`
CNAME was `671dc91e9e34a9c2.vercel-dns-017.com`. These remain the rollback values.
Original GoDaddy nameservers were `ns39.domaincontrol.com` and
`ns40.domaincontrol.com`. Public DNS snapshots and prepared Vercel records are
saved under `.artifacts/railway-migration/`.

## Checks and domain handover

1. Verify the Railway deployment on its generated domain: readiness, homepage,
   public routes, articles/images, social posters, admin login, contact and
   voting. Test writes only with an isolated database. Verify same-origin POSTs
   and secure cookies behind Railway HTTPS.
2. Verify that attempts to spoof `X-Real-IP` and `X-Forwarded-For` cannot change
   the address used for rate limiting. Remove any temporary diagnostics.
3. Take a fresh private Neon backup and retain the current Vercel deployment and
   exact DNS records for rollback.
4. Add both apex and `www` to Railway. Set
   `NEXT_PUBLIC_SITE_URL=https://messivsronaldo17.com`, `SITE_INDEXABLE=true`,
   and rebuild with the existing publisher settings. Keep the cron's
   `SYNC_SITE_URL` on the generated Railway origin. Prepare and verify all Vercel
   DNS records, then set its nameservers at GoDaddy as described above.
5. After HTTPS/domain verification, switch traffic and check canonicals,
   robots/sitemap, `ads.txt`, database readiness, admin authentication and media.
   Enable Railway daily sync and disable the Vercel schedule. Confirm the admin
   activity log and authenticated operational monitor.
6. Watch actual RAM/CPU, transfer, errors and Neon costs. Keep the Vercel DNS zone
   active. Retain the Vercel application until DNS propagation is complete and
   Railway is stable; DNS and application hosting are separate responsibilities.

Rollback: point the Vercel DNS apex to the saved Vercel target
`671dc91e9e34a9c2.vercel-dns-017.com` using ALIAS and point `www` to the same
target using CNAME. Alternatively restore the saved GoDaddy nameservers and
their original records. Disable the Railway scheduler. Restore Vercel's `/api/admin/daily-sync`
cron (`0 8 * * *`) in `vercel.json`, set Vercel's production
`NEXT_PUBLIC_SITE_URL=https://messivsronaldo17.com`, and rebuild/revalidate Vercel
so its redirects, metadata and caches use the restored origin and current Neon
data. The database and encryption secret remain the same throughout.

## References

- [Railway Next.js guide](https://docs.railway.com/guides/nextjs)
- [Railway deployment settings](https://docs.railway.com/integrations/api/manage-services)
- [Domain and apex DNS requirements](https://docs.railway.com/networking/domains/working-with-domains)
- [GoDaddy HTTPS domain forwarding](https://www.godaddy.com/help/forward-my-godaddy-domain-12123)
- [Vercel ALIAS records](https://vercel.com/docs/domains/working-with-dns)
- [Vercel nameservers](https://vercel.com/docs/domains/working-with-nameservers)
- [Ingress headers and networking](https://docs.railway.com/networking/public-networking/specs-and-limits)
- [Cron scheduling](https://docs.railway.com/cron-jobs)
