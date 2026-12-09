import { useSyncExternalStore } from 'react'
import {
  Award,
  BadgeCheck,
  BriefcaseBusiness,
  Code2,
  FileUser,
  House,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  UserRound,
} from 'lucide-react'
import { availability, navigationGroups } from '../content/site'
import { ThemeControl } from './ThemeControl'

const icons: Record<string, typeof House> = {
  '/': House,
  '/projects': BriefcaseBusiness,
  '/skills': Code2,
  '/about': UserRound,
  '/achievements': Award,
  '/certifications': BadgeCheck,
  '/resume': FileUser,
  '/contact': Mail,
}

const subscribe = (callback: () => void) => {
  window.addEventListener('portfolio-sidebar-change', callback)
  return () => window.removeEventListener('portfolio-sidebar-change', callback)
}

export function SidebarLinks({
  path,
  mobile = false,
}: {
  path: string
  mobile?: boolean
}) {
  return (
    <nav
      className="sidebar-links"
      aria-label={mobile ? 'Mobile navigation' : 'Primary navigation'}
    >
      {navigationGroups.map((group) => (
        <div key={group.id} className="sidebar-group" data-group={group.id}>
          <span className="sidebar-group-label">{group.label}</span>
          {group.items.map(({ href, label }) => {
            const Icon = icons[href] ?? House
            const current =
              href === '/'
                ? path === '/'
                : path === href || path.startsWith(`${href}/`)
            return (
              <a
                key={href}
                href={href}
                aria-label={label}
                title={label}
                aria-current={current ? 'page' : undefined}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </a>
            )
          })}
        </div>
      ))}
    </nav>
  )
}

export function Sidebar({ path }: { path: string }) {
  const collapsed = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.sidebar === 'collapsed',
    () => false,
  )

  return (
    <aside className="portfolio-sidebar" aria-label="Portfolio sidebar">
      <div className="sidebar-top">
        <a
          className="sidebar-brand"
          href="/"
          aria-label={collapsed ? 'Joshua Salvacion, home' : undefined}
          title="Joshua Salvacion, home"
        >
          <img
            src="/brands/joshua-portrait.webp"
            alt=""
            width="160"
            height="160"
          />
          <span className="sidebar-brand-copy">
            Joshua Salvacion <small>Software engineering</small>
          </span>
          <span className="sr-only">, home</span>
        </a>
        <button
          className="sidebar-collapse"
          type="button"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          aria-controls="sidebar-body"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={() => {
            document.documentElement.dataset.sidebarAnimated = 'true'
            document.documentElement.dataset.sidebar = collapsed
              ? 'expanded'
              : 'collapsed'
            try {
              localStorage.setItem(
                'portfolio-sidebar',
                collapsed ? 'expanded' : 'collapsed',
              )
            } catch {
              /* Optional preference. */
            }
            window.dispatchEvent(new Event('portfolio-sidebar-change'))
          }}
        >
          {collapsed ? (
            <PanelLeftOpen size={18} aria-hidden="true" />
          ) : (
            <PanelLeftClose size={18} aria-hidden="true" />
          )}
        </button>
      </div>
      <div className="sidebar-body" id="sidebar-body">
        <SidebarLinks path={path} />
      </div>
      <div className="sidebar-bottom">
        <ThemeControl />
        <p className="sidebar-availability" title={availability.detail}>
          <span aria-hidden="true" />
          <span className="availability-copy">{availability.label}</span>
        </p>
      </div>
    </aside>
  )
}
