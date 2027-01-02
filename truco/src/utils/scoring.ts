import {
  MAX_SCORE,
  BUENAS_THRESHOLD,
  FALTA_ENVIDO_PICAPICA,
  PICAPICA_START,
  picaPicaPairs,
  type RoundMode,
  type Match,
  type ScoreEvent,
  type Player,
} from '@/types/game'

export function isInBuenas(score: number): boolean {
  return score >= BUENAS_THRESHOLD
}

export function splitScore(score: number) {
  if (score <= BUENAS_THRESHOLD) return { malas: score, buenas: 0 }
  return { malas: BUENAS_THRESHOLD, buenas: score - BUENAS_THRESHOLD }
}

export function detectRoundMode(scoreA: number, scoreB: number): RoundMode {
  const max = Math.max(scoreA, scoreB)
  const min = Math.min(scoreA, scoreB)
  if (max >= PICAPICA_START && min < BUENAS_THRESHOLD && max < BUENAS_THRESHOLD) {
    return 'picapica'
  }
  return 'redondo'
}

export function calcFaltaEnvido(
  loserScore: number,
  winnerScore: number,
  roundMode: RoundMode,
): number {
  if (roundMode === 'picapica') return FALTA_ENVIDO_PICAPICA
  // Canon: falta envido is worth what the LEADING team needs to finish.
  // If both teams are still in malas, the target is buenas (15); as soon
  // as either team has crossed into buenas, the target is the match (30).
  const leader = Math.max(loserScore, winnerScore)
  const eitherInBuenas = isInBuenas(loserScore) || isInBuenas(winnerScore)
  const target = eitherInBuenas ? MAX_SCORE : BUENAS_THRESHOLD
  return Math.max(target - leader, 1)
}

export function addPoints(current: number, points: number): number {
  return Math.min(current + points, MAX_SCORE)
}

// ─── Sequía (scoring drought) ─────────────────────────────────

// Rounds a team has to go without scoring before the table starts
// noticing. Three is the point where someone says something.
export const SEQUIA_ROUNDS = 3

/**
 * How many rounds have gone by since `team` last put a point on the
 * board. Counts back from the most recent event and stops the moment
 * that team scored, so it resets to 0 as soon as they get on it.
 *
 * Only positive-point events count as a round: a manual −1 is the
 * scorer fixing a mistake, not a hand anybody played.
 */
export function dryRounds(events: ScoreEvent[], team: 'A' | 'B'): number {
  let rounds = 0
  for (let i = events.length - 1; i >= 0; i--) {
    const ev = events[i]
    if (ev.points <= 0) continue
    if (ev.team === team) break
    rounds++
  }
  return rounds
}

// ─── Puntos de liga ───────────────────────────────────────────
//
// Table standings, separate from the points scored inside a match.
// Turning up and losing is still worth something, so every finished
// match pays out:
//
//   1  played
//   2  won
//   3  won while the other side never left malas
//
// These are tiers, not a running total — a win pays 2 instead of 1,
// not on top of it. The 3-point tier keys off BUENAS_THRESHOLD rather
// than a loose number: holding a team under 15 means they never made
// it to buenas, which is the blowout the table already has a word for.
export const LEAGUE_POINTS = {
  played: 1,
  won: 2,
  blowout: 3,
} as const

/** What one finished match paid a player. */
export function leaguePointsFor(won: boolean, opponentScore: number): number {
  if (!won) return LEAGUE_POINTS.played
  return opponentScore <= BUENAS_THRESHOLD ? LEAGUE_POINTS.blowout : LEAGUE_POINTS.won
}

// ─── Stats ────────────────────────────────────────────────────

export interface PlayerStats {
  playerId: string
  matches: number
  wins: number
  losses: number
  winRate: number
  /** League-table points: 1 played / 2 won / 3 won by a blowout. */
  points: number
  pointsFor: number
  pointsAgainst: number
  longestStreak: number
  currentStreak: { kind: 'W' | 'L'; count: number } | null
  recentForm: ('W' | 'L')[]
}

