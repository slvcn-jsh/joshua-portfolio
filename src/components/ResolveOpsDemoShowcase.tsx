import { ArrowUpRight } from 'lucide-react'

export function ResolveOpsDemoShowcase({ href }: { href?: string }) {
  return (
    <div className="project-brief" aria-labelledby="resolveops-demo-title">
      <div>
        <span className="status-label">
          {href
            ? 'Interactive application · Fictional data'
            : 'Interactive access in preparation'}
        </span>
        <h3 id="resolveops-demo-title">
          Follow a request from report to resolution
        </h3>
        <p>
          The demo brings requester, support agent and administrator views into
          one temporary workspace. Report a fictional issue, switch to the
          support role to handle it, then return as the requester to confirm the
          resolution.
        </p>
        {href ? (
          <a
            className="button button-primary"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
          >
            Try ResolveOps <ArrowUpRight size={16} aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : (
          <p className="small muted">
            The working demo has been exercised locally. Public access is being
            prepared; explore the workflow and verification record on this page.
          </p>
        )}
      </div>
      <div>
        <h3>A workspace of your own</h3>
        <p>
          No signup or password entry is needed in the demo. Each visitor gets a
          private fictional workspace for up to two hours, with role switching
          and a reset for starting again.
        </p>
        <p className="small muted">
          Use fictional details. Account security changes, file uploads and
          external integrations are restricted in the demonstration.
        </p>
        {href && (
          <p className="small muted">
            Free hosting can sleep between visits, so the first opening may take
            longer. Background work resumes when the application wakes.
          </p>
        )}
      </div>
    </div>
  )
}
