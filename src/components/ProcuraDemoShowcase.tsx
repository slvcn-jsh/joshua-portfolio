import { ArrowUpRight } from 'lucide-react'

export function ProcuraDemoShowcase({ href }: { href: string }) {
  return (
    <div className="procura-demo-showcase" aria-labelledby="procura-demo-title">
      <span className="status-label">
        Live application · Fictional shared data
      </span>
      <h3 id="procura-demo-title">Try the procurement workflow</h3>
      <p>
        Follow a request through approval, purchasing, receiving and its audit
        trail. No signup or password entry: ready-made accounts and example
        records are waiting in the live application.
      </p>
      <div className="procura-demo-actions">
        <a
          className="button button-primary"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
        >
          Try live demo <ArrowUpRight size={16} aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        <p className="small muted">
          Choose <strong>Start guided demo</strong> to try the workflow, or{' '}
          <strong>Explore read-only</strong> to inspect it as an Auditor.
        </p>
      </div>
      <p className="small muted">
        Records are shared between visitors. Use fictional details; company
        records stay separate. Role changes are server authenticated and demo
        account administration is read-only.
      </p>
    </div>
  )
}