export function computePlayerStats(playerId: string, matches: Match[]): PlayerStats {
  const finished = matches.filter((m) => m.winner !== null && !m.abandoned)
  // Order from oldest to newest for streak math
  const ordered = [...finished].sort((a, b) => a.startedAt - b.startedAt)

  let wins = 0
  let losses = 0
  let points = 0
  let pointsFor = 0
  let pointsAgainst = 0
  let longestStreak = 0
  let currentStreakKind: 'W' | 'L' | null = null
  let currentStreakCount = 0
  const form: ('W' | 'L')[] = []

  for (const m of ordered) {
    const onA = m.teamA.playerIds.includes(playerId)
    const onB = m.teamB.playerIds.includes(playerId)
    if (!onA && !onB) continue

    const won = (onA && m.winner === 'A') || (onB && m.winner === 'B')
    const my = onA ? m.scoreA : m.scoreB
    const their = onA ? m.scoreB : m.scoreA
    pointsFor += my
    pointsAgainst += their
    points += leaguePointsFor(won, their)

    if (won) wins++
    else losses++
    form.push(won ? 'W' : 'L')

    const kind: 'W' | 'L' = won ? 'W' : 'L'
    if (currentStreakKind === kind) currentStreakCount++
    else { currentStreakKind = kind; currentStreakCount = 1 }
    if (currentStreakCount > longestStreak) longestStreak = currentStreakCount
  }

  const totalMatches = wins + losses
  return {
    playerId,
    matches: totalMatches,
    wins,
    losses,
    winRate: totalMatches > 0 ? wins / totalMatches : 0,
    points,
    pointsFor,
    pointsAgainst,
    longestStreak,
    currentStreak:
      currentStreakKind && currentStreakCount > 0
        ? { kind: currentStreakKind, count: currentStreakCount }
        : null,
    recentForm: form.slice(-5),
  }
}

/** Columns the standings table can be ordered by. */
export type LeaderboardSort = 'points' | 'winRate' | 'matches' | 'wins'

export function leaderboard(roster: Player[], matches: Match[]): PlayerStats[] {
  return sortLeaderboard(
    roster.map((p) => computePlayerStats(p.id, matches)).filter((s) => s.matches > 0),
    'winRate',
    'desc',
  )
}

/**
 * Order the standings. Kept pure and separate from `leaderboard` so the
 * table can re-sort on tap without recomputing every player's stats.
 *
 * Ties always fall through to the same chain — points, then win rate,
 * then matches played — so two players level on the sorted column keep
 * a stable, meaningful order rather than whatever the roster happened
 * to be in. The chain is skipped for whichever column is being sorted,
 * since it has already been compared.
 */
export function sortLeaderboard(
  rows: PlayerStats[],
  key: LeaderboardSort,
  dir: 'asc' | 'desc' = 'desc',
): PlayerStats[] {
  const flip = dir === 'asc' ? -1 : 1
  return [...rows].sort((a, b) => {
    const primary = (b[key] - a[key]) * flip
    if (primary !== 0) return primary
    if (key !== 'points' && b.points !== a.points) return b.points - a.points
    if (key !== 'winRate' && b.winRate !== a.winRate) return b.winRate - a.winRate
    if (key !== 'matches' && b.matches !== a.matches) return b.matches - a.matches
    return 0
  })
}

// ─── Season progress ──────────────────────────────────────────
//
// League points accumulated over the season, one running total per
// player, sampled after every finished match. Players who sat a match
// out carry their previous total forward — a flat segment, which is
// the honest shape: you don't gain ground on a night you didn't play,
// but you don't lose it either.
//
// Every series is sampled at the same points so the lines are directly
// comparable, which is the whole reason to draw them together.

export interface SeasonSeries {
  playerId: string
  /** Running points total after each match in `timeline`. */
  values: number[]
}

export interface SeasonProgress {
  /** Finished matches, oldest first — the x axis. */
  timeline: Match[]
  series: SeasonSeries[]
  /** Highest total any player reaches, for scaling the y axis. */
  max: number
}

export function seasonProgress(roster: Player[], matches: Match[]): SeasonProgress {
  const timeline = matches
    .filter((m) => m.winner !== null && !m.abandoned)
    .sort((a, b) => a.startedAt - b.startedAt)

  const series: SeasonSeries[] = []
  let max = 0

  for (const p of roster) {
    let running = 0
    let played = false
    const values: number[] = []
    for (const m of timeline) {
      const onA = m.teamA.playerIds.includes(p.id)
      const onB = m.teamB.playerIds.includes(p.id)
      if (onA || onB) {
        played = true
        const won = (onA && m.winner === 'A') || (onB && m.winner === 'B')
        running += leaguePointsFor(won, onA ? m.scoreB : m.scoreA)
      }
      values.push(running)
    }
    // Someone who never played would draw a flat line along zero and
    // say nothing, so they're left off.
    if (!played) continue
    series.push({ playerId: p.id, values })
    if (running > max) max = running
  }

  return { timeline, series, max }
}

