/**
 * Response shape definitions for PropLine API.
 *
 * These mirror the JSON returned by api.prop-line.com and are intentionally
 * loose — every interface allows extra fields so adding a column server-side
 * never breaks consumers. Use them as guides, not contracts.
 */

export interface Sport {
  key: string;
  title: string;
  active: boolean;
  [k: string]: unknown;
}

/**
 * Soccer only: where a match sits in its competition. Filled about a week
 * before kickoff; `null` when not known and on every other sport.
 */
export interface SoccerStageFields {
  /** "league", "group", "league_phase", "round_of_16", "quarter_final", "final", "promotion_final", ... */
  stage?: string | null;
  /** The round's name as text ("Round of 16"). `null` on league matches. */
  round?: string | null;
  /** 1 or 2 on a two-legged tie, else `null`. */
  leg?: number | null;
  /** 2 on a two-legged tie, else `null`. */
  legs_total?: number | null;
  /** Can a level score lead to extra time under the competition's rules. */
  extra_time_possible?: boolean | null;
}

export interface Event extends SoccerStageFields {
  id: number | string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  /**
   * Stable per-team join key ("st_mirren", "chiefs"). Every bookmaker
   * spelling of a club resolves to the same key, and a published key is
   * never renamed — key stored per-team data on this, not on the display
   * name. `null` when the team cannot be identified with certainty
   * (individual sports like tennis/golf have no team; a small tail of
   * team sports lacks coverage) — fall back to the name there.
   */
  home_team_key?: string | null;
  /** Away-side counterpart of `home_team_key`. */
  away_team_key?: string | null;
  /**
   * The league's own permanent team id, namespaced by source ("mlb:147",
   * "espn.soccer:363", "espn.nfl:12"). Use `home_team_key` to key data
   * inside PropLine; use this to join PropLine rows against external
   * datasets keyed on the same league ids. Sourced from the stats feeds
   * PropLine grades against, never guessed — `null` where no confirmed id
   * exists.
   */
  home_team_id?: string | null;
  /** Away-side counterpart of `home_team_id`. */
  away_team_id?: string | null;
  /** Public team logo image (league CDN), built from `home_team_id`. `null` when the id is null. */
  home_team_logo_url?: string | null;
  /** Away-side counterpart of `home_team_logo_url`. */
  away_team_logo_url?: string | null;
  /**
   * Event ids that were merged INTO this event when duplicate fixtures
   * from different bookmakers were folded into one. Always present (there
   * is no flag); `null`/absent for the large majority of events, which
   * have never been merged.
   *
   * Use it to reconcile a stored id from a response you were already
   * fetching. The alternative — re-requesting each saved id to see where
   * it now resolves — costs one request per stored event.
   */
  merged_from_event_ids?: string[] | null;
  /**
   * True for a tournament/outright listing (a tennis, golf, racing or
   * cycling event with no away side — `away_team` is "").
   */
  is_outright?: boolean;
  /**
   * Tennis only: the competition this match belongs to (e.g. "US Open").
   * One `tennis` key mixes every tour, so this and `tour` say which. `null`
   * for every other sport and where unknown.
   */
  tournament?: string | null;
  /** Tennis only: the tour — "ATP", "WTA", "Challenger", "ITF", "UTR", "Exhibition" or "Team". `null` elsewhere. */
  tour?: string | null;
  [k: string]: unknown;
}

/** One order-book level beyond an outcome's served price (see `Outcome.depth`). */
export interface DepthLevel {
  /** American odds at this level. */
  price: number;
  /** Dollars a taker can spend at this level. */
  size: number | null;
}

export interface Outcome {
  name: string;
  description?: string | null;
  price: number;
  point?: number | null;
  /**
   * DFS payout multiplier for boosted/discounted picks (Underdog Fantasy).
   * Populated on EVERY Underdog outcome; `null`/absent means the book is
   * not Underdog. `1.0` is a standard pick whose `price` carries the full
   * payout; e.g. `1.5` (boost) or `0.75` (discount) scales the effective
   * payout. Keep only `payout_multiplier === 1.0` when comparing DFS lines
   * to sportsbook consensus so a scaled payout doesn't read as a mispriced
   * edge — filtering on non-null would drop every Underdog line.
   */
  payout_multiplier?: number | null;
  /**
   * PrizePicks projection flavor: `"standard"` (the true market line),
   * `"goblin"` (easier line / lower payout) or `"demon"` (harder line /
   * higher payout). `null`/absent for every traditional sportsbook. Filter
   * to `"standard"` to get PrizePicks's market line — goblin/demon arrive as
   * their own per-line markets (e.g. `"Points (demon 27.5)"`) so they never
   * overwrite it. PrizePicks publishes no numeric multiplier for these.
   */
  dfs_odds_type?: "standard" | "goblin" | "demon" | null;
  /**
   * PropLine's observed timestamp (ISO datetime) of the last time this
   * outcome's price actually changed. Distinct from `book_updated_at` (the
   * book's own publish-time, which only Bovada exposes): `last_change_at` is
   * derived by PropLine and is populated for every book, including Pinnacle
   * and PrizePicks. Compare it across books in a single `getOdds` call to
   * detect repricing lag without a separate `getOddsHistory` call per event.
   */
  last_change_at?: string | null;
  /**
   * The last delivery this outcome appeared in (ISO datetime) — the book
   * still had it on the board at that poll, whether or not the price moved.
   * Equals the market's `last_update` when the outcome was in the market's
   * latest delivery; an older value means the book has stopped sending this
   * selection while still sending the market (a withdrawal in progress).
   * `last_change_at` = when the price moved; `last_seen_at` = when it was
   * last offered. `/odds` only; null on rows predating 2026-08-26.
   */
  last_seen_at?: string | null;
  /**
   * This book's OWN identifier for the priced selection / contract, for
   * joining onto its native feed. Kalshi ships the per-contract market
   * ticker (e.g. `"KXMLBGAME-26AUG08NYYBOS-NYY"`). Only set when the
   * request passed `includeBookIds: true`; null for books that don't
   * publish a stable per-selection id.
   *
   * NB a two-sided market can share ONE id across both legs — a Kalshi
   * contract is binary, so Over and Under are its YES and NO sides. The
   * id identifies the contract; `name` says which side.
   */
  book_outcome_id?: string | null;
  /**
   * FanDuel only, with `includeBookIds=true`: the same selection on FanDuel
   * ONTARIO as `marketId:selectionId`. Ontario has the same selection ids and
   * prices as the US site but different market ids. Omitted until matched.
   */
  book_outcome_id_ontario?: string | null;
  /**
   * PropLine's own stable id for this selection (`outcomes.id`), present when
   * `includeBookIds=true`. Shared with `/odds/history`, `/odds/closing`, the
   * resolved-props CSV and webhook payloads — the join key across all of them.
   */
  outcome_id?: number | null;
  /**
   * Dollars a bettor can actually stake at the quoted `price` — exchange
   * books that publish resting-offer size (ProphetX, Novig) and Pinnacle,
   * where it is the book's posted max risk stake on the market. `null`/
   * absent for every other book, and for an exchange quote whose size the
   * feed omitted (never coerced to 0). On a P2P exchange the best price is
   * often a thin dangling offer with only a few dollars behind it — filter
   * or discount small values before treating the price as bettable.
   * Refreshed every poll cycle independently of price movement. Exchange
   * size changes never appear in `getOddsHistory`; a Pinnacle limit change
   * does (its own snapshot row, price unchanged), and `getOddsClosing`
   * carries `opening_liquidity` beside `liquidity`. Neither fires
   * `line_movement` webhooks.
   */
  liquidity?: number | null;
  /**
   * When the exchange last touched the resting order behind `liquidity`
   * (ISO datetime, the book's own timestamp). Discount sizes that are old.
   */
  liquidity_updated_at?: string | null;
  /**
   * Up to three order-book levels BEYOND the served `price`. Only present
   * when the request passed `includeDepth: true`; `[]` when the book has
   * nothing further or PropLine does not read its depth (sportsbooks).
   */
  depth?: DepthLevel[];
  /**
   * Exact decimal price on Novig, Kalshi, Polymarket, Polymarket US and
   * ProphetX (`price` is rounded to a whole American number). Omitted on
   * other books.
   */
  price_decimal?: number;
  /**
   * Exchange LAY side (Betfair Exchange, Matchbook, Smarkets, SX Bet,
   * BetDEX): best price to bet AGAINST this outcome, American odds. Only
   * present with `includeDepth: true` and when the book has a lay offer.
   */
  lay_price?: number;
  /** Dollars you can lay at `lay_price` (liability = stake x (decimal - 1)). */
  lay_liquidity?: number | null;
  /** Lay levels beyond `lay_price`, best-first (up to 3). */
  lay_depth?: DepthLevel[];
  /**
   * Fee-inclusive American price after the venue's published fee
   * (exchanges and prediction markets). Only with `includeFees: true`.
   */
  price_after_fees?: number | null;
  /**
   * "won" / "lost" when the live box score already settles this player line
   * on a game in progress. Only with `includeDecided: true`.
   */
  decided?: "won" | "lost" | null;
  /** How much has traded on this outcome's contract. Only with `includeVolume: true`. */
  traded_volume?: number | null;
  /**
   * PrizePicks' own direction flag for this pick (`"over"`,
   * `"under_or_over"`). Only present when the request passed
   * `includeRestricted: true`, and only on books that publish it.
   */
  allowed_wager_types?: string;
  /**
   * Which side of the EVENT this leg is on: `"home"`, `"away"` or
   * `"draw"`; `null` for Over/Under, Yes/No and player legs. Lets you pair
   * legs without matching a book's own team spelling.
   */
  side?: "home" | "away" | "draw" | null;
  /**
   * Per-outcome line_type, present on every Kalshi and Polymarket US
   * outcome: those books ship one row per line carrying every player
   * (e.g. "Hits (line 0.5)"), so one row can be main for some players and
   * alternate for others. Absent on other books — read the market's.
   */
  line_type?: LineType;
  /**
   * Signed line-difficulty delta for a PrizePicks goblin/demon outcome:
   * `point - standard_point` for the same player+stat. Positive on a harder
   * (demon) line, negative on an easier (goblin) line. `null`/absent when the
   * outcome isn't a PrizePicks goblin/demon, or when no `standard` line exists
   * for that player+stat (PrizePicks often posts a player goblin/demon-only).
   * PrizePicks publishes no numeric per-pick multiplier — the flavor plus this
   * line gap are the modelable signals for fitting per-pick payout adjustments.
   * Returned on `getOdds`; only ever set on PrizePicks goblin/demon outcomes.
   */
  line_gap?: number | null;
  /**
   * Stable, cross-referenceable league player id for joining the SAME player
   * across books WITHOUT name matching — `"{source}:{league_id}"`:
   * `"mlb:592450"` (MLBAM person id), `"nba:"`/`"wnba:"` (CDN personId, separate
   * id spaces), `"nhl:"` (api-web playerId), `"espn:8439"` (ESPN athlete id, for
   * soccer/NFL/NCAAF). A real league id rather than a name-hash, so it
   * distinguishes two players with the same name, is stable across seasons, and
   * cross-references to the league's own API.
   *
   * Present on player-prop markets only (always `null` on game lines and
   * futures), unconditional (no query param), on `getOdds` and `getEventResults`.
   * `null`/absent whenever we lack a CONFIRMED, unambiguous id — and never
   * guessed, because a wrong join is worse than a missed one: a sport with no
   * stable-id stats feed (tennis/golf/UFC/… — null forever), a player who has
   * never graded, a book spelling that diverges from the league's (`"Elmer
   * Rodríguez"` gets the id, `"Elmer Rodriguez Cruz"` stays null), or a name two
   * players share. Coverage warms as games grade after launch.
   */
  player_id?: string | null;
  [k: string]: unknown;
}

export interface ResolvedOutcome extends Outcome {
  resolution: "won" | "lost" | "push" | "void" | null;
  actual_value: number | null;
  resolved_at: string | null;
  redacted?: boolean;
}

