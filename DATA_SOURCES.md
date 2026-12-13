# Data register — 13 December 2026

Dataset `2026.12.13.1` combines the September baseline in `src/data/football.json` with 23 verified appearances in `src/data/reviewed-matches.json`. The latest match was on 12 December. Each record links to its match evidence. The review date and last match date are separate.

| Scope | Messi | Ronaldo | Evidence |
| --- | --- | --- | --- |
| Career goals / assists / appearances / minutes | 937 / 428 / 1,187 / 97,681 | 989 / 262 / 1,349 / 110,339 | [Career totals](https://www.messivsronaldo.app/) |
| Club goals / international goals | 811 / 126 | 843 / 146 | [Messi match history](https://www.messivsronaldo.app/match-histories/messi-match-history/), [Ronaldo match history](https://www.messivsronaldo.app/match-histories/ronaldo-match-history/) |
| Hat-tricks / direct free kicks / penalties scored / taken | 62 / 76 / 115 / 150 | 67 / 65 / 185 / 223 | [Scoring breakdowns](https://www.messivsronaldo.app/) |
| 2026 goals / assists / appearances / minutes | 41 / 21 / 50 / 4,238 | 32 / 2 / 48 / 3,964 | [Calendar year](https://www.messivsronaldo.app/calendar-year-stats/2026/) |
| 2026/27 club goals / assists / appearances / minutes | 17 / 8 / 22 / 1,826 | 13 / 1 / 18 / 1,490 | [Aligned season](https://www.messivsronaldo.app/club-stats/2026-2027/) |
| Ballon d’Or wins | 8 | 5 | [UEFA’s 2026 result](https://www.uefa.com/uefachampionsleague/news/02aa-21ec47378e70-b29defb43769-1000--harry-kane-wins-2026-mens-ballon-d-or/) |

The [Inter Miami report](https://www.intermiamicf.com/news/match-recap-inter-miami-cf-secures-1-2-comeback-victory-on-the-road-over-new-england-revolution) and [Al Shabab match report](https://as.com/futbol/internacional/brillante-cristiano-y-989-goles-f202612-n/) confirm each player’s most recent goal and assist. The latter match adds a goal, an assist, a game and 90 minutes to the earlier club and league tables. The [Spanish league split](https://www.messivsronaldo.app/club-stats/messi-vs-ronaldo-in-spain/) now assigns one earlier Ronaldo goal to his left foot instead of his right. All enclosing scopes reflect that correction.

## Match archive

The archive contains **2,536 senior player appearances** through 12 December 2026. A shared fixture has one row per player. The two players have 1,187 and 1,349 appearances and 937 and 989 goals respectively. The goals and appearances agree with the published calendar totals in all 25 years. This check does not validate individual assists, minutes or shot locations.

| File | Role |
| --- | --- |
| `src/data/match-history.json` | 2,513 appearances from the players’ debuts through the September baseline. These rows power match searches and running totals. |
| `src/data/match-reports.json` | Scores, stages and corroborating sources for the next 23 published appearances. Each report must agree with the player, date, team, opponent, competition and goal count. |
| `src/data/reviewed-matches.json` and published admin records | The existing publication flow remains responsible for changes to the career totals. A correction that no longer matches the attached report falls back to the published source, with no assumed final score. |

Each row records the match date from its source, the player’s team first and the score including extra time. Dates can differ from UTC around midnight. Penalty shootouts are excluded. Use the report identifier or HTTPS address in `ref` to reproduce a lookup via `matchSource` in `src/lib/match-history.ts`.

| Evidence | Verification |
| --- | --- |
| `cap:` | Roberto Mamrud and RSSSF’s numbered [Messi](https://www.rsssf.org/miscellaneous/messi-intlg.html) and [Ronaldo](https://www.rsssf.org/miscellaneous/cronaldo-intlg.html) caps, compared with [Mart Jürisoo’s international results](https://github.com/martj42/international_results). The [AFA report](https://www.afa.com.ar/e/posts/la-seleccion-gano-en-san-juan) covers the Honduras friendly. |
| `uefa:` | UEFA match reports and [UEFA’s goal-by-goal record](https://www.uefa.com/uefachampionsleague/news/0252-0cda365e6b04-04063053215a-1000--lionel-messi-and-cristiano-ronaldo-goal-for-goal/). Main competition and qualifying matches are separate. |
| `tm:` | The match, appearance and goal-event tables in [dcaribou’s Transfermarkt dataset](https://github.com/dcaribou/transfermarkt-datasets). Match URLs preserve the original game ID. |
| `espn:` | ESPN match reports from the [Messi](https://www.espn.com/soccer/player/matches/_/id/45843/lionel-messi) and [Ronaldo](https://www.espn.com/soccer/player/matches/_/id/22774/cristiano-ronaldo) game logs. Checked bench and zero-event entries against starting and substitution records. |
| Direct links | Club, federation and competition reports, [Wiki Sporting](https://www.wikisporting.com/index.php?title=2002/03), [RSSSF Spanish Super Cup results](https://www.rsssf.org/tabless/spansupcuphist.html) and match coverage. Additional checks used [Football-Data](https://www.football-data.co.uk/data.php) league scores and [Azmine Toushik Wasi’s club goal log](https://www.kaggle.com/datasets/azminetoushikwasi/lionel-messi-vs-cristiano-ronaldo-club-goals). |

For example, the [Saudi Pro League’s match highlights](https://www.youtube.com/watch?v=iO9FLgEzV-w) credit Ronaldo against Al Faisaly despite a discrepancy in the ESPN log. [Inter Miami’s Campeones Cup report](https://www.intermiamicf.com/news/match-recap-inter-miami-cf-crowned-2026-michelob-ultra-campeones-cup-champions-with-2-0-victory-over-cruz-azul) records Messi’s 100th goal for the club.

The points view subtracts only that player’s goals and compares the resulting points to the actual result under three points for a win, one for a draw. It excludes knockout games, friendlies, Leagues Cup bonus-point matches and missing scores. This calculation holds every other goal constant. It cannot establish what would have happened without the player. Both legs of knockout ties count separately. Conference finals count as semi-finals of the overall MLS Cup.

When publishing future appearances, add a score and round only after checking the match report. The public archive and race automatically include published additions. To check a revision run `npx tsx --test tests/match-history.test.ts` and `npm test`. If the baseline moves, move the corresponding historical evidence with it and check the boundary for duplicates.

## Baseline — 21 September 2026

Dataset `2026.09.21.1`, stored in `src/data/football.json`. This release replaces the previous end-of-2024 snapshot. It is a dated, reviewed dataset, not an automatic live feed.

| Scope | Messi | Ronaldo | Evidence |
| --- | --- | --- | --- |
| Career goals / assists / appearances | 930 / 424 / 1,176 | 979 / 261 / 1,337 | [Statistical reference](https://www.messivsronaldo.app/) |
| Career minutes | 96,747 | 109,295 | Same reference, detailed statistics |
| Club goals | 805 | 833 | Same reference; all eight club records sum to these totals |
| Senior international goals | 125 | 146 | Same reference; club + country reconciles to career |
| 2026 goals / assists / appearances | 34 / 17 / 39 | 22 / 1 / 36 | [2026 calendar record](https://www.messivsronaldo.app/calendar-year-stats/2026/) |
| 2025 goals / assists / appearances | 46 / 28 / 54 | 41 / 4 / 46 | [2025 calendar record](https://www.messivsronaldo.app/calendar-year-stats/2025/) |
| Current-club goals / assists / appearances | 101 / 56 / 116 | 132 / 23 / 155 | [Inter Miami](https://www.messivsronaldo.app/all-time-stats/messi-inter-miami-stats/), [Al Nassr](https://www.messivsronaldo.app/all-time-stats/ronaldo-al-nassr-stats/) |
| World Cup finals goals / assists / appearances | 21 / 12 / 34 | 11 / 2 / 27 | Statistical reference, World Cup scope through 2026 |
| Champions League goals / assists / appearances | 129 / 40 / 163 | 140 / 42 / 183 | [UEFA](https://www.uefa.com/uefachampionsleague/news/0297-1d3e8b524832-5bf371ab86ce-1000--most-assists-in-the-champions-league-cristiano-ronaldo-lea/) |
| La Liga goals / appearances | 474 / 520 | 311 / 292 | [Barcelona](https://www.fcbarcelona.com/en/football/first-team/news/2070529/leo-messi-fc-barcelonas-historic-record-breaker), [TFF publication](https://www.tff.org/Resources/Tamsaha/188/files/assets/common/downloads/publication.pdf) |
| Direct meetings, goals / assists | 22 / 12 | 21 / 1 | [36-match head-to-head scope](https://www.messivsronaldo.app/all-time-stats/games-vs-each-other/) |
| Ballon d'Or wins | 8 | 5 | [UEFA winners through 2025](https://www.uefa.com/ballondor/news/0287-195e642735da-0594342b9554-1000--history-of-the-ballon-d-or-all-the-winners/) |

## Evidence quality and conventions

The detailed 2026 dataset uses published numerical facts from a secondary statistical reference, with explicit attribution. These figures are not described as an independently audited match-event database or a licensed Opta feed. The reference's prose, design and code are not used in this project. There is no competitor scraper in the application or its runtime.

The September 21 source revision includes Messi's September 20 San Diego goal. [AS reported the match](https://as.com/us/futbol/messi-se-luce-con-golazo-en-el-duelo-entre-inter-miami-y-san-diego-fc-f202609-n/), and [AS reported Ronaldo's 979th goal on September 9](https://as.com/futbol/internacional/cristiano-lanzado-hacia-los-1000-goles-f202609-n/). News corroboration does not independently verify every assist, minute or goal-type classification.

Each calendar year and club row stores its own direct source URL. The internal register in `src/lib/stat-references.ts` supports comparison metrics, awards, club seasons and the peak-year study. Public comparison pages use the internal match archive and methodology. The raw reviewed numerical snapshot retains the reference's Champions League assist count (41 Ronaldo); the UI explicitly uses UEFA's 42 in that competition. It does not change the career provider's 261 assists or pretend the definitions match.

- Senior competitive club games and recognized A internationals count; club friendlies, exhibitions, youth/reserve matches and shootouts do not.
- National-team friendlies count. The 36 direct meetings include two such internationals, but exclude the Riyadh exhibition.
- League statistics exclude MLS playoffs; club totals include them.
- Ronaldo's Real Madrid total uses 450. The club's 451 credits a disputed deflection differently.
- World Cup covers the final tournament through 2026, excluding qualifiers.
- Copa América and Euros are explicitly different tournaments.
- Calendar years use January–December. 2026 is incomplete. Their 2009/10–2017/18 shared Spanish club seasons are a separate historical archive.
- Minutes-based rates use the numerator and playing minutes of the same scope. Undefined rates display a dash, never a fabricated zero.
- Body-part categories sum to total goals. Goal-location categories exclude penalties and direct free kicks as labelled, making that partition reconcile too.

## Club-season pages — reviewed 29 September 2026

`src/data/club-seasons.json` records goals, assists, appearances and minutes for 25
two-year club seasons, 2002/2003 through 2026/2027. The internal `clubSeasonSource` helper resolves each record to its
numerical source under `https://www.messivsronaldo.app/club-stats/`, for example
[2012/2013](https://www.messivsronaldo.app/club-stats/2012-2013/): Messi 60 goals,
15 assists, 50 appearances and 4,067 minutes; Ronaldo 55 goals, 12 assists,
55 appearances and 4,634 minutes. Headline goals, assists and appearances were
checked against the source's detail table for every season. Rates are calculated
locally from the same row, retaining unavailable denominators as dashes.

These are all-competition club figures, excluding national teams and club
friendlies. They are separate from both January–December totals and the original
TFF league/Champions League archive. From 2023/2024 the source aligns Messi's
appearances to Ronaldo's club-season period; this is not a full MLS season.
2026/2027 is incomplete and explicitly marked as a reviewed snapshot. Review date
means source retrieval, not independent verification of every match through that
date. Admin match updates do not automatically update this separate snapshot.
No source prose, layout or runtime scraping is included. Do not sum calendar
years to synthesize a season, or mix this review's counts into the older baseline.

## Honours

[Trophy register](https://www.messivsronaldo.app/honours-and-achievements/) reviewed December 13, 2026. The interface separates domestic league titles, the Supporters' Shield, MLS Cup, conference championship, senior national-team trophies, youth/Olympic awards and participation exceptions. These different achievements are not presented as interchangeable measures. The 2026 Ballon d'Or has not yet been awarded at this cutoff; the award chart ends with the latest completed edition, 2025.

## Validation and maintenance

Unit tests check career = club + country; every year's same-scope aggregation; all 25 years against career goals, assists, appearances and minutes; club-by-club totals; scoring partitions; conversion formulas; source references; and UEFA's distinct assist definition.

Add reviewed matches after the baseline to `src/data/reviewed-matches.json` and update `reviewedAt` and `version` in `src/data/football.json`. Advance `asOf` only when rolling the entire baseline forward. Remove any newly incorporated records from the reviewed file during that rollover. The public read merges stored admin records by fixture so reimporting a reviewed game counts it once. An explicit correction takes precedence and removing it restores the reviewed result. Review the separate club season against the same match IDs and exclude internationals.

A supported provider integration with suitable coverage and publication rights is still needed for automatic ongoing updates. No such integration or commercial data permission is implied by this source register.

## Revisions

- `2026.09.21.1`: career goals updated 850 → 930 Messi and 916 → 979 Ronaldo; added assists, appearances, minutes, per-90 rates, goal types, penalties, 25 calendar years, eight clubs, international tournaments, direct meetings and team honours.
- `historical-2024.1`: earlier archival release, retained only as history. The 2024 baseline plus the 2025 and 2026 additions reconciles with the new totals.