// ─── Temporadas ──────────────────────────────────────────────
//
// A season is a calendar year, read off when each match started, in the
// phone's own time zone. Nothing is stored: the table "restarts" on 1
// January because 2027's view simply holds no 2026 matches, and every
// past season stays exactly as it finished, one tap away.

export function seasonOf(m: Match): number {
  return new Date(m.startedAt).getFullYear()
}

export function currentSeason(now: number = Date.now()): number {
  return new Date(now).getFullYear()
}

// ─── Revancha (have these teams met before?) ─────────────────
//
// Shown while the teams are being made: if the exact two line-ups on
// screen have played each other before, how that has gone. A team is
// a set of people, not a name — every team in this app is called
// "Nosotros" or "Ellos", so names would match everything — and not a
// side either: whoever was Team B last week may well be Team A
// tonight. So meetings are found by comparing the two sets of players
// in either orientation, and each result is turned round to read from
// tonight's sides.

export interface Meeting {
  id: string
  /** When it was played. */
  at: number
  /** Scores and winner from tonight's orientation: A is tonight's A. */
  scoreA: number
  scoreB: number
  winner: 'A' | 'B'
}

export interface TeamRecord {
  matches: number
  wins: number
}

export interface MatchupHistory {
  /** These exact two teams against each other, newest first. */
  meetings: Meeting[]
  winsA: number
  winsB: number
  /** Each line-up's record as a unit, against anybody. */
  teamA: TeamRecord
  teamB: TeamRecord
}

function sameSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  const s = new Set(a)
  return b.every((id) => s.has(id))
}

export function matchupHistory(aIds: string[], bIds: string[], matches: Match[]): MatchupHistory {
  const meetings: Meeting[] = []
  const teamA: TeamRecord = { matches: 0, wins: 0 }
  const teamB: TeamRecord = { matches: 0, wins: 0 }
  if (aIds.length === 0 || bIds.length === 0) {
    return { meetings, winsA: 0, winsB: 0, teamA, teamB }
  }

  for (const m of matches) {
    if (m.winner === null || m.abandoned) continue
    const pa = m.teamA.playerIds
    const pb = m.teamB.playerIds

    // Each line-up as a unit, on whichever side it sat.
    for (const [ids, rec] of [[aIds, teamA], [bIds, teamB]] as const) {
      if (sameSet(ids, pa)) { rec.matches++; if (m.winner === 'A') rec.wins++ }
      else if (sameSet(ids, pb)) { rec.matches++; if (m.winner === 'B') rec.wins++ }
    }

    // The two of them against each other, either way round.
    const straight = sameSet(aIds, pa) && sameSet(bIds, pb)
    const flipped = sameSet(aIds, pb) && sameSet(bIds, pa)
    if (!straight && !flipped) continue
    const winner: 'A' | 'B' = straight ? m.winner : m.winner === 'A' ? 'B' : 'A'
    meetings.push({
      id: m.id,
      at: m.finishedAt ?? m.startedAt,
      scoreA: straight ? m.scoreA : m.scoreB,
      scoreB: straight ? m.scoreB : m.scoreA,
      winner,
    })
  }

  meetings.sort((x, y) => y.at - x.at)
  return {
    meetings,
    winsA: meetings.filter((x) => x.winner === 'A').length,
    winsB: meetings.filter((x) => x.winner === 'B').length,
    teamA,
    teamB,
  }
}