export interface Market {
  key: string;
  /**
   * The book's OWN name for this market row, and the only thing that separates
   * a TEAM total from the game total — both ride the `totals` key (e.g.
   * `"Total"` at 2.5 alongside `"Team Total - Arsenal"` at 1.5). Wording is per
   * book, so prefer the `team` field below rather than parsing this string.
   * Present on odds, odds history, closing lines and movement.
   */
  description?: string;
  /** Game-period bucket (q1..q4, h1/h2, p1..p3, i1..i9, f3/f5/f7). Null for full-game markets. */
  period?: string | null;
  /**
   * Set when this book has taken the market off the board pregame (the
   * pull-side twin of the `market_suspended` webhook). Null = on the board.
   * The outcomes are then the last quoted legs, not a live price.
   */
  suspended_at?: string | null;
  /**
   * Canonical event team name when this market is scoped to ONE team — i.e.
   * a team total — and null for the game total. Both ride the `totals` key,
   * so this is the machine-readable form of `description`: it matches the
   * event's `home_team` / `away_team` exactly, so you never parse a book's
   * wording. Always null outside `totals`.
   */
  team?: string | null;
  /**
   * `"main"`, `"alternate"` or `"milestone"`. milestone = an N+ threshold
   * rung ("3+ Strikeouts", `batter_2plus_hits`, "To Record 175+ Pass Yards").
   * Among one book's rows of a line market for one player or team (same key,
   * period and `team`), exactly one is main — the book's own primary row
   * where it labels one, otherwise the most balanced pair. Every other line
   * is alternate. h2h, yes/no props and outrights are main.
   */
  line_type?: LineType;
  /** How much has traded on this market so far, each contract counted once. Only with `includeVolume: true`. */
  traded_volume?: number;
  outcomes: Outcome[];
  [k: string]: unknown;
}

export type LineType = "main" | "alternate" | "milestone";

export interface Bookmaker {
  key: string;
  title: string;
  /** The fee rule behind `price_after_fees`. Only with `includeFees: true`. */
  fee_rule?: string;
  /** What `traded_volume` counts at this book. Only with `includeVolume: true`. */
  traded_volume_unit?: "usd" | "contracts";
  /** When we read `traded_volume`. Only with `includeVolume: true`. */
  traded_volume_at?: string;
  /**
   * Public event-page URL at this book. Only set when the request
   * passed `includeLinks: true` and the book has a verified URL
   * template (Bovada / DraftKings / FanDuel / BetMGM / Kalshi /
   * Polymarket / Smarkets); null or absent otherwise.
   */
  link?: string | null;
  /**
   * This book's OWN event identifier (Kalshi event ticker, DraftKings /
   * BetMGM numeric event id, Pinnacle matchup id, ...). Only set when the
   * request passed `includeBookIds: true` and this book publishes a
   * stable id; null otherwise.
   */
  book_event_id?: string | null;
  /**
   * True when the event is LIVE and this book does not price it in play.
   * Its prices below are the last PREGAME quote and will not move again
   * until the game ends — they are not a live price.
   *
   * This is the one staleness class `Market.suspended_at` cannot show:
   * that flag is set when a book pulls a market from a poll, and a book
   * with no in-play feed is never polled for the fixture once it starts,
   * so nothing goes missing and nothing is flagged. Always false before
   * kickoff.
   *
   * The rows are still returned rather than withheld, because on the DFS
   * books the frozen pregame line is the number the bet settles against.
   * Filter these out yourself if you are pricing in play.
   */
  pregame_only?: boolean;
  markets: Market[];
  [k: string]: unknown;
}

export interface OddsResponse {
  id: number | string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  /**
   * Stable per-team join key ("st_mirren", "chiefs"). Every bookmaker
   * spelling of a club resolves to the same key, and a published key is
   * never renamed — key stored per-team data on this, not on the display
   * name. `null` when the team cannot be identified with certainty
   * (individual sports like tennis/golf have no team; a small tail of
   * team sports lacks coverage) — fall back to the name there.
   */
  home_team_key?: string | null;
  /** Away-side counterpart of `home_team_key`. */
  away_team_key?: string | null;
  /**
   * The league's own permanent team id, namespaced by source ("mlb:147",
   * "espn.soccer:363", "espn.nfl:12"). Use `home_team_key` to key data
   * inside PropLine; use this to join PropLine rows against external
   * datasets keyed on the same league ids. Sourced from the stats feeds
   * PropLine grades against, never guessed — `null` where no confirmed id
   * exists.
   */
  home_team_id?: string | null;
  /** Away-side counterpart of `home_team_id`. */
  away_team_id?: string | null;
  /** Public team logo image (league CDN), built from `home_team_id`. `null` when the id is null. */
  home_team_logo_url?: string | null;
  /** Away-side counterpart of `home_team_logo_url`. */
  away_team_logo_url?: string | null;
  /**
   * Event ids that were merged INTO this event when duplicate fixtures
   * from different bookmakers were folded into one. Always present (there
   * is no flag); `null`/absent for the large majority of events, which
   * have never been merged.
   *
   * Use it to reconcile a stored id from a response you were already
   * fetching. The alternative — re-requesting each saved id to see where
   * it now resolves — costs one request per stored event.
   */
  merged_from_event_ids?: string[] | null;
  /**
   * True for a tournament/outright listing (a tennis, golf, racing or
   * cycling event with no away side — `away_team` is "").
   */
  is_outright?: boolean;
  /**
   * Tennis only: the competition this match belongs to (e.g. "US Open").
   * One `tennis` key mixes every tour, so this and `tour` say which. `null`
   * for every other sport and where unknown.
   */
  tournament?: string | null;
  /** Tennis only: the tour — "ATP", "WTA", "Challenger", "ITF", "UTR", "Exhibition" or "Team". `null` elsewhere. */
  tour?: string | null;
  bookmakers: Bookmaker[];
  [k: string]: unknown;
}

export interface MarketSummary {
  key: string;
  outcomes_count: number;
  [k: string]: unknown;
}

export interface OutcomeSnapshot {
  recorded_at: string;
  price: number;
  point?: number | null;
  /**
   * Stake limit / resting size in force at this snapshot (Pinnacle: its
   * max risk stake). A Pinnacle limit change with no price move is its own
   * snapshot row — price/point repeat, this moves — and survives
   * `changes_only`. Null for other books and on rows before 2026-09-10.
   */
  liquidity?: number | null;
  [k: string]: unknown;
}

export interface OddsHistoryOutcome {
  name: string;
  description?: string | null;
  /** PropLine's stable id for this selection — shared with `/odds?includeBookIds=true`, `/odds/closing`, the resolved-props CSV and webhook payloads. */
  outcome_id?: number | null;
  snapshots: OutcomeSnapshot[];
  snapshots_available?: number;
  redacted?: boolean;
  [k: string]: unknown;
}

export interface OddsHistoryMarket {
  key: string;
  /** Game-period bucket. Null for full-game markets. */
  period?: string | null;
  /**
   * Canonical event team name when this market is scoped to ONE team — i.e.
   * a team total — and null for the game total. Both ride the `totals` key,
   * so this is the machine-readable form of `description`: it matches the
   * event's `home_team` / `away_team` exactly, so you never parse a book's
   * wording. Always null outside `totals`.
   */
  team?: string | null;
  /**
   * Every time the book pulled this market inside the requested window, and
   * when it came back (`reopened_at` null = still pulled). Recorded since
   * 2026-12-07; empty when redacted.
   */
  suspensions?: { suspended_at: string; reopened_at: string | null }[];
  outcomes: OddsHistoryOutcome[];
  [k: string]: unknown;
}

export interface OddsHistoryBookmaker {
  key: string;
  title: string;
  markets: OddsHistoryMarket[];
  [k: string]: unknown;
}

export interface OddsHistoryResponse {
  id: number | string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  bookmakers: OddsHistoryBookmaker[];
  upgrade_url?: string;
  [k: string]: unknown;
}

export interface ClosingOutcome {
  name: string;
  description?: string | null;
  /** PropLine's stable id for this selection — shared with `/odds?includeBookIds=true`, `/odds/history`, the resolved-props CSV and webhook payloads. */
  outcome_id?: number | null;
  price: number | null;
  point: number | null;
  /** recorded_at of the snapshot we picked as "closing" (last at-or-before commence_time). */
  closing_at?: string | null;
  /** Seconds between `closing_at` and kickoff. Large = the book stopped quoting early. */
  closing_age_seconds?: number | null;
  /** True when `closing_age_seconds` > 600 — advisory, not a hard filter. */
  is_stale?: boolean;
  /** American price of the first snapshot in the 14 days before kickoff. */
  opening_price?: number | null;
  /**
   * Line that went with `opening_price`. On spreads and totals the point
   * moves as much as the price (-3 -110 -> -3.5 -105), so compare this to
   * `point` (the closing line), not just the two prices.
   */
  opening_point?: number | null;
  /** recorded_at of the chosen opening snapshot. */
  opening_at?: string | null;
  /**
   * Seconds between `opening_at` and kickoff. The archive starts 2026-04,
   * so for a book/sport PropLine began polling after the line was posted,
   * "opening" means first-observed-by-us rather than the book's true open —
   * a value in minutes rather than hours is the tell.
   */
  opening_age_seconds?: number | null;
  book_updated_at?: string | null;
  book_version?: number | null;
  /** Stake limit / resting size at the closing snapshot (Pinnacle: max risk stake). */
  liquidity?: number | null;
  /** Stake limit / resting size at the opening snapshot — compare with `liquidity` to see whether the book raised its limit as the line moved. */
  opening_liquidity?: number | null;
  redacted?: boolean;
  /** PrizePicks projection tier (standard/goblin/demon); null for sportsbooks. */
  dfs_odds_type?: string | null;
  [k: string]: unknown;
}

export interface ClosingMarket {
  key: string;
  description?: string;
  /** Game-period bucket. Null for full-game markets. */
  period?: string | null;
  /**
   * Canonical event team name when this market is scoped to ONE team — i.e.
   * a team total — and null for the game total. Both ride the `totals` key,
   * so this is the machine-readable form of `description`: it matches the
   * event's `home_team` / `away_team` exactly, so you never parse a book's
   * wording. Always null outside `totals`.
   */
  team?: string | null;
  outcomes: ClosingOutcome[];
  [k: string]: unknown;
}

export interface ClosingBookmaker {
  key: string;
  title: string;
  markets: ClosingMarket[];
  [k: string]: unknown;
}

/** One order-book level beyond the served price. */
export interface DepthHistoryLevel {
  /** American odds at this level. */
  price: number;
  /** Dollars a taker can spend at this level. */
  size: number | null;
}

/** One recorded order-book state of an outcome. */
export interface DepthSnapshot {
  recorded_at: string;
  /** Best takeable price, American. */
  price: number | null;
  point: number | null;
  /** Dollars takeable at `price`. */
  liquidity: number | null;
  /** The book's own timestamp for that size. */
  liquidity_updated_at: string | null;
  /** Levels beyond `price`, best first. */
  depth: DepthHistoryLevel[];
}

export interface DepthHistoryResponse {
  id: string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  live: boolean;
  /** Set when the page was full: pass it back as `from` for the next page. */
  next_from: string | null;
  upgrade_url: string | null;
  bookmakers: {
    key: string;
    title: string;
    markets: {
      key: string;
      description: string;
      period: string | null;
      team: string | null;
      outcomes: {
        name: string;
        description: string;
        outcome_id: number | null;
        redacted: boolean;
        snapshots: DepthSnapshot[];
      }[];
    }[];
  }[];
}

export interface OddsClosingResponse {
  id: number | string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  bookmakers: ClosingBookmaker[];
  upgrade_url?: string;
  [k: string]: unknown;
}

