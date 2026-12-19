import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import CheckRounded from '@mui/icons-material/CheckRounded'
import EmojiEventsRounded from '@mui/icons-material/EmojiEventsRounded'

export function useCelebration() {
  const [event, setEvent] = useState<{ message: string; milestone: boolean; id: number }>()

  useEffect(() => {
    if (!event) return
    const timer = window.setTimeout(() => setEvent(undefined), 1900)
    return () => window.clearTimeout(timer)
  }, [event])

  function celebrate(message: string, milestone = false) {
    setEvent(previous => ({ message, milestone, id: (previous?.id ?? 0) + 1 }))
  }

  const feedback = createPortal(
    <div className="fit-feedback" role="status">
      {event && <div key={event.id} className={event.milestone ? 'fit-reward gold' : 'fit-reward'}>
        <span aria-hidden="true">
          {event.milestone ? <EmojiEventsRounded /> : <CheckRounded />}
          {event.milestone && <b className="fit-orbit" />}
          {Array.from({ length: event.milestone ? 12 : 8 }, (_, i) =>
            <i key={i} style={{ transform: 'rotate(' + i * (event.milestone ? 30 : 45) + 'deg)' }} />
          )}
        </span>
        {event.message}
      </div>}
    </div>, document.body
  )
  return { celebrate, feedback }
}
