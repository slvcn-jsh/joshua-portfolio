import { useEffect, useState } from 'react'

const sections = [
  ['overview', 'Problem & approach'],
  ['product', 'Inside the application'],
  ['architecture', 'System architecture'],
  ['engineering', 'Engineering decisions'],
  ['validation', 'Verification & status'],
  ['learnings', 'Lessons & next steps'],
]

export function CaseContents({
  activeDestination,
  onNavigateSection,
}: {
  activeDestination?: 'overview' | 'experience' | 'engineering'
  onNavigateSection?: (sectionId: string) => void
}) {
  const [active, setActive] = useState<string | null>(null)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const threshold = Math.min(window.innerHeight * 0.25, 180)
      const visible = sections.filter(([id]) => {
        const el = document.getElementById(id)
        return Boolean(el && el.offsetParent !== null)
      })
      let current = (visible[0] ?? sections[0])[0]
      for (const [id] of visible) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= threshold) current = id
      }
      const hashId = window.location.hash.replace(/^#/, '')
      if (
        hashId &&
        visible.some(([id]) => id === hashId) &&
        current === (visible[0] ?? sections[0])[0]
      ) {
        const hashEl = document.getElementById(hashId)
        if (hashEl && hashEl.getBoundingClientRect().top < window.innerHeight) {
          current = hashId
        }
      }
      setActive(current)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('hashchange', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('hashchange', schedule)
    }
  }, [activeDestination])
  const links = (
    <>
      {sections.map(([id, label], index) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={active === id ? 'location' : undefined}
          onClick={(event) => {
            if (
              event.button !== 0 ||
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey
            )
              return
            event.preventDefault()
            onNavigateSection?.(id)
            setActive(id)
          }}
        >
          <span>0{index + 1}</span>
          {label}
        </a>
      ))}
    </>
  )
  return (
    <>
      <nav className="case-contents-desktop" aria-label="Case study contents">
        <p className="eyebrow">In this case study</p>
        {links}
      </nav>
      <details className="case-contents-mobile">
        <summary>
          In this case study <span className="small muted">6 sections</span>
        </summary>
        <nav aria-label="Case study contents">{links}</nav>
      </details>
    </>
  )
}