export interface ScoreEvent extends SoccerStageFields {
  id: number | string;
  /** Time left in the period ("6:02"). NBA live games only; `null` otherwise. */
  clock?: string | null;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  /**
   * Stable per-team join key ("st_mirren", "chiefs"). Every bookmaker
   * spelling of a club resolves to the same key, and a published key is
   * never renamed — key stored per-team data on this, not on the display
   * name. `null` when the team cannot be identified with certainty
   * (individual sports like tennis/golf have no team; a small tail of
   * team sports lacks coverage) — fall back to the name there.
   */
  home_team_key?: string | null;
  /** Away-side counterpart of `home_team_key`. */
  away_team_key?: string | null;
  /**
   * The league's own permanent team id, namespaced by source ("mlb:147",
   * "espn.soccer:363", "espn.nfl:12"). Use `home_team_key` to key data
   * inside PropLine; use this to join PropLine rows against external
   * datasets keyed on the same league ids. Sourced from the stats feeds
   * PropLine grades against, never guessed — `null` where no confirmed id
   * exists.
   */
  home_team_id?: string | null;
  /** Away-side counterpart of `home_team_id`. */
  away_team_id?: string | null;
  /** Public team logo image (league CDN), built from `home_team_id`. `null` when the id is null. */
  home_team_logo_url?: string | null;
  /** Away-side counterpart of `home_team_logo_url`. */
  away_team_logo_url?: string | null;
  /** Tennis only — see `Event.tournament`. */
  tournament?: string | null;
  /** Tennis only — see `Event.tour`. */
  tour?: string | null;
  status: "upcoming" | "in_progress" | "final" | string;
  home_score: number | null;
  away_score: number | null;
  /** Soccer only. `null` until known, false once a match ends without extra time. */
  went_to_extra_time?: boolean | null;
  /** Soccer only. `null` until known, false once a match ends without a shoot-out. */
  went_to_penalties?: boolean | null;
  /** Soccer only: home goals after 90 minutes, the score books settle on. */
  regulation_home_score?: number | null;
  /** Soccer only: away goals after 90 minutes. */
  regulation_away_score?: number | null;
  [k: string]: unknown;
}

export interface MlbGrandSalamiBook {
  key: string;
  title: string;
  /** Number of games on the slate for which this book quoted a primary game total. */
  games_priced: number;
  /** Sum of each priced game's primary O/U line. */
  line: number;
  /** "over" / "under" / "push" once the slate is final; null until then. */
  result: "over" | "under" | "push" | null;
}

export interface MlbGrandSalamiResponse {
  sport_key: "baseball_mlb";
  /** YYYY-MM-DD (UTC). */
  date: string;
  games_total: number;
  games_completed: number;
  games_in_progress: number;
  games_upcoming: number;
  /** Sum of (home_score + away_score) across completed games. Null until at least one completes. */
  actual_total_runs: number | null;
  bookmakers: MlbGrandSalamiBook[];
}

export interface NhlDailyGoalsTotalBook {
  key: string;
  title: string;
  /** Number of NHL games on the slate for which this book quoted a primary game total. */
  games_priced: number;
  /** Sum of each priced game's primary O/U line — the implied Daily Goals Total. */
  line: number;
  /** "over" / "under" / "push" once the slate is final; null until then. */
  result: "over" | "under" | "push" | null;
}

export interface NhlDailyGoalsTotalResponse {
  sport_key: "hockey_nhl";
  /** YYYY-MM-DD (UTC). */
  date: string;
  games_total: number;
  games_completed: number;
  games_in_progress: number;
  games_upcoming: number;
  /** Sum of (home_score + away_score) across completed games (incl. OT/SO). Null until at least one completes. */
  actual_total_goals: number | null;
  bookmakers: NhlDailyGoalsTotalBook[];
}

export interface ResolutionSummarySport {
  sport_key: string;
  title: string;
  graded: number;
  events: number;
}

export interface ResolutionSummaryMarket {
  market_key: string;
  graded: number;
}

export interface ResolutionSummary {
  days: number;
  /** Resolution set incl. void. */
  total_graded: number;
  /** won/lost/push only (excl. void). */
  total_settled: number;
  events_graded: number;
  sports_covered: number;
  by_sport: ResolutionSummarySport[];
  /** Top 12 markets by graded volume. */
  top_markets: ResolutionSummaryMarket[];
  [k: string]: unknown;
}

/** One book's own ids for an event in the id crosswalk. */
export interface EventIdsBook {
  event_id: string | null;
  link: string | null;
  [k: string]: unknown;
}

/** One event in GET /v1/sports/{sport}/ids — the id crosswalk. */
export interface EventIds {
  id: string;
  commence_time: string;
  home_team: string;
  away_team: string;
  home_team_key: string | null;
  away_team_key: string | null;
  home_team_id: string | null;
  away_team_id: string | null;
  espn_event_id: string | null;
  mlb_game_pk: number | null;
  merged_from_event_ids: string[] | null;
  /** Keyed by bookmaker_key. */
  books: Record<string, EventIdsBook>;
  [k: string]: unknown;
}

/** One book's row in the sportsbook accuracy report. */
export interface BookAccuracyRow {
  key: string;
  title: string;
  /** Graded props scored for this book. */
  props: number;
  /** Brier score of the book's de-vigged closing prices (lower = better). */
  brier: number;
  /** Brier score of the other books' consensus on the same lines. */
  consensus_brier: number;
  /** Skill vs the market in basis points; > 0 = closer to the result. */
  skill_bp: number;
  /** 95% confidence interval for skill_bp. */
  skill_ci95_bp: [number, number];
  verdict: "beats_market" | "trails_market" | "in_line";
  /** The book's average overround, in percent. */
  margin_pct: number;
  [k: string]: unknown;
}

/** Response of GET /v1/books/accuracy. A pricing report, not a profit claim. */
export interface BookAccuracyReport {
  days: number;
  sport: string | null;
  method: string;
  total_props: number;
  books: BookAccuracyRow[];
  by_sport: Record<string, BookAccuracyRow[]>;
  by_market: Record<string, BookAccuracyRow[]>;
  [k: string]: unknown;
}

/** One book's row with `type: "game_lines"`: `lines` instead of `props`. */
export type GameLineAccuracyRow = Pick<
  BookAccuracyRow,
  | "key" | "title" | "brier" | "consensus_brier" | "skill_bp"
  | "skill_ci95_bp" | "verdict" | "margin_pct"
> & {
  /** Closing lines scored: one per game per market. */
  lines: number;
};

/** GET /v1/books/accuracy?type=game_lines: full-game moneyline, spread and
 * total in the US leagues. `by_market` keys are h2h / spreads / totals. */
export interface GameLineAccuracyReport {
  days: number;
  sport: string | null;
  method: string;
  total_lines: number;
  books: GameLineAccuracyRow[];
  by_sport: Record<string, GameLineAccuracyRow[]>;
  by_market: Record<string, GameLineAccuracyRow[]>;
  [k: string]: unknown;
}

export interface BookAccuracyOptions {
  /** "props" (default) or "game_lines". */
  type?: "props" | "game_lines";
  /** Look-back window, 7-120 (default 30). */
  days?: number;
  /** Optional sport key, e.g. "baseball_mlb". */
  sport?: string;
}

/** One completed golf round. Hole counts are null where the source
 * publishes only the round score (DP World, LPGA, some LIV rounds). */
export interface GolfRound {
  tour: string;
  espn_event_id: string;
  tournament: string;
  season: number | null;
  player_id: string;
  player_name: string;
  round: number;
  round_date: string;
  strokes: number;
  to_par: number | null;
  holes: number | null;
  eagles: number | null;
  birdies: number | null;
  pars: number | null;
  bogeys: number | null;
  double_bogeys_or_worse: number | null;
}

export interface GolfRoundSplit {
  rounds: number;
  avg_strokes: number | null;
  avg_to_par: number | null;
  avg_birdies: number | null;
  avg_bogeys: number | null;
}

export interface GolfRoundsResponse {
  player_name: string;
  player_id: string;
  tours: string[];
  rounds: GolfRound[];
  summary: { last_5: GolfRoundSplit; last_10: GolfRoundSplit; last_20: GolfRoundSplit };
}

export interface GolfRoundsOptions {
  /** Comma-separated tours: pga, dp_world, liv, lpga, korn_ferry, champions. Omit for all. */
  tour?: string;
  /** Rounds to return, 1-200 (default 20). */
  limit?: number;
  /** YYYY-MM-DD; only rounds on or after it. */
  since?: string;
}

export interface GolfTournament {
  tour: string;
  espn_event_id: string;
  tournament: string;
  season: number | null;
  start_date: string;
  players: number;
  rounds_played: number;
  player_rounds: number;
}

/** One hole a player has finished. */
export interface GolfHole {
  hole: number;
  strokes: number;
  to_par: number | null;
  par: number | null;
  /** Scorecard yardage; null until the course is known. */
  yards: number | null;
  /** When PropLine first read the score (not when it was posted), or null. */
  seen_at: string | null;
}

export interface GolfLeaderboardRound {
  round: number;
  strokes: number | null;
  to_par: number | null;
  tee_time: string | null;
  start_hole: number | null;
  holes_played: number | null;
  course: string | null;
  /** In the order played. */
  holes: GolfHole[];
}

export interface GolfLeaderboardPlayer {
  player_id: string;
  player_name: string;
  country: string | null;
  amateur: boolean;
  position: string | null;
  tied: boolean;
  sort_order: number | null;
  status: string | null;
  total_to_par: number | null;
  total_strokes: number | null;
  current_round: number | null;
  thru: number | null;
  current_hole: number | null;
  start_hole: number | null;
  tee_time: string | null;
  rounds: GolfLeaderboardRound[];
}

export interface GolfLeaderboard {
  tour: string;
  espn_event_id: string;
  tournament: string;
  start_date: string | null;
  end_date: string | null;
  status: string;
  final: boolean;
  current_round: number | null;
  rounds_scheduled: number | null;
  cut_round: number | null;
  cut_score: number | null;
  /** False where the source has no hole scores (DP World, LIV, most LPGA). */
  holes_available: boolean;
  fetched_at: string;
  courses: {
    id: string;
    name: string;
    par: number | null;
    yards: number | null;
    host: boolean;
    holes: { hole: number; par: number | null; yards: number | null }[];
  }[];
  groups: { round: number; tee_time: string; start_hole: number; player_ids: string[] }[];
  players: GolfLeaderboardPlayer[];
}

export interface GolfLeaderboardOptions {
  /** pga (default), dp_world, liv, lpga, korn_ferry or champions. */
  tour?: string;
  /** `espn_event_id` of another or a past tournament. */
  eventId?: string | number;
}

export interface GolfTournamentsOptions {
  tour?: string;
  season?: number;
  /** 1-500 (default 50). */
  limit?: number;
}

export interface PlayerStat {
  player_name: string;
  team_abbr: string;
  stat_type: string;
  stat_value: number;
  [k: string]: unknown;
}

export interface StatsResponse {
  id: number | string;
  sport_key: string;
  home_team: string;
  away_team: string;
  status: string;
  home_score: number | null;
  away_score: number | null;
  stats: PlayerStat[];
  [k: string]: unknown;
}

export interface ResultsMarket {
  key: string;
  outcomes: ResolvedOutcome[];
  [k: string]: unknown;
}

export interface WeatherInfo {
  temperature_f: number | null;
  humidity_pct: number | null;
  precip_probability_pct: number | null;
  precip_in: number | null;
  wind_speed_mph: number | null;
  wind_gust_mph: number | null;
  wind_direction_deg: number | null;
  wind_direction: string | null;
  conditions: string | null;
  observed_for: string | null;
  [k: string]: unknown;
}

export interface ContextResponse {
  event_id: number | string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  venue: string | null;
  roof_type: string | null;
  is_indoor: boolean;
  home_probable_pitcher: string | null;
  away_probable_pitcher: string | null;
  /** Throwing hand of the probable starter: "L", "R", or "S" (switch). MLB only. */
  home_probable_pitcher_hand: string | null;
  away_probable_pitcher_hand: string | null;
  lineup_confirmed: boolean;
  home_plate_umpire: string | null;
  weather: WeatherInfo | null;
  /** True at a neutral venue (NFL, NCAAF, NCAAB); null when unknown. */
  neutral_site?: boolean | null;
  updated_at: string | null;
  [k: string]: unknown;
}

export interface MovementOutcome {
  name: string;
  description: string | null;
  open_price: number | null;
  open_point: number | null;
  open_at: string | null;
  latest_price: number | null;
  latest_point: number | null;
  latest_at: string | null;
  prob_shift: number | null;
  point_shift: number | null;
  direction: string | null;
  num_snapshots: number;
  redacted: boolean;
  /** PropLine's stable id for this selection — the same id `/odds` and webhook payloads carry. */
  outcome_id?: number | null;
  /** The book's own selection id. Only set when the request passed `includeBookIds: true`. */
  book_outcome_id?: string | null;
  [k: string]: unknown;
}