// ─── Chances (who's likely to win tonight) ───────────────────
//
// A percentage for each side, built from every player's own win rate,
// so it exists for any line-up -- including two teams that have never
// met, which is most of them.
//
//   1. Each player's win rate, pulled toward 50% as if they'd also
//      played WIN_PRIOR_GAMES games and won half. A 2-0 newcomer reads
//      as 58%, not 100%; someone 30-10 stays near their real 75%.
//   2. A team's strength is the average of its players'.
//   3. The two strengths become one head-to-head chance with log5, the
//      formula baseball uses to turn two win rates into the odds of one
//      beating the other. Level teams come out 50/50.
//
// Be honest about what this is. Replayed over the league's first 57
// matches, predicting each from only the games before it, the side
// this favours won less than half the time: truco is mostly the deal,
// and line-ups reshuffle every week. The pull toward 50% is what keeps
// it from being confidently wrong -- most matchups land within a few
// points of even -- and it will spread out on its own if real gaps in
// skill show up as the season grows.

/** Imaginary 50% games added to every player's record. */
export const WIN_PRIOR_GAMES = 10

export interface WinChance {
  /** Chance tonight's A wins, 0..1. B's is 1 - a. */
  a: number
  b: number
  /** False when nobody on either side has finished a match yet. */
  known: boolean
}

export function winChance(aIds: string[], bIds: string[], matches: Match[]): WinChance {
  const wins = new Map<string, number>()
  const games = new Map<string, number>()
  for (const m of matches) {
    if (m.winner === null || m.abandoned) continue
    for (const [ids, side] of [[m.teamA.playerIds, 'A'], [m.teamB.playerIds, 'B']] as const) {
      for (const id of ids) {
        games.set(id, (games.get(id) ?? 0) + 1)
        if (m.winner === side) wins.set(id, (wins.get(id) ?? 0) + 1)
      }
    }
  }
  const known = [...aIds, ...bIds].some((id) => (games.get(id) ?? 0) > 0)
  const rate = (id: string) =>
    ((wins.get(id) ?? 0) + 0.5 * WIN_PRIOR_GAMES) / ((games.get(id) ?? 0) + WIN_PRIOR_GAMES)
  const strength = (ids: string[]) =>
    ids.length ? ids.reduce((s, id) => s + rate(id), 0) / ids.length : 0.5

  const sa = strength(aIds)
  const sb = strength(bIds)
  const a = (sa * (1 - sb)) / (sa * (1 - sb) + sb * (1 - sa))
  return { a, b: 1 - a, known }
}

// ─── Compañeros (who you win with) ───────────────────────────
//
// The other half of Duelos. A duel is the player across the table
// from you; a compañero is anyone who was on your side, and you
// share every result with them.
//
// Deliberately rate, not raw wins. "Who do I win most matches with"
// answered by count just names whoever you've played most — the
// person you've sat beside thirty times beats the one you're 4-0
// with every time. The rate is the interesting answer, and the
// record is shown beside it so a lopsided sample is visible.
//
// Worth knowing when reading it: in a 3v3 there is always a third
// player on your side, so a pairing's record carries their results
// too. This finds who you tend to win alongside, not proof that one
// person is the cause.

/**
 * Matches two players must have played together before their record
 * is ranked. One game together makes a 100% partner out of anybody,
 * which would make "mejor compañero" meaningless in exactly the week
 * it gets read most. Three is where the app already draws the line
 * for a drought, and it stays reachable early in a season.
 */
export const MIN_TOGETHER = 3

export interface Partner {
  playerId: string
  matches: number
  wins: number
  losses: number
  winRate: number
}

/** Everyone who has been on `playerId`'s side, best rate first. */
export function partnersFor(playerId: string, matches: Match[]): Partner[] {
  const map = new Map<string, Partner>()
  for (const m of matches) {
    if (m.winner === null || m.abandoned) continue
    const onA = m.teamA.playerIds.includes(playerId)
    const onB = m.teamB.playerIds.includes(playerId)
    if (!onA && !onB) continue
    const won = (onA && m.winner === 'A') || (onB && m.winner === 'B')
    for (const id of (onA ? m.teamA : m.teamB).playerIds) {
      if (id === playerId) continue
      let p = map.get(id)
      if (!p) {
        p = { playerId: id, matches: 0, wins: 0, losses: 0, winRate: 0 }
        map.set(id, p)
      }
      p.matches++
      if (won) p.wins++
      else p.losses++
    }
  }
  const out = [...map.values()]
  for (const p of out) p.winRate = p.matches > 0 ? p.wins / p.matches : 0
  // Rate first; more games breaks a tie, since it's the firmer number.
  return out.sort((a, b) => b.winRate - a.winRate || b.matches - a.matches)
}

