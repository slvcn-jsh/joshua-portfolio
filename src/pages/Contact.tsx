import { useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  MessageCircle,
} from 'lucide-react'
import { availability, identity } from '../content/site'
import { PageIntro, ExternalLink } from '../components/Layout'
import { BrandIcon } from '../components/BrandIcon'

export function Contact() {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  )
  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(identity.email)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
  }
  function openFeedbackComposer(trigger: HTMLButtonElement) {
    window.dispatchEvent(
      new CustomEvent('portfolio:open-feedback', { detail: { trigger } }),
    )
  }
  return (
    <div className="container page-bottom contact-page">
      <PageIntro title="Contact">
        <p>
          For software engineering internships, project conversations or
          questions about my work, email is the fastest way to reach me.
        </p>
        <p className="contact-availability" role="status">
          <span className="contact-availability-dot" aria-hidden="true" />
          <strong>{availability.label}:</strong>{' '}
          <span>{availability.detail}</span>
        </p>
      </PageIntro>
      <div className="contact-grid">
        <section className="contact-card" data-reveal>
          <BrandIcon name="Gmail" />
          <p className="eyebrow">Direct email</p>
          <h2>
            <a href={`mailto:${identity.email}`}>{identity.email}</a>
          </h2>
          <p>Send a message directly from your preferred email client.</p>
          <div className="contact-actions">
            <a
              className="button button-primary"
              href={`mailto:${identity.email}`}
            >
              Send email <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <button
              type="button"
              className="button button-secondary"
              onClick={copyEmail}
            >
              {copyState === 'copied' ? (
                <Check size={16} aria-hidden="true" />
              ) : (
                <Copy size={16} aria-hidden="true" />
              )}
              {copyState === 'copied' ? 'Copied' : 'Copy email'}
            </button>
          </div>
          <p className="copy-status small" role="status" aria-live="polite">
            {copyState === 'copied'
              ? 'Email address copied to your clipboard.'
              : copyState === 'failed'
                ? 'Copy is unavailable. Select the email address above or use Send email.'
                : ''}
          </p>
        </section>
        <section className="contact-card github-card" data-reveal>
          <BrandIcon name="GitHub" />
          <p className="eyebrow">GitHub</p>
          <h2>slvcn-jsh</h2>
          <p>
            Review public repositories and code history behind the portfolio and
            projects.
          </p>
          <ExternalLink href={identity.github}>
            Visit GitHub profile
          </ExternalLink>
        </section>
        <section className="contact-card linkedin-card" data-reveal>
          <a
            className="contact-brand-link"
            href={identity.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Joshua Salvacion on LinkedIn (opens in a new tab)"
          >
            <BrandIcon name="LinkedIn" />
          </a>
          <p className="eyebrow">LinkedIn</p>
          <h2>{identity.shortName}</h2>
          <p>
            Connect professionally for internship opportunities and engineering
            conversations.
          </p>
          <ExternalLink href={identity.linkedin}>
            Visit LinkedIn profile
          </ExternalLink>
        </section>
      </div>
      <div className="contact-secondary">
        <div className="contact-extra-card">
          <p className="eyebrow">Resume &amp; background</p>
          <p className="muted">
            Prefer the one-page summary or full technical write-ups?
          </p>
          <div className="contact-extra-links">
            <a className="text-link" href="/resume">
              View my resume <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a className="text-link" href="/projects">
              Browse projects <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className="contact-extra-card">
          <p className="eyebrow">Optional quick note</p>
          <p className="muted">
            Prefer sending a brief portfolio note in-browser instead of opening
            an email client?
          </p>
          <button
            type="button"
            className="button button-secondary contact-feedback-action"
            onClick={(event) => openFeedbackComposer(event.currentTarget)}
          >
            <MessageCircle size={16} aria-hidden="true" />
            Open feedback form
          </button>
          <p className="contact-nojs-note small muted">
            In-browser submission requires JavaScript; use the direct email link
            above anytime.
          </p>
        </div>
      </div>
    </div>
  )
}