export interface MovementMarket {
  key: string;
  period: string | null;
  /**
   * Canonical event team name when this market is scoped to ONE team — i.e.
   * a team total — and null for the game total. Both ride the `totals` key,
   * so this is the machine-readable form of `description`: it matches the
   * event's `home_team` / `away_team` exactly, so you never parse a book's
   * wording. Always null outside `totals`.
   */
  team?: string | null;
  outcomes: MovementOutcome[];
  [k: string]: unknown;
}

export interface MovementBookmaker {
  key: string;
  title: string;
  markets: MovementMarket[];
  [k: string]: unknown;
}

export interface SteamMove {
  market: string;
  period: string | null;
  name: string;
  description: string | null;
  books_quoting: number;
  books_moved: number;
  consensus_direction: string;
  avg_prob_shift: number;
  consensus_point_shift: number | null;
  steam_score: number;
  /** Canonical team name for a team-total steam move; `null` otherwise. */
  team?: string | null;
  /** Median opening line across the books that moved. */
  open_point?: number | null;
  /** Median latest line across the books that moved. */
  latest_point?: number | null;
  [k: string]: unknown;
}

/** One side of a `line_movement` webhook payload (`previous` / `current`). */
export interface LineMovementPrice {
  price_american: number | null;
  /** Exact decimal price on Novig, Kalshi, Polymarket, Polymarket US, ProphetX; `null` elsewhere. */
  price_decimal?: number | null;
  point: number | null;
  /** Dollars stakeable at this price (exchanges / Pinnacle); `null` for other books. */
  liquidity?: number | null;
  /** The book's own timestamp for that size (ISO datetime). */
  liquidity_updated_at?: string | null;
}

/** Body of a `line_movement` webhook delivery. */
export interface LineMovementWebhookPayload {
  event_type: "line_movement";
  sport_key: string;
  event: Record<string, unknown>;
  bookmaker_key: string;
  bookmaker_title: string;
  market_id: number;
  market_key: string;
  market_description: string | null;
  outcome_id: number;
  book_outcome_id: string | null;
  player_id: string | null;
  player_name: string | null;
  outcome_name: string;
  dfs_odds_type: "standard" | "goblin" | "demon" | null;
  payout_multiplier: number | null;
  previous: LineMovementPrice;
  current: LineMovementPrice;
  price_change_pct: number;
  timestamp: string;
  [k: string]: unknown;
}

/** Body of a `steam` webhook delivery. */
export interface SteamWebhookPayload {
  event_type: "steam";
  sport_key: string;
  event: Record<string, unknown>;
  market_key: string;
  period: string | null;
  outcome_name: string;
  player_name: string | null;
  /** Canonical team name for a team-total move; `null` otherwise. */
  team: string | null;
  open_point: number | null;
  latest_point: number | null;
  consensus_direction: string;
  books_quoting: number;
  books_moved: number;
  avg_prob_shift: number;
  consensus_point_shift: number | null;
  steam_score: number;
  timestamp: string;
  [k: string]: unknown;
}

/**
 * Body of an `ev` webhook delivery — the push version of `/ev` (fresh
 * pregame prices only). An analytical signal, not a claim of profit.
 */
export interface EvWebhookPayload {
  event_type: "ev";
  sport_key: string;
  event: {
    id: number;
    external_id: string | null;
    home_team: string;
    away_team: string;
    commence_time: string;
    [k: string]: unknown;
  };
  market_key: string;
  player_name: string | null;
  outcome_name: string;
  point: number | null;
  bookmaker_key: string;
  bookmaker_title: string;
  /** American odds. */
  price: number;
  price_updated_at: string | null;
  fair_prob: number;
  fair_price: number;
  ev_pct: number;
  fair_source: string;
  fair_books: string[] | null;
  devig_method: string;
  timestamp: string;
  [k: string]: unknown;
}

export interface MovementResponse {
  id: number | string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  bookmakers: MovementBookmaker[];
  steam: SteamMove[];
  redacted?: boolean;
  upgrade_url?: string;
  [k: string]: unknown;
}

export interface ResultsResponse {
  id: number | string;
  sport_key: string;
  home_team: string;
  away_team: string;
  status: string;
  home_score: number | null;
  away_score: number | null;
  markets: ResultsMarket[];
  context?: ContextResponse | null;
  upgrade_url?: string;
  [k: string]: unknown;
}

/** One match from {@link PropLine.searchPlayers}. */
export interface PlayerSearchResult {
  /** Stable id, usable in place of a name on history/trends (e.g. `"mlb:677951"`). */
  player_id: string;
  name: string;
  /** Every spelling the books use for this player. */
  known_names: string[];
  [k: string]: unknown;
}

export interface PlayerSearchResponse {
  sport_key: string;
  search: string;
  players: PlayerSearchResult[];
  [k: string]: unknown;
}

export interface PlayerHistoryEntry {
  event_id: number | string;
  commence_time: string;
  home_team: string;
  away_team: string;
  bookmaker: string;
  bookmaker_title: string;
  line: number | null;
  over_price: number | null;
  under_price: number | null;
  actual_value: number | null;
  over_result: "won" | "lost" | "push" | "void" | null;
  under_result: "won" | "lost" | "push" | "void" | null;
  resolved_at: string | null;
  /** True when this line is the book's main line (not an alt-ladder rung). */
  is_main_line?: boolean;
  /** True when the book moved this line after the game started. */
  line_moved_in_play?: boolean;
  redacted?: boolean;
  [k: string]: unknown;
}

export interface PlayerHistoryResponse {
  player_name: string;
  /** Stable player id (e.g. `"mlb:677951"`), or `null` when unknown. */
  player_id?: string | null;
  sport_key: string;
  market: string;
  entries: PlayerHistoryEntry[];
  upgrade_url?: string;
  [k: string]: unknown;
}

/** Over/under/push tally over a rolling window of recent graded games. */
export interface HitRateSplit {
  window: number;
  games: number;
  over: number;
  under: number;
  push: number;
  over_pct: number | null;
  [k: string]: unknown;
}

/** Current run of consecutive identical results. */
export interface TrendStreak {
  result: "over" | "under" | "push" | string;
  length: number;
  [k: string]: unknown;
}

/** The most recent graded game for a player on a market. */
export interface TrendLastGame {
  event_id: number | string;
  commence_time: string;
  line: number | null;
  actual_value: number | null;
  result: "over" | "under" | "push" | string;
  [k: string]: unknown;
}

/** Trend summary for a single market. */
export interface PlayerMarketTrend {
  market: string;
  games_graded: number;
  reference_bookmaker: string | null;
  reference_bookmaker_title: string | null;
  recent_line: number | null;
  avg_actual: number | null;
  last_5: HitRateSplit | null;
  last_10: HitRateSplit | null;
  last_20: HitRateSplit | null;
  last_50: HitRateSplit | null;
  current_streak: TrendStreak | null;
  last_game: TrendLastGame | null;
  redacted?: boolean;
  [k: string]: unknown;
}

export interface PlayerTrends {
  player_name: string;
  /** Stable player id (e.g. `"mlb:592450"`), or `null` when unknown. */
  player_id?: string | null;
  sport_key: string;
  /**
   * Echo of the `dfs_odds_type` filter that scoped these trends (PrizePicks
   * flavor: `"standard"`/`"goblin"`/`"demon"`). `null` = cross-book,
   * flavor-agnostic.
   */
  dfs_odds_type?: string | null;
  markets: PlayerMarketTrend[];
  upgrade_url?: string | null;
  [k: string]: unknown;
}

export interface PlayerGame {
  event_id: string;
  commence_time: string;
  status: string;
  home_team: string;
  away_team: string;
  home_score: number | null;
  away_score: number | null;
  /** The box score's own team abbreviation for this player. */
  team_abbr: string | null;
  /**
   * Null when the player's side can't be identified from `team_abbr`, and
   * always for individual sports (tennis, golf, UFC) which have no home side.
   * Left null rather than guessed — a wrong home/away flag would corrupt
   * every split built on it.
   */
  player_team: string | null;
  opponent: string | null;
  is_home: boolean | null;
  /** Flat map of stat name to value. Vocabulary is per-sport. */
  stats: Record<string, number>;
  [k: string]: unknown;
}

export interface PlayerGameLog {
  player_name: string;
  /** Stable cross-book player id (e.g. `"mlb:677951"`); null when none yet. */
  player_id: string | null;
  sport_key: string;
  /** Echo of the `opponent` filter, or null. */
  opponent: string | null;
  games: PlayerGame[];
  [k: string]: unknown;
}

export interface BestPrice {
  book: string;
  book_title: string;
  /**
   * American odds at this book. Null only on free-tier redacted
   * responses — book identity and ranking stay visible, the price
   * is paid.
   */
  price: number | null;
  /**
   * When this book last refreshed the market carrying this price —
   * use it to discount stale quotes. ISO timestamp; null when the
   * book has no update signal.
   */
  last_update?: string | null;
  /**
   * Public event-page URL at this book — the click-out for "go bet
   * this". Only set when the request passed `includeLinks: true` and
   * the book has a verified URL template; null or absent otherwise.
   * Present on free-tier redacted rows too.
   */
  link?: string | null;
  /**
   * Dollars bettable at this price — exchange books publishing resting
   * size only (ProphetX today), null elsewhere. A thin exchange quote
   * often wins the "best" slot on price alone, so discount rows whose
   * liquidity is a few dollars. Nulled on free-tier redacted responses.
   */
  liquidity?: number | null;
  /** includeLinks only: that selection on the book's bet slip (DraftKings, FanDuel, Fanatics, BetMGM). */
  bet_link?: string | null;
  /** includeLinks only: PropLine outcome id — the input to `getParlayLink`. */
  outcome_id?: string | null;
  /** includeLinks only: FanDuel's 42.x market id or Fanatics' plain market number. */
  book_market_id?: string | null;
  [k: string]: unknown;
}

export interface ParlayLinkLeg {
  outcome_id: string;
  event_id: string;
  market_key: string;
  period: string | null;
  name: string;
  description: string;
  point: number | null;
  book_event_id: string | null;
  book_market_id: string | null;
  book_outcome_id: string | null;
  [k: string]: unknown;
}

export interface ParlayLinkResponse {
  book: string;
  book_title: string;
  /** Opens the book with every leg on the slip. The book may still refuse the combination. */
  bet_link: string;
  legs: ParlayLinkLeg[];
  note: string;
  [k: string]: unknown;
}

export interface BestLineSide {
  /** Highest American price across all books for this side. */
  best: BestPrice;
  /** Every book's price, sorted best-first (descending price). */
  all_prices: BestPrice[];
  [k: string]: unknown;
}

export interface BestLine {
  market_key: string;
  /** Player name (props) or empty string (game lines). */
  description: string;
  /** The line — null for moneyline / 1X2. */
  point: number | null;
  /**
   * Map of side name → best price + alternatives. Sides are
   * typically `"Over"`/`"Under"` for player props and totals;
   * team names for moneylines and spreads.
   */
  sides: Record<string, BestLineSide>;
  [k: string]: unknown;
}

export interface EventBestLineResponse {
  id: string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  /**
   * Books that quoted at least one line on this event. DFS pick'em
   * books (PrizePicks, Sleeper, Dabble, ParlayPlay,
   * DraftKings Pick6) are always excluded from
   * best-line responses — their quotes aren't independently bettable
   * payouts; Underdog is included only at its clean two-way lines
   * (payout_multiplier == 1.0).
   */
  books_considered: string[];
  lines: BestLine[];
  /**
   * True on free-tier responses: structure, book identities, and the
   * best-first ranking are visible but every price is null.
   */
  redacted?: boolean;
  /** Set on redacted responses — where to upgrade for full prices. */
  upgrade_url?: string | null;
  [k: string]: unknown;
}

export interface EvOutcome {
  book: string;
  book_title: string;
  /** Outcome label — e.g. `"Over"`, `"Under"`, team name. */
  name: string;
  /** American odds. */
  price: number;
  /** Expected value as a percent on a unit stake. Positive = +EV. */
  ev_pct: number;
  is_plus_ev: boolean;
  /** When this book last delivered the market (ISO time), or null. */
  last_update?: string | null;
  /** Only on a book that helped set this line's fair price: this price
   * against the median of the OTHER books (2+). `is_plus_ev` ignores it. */
  others_ev_pct?: number | null;
  others_fair_prob?: number | null;
  others_books?: string[] | null;
  [k: string]: unknown;
}