export interface PartnerExtremes {
  best: Partner | null
  worst: Partner | null
  /** Partners who cleared MIN_TOGETHER. */
  ranked: Partner[]
  /** Everyone who has ever been on their side, threshold or not. */
  total: number
}

export function partnerExtremes(playerId: string, matches: Match[]): PartnerExtremes {
  const all = partnersFor(playerId, matches)
  const ranked = all.filter((p) => p.matches >= MIN_TOGETHER)
  const best = ranked[0] ?? null
  const worst = ranked[ranked.length - 1] ?? null
  // Two names only mean something if they differ. With one qualifying
  // partner, or with everyone on the same record, calling one "best"
  // and another "worst" invents a gap that isn't in the data.
  const spread = best && worst && best !== worst && best.winRate > worst.winRate
  return {
    best: spread ? best : null,
    worst: spread ? worst : null,
    ranked,
    total: all.length,
  }
}

// ─── Duelos (pica pica head-to-head) ─────────────────────────
//
// For every finished match that has a `seats` array (3v3 only),
// each "across-the-table" pair contributes one duel result. Pairs
// are stored with playerIds sorted lexicographically so the same
// (X, Y) and (Y, X) collapse into a single entry; wins are tallied
// against the pair, not against a side.

export interface Duel {
  // Lexicographically sorted so the pair key is stable. `winsA` is
  // wins by `playerIdA`; `winsB` by `playerIdB`.
  playerIdA: string
  playerIdB: string
  matches: number
  winsA: number
  winsB: number
}

export function duels(matches: Match[]): Duel[] {
  const map = new Map<string, Duel>()
  for (const m of matches) {
    if (!m.winner || m.abandoned) continue
    const pairs = picaPicaPairs(m.seats)
    if (!pairs) continue
    for (const [aId, bId] of pairs) {
      // picaPicaPairs returns [teamA_id, teamB_id] tuples. Sort to
      // make the map key order-independent, then remember which slot
      // each ended up in so winsA / winsB credit the right player.
      const [first, second] = [aId, bId].sort()
      const key = first + ':' + second
      const teamAWon = m.winner === 'A'
      // `aId` is the player on Team A in this match's pairing.
      const aPlayerInFirstSlot = first === aId
      let d = map.get(key)
      if (!d) {
        d = { playerIdA: first, playerIdB: second, matches: 0, winsA: 0, winsB: 0 }
        map.set(key, d)
      }
      d.matches++
      // Credit the win to whichever slot the winning side's player is in.
      if (teamAWon ? aPlayerInFirstSlot : !aPlayerInFirstSlot) d.winsA++
      else d.winsB++
    }
  }
  return Array.from(map.values()).sort((x, y) => {
    if (y.matches !== x.matches) return y.matches - x.matches
    // Tie-break by total wins difference (more decisive duels first).
    return Math.abs(y.winsA - y.winsB) - Math.abs(x.winsA - x.winsB)
  })
}

// ─── Reducers ─────────────────────────────────────────────────

export function applyEvent(match: Match, ev: ScoreEvent): Match {
  const newScores =
    ev.team === 'A'
      ? { a: addPoints(match.scoreA, ev.points), b: match.scoreB }
      : { a: match.scoreA, b: addPoints(match.scoreB, ev.points) }

  const finished = newScores.a >= MAX_SCORE || newScores.b >= MAX_SCORE
  const winner: 'A' | 'B' | null = finished
    ? newScores.a >= MAX_SCORE
      ? 'A'
      : 'B'
    : null

  return {
    ...match,
    scoreA: newScores.a,
    scoreB: newScores.b,
    events: [...match.events, ev],
    winner,
    finishedAt: finished ? Date.now() : null,
  }
}

export function undoLastEvent(match: Match): Match {
  if (match.events.length === 0) return match
  const last = match.events[match.events.length - 1]
  const newScores =
    last.team === 'A'
      ? { a: Math.max(0, match.scoreA - last.points), b: match.scoreB }
      : { a: match.scoreA, b: Math.max(0, match.scoreB - last.points) }
  return {
    ...match,
    scoreA: newScores.a,
    scoreB: newScores.b,
    events: match.events.slice(0, -1),
    winner: null,
    finishedAt: null,
  }
}
