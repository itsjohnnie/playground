import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence, animate, useMotionValue, useTransform } from 'framer-motion'
import type { PanInfo } from 'framer-motion'
import { Check, ChevronDown, ChevronLeft, ChevronUp, Trash2, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/Chip'
import { Sheet } from '@/components/ui/Sheet'
import { Screen, staggerItem } from '@/components/ui/Screen'
import { SeasonChart } from '@/components/ui/SeasonChart'
import { JugadaRow } from '@/components/ui/JugadaRow'
import { useEdgeSwipeBack } from '@/hooks/useEdgeSwipeBack'
import type { Match, Player } from '@/types/game'
import { rebuildSeats } from '@/types/game'
import { leaderboard, duels, seasonProgress, sortLeaderboard, seasonOf, currentSeason, type Duel, type LeaderboardSort } from '@/utils/scoring'
import { formatClock } from '@/utils/time'

interface HistorialScreenProps {
  matches: Match[]
  roster: Player[]
  playerById: (id: string) => Player | undefined
  onBack: () => void
  onDeleteMatch: (id: string) => void
  onUpdateTeams: (
    id: string,
    teamAPlayerIds: string[],
    teamBPlayerIds: string[],
    seats: string[] | null,
  ) => void
}

type Tab = 'partidas' | 'stats' | 'duelos'

/**
 * How a champion is named: first and last name when the profile has
 * both, the nickname otherwise. A title is the one place a nickname
 * undersells it, and half a name (a surname alone) reads worse than
 * the nickname everyone already uses.
 */
function fullName(p: Player | undefined): string {
  if (!p) return '?'
  const first = p.firstName?.trim(), last = p.lastName?.trim()
  return first && last ? `${first} ${last}` : p.name
}

export function HistorialScreen({ matches, roster, playerById, onBack, onDeleteMatch, onUpdateTeams }: HistorialScreenProps) {
  const [tab, setTab] = useState<Tab>('partidas')
  const [openMatch, setOpenMatch] = useState<Match | null>(null)
  const [swipedRowId, setSwipedRowId] = useState<string | null>(null)

  // Everything below the title is one season's. It opens on this year's,
  // even when that is still empty: the point of a new season is that the
  // table starts from nothing, and last year is a tap away, not lost.
  const thisSeason = currentSeason()
  const seasons = useMemo(() => {
    const ys = new Set(matches.filter((m) => m.finishedAt !== null).map(seasonOf))
    ys.add(thisSeason)
    return [...ys].sort((a, b) => b - a)
  }, [matches, thisSeason])
  const [season, setSeason] = useState(thisSeason)
  const closed = season < thisSeason
  const seasonMatches = useMemo(() => matches.filter((m) => seasonOf(m) === season), [matches, season])
  const previous = seasons.find((y) => y < season) ?? null
  // A season with nothing played yet gets one card instead of three
  // empty tabs, and that card leads back to how last season ended.
  const fresh = season === thisSeason && !matches.some((m) => m.finishedAt !== null && seasonOf(m) === season)
  const prevChampion = useMemo(() => {
    if (!fresh || previous === null) return null
    const rows = leaderboard(roster, matches.filter((m) => seasonOf(m) === previous))
    return rows.length ? sortLeaderboard(rows, 'points', 'desc')[0] : null
  }, [fresh, previous, roster, matches])
  const seasonInfo = useMemo(() => seasons.map((y) => {
    if (y === thisSeason) return { year: y, note: 'En juego' }
    const rows = leaderboard(roster, matches.filter((m) => seasonOf(m) === y))
    const top = rows.length ? sortLeaderboard(rows, 'points', 'desc')[0] : null
    const name = top ? fullName(playerById(top.playerId)) : undefined
    return { year: y, note: name ? `Campeón ${name}` : 'Cerrada' }
  }), [seasons, thisSeason, roster, matches, playerById])
  const pickSeason = (y: number) => { setSeason(y); setFocusId(null); setSwipedRowId(null) }

  const finished = useMemo(() => seasonMatches.filter((m) => m.finishedAt !== null), [seasonMatches])
  const stats = useMemo(() => leaderboard(roster, seasonMatches), [roster, seasonMatches])
  const allDuels = useMemo(() => duels(seasonMatches), [seasonMatches])
  const progress = useMemo(() => seasonProgress(roster, seasonMatches), [roster, seasonMatches])
  // A closed season is decided on league points, so that is how it
  // reads back -- the champion card and the table's first row agree.
  const champion = closed && stats.length ? sortLeaderboard(stats, 'points', 'desc')[0] : null
  // Who the chart draws and the table marks before anyone taps a row.
  // In a closed season that is the champion, so the chart, the card and
  // the points-sorted table all open on the same person; otherwise the
  // table's own first row.
  const defaultFocus = champion?.playerId ?? stats[0]?.playerId ?? null
  // Which player the chart draws in full. Defaults to whoever leads
  // the table, and follows whatever row you tap.
  const [focusId, setFocusId] = useState<string | null>(null)
  // `openMatch` is the row as it was when tapped. Re-read it from
  // `matches` so an edit made inside the sheet shows up immediately
  // instead of the sheet holding a stale snapshot.
  const openLive = useMemo(
    () => (openMatch ? matches.find((m) => m.id === openMatch.id) ?? null : null),
    [openMatch, matches],
  )
  useEdgeSwipeBack(onBack, { enabled: !openMatch })

  return (
    <Screen className="px-5 py-5 gap-5">
      <div className="flex items-center justify-between">
        <Button variant="link" size="sm" onClick={onBack} className="px-0 -ml-1 gap-1 text-ink-muted">
          <ChevronLeft className="size-4" /> Volver
        </Button>
      </div>

      <header>
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="eyebrow">Historial</p>
          {seasons.length > 1 && (
            <SeasonMenu seasons={seasonInfo} season={season} onChange={pickSeason} />
          )}
        </div>
        <h1 className="font-display text-display text-ink leading-tight">La mesa de los lunes</h1>
      </header>

      {champion && (
        <ChampionCard
          season={season}
          name={fullName(playerById(champion.playerId))}
          points={champion.points}
          matches={finished.filter((m) => !m.abandoned && m.winner !== null).length}
        />
      )}

      {fresh && previous !== null ? (
        <SeasonStart
          season={season}
          previous={previous}
          champion={prevChampion ? fullName(playerById(prevChampion.playerId)) : null}
          points={prevChampion?.points ?? 0}
          onOpen={() => pickSeason(previous)}
        />
      ) : (<>
      <SegmentedTabs tab={tab} onChange={setTab} />

      <AnimatePresence mode="wait">
        {tab === 'partidas' && (
          <motion.div
            key={`partidas-${season}`}
            initial="initial"
            animate="animate"
            exit="exit"
            variants={{
              initial: { opacity: 0, y: 6 },
              animate: { opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.23, 1, 0.32, 1], staggerChildren: 0.05, delayChildren: 0.04 } },
              exit:    { opacity: 0, y: -4, transition: { duration: 0.18, ease: [0.23, 1, 0.32, 1] } },
            }}
            className="flex flex-col gap-2"
          >
            {finished.length === 0 ? (
              <EmptySeason line="Todavía no hay partidas guardadas." />
            ) : (
              <AnimatePresence initial={false} mode="popLayout">
                {finished.map((m) => (
                  <motion.div
                    key={m.id}
                    layout
                    variants={staggerItem}
                    exit={{ opacity: 0, height: 0, marginTop: 0, marginBottom: 0 }}
                    transition={{ duration: 0.32, ease: [0.23, 1, 0.32, 1] }}
                    style={{ overflow: 'hidden' }}
                  >
                    <MatchRow
                      match={m}
                      playerById={playerById}
                      onClick={() => setOpenMatch(m)}
                      onDelete={() => onDeleteMatch(m.id)}
                      swipeOpen={swipedRowId === m.id}
                      onSwipeOpenChange={(open) => setSwipedRowId(open ? m.id : null)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </motion.div>
        )}

        {tab === 'stats' && (
          <motion.div
            key={`stats-${season}`}
            initial="initial"
            animate="animate"
            exit="exit"
            variants={{
              initial: { opacity: 0, y: 6 },
              animate: { opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.23, 1, 0.32, 1], staggerChildren: 0.04, delayChildren: 0.04 } },
              exit:    { opacity: 0, y: -4, transition: { duration: 0.18, ease: [0.23, 1, 0.32, 1] } },
            }}
            /* gap-5, not the gap-2 the other two tabs use: those stack
               rows of one list, this stacks two separate cards. Matching
               the Screen's own gap keeps the chart-to-table step the
               same size as the tabs-to-chart step above it. */
            className="flex flex-col gap-5"
          >
            {stats.length === 0 ? (
              <EmptySeason line="Las estadísticas aparecen cuando termina la primera partida." />
            ) : (
              <>
                {/* One match is a dot, not a trend — the chart only
                    earns its space once there's a shape to read. */}
                {progress.timeline.length > 1 && (
                  <SeasonChart
                    progress={progress}
                    selectedId={focusId ?? defaultFocus}
                    playerById={playerById}
                  />
                )}
                <Leaderboard
                  key={season}
                  initialSort={closed ? 'points' : 'winRate'}
                  rows={stats}
                  playerById={playerById}
                  focusId={focusId ?? defaultFocus}
                  onFocus={setFocusId}
                />
              </>
            )}
          </motion.div>
        )}

        {tab === 'duelos' && (
          <motion.div
            key={`duelos-${season}`}
            initial="initial"
            animate="animate"
            exit="exit"
            variants={{
              initial: { opacity: 0, y: 6 },
              animate: { opacity: 1, y: 0, transition: { duration: 0.22, ease: [0.23, 1, 0.32, 1], staggerChildren: 0.04, delayChildren: 0.04 } },
              exit:    { opacity: 0, y: -4, transition: { duration: 0.18, ease: [0.23, 1, 0.32, 1] } },
            }}
            className="flex flex-col gap-2"
          >
            {allDuels.length === 0 ? (
              <EmptySeason line="Los duelos aparecen cuando termina una partida 3 vs 3: cada jugador queda frente a uno del otro equipo (su pica pica)." />
            ) : (
              <DuelsList duels={allDuels} playerById={playerById} />
            )}
          </motion.div>
        )}
      </AnimatePresence>
      </>)}

      <Sheet
        open={!!openLive}
        onClose={() => setOpenMatch(null)}
        title={openLive ? `${openLive.teamA.name} vs ${openLive.teamB.name}` : ''}
      >
        {openLive && (
          <MatchDetail
            match={openLive}
            roster={roster}
            playerById={playerById}
            onUpdateTeams={onUpdateTeams}
            onDelete={() => { onDeleteMatch(openLive.id); setOpenMatch(null) }}
          />
        )}
      </Sheet>
    </Screen>
  )
}

// ─── Subcomponents ──────────────────────────────────────────

/**
 * Which season the whole screen shows: one pill with the year on screen,
 * and a menu of every season under it. A pill stays the same size however
 * many years pile up, where a row of years grows and quietens each
 * season. The menu earns its tap by saying something about each year:
 * "En juego" for this one, and for a closed one, who won it.
 */
function SeasonMenu({ seasons, season, onChange }: {
  seasons: { year: number; note: string }[]
  season: number
  onChange: (y: number) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative -my-1">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Temporada ${season}`}
        className="pressable relative inline-flex items-center gap-1 rounded-full border border-line bg-surface-hi pl-3 pr-2 min-h-[30px] text-xs text-ink hover-elevate after:absolute after:-inset-2 after:content-['']"
      >
        <span className="tabular font-medium">{season}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.18 }} className="inline-flex">
          <ChevronDown className="size-3.5 text-ink-muted" />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            aria-label="Temporada"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            style={{ transformOrigin: 'top right' }}
            className="absolute right-0 top-full mt-2 z-30 min-w-[13rem] rounded-md border border-line bg-surface p-1 shadow-3"
          >
            {seasons.map(({ year, note }) => {
              const active = year === season
              return (
                <li key={year} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onClick={() => { onChange(year); setOpen(false) }}
                    className={`pressable w-full grid grid-cols-[1fr_auto] items-center gap-x-3 rounded-sm px-3 py-2.5 text-left ${
                      active ? 'bg-surface-hi' : 'hover-elevate'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className={`tabular block text-base ${active ? 'text-ink font-medium' : 'text-ink'}`}>{year}</span>
                      <span className="block text-xs text-ink-muted truncate">{note}</span>
                    </span>
                    {active ? <Check className="size-4 text-accent" /> : <span className="size-4" />}
                  </button>
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}

/**
 * The whole screen, for a season nothing has been played in yet. One
 * composed card rather than three empty tabs: it says the table starts
 * over, and shows how the last one ended with the way back to it.
 */
function SeasonStart({ season, previous, champion, points, onOpen }: {
  season: number
  previous: number
  champion: string | null
  points: number
  onOpen: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="rounded-md border border-line bg-surface p-4 flex flex-col gap-5"
    >
      <div className="flex flex-col gap-2">
        <p className="eyebrow">Temporada {season}</p>
        <h2 className="font-display text-h1 text-ink leading-tight text-balance">Arranca en cero</h2>
        <p className="text-sm text-ink-muted text-balance">
          Las partidas, la tabla y los duelos del año se llenan con la primera partida.
        </p>
      </div>
      <div className="border-t border-line pt-5 flex flex-col gap-4">
        {champion && <ChampionLine label={`Campeón ${previous}`} name={champion} points={points} />}
        <Button variant="outline" size="lg" className="w-full" onClick={onOpen}>
          Ver la temporada {previous}
        </Button>
      </div>
    </motion.div>
  )
}

/**
 * Champion and points as a two-by-two grid: both labels share a row and
 * a baseline, and so do both values. Stacking each side on its own put
 * a small label over a big name on the left and a big number over small
 * text on the right, so nothing across the card lined up.
 */
function ChampionLine({ label, name, points, className = '' }: {
  label: string
  name: string
  points: number
  className?: string
}) {
  return (
    <div className={`grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1 ${className}`}>
      <span className="text-xs text-ink-muted">{label}</span>
      <span className="text-xs text-ink-muted text-right">Puntos</span>
      <span className="text-h2 text-ink font-semibold truncate">{name}</span>
      <span className="tabular text-h2 text-accent font-semibold text-right">{points}</span>
    </div>
  )
}

/** The closing line of a finished season, over whichever tab is open. */
function ChampionCard({ season, name, points, matches }: {
  season: number
  name: string
  points: number
  matches: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="rounded-md border border-accent/40 bg-accent/10 px-4 py-3"
    >
      <p className="eyebrow text-accent">Temporada {season} cerrada · <span className="tabular">{matches}</span> partidas</p>
      <ChampionLine className="mt-3" label="Campeón" name={name} points={points} />
    </motion.div>
  )
}

/** An empty tab inside a season that has matches (no 3v3, say). */
function EmptySeason({ line }: { line: string }) {
  return <p className="text-ink-muted text-center text-balance pt-6">{line}</p>
}

function SegmentedTabs({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  // Three equal-width tabs with the active pill sliding between them.
  //
  // The pill sits the same 4px from the container's edge on every side,
  // matching the container's p-1, and its corner radius is the outer one
  // less that gap and the 1px border, so the two curves run parallel.
  // It used to sit 2px in from the sides and 4px from top and bottom,
  // with an 8px radius inside a 14px one -- uneven, and the corners
  // visibly not concentric.
  const tabs: Tab[] = ['partidas', 'stats', 'duelos']
  const label = (t: Tab) =>
    t === 'partidas' ? 'Partidas' : t === 'stats' ? 'Estadísticas' : 'Duelos'
  const idx = tabs.indexOf(tab)
  const GAP = '4px'
  const left = `calc(${(idx * 100) / 3}% + ${GAP})`
  const right = `calc(${((tabs.length - 1 - idx) * 100) / 3}% + ${GAP})`
  return (
    <div className="relative grid grid-cols-3 gap-0 rounded-md border border-line bg-surface p-1">
      <motion.div
        layout
        transition={{ type: 'spring', duration: 0.34, bounce: 0.18 }}
        className="absolute bg-surface-hi"
        style={{ left, right, top: GAP, bottom: GAP, borderRadius: `calc(var(--radius-md) - ${GAP} - 1px)` }}
      />
      {tabs.map((t) => (
        <button
          key={t}
          onClick={() => onChange(t)}
          className="pressable relative z-10 py-2.5 text-sm font-medium text-ink"
          aria-pressed={tab === t}
        >
          {label(t)}
        </button>
      ))}
    </div>
  )
}

// Width of the revealed delete affordance, in px.
const DELETE_REVEAL = 88

interface MatchRowProps {
  match: Match
  playerById: (id: string) => Player | undefined
  onClick: () => void
  onDelete: () => void
  swipeOpen: boolean
  onSwipeOpenChange: (open: boolean) => void
}

function MatchRow({ match, playerById, onClick, onDelete, swipeOpen, onSwipeOpenChange }: MatchRowProps) {
  const date = new Date(match.startedAt)
  const dateStr = date.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
  const winnerSide = match.winner
  const aWon = winnerSide === 'A'
  const bWon = winnerSide === 'B'
  const playersA = match.teamA.playerIds.map(playerById).filter(Boolean).map((p) => p!.name).join(', ')
  const playersB = match.teamB.playerIds.map(playerById).filter(Boolean).map((p) => p!.name).join(', ')

  const x = useMotionValue(0)

  const redOpacity = useTransform(x, [-6, 0], [1, 0])
  const draggedRef = useRef(false)
  const SPRING = { type: 'spring' as const, stiffness: 380, damping: 36, mass: 0.6 }

  // When the parent says we're closed (because another row opened, or the
  // user dismissed), animate back to 0. We don't fight an active drag.
  useEffect(() => {
    if (draggedRef.current) return
    animate(x, swipeOpen ? -DELETE_REVEAL : 0, SPRING)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [swipeOpen])

  function handleDragEnd(_: unknown, info: PanInfo) {
    setTimeout(() => { draggedRef.current = false }, 0)
    const open = info.offset.x < -DELETE_REVEAL / 2 || info.velocity.x < -300
    animate(x, open ? -DELETE_REVEAL : 0, SPRING)
    onSwipeOpenChange(open)
  }

  function handleClick() {
    if (draggedRef.current) return
    if (swipeOpen) {
      // Tap on an open row closes the reveal instead of opening detail.
      onSwipeOpenChange(false)
      return
    }
    onClick()
  }

  return (
    <div className="relative overflow-hidden rounded-md">
      {/* Delete affordance revealed underneath. The button spans the full
          row so the red continues cleanly behind the row's rounded corners
          during the slide and bounce-back, with the icon parked in the
          DELETE_REVEAL strip on the right. */}
      <motion.button
        type="button"
        onClick={onDelete}
        aria-label="Borrar partida"
        className="pressable absolute inset-0 bg-danger text-bg"
        // Hidden until the row actually moves. At rest the red sat under
        // the row's corners and fringed through the anti-aliased curve.
        style={{ opacity: redOpacity }}
      >
        <span
          className="absolute inset-y-0 right-0 flex items-center justify-center"
          style={{ width: DELETE_REVEAL }}
        >
          <Trash2 className="size-5" />
        </span>
      </motion.button>

      <motion.button
        type="button"
        drag="x"
        dragConstraints={{ left: -DELETE_REVEAL, right: 0 }}
        dragElastic={{ left: 0.15, right: 0 }}
        dragMomentum={false}
        style={{
          x,
          touchAction: 'pan-y',
          // Soft drop shadow off the row's right edge, so as the row
          // slides it casts a quiet shadow onto the red beneath. At rest
          // it lands outside the wrapper and gets clipped, so the effect
          // only appears in motion.
          boxShadow: '8px 0 18px -6px rgba(0, 0, 0, 0.45), 1px 0 0 rgba(0, 0, 0, 0.18)',
        }}
        onDragStart={() => { draggedRef.current = true }}
        onDragEnd={handleDragEnd}
        onClick={handleClick}
        className="pressable relative w-full text-left rounded-md border border-line bg-surface px-4 py-3 hover-elevate flex flex-col gap-1.5"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs eyebrow">{dateStr}</span>
          {match.abandoned && <span className="text-eyebrow text-danger">Abandonada</span>}
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-3">
          <div className="min-w-0">
            <p className={`truncate ${aWon ? 'text-ink' : 'text-ink-muted'}`}>{match.teamA.name}</p>
            {playersA && <p className="text-eyebrow text-ink-soft truncate">{playersA}</p>}
          </div>
          <div className="tabular font-semibold text-ink">
            <span className={aWon ? 'text-accent' : ''}>{match.scoreA}</span>
            <span className="text-ink-soft mx-1.5">—</span>
            <span className={bWon ? 'text-accent' : ''}>{match.scoreB}</span>
          </div>
          <div className="min-w-0 text-right">
            <p className={`truncate ${bWon ? 'text-ink' : 'text-ink-muted'}`}>{match.teamB.name}</p>
            {playersB && <p className="text-eyebrow text-ink-soft truncate">{playersB}</p>}
          </div>
        </div>
      </motion.button>
    </div>
  )
}

// Scroll-fade overlay strip applied to MatchDetail. The Sheet's bg
// is `--surface` (not `--bg`), so the fade has to wash from the
// surface colour to transparent — using `--bg` would draw a darker
// strip on top of the sheet instead of disappearing into it.
const DETAIL_FADE_HEIGHT = 40
const DETAIL_FADE_BG_TOP =
  'linear-gradient(to bottom, ' +
  'hsl(var(--surface)) 0%, ' +
  'hsl(var(--surface) / 0.86) 30%, ' +
  'hsl(var(--surface) / 0.46) 65%, ' +
  'transparent 100%)'
const DETAIL_FADE_BG_BOTTOM =
  'linear-gradient(to top, ' +
  'hsl(var(--surface)) 0%, ' +
  'hsl(var(--surface) / 0.86) 30%, ' +
  'hsl(var(--surface) / 0.46) 65%, ' +
  'transparent 100%)'
const DETAIL_FADE_MASK_TOP =
  'linear-gradient(to bottom, ' +
  '#000 0%, ' +
  'rgba(0,0,0,0.6) 60%, ' +
  'transparent 100%)'
const DETAIL_FADE_MASK_BOTTOM =
  'linear-gradient(to top, ' +
  '#000 0%, ' +
  'rgba(0,0,0,0.6) 60%, ' +
  'transparent 100%)'

interface MatchDetailProps {
  match: Match
  roster: Player[]
  playerById: (id: string) => Player | undefined
  onUpdateTeams: (
    id: string,
    teamAPlayerIds: string[],
    teamBPlayerIds: string[],
    seats: string[] | null,
  ) => void
  onDelete: () => void
}

function MatchDetail({ match, roster, playerById, onUpdateTeams, onDelete }: MatchDetailProps) {
  const [editing, setEditing] = useState(false)
  const dur = match.finishedAt
    ? Math.max(1, Math.round((match.finishedAt - match.startedAt) / 60000))
    : null
  const day = new Date(match.startedAt).toLocaleDateString('es-AR', {
    day: 'numeric', month: 'short',
  })
  const date = `${day}, ${formatClock(match.startedAt)}`

  // Soft-fade the top + bottom of the scroll area instead of letting
  // the jugadas list hard-crop against the sheet's edges. Mirrors the
  // pattern from `Screen` — observe the container, all direct
  // children, and subsequent child-list mutations so the gradients
  // appear on initial mount when there's overflow, not just on the
  // first scroll.
  const scrollRef = useRef<HTMLDivElement>(null)
  const [showTop, setShowTop] = useState(false)
  const [showBottom, setShowBottom] = useState(false)
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    function update() {
      if (!el) return
      setShowTop(el.scrollTop > 4)
      setShowBottom(el.scrollTop + el.clientHeight < el.scrollHeight - 4)
    }
    const ro = new ResizeObserver(update)
    function reobserve() {
      ro.disconnect()
      ro.observe(el!)
      for (const child of Array.from(el!.children)) ro.observe(child)
    }
    reobserve()
    update()
    const raf = requestAnimationFrame(update)
    el.addEventListener('scroll', update, { passive: true })
    const mo = new MutationObserver(() => { reobserve(); update() })
    mo.observe(el, { childList: true })
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('scroll', update)
      ro.disconnect()
      mo.disconnect()
    }
  }, [match.id])

  return (
    <div className="relative">
      <div
        ref={scrollRef}
        className="flex flex-col gap-4 max-h-[70vh] overflow-y-auto pb-2"
      >
      <div className="grid grid-cols-2 gap-3">
        <TeamSummary side="A" match={match} playerById={playerById} />
        <TeamSummary side="B" match={match} playerById={playerById} />
      </div>

      {editing ? (
        <LineupEditor
          match={match}
          roster={roster}
          onCancel={() => setEditing(false)}
          onSave={(a, b) => {
            onUpdateTeams(match.id, a, b, rebuildSeats(match.seats, a, b))
            setEditing(false)
          }}
        />
      ) : (
        <button
          onClick={() => setEditing(true)}
          className="pressable inline-flex items-center justify-center gap-2 rounded-md border border-line bg-surface-hi px-3 py-2.5 text-sm text-ink hover-elevate"
        >
          <Users className="size-4" /> Editar equipos
        </button>
      )}
      <p className="text-xs text-ink-soft tabular text-center">
        {date}{dur ? ` · ${dur} min` : ''} · {match.events.length} jugadas
      </p>
      {match.events.length > 0 && (
        <section className="flex flex-col gap-1">
          <p className="eyebrow">Jugadas</p>
          <div className="flex flex-col gap-1">
            {match.events.map((ev, i) => (
              <JugadaRow key={i} event={ev} match={match} />
            ))}
          </div>
        </section>
      )}
      {/* Full width, matching "Retirar de la mesa" in the profile
          sheet — the other destructive action that closes out a sheet.
          It was a centre-hugging pill in a column where everything
          else runs edge to edge, and rounded-sm is the radius used by
          the compact jugada rows, which reads too tight once the
          element is this wide. */}
      <button
        onClick={onDelete}
        className="pressable w-full rounded-md border border-danger/40 px-4 py-3 text-danger hover:border-danger"
      >
        Borrar partida
      </button>
      </div>

      {/* Top fade — visible once the jugadas list has been scrolled
          down past the dead zone, so the top of the scroll area
          softens into the sheet instead of cutting off. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 transition-opacity duration-200 ease-out"
        style={{
          height: DETAIL_FADE_HEIGHT,
          opacity: showTop ? 1 : 0,
          background: DETAIL_FADE_BG_TOP,
          maskImage: DETAIL_FADE_MASK_TOP,
          WebkitMaskImage: DETAIL_FADE_MASK_TOP,
        }}
      />
      {/* Bottom fade — visible whenever there's more content below
          the visible area. This is the main one in practice: the
          jugadas list is often long enough to need it. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 transition-opacity duration-200 ease-out"
        style={{
          height: DETAIL_FADE_HEIGHT,
          opacity: showBottom ? 1 : 0,
          background: DETAIL_FADE_BG_BOTTOM,
          maskImage: DETAIL_FADE_MASK_BOTTOM,
          WebkitMaskImage: DETAIL_FADE_MASK_BOTTOM,
        }}
      />
    </div>
  )
}

// ─── Lineup editor ──────────────────────────────────────────
//
// Rosters get logged wrong: a stand-in recorded under the regular's
// name, someone put on the wrong side. This edits who a finished match
// is attributed to without touching the score or the plays — the
// result stands, only the names against it change.
//
// One tap target per player, cycling A → B → out → A, because the
// three states are mutually exclusive and a chip that carries its own
// state reads faster than a row of radio buttons per player.

function LineupEditor({
  match, roster, onSave, onCancel,
}: {
  match: Match
  roster: Player[]
  onSave: (teamAPlayerIds: string[], teamBPlayerIds: string[]) => void
  onCancel: () => void
}) {
  type Side = 'A' | 'B' | null

  const [assign, setAssign] = useState<Record<string, Side>>(() => {
    const next: Record<string, Side> = {}
    for (const id of match.teamA.playerIds) next[id] = 'A'
    for (const id of match.teamB.playerIds) next[id] = 'B'
    return next
  })

  // Everyone on the roster, plus anyone who played this match but has
  // since been retired off it — otherwise editing a months-old match
  // would silently drop a player who is no longer at the table.
  const candidates = useMemo(() => {
    const seen = new Set(roster.map((p) => p.id))
    const extra = [...match.teamA.playerIds, ...match.teamB.playerIds]
      .filter((id) => !seen.has(id))
      .map((id) => ({ id, name: '—', joinedAt: 0 }) as Player)
    return [...roster, ...extra].sort((a, b) =>
      a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }),
    )
  }, [roster, match.teamA.playerIds, match.teamB.playerIds])

  function cycle(id: string) {
    setAssign((prev) => ({
      ...prev,
      [id]: prev[id] === 'A' ? 'B' : prev[id] === 'B' ? null : 'A',
    }))
  }

  const teamA = candidates.filter((p) => assign[p.id] === 'A').map((p) => p.id)
  const teamB = candidates.filter((p) => assign[p.id] === 'B').map((p) => p.id)
  const valid = teamA.length > 0 && teamB.length > 0

  return (
    <div className="flex flex-col gap-3 rounded-md border border-line bg-surface-hi/40 p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="eyebrow">Quién jugó</p>
        <div className="flex items-center gap-3 text-[11px] text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-2 rounded-full bg-accent" />
            {match.teamA.name}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-2 rounded-full bg-ink" />
            {match.teamB.name}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {candidates.map((p) => {
          const side = assign[p.id] ?? null
          return (
            <Chip
              key={p.id}
              selected={side !== null}
              tone={side === 'B' ? 'b' : 'a'}
              onClick={() => cycle(p.id)}
              className="w-full"
              aria-label={`${p.name}. ${
                side === 'A' ? match.teamA.name
                  : side === 'B' ? match.teamB.name
                    : 'no jugó'
              }. Tocá para cambiar.`}
            >
              <span className="truncate">{p.name}</span>
            </Chip>
          )
        })}
      </div>

      <p className="text-[11px] text-ink-soft">
        Tocá un nombre para pasarlo de {match.teamA.name} a {match.teamB.name},
        y otra vez para sacarlo de la partida.
      </p>

      <div className="grid grid-cols-2 gap-3">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button variant="primary" disabled={!valid} onClick={() => onSave(teamA, teamB)}>
          Guardar
        </Button>
      </div>
    </div>
  )
}

function TeamSummary({ side, match, playerById }: { side: 'A' | 'B'; match: Match; playerById: (id: string) => Player | undefined }) {
  const team = side === 'A' ? match.teamA : match.teamB
  const score = side === 'A' ? match.scoreA : match.scoreB
  const won = match.winner === side
  const players = team.playerIds.map(playerById).filter(Boolean) as Player[]
  return (
    <div className={`rounded-md border ${won ? 'border-accent/50 bg-accent/5' : 'border-line bg-surface'} p-3`}>
      <p className="eyebrow mb-2">{team.name}</p>
      <p className={`tabular font-semibold tracking-[-0.02em] ${won ? 'text-accent' : 'text-ink'} text-h1`}>{score}</p>
      {players.length > 0 && (
        <p className="text-xs text-ink-muted mt-1">{players.map((p) => p.name).join(' · ')}</p>
      )}
    </div>
  )
}

function Leaderboard({ rows, playerById, focusId, onFocus, initialSort = 'winRate' }: {
  initialSort?: LeaderboardSort
  rows: ReturnType<typeof leaderboard>
  playerById: (id: string) => Player | undefined
  focusId: string | null
  onFocus: (id: string) => void
}) {
  // Fixed widths for the numeric columns so the header letters and the
  // row values share the same column track. With auto widths each row
  // sized to its own digits ("PJ" wider than "2", "%" narrower than
  // "50%") and the headers drifted relative to the numbers below.
  const gridTemplate = { gridTemplateColumns: '1fr 2.25rem 2.25rem 2.75rem 2.5rem' }

  // Which column the table is ordered by. Tapping a header sorts by it
  // descending; tapping the one already active flips direction, so
  // "who has played the fewest" is reachable without a second control.
  const [sort, setSort] = useState<LeaderboardSort>(initialSort)
  const [dir, setDir] = useState<'asc' | 'desc'>('desc')
  const ordered = useMemo(() => sortLeaderboard(rows, sort, dir), [rows, sort, dir])

  function toggle(key: LeaderboardSort) {
    if (key === sort) setDir((d) => (d === 'desc' ? 'asc' : 'desc'))
    else { setSort(key); setDir('desc') }
  }

  const columns: Array<{ key: LeaderboardSort; label: string; title: string }> = [
    { key: 'matches', label: 'PJ',  title: 'Partidas jugadas' },
    { key: 'wins',    label: 'G',   title: 'Ganadas' },
    { key: 'winRate', label: '%',   title: 'Porcentaje de victorias' },
    { key: 'points',  label: 'PTS', title: 'Puntos de liga: 1 por jugar, 2 por ganar, 3 si el rival no pasó de 15' },
  ]

  return (
    <div className="rounded-md border border-line bg-surface overflow-hidden">
      <div className="grid gap-2 px-4 py-2 border-b border-line/70 text-eyebrow eyebrow" style={gridTemplate}>
        <span>Jugador</span>
        {columns.map((c) => {
          const active = sort === c.key
          const Caret = dir === 'desc' ? ChevronDown : ChevronUp
          return (
            <button
              key={c.key}
              onClick={() => toggle(c.key)}
              title={c.title}
              aria-label={`Ordenar por ${c.title}`}
              aria-sort={active ? (dir === 'desc' ? 'descending' : 'ascending') : 'none'}
              className={`pressable eyebrow inline-flex items-center justify-end gap-0.5 ${
                active ? 'text-accent' : 'text-ink-muted'
              }`}
            >
              {c.label}
              {active && <Caret className="size-3 shrink-0" aria-hidden />}
            </button>
          )
        })}
      </div>
      {ordered.map((s) => {
        const p = playerById(s.playerId)
        return (
          <motion.button
            key={s.playerId}
            type="button"
            layout
            onClick={() => onFocus(s.playerId)}
            aria-pressed={focusId === s.playerId}
            variants={staggerItem}
            transition={{ layout: { duration: 0.28, ease: [0.23, 1, 0.32, 1] } }}
            style={gridTemplate}
            className={`pressable grid w-full gap-2 px-4 py-3 text-left border-b border-line/40 last:border-b-0 items-center transition-colors ${
              focusId === s.playerId ? 'bg-accent/10' : ''
            }`}
          >
            <div className="min-w-0">
              <p className="text-ink text-base truncate">{p?.name ?? '?'}</p>
              <div className="flex gap-0.5 mt-1">
                {s.recentForm.map((f, i) => (
                  <span
                    key={i}
                    className={`inline-block w-1.5 h-1.5 rounded-full ${f === 'W' ? 'bg-accent' : 'bg-ink-soft/40'}`}
                  />
                ))}
              </div>
            </div>
            <span className="tabular text-ink-muted text-sm text-right">{s.matches}</span>
            <span className="tabular text-ink text-sm text-right">{s.wins}</span>
            <span className="tabular text-ink-muted text-sm text-right">{Math.round(s.winRate * 100)}%</span>
            <span className="tabular text-accent font-semibold text-right">{s.points}</span>
          </motion.button>
        )
      })}
    </div>
  )
}

function DuelsList({ duels: rows, playerById }: { duels: Duel[]; playerById: (id: string) => Player | undefined }) {
  // Each row is one head-to-head pair: name · score · name, then a
  // small "N duelos" subline. The middle column holds a tabular score
  // with a fixed-width centre dash so longer name pairs don't shift
  // the digits around when the grid widths vary.
  return (
    <div className="rounded-md border border-line bg-surface overflow-hidden">
      <div className="grid grid-cols-[1fr_auto_1fr] gap-3 px-4 py-2 border-b border-line/70 text-eyebrow eyebrow">
        <span className="text-right">Jugador</span>
        <span className="text-center">Duelos</span>
        <span>Jugador</span>
      </div>
      {rows.map((d) => {
        const pa = playerById(d.playerIdA)
        const pb = playerById(d.playerIdB)
        const aLeads = d.winsA > d.winsB
        const bLeads = d.winsB > d.winsA
        return (
          <motion.div
            key={d.playerIdA + ':' + d.playerIdB}
            variants={staggerItem}
            className="grid grid-cols-[1fr_auto_1fr] gap-3 px-4 py-3 border-b border-line/40 last:border-b-0 items-center"
          >
            <div className="min-w-0 text-right">
              <p className={`text-base truncate ${aLeads ? 'text-ink' : 'text-ink-muted'}`}>
                {pa?.name ?? '?'}
              </p>
            </div>
            <div className="flex flex-col items-center">
              <div className="tabular font-semibold text-ink text-base">
                <span className={aLeads ? 'text-accent' : ''}>{d.winsA}</span>
                <span className="text-ink-soft mx-1.5">—</span>
                <span className={bLeads ? 'text-accent' : ''}>{d.winsB}</span>
              </div>
              <p className="text-eyebrow text-ink-soft tabular">
                {d.matches === 1 ? '1 duelo' : `${d.matches} duelos`}
              </p>
            </div>
            <div className="min-w-0 text-left">
              <p className={`text-base truncate ${bLeads ? 'text-ink' : 'text-ink-muted'}`}>
                {pb?.name ?? '?'}
              </p>
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}