export interface EvLine {
  market_key: string;
  /** Player name (props) or empty string (game lines). */
  description: string;
  /** The line — null for moneyline / 1X2. */
  point: number | null;
  /** Which book anchored the no-vig fair calc (typically `"pinnacle"`). */
  fair_source: string;
  /** Map of outcome name → normalized fair probability. */
  fair_probs: Record<string, number>;
  /** Book keys used for a `consensus` fair line; null otherwise. */
  fair_books?: string[] | null;
  outcomes: EvOutcome[];
  [k: string]: unknown;
}

export interface EventEvResponse {
  id: string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  /** Documents the priority order used for the fair anchor. */
  fair_source_default: string;
  /** Echo of the `devig` option: how the anchor's vig was removed. */
  devig_method: "multiplicative" | "shin" | string;
  lines: EvLine[];
  [k: string]: unknown;
}

export interface ProjectionRow {
  market_key: string;
  player: string;
  /**
   * Stable cross-book player id from the graded-name registry
   * ("mlb:592450" / "espn:8439" style); null until the player has graded
   * at least once, or on an ambiguous name. Same semantics as the
   * per-outcome player_id on /odds.
   */
  player_id: string | null;
  /**
   * The market-implied statistical value — the line where the no-vig
   * P(over) crosses 50%, median across contributing books. Null on the
   * free tier (redacted teaser).
   */
  projected_value: number | null;
  consensus_over_prob: number | null;
  books_contributing: number;
  last_update: string | null;
  [k: string]: unknown;
}

export interface EventProjectionsResponse {
  id: string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  /** Describes the market-implied method; never a forecast. */
  method: string;
  projections: ProjectionRow[];
  redacted: boolean;
  upgrade_url: string | null;
  [k: string]: unknown;
}

export interface WinProbabilityRow {
  id: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  status: string | null;
  live: boolean;
  home_score: number | null;
  away_score: number | null;
  period: string | null;
  /** Null when fewer than three books have a fresh price, or on the free tier. */
  home_win_prob: number | null;
  away_win_prob: number | null;
  /** Filled where the moneyline has a draw (soccer). */
  draw_prob: number | null;
  /** The lowest and highest single book behind home_win_prob. */
  home_win_prob_low: number | null;
  home_win_prob_high: number | null;
  books: string[];
  updated_at: string | null;
  [k: string]: unknown;
}

export interface SportWinProbabilityResponse {
  sport_key: string;
  method: string;
  events: WinProbabilityRow[];
  redacted: boolean;
  upgrade_url: string | null;
  [k: string]: unknown;
}

export interface EventWinProbabilityResponse extends WinProbabilityRow {
  sport_key: string;
  method: string;
  redacted: boolean;
  upgrade_url: string | null;
}

export interface WinProbabilityPoint {
  at: string;
  in_play: boolean;
  home_win_prob: number;
  away_win_prob: number;
  draw_prob: number | null;
  /** How many books are behind this point. */
  books: number;
}

export interface WinProbabilityHistoryResponse {
  id: string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  status: string | null;
  home_score: number | null;
  away_score: number | null;
  /** Set once the game is final. */
  winner: "home" | "away" | "draw" | null;
  method: string;
  interval: string;
  points: WinProbabilityPoint[];
  redacted: boolean;
  upgrade_url: string | null;
  [k: string]: unknown;
}

export interface PropFact {
  /** Ready to print. */
  text: string;
  player: string;
  player_id: string | null;
  market: string;
  type: "recent" | "home" | "away" | "opponent" | "streak";
  side: "Over" | "Under";
  line: number;
  hits: number;
  games: number;
  hit_rate: number;
  average: number;
  best_price: number;
  best_book: string;
  books_at_line: number;
  [k: string]: unknown;
}

export interface EventFactsResponse {
  sport_key: string;
  id: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  facts: PropFact[];
  total: number;
  redacted: boolean;
  upgrade_url: string | null;
  [k: string]: unknown;
}

export interface EventEvCalcResponse {
  market: string;
  name: string;
  point: number | null;
  description: string;
  price: number;
  /** Which book the no-vig fair anchor came from (pinnacle, bovada, ...). */
  fair_source: string;
  /** No-vig fair win probability for `name` at `point`. */
  fair_prob: number;
  /** Win probability implied by the user's `price`. */
  implied_prob: number;
  ev_pct: number;
  is_plus_ev: boolean;
  [k: string]: unknown;
}

export interface FuturesOutcome {
  /** Team or player name. */
  name: string;
  /** American odds. */
  price: number | null;
  price_decimal: number | null;
  /**
   * Settlement, for the season-long team futures a final regular-season
   * table decides — win totals, division winners and the conference #1
   * seed on NFL / NBA / MLB. Null on everything else: a championship, a
   * pennant or a conference title is not in any standings table, and
   * awards (MVP, Coach of the Year) are published by no free feed, so
   * those stay honestly unsettled rather than guessed.
   */
  resolution?: "won" | "lost" | "push" | "void" | null;
  /**
   * The figure settled against — a team's season wins for a win total,
   * 1/0 for a yes-style outright. Null until settled.
   */
  actual_value?: number | null;
  settled_at?: string | null;
  [k: string]: unknown;
}

export interface FuturesMarket {
  /** Slugified description, e.g. "world_series_winner". */
  key: string;
  /** Original book label, e.g. "World Series Winner". */
  description: string;
  bookmaker: string;
  bookmaker_title: string;
  last_update: string;
  /** When the book itself reports this market was last updated; null when the book doesn't expose a publish-time signal. */
  book_updated_at: string | null;
  outcomes: FuturesOutcome[];
  [k: string]: unknown;
}

export interface FuturesEvent {
  id: string;
  sport_key: string;
  /** The futures title from the book, e.g. "World Series 2026". */
  title: string;
  /** Season-end / target resolution time. */
  commence_time: string;
  markets: FuturesMarket[];
  [k: string]: unknown;
}

export interface Webhook {
  id: number;
  url: string;
  secret: string;
  active: boolean;
  events: string[];
  filter_sport_key: string | null;
  filter_event_id: number | null;
  filter_market_key: string | null;
  filter_player_name: string | null;
  filter_bookmaker_key: string | null;
  min_price_change_pct: number | null;
  min_steam_score: number | null;
  min_books_agreeing: number | null;
  /** True when price events stop once the event has started. */
  pregame_only?: boolean;
  /** `ev` only: minimum EV% (null = 1). */
  min_ev_pct?: number | null;
  /** `ev` only: maximum EV% (null = no cap). */
  max_ev_pct?: number | null;
  /** `ev` only: fair-line anchor override (null = the /ev default). */
  ev_fair_source?: string | null;
  /** Batched delivery: up to N events per POST (null = per-event). */
  batch_max: number | null;
  created_at: string;
  [k: string]: unknown;
}

export interface WebhookDelivery {
  id: number;
  webhook_id: number;
  status: "pending" | "success" | "failed" | string;
  response_code: number | null;
  attempts: number;
  delivered_at: string | null;
  payload: Record<string, unknown>;
  /**
   * This subscription's own event counter — the value sent as the
   * `X-PropLine-Sequence` header. Null on deliveries enqueued before the
   * sequence shipped; those cannot be replayed.
   */
  seq: number | null;
  [k: string]: unknown;
}

/** One event from `replayWebhookEvents`. */
export interface ReplayEvent {
  /** Cursor position. Monotonic within this subscription. */
  seq: number;
  delivery_id: number;
  event_type: string;
  created_at: string;
  /** The canonical payload that was (or would have been) POSTed. */
  data: Record<string, unknown>;
}

export interface ReplayPage {
  webhook_id: number;
  since_seq: number;
  /** Oldest first, so you can replay them forward. */
  events: ReplayEvent[];
  /**
   * Cursor for the next call. Equals the `since_seq` you sent when the page
   * is empty, so a paging loop needs no special case.
   */
  next_seq: number;
  has_more: boolean;
  /** Bounds of what is still retained. Null when nothing is. */
  oldest_available_seq: number | null;
  newest_available_seq: number | null;
  /**
   * The most recent sequence ever issued to this subscription. NOT subject to
   * retention, so `latest_seq - next_seq` is an honest "how far behind am I"
   * even after the rows themselves are pruned.
   */
  latest_seq: number;
  /**
   * TRUE when events after your cursor have already aged out and are gone.
   * Check this: without it a short `events` array is indistinguishable from
   * "nothing to catch up on".
   */
  truncated: boolean;
  retention_note: string | null;
}

export interface DfsPayoutTier {
  correct: number;
  multiplier: number;
}

export interface DfsPlayPayout {
  play_type: "power" | "flex" | string;
  legs: number;
  all_correct_multiplier: number;
  payouts: DfsPayoutTier[];
  /** Per-leg win probability needed to break even (independent legs). */
  breakeven_leg_win_prob: number;
  /** Only present when leg_win_prob was supplied in the request. */
  expected_return?: number | null;
  is_plus_ev?: boolean | null;
  [k: string]: unknown;
}

export interface DfsPayoutsResponse {
  platform: string;
  leg_win_prob: number | null;
  disclaimer: string;
  plays: DfsPlayPayout[];
  [k: string]: unknown;
}

/**
 * One placed bet submitted to `gradeClv`.
 *
 * `selection` is the subject: player name for a prop, team name for a
 * game line. Set `side` ("Over" / "Under") for two-way markets; omit it
 * for YES-only props where the player IS the outcome.
 */
export interface ClvBetInput {
  /** Echoed back untouched, so rows can be aligned without relying on order. */
  ref?: string | null;
  sport_key: string;
  event_id: number;
  market: string;
  bookmaker: string;
  selection: string;
  side?: string | null;
  point?: number | null;
  /** Canonical period code (q1, h1, p1, f5). Omit for full-game markets. */
  period?: string | null;
  /** American odds you took. */
  price: number;
  /** Defaults to 1 unit when computing `profit_units`. */
  stake?: number | null;
}

/** One graded bet returned by `gradeClv`. */
export interface ClvGradedBet extends ClvBetInput {
  /**
   * False whenever the bet could not be pinned to EXACTLY one stored
   * outcome. Matching is fail-closed: a confident wrong match would report
   * a real-looking CLV for a different bet, so ambiguity is refused.
   */
  matched: boolean;
  unmatched_reason?:
    | "event_not_found"
    | "no_market_for_key"
    | "no_outcome_for_selection"
    | "ambiguous_selection"
    | "no_closing_snapshot"
    | null;

  closing_price?: number | null;
  closing_point?: number | null;
  closing_at?: string | null;
  /** Book stopped quoting well before kickoff — advisory, not a hard filter. */
  closing_is_stale: boolean;
  /**
   * False when the event had not started, i.e. the "closing" snapshot is
   * just the latest price. These rows are excluded from summary averages.
   */
  closing_is_final: boolean;

  /** Which book's closing pair the de-vig came from — NOT necessarily yours. */
  fair_source?: string | null;
  closing_fair_prob?: number | null;

  /** Price-vs-price. Familiar and quotable, but vig-blind. */
  clv_pct?: number | null;
  /** Price vs the DE-VIGGED close. The honest number. */
  ev_vs_close_pct?: number | null;
  beat_close?: boolean | null;

  resolution?: "won" | "lost" | "push" | "void" | null;
  actual_value?: number | null;
}

export interface ClvSummary {
  bets: number;
  matched: number;
  unmatched: number;
  graded: number;
  /** Matched bets whose event has not started; excluded from the averages. */
  pending: number;
  avg_clv_pct?: number | null;
  avg_ev_vs_close_pct?: number | null;
  beat_close_pct?: number | null;
  profit_units?: number | null;
}

export interface ClvGradeResponse {
  summary: ClvSummary;
  bets: ClvGradedBet[];
  redacted?: boolean;
  upgrade_url?: string | null;
  /** Echo of the `devig` option: how the closing anchor's vig was removed. */
  devig_method?: "multiplicative" | "shin" | string;
}

