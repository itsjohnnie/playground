import { motion } from 'framer-motion'
import type { Match } from '@/types/game'
import { matchupHistory, winChance, type TeamRecord, type WinChance } from '@/utils/scoring'

/**
 * While the teams are being made: have these two line-ups met before?
 *
 * Renders nothing at all for a pairing with no past, so a fresh
 * line-up costs the team builder no space. When they have met, the
 * head-to-head leads and the last few results sit under it. Either way
 * each side's record as that exact group, against anyone, closes the
 * card.
 */

// Enough to show a streak without turning the builder into Historial.
const RECENT = 3

const DATE_FMT = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' })

export function MatchupHistory({
  teamA, teamB, nameA, nameB, matches,
}: {
  teamA: string[]
  teamB: string[]
  nameA: string
  nameB: string
  matches: Match[]
}) {
  const h = matchupHistory(teamA, teamB, matches)
  const odds = winChance(teamA, teamB, matches)
  const met = h.meetings.length > 0
  const pairs = h.teamA.matches > 0 || h.teamB.matches > 0
  // The odds come from each player's own record, so they exist for
  // almost any line-up; only a table of complete newcomers has nothing.
  if (!met && !pairs && !odds.known) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="rounded-md border border-line bg-surface p-4 flex flex-col gap-3"
    >
      {odds.known && <Chances odds={odds} nameA={nameA} nameB={nameB} />}

      {met ? (
        <>
          <div className="flex items-baseline justify-between gap-3">
            <p className="eyebrow">Ya se enfrentaron</p>
            <p className="text-xs text-ink-muted tabular">
              {h.meetings.length} {h.meetings.length === 1 ? 'vez' : 'veces'}
            </p>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-3">
            <span className="text-ink truncate">{nameA}</span>
            <span className="tabular text-h2 font-semibold text-ink">
              <span className={h.winsA > h.winsB ? 'text-accent' : undefined}>{h.winsA}</span>
              <span className="text-ink-soft mx-2">—</span>
              <span className={h.winsB > h.winsA ? 'text-accent' : undefined}>{h.winsB}</span>
            </span>
            <span className="text-ink truncate text-right">{nameB}</span>
          </div>

          <div className="flex flex-col gap-1">
            {h.meetings.slice(0, RECENT).map((m) => (
              <div
                key={m.id}
                className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-sm bg-surface-hi px-3 py-2"
              >
                <span className="tabular text-xs text-ink-muted">{DATE_FMT.format(m.at)}</span>
                <span className="tabular text-sm text-ink">
                  <span className={m.winner === 'A' ? 'text-accent font-semibold' : undefined}>{m.scoreA}</span>
                  <span className="text-ink-soft mx-1.5">—</span>
                  <span className={m.winner === 'B' ? 'text-accent font-semibold' : undefined}>{m.scoreB}</span>
                </span>
              </div>
            ))}
          </div>

          {/* Each pair's record against everyone, not just each other —
              tonight's 3–4 tells you more about a pair than one 30–29. */}
          <div className="grid grid-cols-2 gap-2">
            <UnitRecord name={nameA} rec={h.teamA} />
            <UnitRecord name={nameB} rec={h.teamB} />
          </div>
        </>
      ) : (
        <>
          <p className="text-xs text-ink-muted">Nunca se enfrentaron.</p>
          {pairs && (
            <div className="grid grid-cols-2 gap-2">
              <UnitRecord name={nameA} rec={h.teamA} />
              <UnitRecord name={nameB} rec={h.teamB} />
            </div>
          )}
        </>
      )}
    </motion.div>
  )
}

/** One line-up's record as that exact group, against anyone. */
function UnitRecord({ name, rec }: { name: string; rec: TeamRecord }) {
  return (
    <div className="rounded-sm bg-surface-hi px-3 py-2 min-w-0">
      <div className="text-xs text-ink-muted truncate">{name} juntos</div>
      {rec.matches === 0 ? (
        <div className="text-sm text-ink-soft">Primera vez</div>
      ) : (
        <div className="tabular text-sm text-ink">
          {rec.wins}–{rec.matches - rec.wins}
        </div>
      )}
    </div>
  )
}

/**
 * Each side's chance, as two numbers and one split bar. Rounded so the
 * pair always adds to 100: two independently rounded halves can read
 * 51/50.
 */
function Chances({ odds, nameA, nameB }: { odds: WinChance; nameA: string; nameB: string }) {
  const pa = Math.round(odds.a * 100)
  const pb = 100 - pa
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="eyebrow">Chances</p>
        <p className="text-xs text-ink-soft">según el récord de cada uno</p>
      </div>
      {/* One line, names at the outside and percentages inboard, over
          one split bar: the card already has a lot to say and this has
          to fit the 3v3 screen too. */}
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 flex items-baseline gap-2">
          <span className="text-ink truncate">{nameA}</span>
          <span className={`tabular text-h2 font-semibold ${pa > pb ? 'text-accent' : 'text-ink'}`}>{pa}%</span>
        </span>
        <span className="min-w-0 flex items-baseline gap-2">
          <span className={`tabular text-h2 font-semibold ${pb > pa ? 'text-accent' : 'text-ink'}`}>{pb}%</span>
          <span className="text-ink truncate">{nameB}</span>
        </span>
      </div>
      <div
        className="flex h-1.5 overflow-hidden rounded-full bg-surface-hi"
        role="img"
        aria-label={`${nameA} ${pa}%, ${nameB} ${pb}%`}
      >
        <div className="bg-accent" style={{ width: `${pa}%` }} />
        <div className="bg-ink/70" style={{ width: `${pb}%` }} />
      </div>
    </div>
  )
}
