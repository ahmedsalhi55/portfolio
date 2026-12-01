import { useEffect, useMemo, useState } from 'react'
import { profile } from '../content/profile'
import { useStore } from '../store'
import { useStack } from '../three/games/stackStore'
import { useBugs, ROUND_TIME } from '../three/games/BugHunt'

function StackHUD() {
  const status = useStack((s) => s.status)
  const score = useStack((s) => s.score)
  const combo = useStack((s) => s.combo)
  const lastPerfect = useStack((s) => s.lastPerfect)
  const start = useStack((s) => s.start)
  const reset = useStack((s) => s.reset)
  const best = useStore((s) => s.best.stack)
  const setGame = useStore((s) => s.setGame)
  const [flash, setFlash] = useState(false)

  useEffect(() => {
    if (!lastPerfect) return
    setFlash(true)
    const t = setTimeout(() => setFlash(false), 600)
    return () => clearTimeout(t)
  }, [lastPerfect])

  const exit = () => {
    reset()
    setGame('none')
    useStore.getState().setPanel(true)
  }

  return (
    <>
      <div className="game-hud">
        <div className="game-stat">
          <small>DEPTH</small>
          <b>{score}</b>
        </div>
        <div className="game-stat">
          <small>BEST</small>
          <b>{Math.max(best, score)}</b>
        </div>
        <button className="btn small" onClick={exit}>
          Exit
        </button>
      </div>
      {flash && <div className="perfect">PERFECT{combo > 1 ? ` ×${combo}` : ''}</div>}
      {status === 'playing' && score === 0 && <div className="game-hint">Click · tap · Space to drop the block</div>}
      {status === 'over' && (
        <div className="game-over">
          <small>Exception in thread "main"</small>
          <h2>StackOverflowError</h2>
          <code>
            at {profile.handle}.skills.stack(depth={score})
            <br />
            at portfolio.main(App.tsx:1)
          </code>
          <p>{score >= 10 ? 'Impressive stack. You might be a full-stack developer.' : score >= 5 ? 'Solid. Can you reach 10?' : 'Even senior devs overflow sometimes.'}</p>
          <div className="ds-actions">
            <button className="btn primary" onClick={start}>
              ↻ Retry
            </button>
            <button className="btn" onClick={exit}>
              Back to skills
            </button>
          </div>
        </div>
      )}
    </>
  )
}

function BugsHUD() {
  const status = useBugs((s) => s.status)
  const result = useBugs((s) => s.result)
  const score = useBugs((s) => s.score)
  const load = useBugs((s) => s.load)
  const timeLeft = useBugs((s) => s.timeLeft)
  const start = useBugs((s) => s.start)
  const stop = useBugs((s) => s.stop)
  const setGame = useStore((s) => s.setGame)
  const best = useStore((s) => s.best.bugs)
  const sha = useMemo(() => Math.random().toString(16).slice(2, 9), [status])

  const exit = () => {
    stop()
    setGame('none')
    useStore.getState().setPanel(true)
  }

  return (
    <>
      <div className="game-hud">
        <div className="game-stat">
          <small>FIXED</small>
          <b>{score}</b>
        </div>
        <div className="game-stat">
          <small>TIME</small>
          <b>{Math.ceil(timeLeft)}s</b>
        </div>
        <div className="game-stat game-load">
          <small>CPU LOAD</small>
          <div className={`loadbar ${load >= 60 ? 'hot' : ''}`}>
            <i style={{ width: `${load}%` }} />
          </div>
        </div>
        <button className="btn small" onClick={exit}>
          Exit
        </button>
      </div>
      {status === 'playing' && timeLeft > ROUND_TIME - 3 && <div className="game-hint">Squash the bugs before they reach the CPU!</div>}
      {status === 'over' && result === 'crashed' && (
        <div className="game-over bsod">
          <small>:(</small>
          <h2>Kernel panic — not syncing</h2>
          <code>Fatal exception: too many bugs in production
            <br />
            bugs_fixed={score} · cpu_load=100%</code>
          <p>The bugs won this round. Ship a hotfix?</p>
          <div className="ds-actions">
            <button className="btn primary" onClick={start}>
              ↻ Reboot & retry
            </button>
            <button className="btn" onClick={exit}>
              Exit
            </button>
          </div>
        </div>
      )}
      {status === 'over' && result === 'survived' && (
        <div className="game-over">
          <small>BUILD PASSING ✓</small>
          <h2>Production is stable</h2>
          <code>
            $ git commit -m "fix: squash {score} bug{score === 1 ? '' : 's'}"
            <br />
            [main {sha}] 1 file changed, {score} deletions(-)
          </code>
          <p>
            Best: {Math.max(best, score)} · {score >= 15 ? 'Exterminator-grade work.' : 'Can you fix 15 in one session?'}
          </p>
          <div className="ds-actions">
            <button className="btn primary" onClick={start}>
              ↻ Play again
            </button>
            <button className="btn" onClick={exit}>
              Exit
            </button>
          </div>
        </div>
      )}
    </>
  )
}

export function GameOverlay() {
  const game = useStore((s) => s.game)
  // leaving a game by any route (Esc, navigation, terminal) resets its state
  useEffect(() => {
    if (game !== 'stack' && useStack.getState().status !== 'idle') useStack.getState().reset()
    if (game !== 'bugs' && useBugs.getState().status !== 'idle') useBugs.getState().stop()
  }, [game])
  if (game === 'stack') return <StackHUD />
  if (game === 'bugs') return <BugsHUD />
  return null
}