/** One selection to settle with `settleBets`. */
export interface SettleLegInput {
  sport_key: string;
  event_id: number;
  market: string;
  /** Player for a prop, team for a game line, "Over"/"Under" for a game total. */
  selection: string;
  side?: string | null;
  /** Your line. Quarter lines (2.75, -0.25) settle as two half-stakes. */
  point?: number | null;
  period?: string | null;
  /** Scopes a `totals` leg to one team's total. */
  team?: string | null;
  /** Optional: when we stored this book's outcome at this line, its grade is used. */
  bookmaker?: string | null;
  /** American odds you took. Needed for the payout. */
  price?: number | null;
}

/** A single bet (the leg fields) or a parlay (`legs`). */
export interface SettleBetInput extends Partial<SettleLegInput> {
  ref?: string | null;
  /** Defaults to 1. */
  stake?: number | null;
  /** Set for a parlay; each leg carries its own price. */
  legs?: SettleLegInput[] | null;
}

export type SettleResult =
  | "won" | "lost" | "push" | "void" | "half_won" | "half_lost"
  | "pending" | "unmatched" | "redacted";

export interface SettledLeg extends SettleLegInput {
  result: SettleResult;
  reason?: string | null;
  /** The stat or score the leg settled on. */
  actual_value?: number | null;
  /** "stored": the book's own stored grade; "computed": graded at your line. */
  source?: "stored" | "computed" | null;
  outcome_id?: number | null;
}

export interface SettledBet {
  ref?: string | null;
  result: SettleResult;
  reason?: string | null;
  stake?: number | null;
  price?: number | null;
  /** Returned, stake included. */
  payout?: number | null;
  profit?: number | null;
  parlay: boolean;
  legs: SettledLeg[];
}

export interface SettleResponse {
  summary: {
    bets: number;
    settled: number;
    pending: number;
    unmatched: number;
    won: number;
    lost: number;
    push_or_void: number;
    staked?: number | null;
    profit?: number | null;
  };
  bets: SettledBet[];
  redacted: boolean;
  upgrade_url?: string | null;
}

/** A bet PropLine holds and settles for you (`trackBets`). */
export interface TrackedBet {
  /** Null when the bet was rejected (not stored). */
  bet_id: number | null;
  ref?: string | null;
  status: "open" | "settled" | "expired" | "rejected";
  result?: SettleResult | "expired" | null;
  /** Why a bet was rejected (the /bets/settle `unmatched` reasons). */
  reason?: string | null;
  stake?: number | null;
  price?: number | null;
  payout?: number | null;
  profit?: number | null;
  parlay: boolean;
  legs: SettledLeg[];
  created_at?: string | null;
  settled_at?: string | null;
  /** Set when an official stat correction changed the result. */
  regraded_at?: string | null;
}

export interface TrackedBetsResponse {
  bets: TrackedBet[];
  open_bets: number;
  open_bet_limit: number;
  /** False on plans without webhooks: read results with `listTrackedBets`. */
  push: boolean;
  next_before_id?: number | null;
}

/** Your record profile (`createRecord`, `getMyRecord`). */
export interface RecordProfile {
  handle: string;
  display_name: string;
  bio?: string | null;
  /** https://prop-line.com/record/{handle} */
  url: string;
  created_at?: string | null;
}

export interface RecordSummary {
  picks: number;
  won: number;
  lost: number;
  push_or_void: number;
  win_pct: number | null;
  units_staked: number;
  units_profit: number;
  roi_pct: number | null;
}

export interface RecordLeg {
  sport_key?: string | null;
  event_id?: number | null;
  /** "Away @ Home" as seen when the pick was placed. */
  event?: string | null;
  commence_time?: string | null;
  market?: string | null;
  selection?: string | null;
  side?: string | null;
  point?: number | null;
  team?: string | null;
  price?: number | null;
  /** Best price a carried book was showing when the pick was placed. */
  best_price_at_pick?: number | null;
  best_book_at_pick?: string | null;
  result?: string | null;
  actual_value?: number | null;
}

export interface RecordPick {
  pick_id: number;
  placed_at: string;
  starts_at: string;
  status: string;
  result: string;
  stake: number;
  parlay: boolean;
  profit?: number | null;
  settled_at?: string | null;
  regraded_at?: string | null;
  legs: RecordLeg[];
}

/** A tipster's public verified record (`getRecord`). */
export interface VerifiedRecord {
  handle: string;
  display_name: string;
  bio?: string | null;
  member_since?: string | null;
  first_pick_at?: string | null;
  all_time: RecordSummary;
  last_30_days: RecordSummary;
  /** Picks not graded yet. */
  pending: number;
  /** Picks hidden until their game starts. */
  not_yet_started: number;
  picks: RecordPick[];
  next_before_id?: number | null;
  generated_at: string;
}

/** Body of a `bet_settled` / `bet_regraded` webhook or stream event. */
export interface BetSettledEvent {
  event_type: "bet_settled" | "bet_regraded";
  bet_id: number;
  ref?: string | null;
  status: "settled" | "expired";
  result: SettleResult | "expired";
  /** Only on `bet_regraded`. */
  previous_result?: SettleResult | null;
  stake?: number | null;
  price?: number | null;
  payout?: number | null;
  profit?: number | null;
  parlay: boolean;
  legs: SettledLeg[];
  settled_at?: string | null;
  timestamp: string;
}

/**
 * One leg of a same-game parlay submitted to `priceSgp`, named exactly as
 * `/odds` names an outcome. Or pass `book_outcome_id` (from
 * `includeBookIds: true`), which overrides the other fields.
 */
export interface SgpLegInput {
  /** Market key as served by /odds, e.g. "h2h", "totals", "batter_1plus_hits". */
  market?: string | null;
  /** Outcome name: team name, "Over"/"Under", or the player for YES-only props. */
  name?: string | null;
  /** Outcome description (the player on a two-way prop); "" for game lines. */
  description?: string;
  /** Line exactly as served by /odds. Omit for h2h and YES-only props. */
  point?: number | null;
  /** Canonical period code (q1, h1, f5). Omit for full game. */
  period?: string | null;
  /**
   * For a TEAM total: the team, as /odds serves it in the market's `team`
   * field. Omit for the game total — a totals leg with no team matches the
   * team-less market only.
   */
  team?: string | null;
  /**
   * The book's own id from includeBookIds. Overrides the other fields. On
   * betonlineag / lowvig this is Sportcast's settlement id (MatchWinner_Home).
   */
  book_outcome_id?: string | null;
}

/** One leg as the book saw it, returned by `priceSgp`. */
export interface SgpLegQuote {
  index: number;
  market: string;
  name: string;
  description: string;
  point: number | null;
  period: string | null;
  /** The team a team total is scoped to, as /odds serves it; null for the game total. */
  team: string | null;
  book_outcome_id: string | null;
  /** The last price PropLine stored for this leg (American). */
  price: number | null;
  /** The single-leg price the book quoted in the same call — the live number. */
  book_price: number | null;
  accepted: boolean | null;
  /** The book's own refusal code when it would not take this leg in the slip. */
  failure_code?: string | null;
}

export interface SgpQuoteResponse {
  id: string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  bookmaker: string;
  bookmaker_title: string;
  legs: SgpLegQuote[];
  /** True when the book priced the FULL combination; null on the free tier. */
  quoted: boolean | null;
  /** The book's correlated parlay price (American). */
  sgp_price: number | null;
  sgp_price_decimal: number | null;
  /** Product of the live single-leg prices, as American odds. */
  independent_price: number | null;
  independent_price_decimal: number | null;
  /** sgp_price_decimal / independent_price_decimal. */
  correlation_factor: number | null;
  priced_at: string | null;
  redacted?: boolean;
  upgrade_url?: string | null;
}

/** One leg of a DraftKings Quick SGP. */
export interface QuickSgpLeg {
  /** DraftKings' own wording. */
  label: string;
  /** Null (with the fields below) when we do not carry the leg. */
  market: string | null;
  name: string | null;
  description: string | null;
  point: number | null;
  period: string | null;
  team: string | null;
  book_outcome_id: string;
  price: number | null;
}

/** A ready-made parlay DraftKings shows, at DraftKings' price. */
export interface QuickSgp {
  legs: QuickSgpLeg[];
  sgp_price: number | null;
  sgp_price_decimal: number | null;
  independent_price: number | null;
  independent_price_decimal: number | null;
  correlation_factor: number | null;
}

export interface QuickSgpsResponse {
  id: string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string | null;
  bookmaker: string;
  bookmaker_title: string;
  priced_at: string | null;
  count: number;
  /** Shortest price first. */
  parlays: QuickSgp[];
  /** Why there are none, when there are none. */
  reason: string | null;
  redacted: boolean;
  upgrade_url: string | null;
}

/** One book that could not quote the slip under `bookmaker: "all"`. */
export interface SgpBookError {
  bookmaker: string;
  bookmaker_title: string;
  /** The HTTP status the single-book call would have returned. */
  status: number;
  /** The error code from that call's body (e.g. "event_not_at_book"), if any. */
  error: string | null;
  detail: unknown;
}

/** Extra options for `priceSgp`. */
export interface SgpOptions {
  /** Add `estimates` (needs "all" or a comma list with draftkings). */
  includeEstimates?: boolean;
}

/**
 * PropLine's own ESTIMATE of a book's parlay price, NOT a price the book
 * quoted. `sgp_price` is null when there is none, and `reason` says why.
 */
export interface SgpEstimate {
  bookmaker: string;
  bookmaker_title: string;
  is_estimate: true;
  sgp_price: number | null;
  sgp_price_decimal: number | null;
  independent_price: number | null;
  independent_price_decimal: number | null;
  correlation_factor: number | null;
  books_used: string[];
  estimated_at: string | null;
  reason: string | null;
}

/**
 * `priceSgp(..., "all")`: every supported book quoted on the same legs.
 * `best_bookmaker` is the quoted book paying the most — on identical legs,
 * the one charging the smallest correlation reduction.
 */
export interface SgpMultiQuoteResponse {
  id: string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  /** "all", or the comma list of books that was asked for. */
  bookmaker: string;
  quotes: SgpQuoteResponse[];
  errors: SgpBookError[];
  best_bookmaker: string | null;
  /** Only with `includeEstimates`. Never counted in best_bookmaker. */
  estimates?: SgpEstimate[];
  redacted?: boolean;
  upgrade_url?: string | null;
}

export type InjuryStatusCode =
  | "out"
  | "doubtful"
  | "questionable"
  | "probable"
  | "day_to_day"
  | "injured_list"
  | "suspended"
  | "other";

export interface InjuredPlayer {
  player_name: string;
  /** Same id as odds outcomes; null where none can be matched. */
  player_id: string | null;
  /** null when only the NBA's official report lists the player. */
  espn_athlete_id: string | null;
  team: string | null;
  team_abbr: string | null;
  position: string | null;
  /** ESPN's wording, e.g. "Out", "Questionable", "15-Day-IL". */
  status: string;
  status_code: InjuryStatusCode;
  injury_type: string | null;
  body_part: string | null;
  detail: string | null;
  side: string | null;
  /** YYYY-MM-DD or null. */
  expected_return: string | null;
  /** When the current status began (when we first saw it). */
  status_since: string;
  /** ESPN's own update time. */
  source_updated_at: string | null;
  /** "espn", or "nba_official" for a player only the NBA's official report lists. */
  source?: string | null;
  /** ESPN's fantasy designation: "OUT", "GTD", "OFS", or null. */
  fantasy_status: string | null;
  /** Where `status` comes from. */
  status_source: "espn" | "nba_official" | null;
  /** NBA only: the NBA's official injury report designation, else null. */
  official_status: "Out" | "Doubtful" | "Questionable" | "Probable" | "Available" | null;
  official_reason: string | null;
  /** ISO time of the NBA official report itself. */
  official_report_at: string | null;
  /** ISO tip-off the official designation is for. */
  official_game_at: string | null;
}

export interface InjuryReport {
  sport: string;
  count: number;
  players: InjuredPlayer[];
}

export interface InjuryReportOptions {
  /** Team name or abbreviation, e.g. "KC". */
  team?: string;
  /** Comma-separated status codes, e.g. "out,questionable". */
  status?: string;
}

