import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { MessageCircle, X } from 'lucide-react'
import { MessageForm } from './MessageForm'

export function Feedback() {
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const lastTrigger = useRef<HTMLElement | null>(null)
  const overflow = useRef<string | null>(null)
  const title = useId()
  // Mount on first use, then retain the in-memory draft across closes.
  const [started, setStarted] = useState(false)

  const openDialog = useCallback((source?: HTMLElement | null) => {
    lastTrigger.current = source ?? trigger.current
    setStarted(true)
    if (overflow.current === null) {
      overflow.current = document.body.style.overflow
    }
    const element = dialog.current
    if (element && !element.open) {
      element.showModal()
    }
    document.body.style.overflow = 'hidden'
  }, [])

  const close = useCallback(() => {
    dialog.current?.close()
    if (overflow.current !== null) {
      document.body.style.overflow = overflow.current
      overflow.current = null
    }
    const returnTarget = lastTrigger.current ?? trigger.current
    if (returnTarget?.isConnected) {
      returnTarget.focus({ preventScroll: true })
    } else {
      trigger.current?.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    const onOpenEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ trigger?: HTMLElement | null }>)
        .detail
      openDialog(detail?.trigger ?? null)
    }
    window.addEventListener('portfolio:open-feedback', onOpenEvent)
    return () => {
      window.removeEventListener('portfolio:open-feedback', onOpenEvent)
      if (overflow.current !== null) {
        document.body.style.overflow = overflow.current
        overflow.current = null
      }
    }
  }, [openDialog])

  return (
    <>
      <button
        ref={trigger}
        className="feedback-trigger"
        type="button"
        aria-label="Leave a thought"
        onClick={() => openDialog(trigger.current)}
      >
        <MessageCircle size={16} aria-hidden="true" />
        <span>Leave a thought</span>
      </button>
      <dialog
        ref={dialog}
        className="feedback-dialog"
        aria-labelledby={title}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            const box = event.currentTarget.getBoundingClientRect()
            if (
              event.clientX < box.left ||
              event.clientX > box.right ||
              event.clientY < box.top ||
              event.clientY > box.bottom
            )
              close()
          }
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Tab') return
          const targets = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              'button:not([disabled]), a[href], input:not([type="hidden"]):not([disabled]):not([tabindex="-1"]), textarea:not([disabled])',
            ),
          ).filter((el) => el.offsetParent !== null)
          if (!targets.length) return
          const first = targets[0]
          const last = targets[targets.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }}
        onCancel={(event) => {
          event.preventDefault()
          close()
        }}
      >
        <div className="feedback-heading">
          <span className="feedback-mark">
            <MessageCircle size={20} aria-hidden="true" />
          </span>
          <button
            type="button"
            className="feedback-close"
            aria-label="Close feedback"
            onClick={close}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>
        <p className="eyebrow">A work in progress, by design</p>
        <h2 id={title}>What’s on your mind?</h2>
        <p className="feedback-intro">
          A small idea, a rough edge, a fresh perspective. I’d like to hear it.
        </p>
        {started && <MessageForm />}
      </dialog>
    </>
  )
}
