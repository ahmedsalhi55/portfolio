import { useEffect } from 'react'
import { useStore } from '../store'

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']

/** Global keyboard shortcuts + the Konami code */
export function useShortcuts() {
  useEffect(() => {
    let k = 0
    const onKey = (e: KeyboardEvent) => {
      const s = useStore.getState()
      const typing = ['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)

      // konami (works anywhere except while typing)
      if (!typing) {
        const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
        k = key === KONAMI[k] ? k + 1 : key === KONAMI[0] ? 1 : 0
        if (k === KONAMI.length) {
          k = 0
          s.unlock('konami')
          s.setNight(!s.night)
          s.shake()
          s.toast('+30 lives', 'Cheat code accepted. Lights toggled.')
        }
      }

      if (s.phase !== 'running' || typing) return
      if (e.key === '`' || e.key === '~') {
        e.preventDefault()
        s.setTerminal(!s.terminalOpen)
        return
      }
      if (s.terminalOpen || s.recruiterOpen) return
      if (s.game !== 'none') {
        if (e.key === 'Escape') s.setGame('none')
        return
      }
      if (e.key === 'ArrowRight') s.next(1)
      else if (e.key === 'ArrowLeft') s.next(-1)
      else if (e.key === 'Escape') {
        if (s.panelOpen) s.setPanel(false)
        else s.go('overview')
      } else if (e.key.toLowerCase() === 'n') s.setNight(!s.night)
      else if (e.key.toLowerCase() === 'm') s.setSound(!s.sound)
      else if (e.key.toLowerCase() === 'r') s.setRecruiter(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