export interface InjuryStatusChange {
  player_name: string;
  player_id: string | null;
  espn_athlete_id: string | null;
  team: string | null;
  old_status: string | null;
  /** null when the player came off the report. */
  new_status: string | null;
  /** A status code, or "cleared" when the player came off the report. */
  new_status_code: InjuryStatusCode | "cleared";
  changed_at: string;
  source_updated_at: string | null;
  /** "espn", or "official" for an NBA official report change. */
  change_type: "espn" | "official";
  /** ISO time of the NBA official report (official changes only). */
  official_report_at: string | null;
}

export interface InjuryHistory {
  sport: string;
  days: number;
  count: number;
  /** True when the 2,000-row cap was hit. */
  truncated: boolean;
  changes: InjuryStatusChange[];
}

export interface InjuryHistoryOptions {
  /** 1-90 (default 7). */
  days?: number;
  /** Player name, case-insensitive substring. */
  player?: string;
}

export type SplitsMarket = "moneyline" | "spread" | "total";

/**
 * One side of a DraftKings game line. `handle_pct` / `bets_pct` are the
 * share of DraftKings Sportsbook's own customers' money and bet count on
 * this side (DraftKings customers only, not the whole market).
 */
export interface SplitSelection {
  selection: string;
  side: "home" | "away" | "draw" | "over" | "under" | null;
  /** Same id as `home_team_id` / `away_team_id`; null on totals and draws. */
  team_id: string | null;
  point: number | null;
  /** American odds. */
  price: number | null;
  handle_pct: number | null;
  bets_pct: number | null;
  last_change_at: string | null;
}

export interface SplitsGame {
  /** PropLine event id, or null when unmatched. */
  event_id: number | null;
  dk_event_id: string;
  home_team: string;
  away_team: string;
  home_team_id: string | null;
  away_team_id: string | null;
  commence_time: string | null;
  markets: Partial<Record<SplitsMarket, SplitSelection[]>>;
}

export interface SplitsResponse {
  sport: string;
  source: "draftkings";
  note: string;
  source_updated_at: string | null;
  fetched_at: string | null;
  count: number;
  games: SplitsGame[];
}

export interface SplitsOptions {
  /** PropLine event id. */
  eventId?: number;
  market?: SplitsMarket;
}

export interface SplitChange {
  event_id: number | null;
  dk_event_id: string;
  market: SplitsMarket;
  selection: string;
  side: "home" | "away" | "draw" | "over" | "under" | null;
  /** Same id as `home_team_id` / `away_team_id`; null on totals and draws. */
  team_id: string | null;
  point: number | null;
  price: number | null;
  handle_pct: number | null;
  bets_pct: number | null;
  changed_at: string;
  source_updated_at: string | null;
}

export interface SplitHistory {
  sport: string;
  source: "draftkings";
  note: string;
  count: number;
  truncated: boolean;
  /** Oldest first. */
  changes: SplitChange[];
}

/** One of `eventId` or `dkEventId` is required. */
export interface SplitHistoryOptions {
  eventId?: number;
  dkEventId?: string | number;
}

/** `active` is NHL only: dressed for the game, not the starting goalie. */
export type LineupRole = "starter" | "bench" | "active" | "inactive";
export type LineupStatus = "expected" | "confirmed";

export interface LineupPlayer {
  player_name: string;
  /** Same id as odds outcomes. */
  player_id: string | null;
  position: string | null;
  role: LineupRole;
  status: LineupStatus;
  /** When we first saw this role and status. Null on NBA games before 2026-11-22. */
  since: string | null;
}

export interface LineupTeam {
  team_abbr: string;
  team: string | null;
  home: boolean;
  /** "confirmed" once every listed player who is not inactive is confirmed. */
  status: LineupStatus;
  updated_at: string | null;
  /** Starters first. Bench and inactive players appear once confirmed. */
  players: LineupPlayer[];
}

export interface LineupGame {
  /** PropLine event id (same as /odds); null until a book lists the game. */
  event_id: number | null;
  /** US-Eastern game date, YYYY-MM-DD. */
  game_date: string;
  source_game_id: string;
  /** Away team first. */
  teams: LineupTeam[];
}

export interface LineupsResponse {
  sport: string;
  count: number;
  games: LineupGame[];
}

export interface LineupsOptions {
  /** Team name or abbreviation, e.g. "BOS". */
  team?: string;
  /** One game, past or current. */
  eventId?: number;
  /** A past game date, YYYY-MM-DD (US-Eastern). NBA goes back to 2023-10-24. */
  date?: string;
}

export interface PlayerIdsOptions {
  /** Team name or abbreviation, e.g. "BOS". */
  team?: string;
  /** Name substring, case-insensitive. */
  search?: string;
}

export interface PlayerIdRow {
  /** Our id, the same one on odds outcomes ("nba:{personId}"). */
  player_id: string;
  name: string;
  team: string | null;
  team_abbr: string | null;
  jersey: string | null;
  position: string | null;
  /** NBA only (absent on football_nfl rows). */
  nba_person_id?: string | null;
  /** Null unless team + name match exactly one ESPN athlete. */
  espn_athlete_id: string | null;
  updated_at: string;
}

export interface NbaPlayPlayer {
  player_id: string;
  nba_person_id: number | null;
  name: string | null;
  team: "home" | "away";
  team_tricode: string | null;
  jersey: string | null;
  position: string | null;
  starter: boolean;
  status: string | null;
  played: boolean;
}

export interface NbaPlay {
  id: number | null;
  order: number | null;
  period: number;
  period_type: string | null;
  clock: string | null;
  clock_seconds: number | null;
  elapsed_seconds: number | null;
  wall_time: string | null;
  type: string;
  sub_type: string | null;
  descriptor: string | null;
  qualifiers: string[];
  team: "home" | "away" | null;
  team_tricode: string | null;
  player_id: string | null;
  player_name: string | null;
  score_home: number | null;
  score_away: number | null;
  description: string | null;
  shot_result?: "made" | "missed" | null;
  points?: number;
  shot_distance?: number | null;
  x?: number | null;
  y?: number | null;
  free_throw_number?: number;
  free_throws_awarded?: number;
  assist_player_id?: string;
  block_player_id?: string;
  steal_player_id?: string;
  foul_drawn_player_id?: string;
  jump_ball_won_player_id?: string;
  jump_ball_lost_player_id?: string;
  jump_ball_recovered_player_id?: string;
  official_id?: number;
  shot_play_id?: number;
  on_court: { home: string[]; away: string[] };
}

export interface NbaPlaysResponse {
  event_id: string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  final: boolean;
  nba_game_id: string | null;
  game_status: string | null;
  periods: number;
  starters: { home: string[]; away: string[] };
  players: NbaPlayPlayer[];
  on_court_verified: boolean;
  on_court_mismatches: number;
  plays: NbaPlay[];
}

export interface EuroleaguePlay {
  id: number | null;
  order: number;
  period: number;
  period_type: "regular" | "overtime";
  clock: string | null;
  clock_seconds: number | null;
  elapsed_seconds: number | null;
  /** The league gives real time for shots only. */
  wall_time: string | null;
  type: string;
  sub_type: string | null;
  source_type: string | null;
  team: "home" | "away" | null;
  team_code: string | null;
  player_id: string | null;
  player_name: string | null;
  score_home: number;
  score_away: number;
  description: string | null;
  shot_result?: "made" | "missed";
  points?: number;
  x?: number | null;
  y?: number | null;
  zone?: string | null;
  fast_break?: boolean;
  second_chance?: boolean;
  off_turnover?: boolean;
  assist_player_id?: string;
  shot_play_id?: number | null;
  on_court: { home: string[]; away: string[] };
}

export interface EuroleaguePlaysResponse {
  event_id: string;
  sport_key: string;
  euroleague_game_code: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  final: boolean;
  fetched_at: string;
  periods: number;
  starters: { home: string[]; away: string[] };
  players: {
    player_id: string;
    euroleague_person_code: string;
    name: string;
    team: "home" | "away";
    team_code: string;
    jersey: string | null;
    starter: boolean;
    played: boolean;
  }[];
  on_court_verified: boolean;
  on_court_mismatches: number;
  plays: EuroleaguePlay[];
}

export interface SoccerMatchEvent {
  id: string | null;
  order: number | null;
  period: number | null;
  clock: string | null;
  clock_seconds: number | null;
  wall_time: string | null;
  type: string | null;
  type_text: string | null;
  team: "home" | "away" | null;
  player_id: string | null;
  player_name: string | null;
  participants: { player_id: string | null; role: string | null; name: string }[];
  description: string | null;
  scoring_play?: boolean;
  x?: number;
  y?: number;
  end_x?: number;
  end_y?: number;
  goal_y?: number;
}

export interface SoccerPlaysResponse {
  event_id: string;
  sport_key: string;
  espn_event_id: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  final: boolean;
  fetched_at: string;
  /** `key_events`: ESPN lists only goals, cards and substitutions here. */
  detail: "full" | "key_events";
  periods: number;
  players: {
    player_id: string;
    espn_athlete_id: number;
    name: string;
    team: "home" | "away";
    jersey: string | null;
    position: string | null;
    starter: boolean;
  }[];
  plays: SoccerMatchEvent[];
}

export interface NhlPlayPlayer {
  player_id: string;
  nhl_player_id: number;
  name: string;
  team: "home" | "away" | null;
  sweater: number | null;
  position: string | null;
}

export interface NhlStrength {
  away_goalie: number;
  away_skaters: number;
  home_skaters: number;
  home_goalie: number;
}

export interface NhlPlay {
  id: number | null;
  order: number | null;
  period: number;
  period_type: string | null;
  clock: string | null;
  clock_seconds: number | null;
  time_in_period: string | null;
  elapsed_seconds: number | null;
  type: string;
  team: "home" | "away" | null;
  player_id: string | null;
  score_home: number;
  score_away: number;
  strength: NhlStrength | null;
  situation_code: string | null;
  assist1_player_id?: string;
  assist2_player_id?: string;
  block_player_id?: string;
  goalie_in_net_id?: string;
  faceoff_loser_id?: string;
  hittee_player_id?: string;
  penalty_drawn_by_id?: string;
  served_by_player_id?: string;
  x?: number | null;
  y?: number | null;
  zone?: string;
  shot_type?: string | null;
  miss_reason?: string;
  penalty?: { type: string | null; name: string | null; minutes: number | null };
  stoppage_reason?: string;
  on_ice?: { home: string[]; away: string[] };
  on_ice_matches_strength?: boolean;
}

export interface NhlPlaysResponse {
  event_id: string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  final: boolean;
  nhl_game_id: number | null;
  game_state: string | null;
  periods: number;
  players: NhlPlayPlayer[];
  on_ice_available: boolean;
  on_ice_checked: number;
  on_ice_mismatches: number;
  on_ice_verified: boolean;
  plays: NhlPlay[];
}

export interface FootballSpot {
  down: number | null;
  distance: number | null;
  yard_line: number | null;
  yards_to_endzone: number | null;
  text: string | null;
}

export interface FootballPlay {
  id: string | null;
  sequence: number | null;
  period: number;
  clock: string | null;
  clock_seconds: number | null;
  elapsed_seconds: number | null;
  type: string | null;
  type_id: string | null;
  team: "home" | "away" | null;
  player_id: string | null;
  participants: { player_id: string; role: string; name: string | null }[];
  yards: number | null;
  scoring_play: boolean;
  score_value: number | null;
  is_penalty: boolean;
  is_turnover: boolean;
  score_home: number | null;
  score_away: number | null;
  start: FootballSpot | null;
  end: FootballSpot | null;
  description: string | null;
}

export interface FootballPlaysResponse {
  event_id: string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  final: boolean;
  espn_event_id: string;
  periods: number;
  players: {
    player_id: string;
    espn_athlete_id: number;
    name: string | null;
    team: "home" | "away" | null;
    team_abbr: string | null;
    jersey: string | null;
    position: string | null;
  }[];
  plays: FootballPlay[];
}

/** One thing inside an at-bat: a pitch, pickoff, steal, mound visit, substitution... */
export interface MlbPlayEvent {
  index: number;
  id: string | null;
  type: string | null;
  wall_time: string | null;
  end_time: string | null;
  description: string | null;
  balls: number | null;
  strikes: number | null;
  outs: number | null;
  player_id?: string;
  score_home?: number | null;
  score_away?: number | null;
  scoring_play?: boolean;
  pitch_number?: number | null;
  call_code?: string | null;
  pitch_type?: string | null;
  pitch_name?: string | null;
  start_speed?: number | null;
  end_speed?: number | null;
  spin_rate?: number | null;
  zone?: number | null;
  plate_x?: number | null;
  plate_z?: number | null;
  is_strike?: boolean;
  is_ball?: boolean;
  in_play?: boolean;
  hit?: {
    launch_speed: number | null;
    launch_angle: number | null;
    distance: number | null;
    trajectory: string | null;
    location: string | null;
    x: number | null;
    y: number | null;
  };
}

/** One plate appearance. `period` is the inning. */
export interface MlbPlay {
  id: number;
  order: number;
  period: number;
  half: "top" | "bottom";
  wall_time: string | null;
  end_time: string | null;
  type: string | null;
  event: string | null;
  description: string | null;
  complete: boolean;
  team: "home" | "away";
  player_id: string | null;
  player_name: string | null;
  pitcher_id: string | null;
  pitcher_name: string | null;
  bat_side: string | null;
  pitch_hand: string | null;
  balls: number | null;
  strikes: number | null;
  outs: number | null;
  rbi: number | null;
  scoring_play: boolean;
  score_home: number | null;
  score_away: number | null;
  bases: { first: string | null; second: string | null; third: string | null };
  runners: {
    player_id: string | null;
    start: string | null;
    end: string | null;
    is_out: boolean;
    out_base: string | null;
    scored: boolean;
    rbi: boolean;
    earned: boolean;
    type: string | null;
    event_index: number | null;
  }[];
  events: MlbPlayEvent[];
}

export interface MlbPlaysResponse {
  event_id: string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  final: boolean;
  fetched_at: string;
  mlb_game_pk: number;
  game_state: string | null;
  periods: number;
  players: {
    player_id: string;
    mlb_player_id: number;
    name: string | null;
    team: "home" | "away";
    team_abbr: string | null;
    jersey: string | null;
    position: string | null;
    batting_order: number | null;
    starter: boolean;
  }[];
  plays: MlbPlay[];
}

export interface TeamRow {
  team_key: string;
  name: string;
  team_id: string;
  logo_url: string | null;
}

export interface TeamsResponse {
  sport: string;
  count: number;
  teams: TeamRow[];
}

export interface StandingsRow {
  team: string;
  team_key: string | null;
  team_id: string | null;
  abbreviation: string | null;
  conference: string | null;
  division: string | null;
  rank: number | null;
  playoff_seed: number | null;
  games_played: number;
  wins: number;
  losses: number;
  ties: number | null;
  overtime_losses: number | null;
  points: number | null;
  win_pct: number | null;
  games_behind: number | null;
  points_for: number | null;
  points_against: number | null;
  point_differential: number | null;
  streak: string | null;
  home_record: string | null;
  road_record: string | null;
  conference_record: string | null;
  division_record: string | null;
  last_ten: string | null;
}

export interface StandingsResponse {
  sport: string;
  season: string | null;
  updated_at: string;
  count: number;
  teams: StandingsRow[];
}

export interface PlayerSeasonSplit {
  games: number;
  averages: Record<string, number>;
  rates: Record<string, number>;
}

export interface PlayerSeasonStatsResponse {
  player_name: string;
  player_id: string | null;
  sport_key: string;
  season: string | null;
  season_type: string;
  opponent: string | null;
  teams: string[];
  games: number;
  averages: Record<string, number>;
  totals: Record<string, number>;
  /** Real season rates from summed parts: fg_pct, ops, era, ... */
  rates: Record<string, number>;
  /** Only the stats recorded in fewer games than `games`. */
  stat_games: Record<string, number>;
  splits: Partial<Record<"home" | "away" | "last_5" | "last_10", PlayerSeasonSplit>>;
}

export interface PlayerIdsResponse {
  sport: string;
  count: number;
  espn_matched: number;
  updated_at: string | null;
  players: PlayerIdRow[];
}

export interface LineupChange {
  event_id: number | null;
  game_date: string;
  team_abbr: string;
  team: string | null;
  player_name: string;
  player_id: string | null;
  position: string | null;
  /** null when the player is first listed. */
  old_role: LineupRole | null;
  /** null when the player is dropped from the lineup. */
  new_role: LineupRole | null;
  old_status: LineupStatus | null;
  new_status: LineupStatus | null;
  changed_at: string;
  source_updated_at: string | null;
}

export interface LineupHistory {
  sport: string;
  days: number;
  count: number;
  /** True when the 2,000-row cap was hit. */
  truncated: boolean;
  changes: LineupChange[];
}

export interface LineupHistoryOptions {
  /** 1-90 (default 7). */
  days?: number;
  /** Player name, case-insensitive substring. */
  player?: string;
  eventId?: number;
}

/** One parlay leg for `priceParlay`. */
export interface ParlayLegInput {
  sport_key: string;
  event_id: number;
  market: string;
  selection: string;
  side?: string | null;
  point?: number | null;
  team?: string | null;
  price?: number | null;
}

export interface ParlayLegPriced extends ParlayLegInput {
  matched: boolean;
  reason?: string | null;
  fair_prob?: number | null;
  fair_price?: number | null;
  fair_source?: string | null;
  best_price?: number | null;
  best_book?: string | null;
  ev_pct?: number | null;
  same_game: boolean;
}

export interface ParlayPriceResponse {
  priced: boolean;
  reason?: string | null;
  fair_prob?: number | null;
  fair_price?: number | null;
  best_legs_price?: number | null;
  books: { bookmaker: string; price: number; ev_pct: number }[];
  offered_price?: number | null;
  offered_ev_pct?: number | null;
  same_game: boolean;
  devig_method: string;
  legs: ParlayLegPriced[];
  redacted: boolean;
  upgrade_url?: string | null;
}

/** One leg of `quoteParlay`: which game, then the leg as `priceSgp` takes it. */
export interface TicketLegInput extends SgpLegInput {
  sport_key: string;
  /** Legs that share one are a same-game group. */
  event_id: number | string;
}

export interface TicketLegQuote extends SgpLegQuote {
  sport_key: string;
  event_id: string;
}

/** One book's own answer for the whole ticket. */
export interface TicketQuote {
  bookmaker: string;
  bookmaker_title: string;
  /** False: the book will not take this ticket. Null on the free tier. */
  quoted: boolean | null;
  price: number | null;
  price_decimal: number | null;
  source: "book_quote";
  /** The single-leg prices multiplied, for comparison. */
  independent_price: number | null;
  independent_price_decimal: number | null;
  /** When the book answered (UTC). */
  priced_at: string | null;
  age_seconds: number | null;
  /** True when this is a stored answer (the same ticket is shared for 15s). */
  cached: boolean | null;
  /** The book's own expiry. Only Novig sends one. */
  expires_at: string | null;
  legs: TicketLegQuote[];
}

export interface ParlayQuoteOptions {
  /** Oldest stored quote you accept, 2-15 seconds. */
  maxQuoteAge?: number;
}

export interface ParlayQuoteResponse {
  /** The book, or "all". */
  bookmaker: string;
  events: {
    event_id: string;
    sport_key: string;
    home_team: string;
    away_team: string;
    commence_time: string;
    /** Positions in the legs you sent. */
    legs: number[];
  }[];
  /** The events with two or more legs. */
  same_game_groups: { event_id: string; legs: number[] }[];
  quotes: TicketQuote[];
  errors: SgpBookError[];
  best_bookmaker: string | null;
  redacted: boolean;
  upgrade_url?: string | null;
}

export interface IdLookupResponse {
  events: Array<EventIds & {
    query: string;
    sport_key: string;
    status: string;
    completed: boolean;
    home_score: number | null;
    away_score: number | null;
    /** Name lookups only: minutes between this event's kickoff and the one asked for. */
    kickoff_delta_minutes?: number;
  }>;
  /** Name lookups only: more than one event matched. */
  ambiguous?: boolean;
  not_found: string[];
}

export interface RefereeNextMatch {
  event_id: string;
  commence_time: string;
  home_team: string;
  away_team: string;
}

export interface RefereeSummary {
  referee: string;
  /** Graded matches. */
  matches: number;
  yellow_cards: number;
  red_cards: number;
  yellow_cards_per_match: number | null;
  red_cards_per_match: number | null;
  cards_per_match: number | null;
  last_match: string | null;
  /** Next appointment, or null. */
  next_match: RefereeNextMatch | null;
}

export interface RefereesResponse {
  sport: string;
  count: number;
  referees: RefereeSummary[];
}

export interface RefereesOptions {
  /** Referee name substring. */
  search?: string;
  /** YYYY-MM-DD. */
  since?: string;
  /** YYYY-MM-DD. */
  until?: string;
}

export interface RefereeMatch {
  referee: string;
  event_id: string;
  commence_time: string;
  status: string | null;
  home_team: string;
  away_team: string;
  home_score: number | null;
  away_score: number | null;
  /** null until the match is graded. */
  yellow_cards: number | null;
  red_cards: number | null;
  home_yellow_cards: number | null;
  home_red_cards: number | null;
  away_yellow_cards: number | null;
  away_red_cards: number | null;
}

/** The summary fields, with `matches` replaced by the match list. */
export interface RefereeMatchesResponse extends Omit<RefereeSummary, "matches"> {
  sport: string;
  /** All matches held for this referee (graded + upcoming). */
  match_count: number;
  matches: RefereeMatch[];
}

export interface RefereeMatchesOptions {
  /** YYYY-MM-DD. */
  since?: string;
  /** YYYY-MM-DD. */
  until?: string;
  /** 1-500 (default 100). */
  limit?: number;
}

export interface MarketCoverageEntry {
  market: string;
  /** Period code (q1, h1, ...), null for full game. */
  period: string | null;
  /** Games in the window this book prices the market on. */
  events: number;
  /** Market rows (alt lines count separately). */
  markets: number;
  last_update: string | null;
}

export interface MarketCoverageBook {
  key: string;
  title: string;
  /** Games in the window this book has any market on. */
  events: number;
  prop_market_count: number;
  game_lines: MarketCoverageEntry[];
  props: MarketCoverageEntry[];
}

export interface MarketCoverageResponse {
  sport_key: string;
  days: number;
  /** Games in the window. */
  events: number;
  bookmakers: MarketCoverageBook[];
}

export interface MarketCoverageOptions {
  /** 1-7 (default 3). */
  days?: number;
  /** Include quarter / half / inning markets (default false). */
  periods?: boolean;
}

export interface HistoryCoverageBook {
  key: string;
  title: string;
  /** YYYY-MM-DD kickoff dates. */
  history_start: string | null;
  game_lines_start: string | null;
  props_start: string | null;
  latest_event: string | null;
  events: number;
  retired: boolean;
}

export interface HistoryCoverageResponse {
  sport_key: string;
  bookmakers: HistoryCoverageBook[];
}

/** A shareable bet slip (POST /v1/slips). */
export interface BetSlipLink {
  slip_id: string;
  url: string;
  title: string | null;
  bet_ids: number[];
  created_at: string | null;
}

export interface BetSlipLeg {
  sport_key: string | null;
  event_id: number | null;
  event: string | null;
  market: string | null;
  selection: string | null;
  side: string | null;
  point: number | null;
  period: string | null;
  team: string | null;
  bookmaker: string | null;
  price: number | null;
  result: string | null;
  actual_value: number | null;
  game: {
    status: string;
    home_team: string;
    away_team: string;
    home_score: number | null;
    away_score: number | null;
    period: string | null;
    clock: string | null;
    commence_time: string | null;
  } | null;
  progress: {
    kind: "player" | "total";
    stat_type: string;
    stat_label: string;
    value: number;
    line: number | null;
  } | null;
}

/** A shared slip with live status (GET /v1/slips/{slip_id}). */
export interface BetSlip {
  slip_id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
  summary: {
    bets: number;
    open: number;
    won: number;
    lost: number;
    push_or_void: number;
    staked: number;
    to_win: number;
    profit: number;
  };
  bets: Array<{
    status: string;
    result: string | null;
    stake: number | null;
    price: number | null;
    to_win: number | null;
    payout: number | null;
    profit: number | null;
    parlay: boolean;
    settled_at: string | null;
    legs: BetSlipLeg[];
  }>;
}
