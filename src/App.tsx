import { useCallback, useMemo, useState } from 'react'
import { checkDomainAvailability } from './api/whoisjson'
import './App.css'

/** All extensions users can toggle; `.com` and `.tv` are selected by default. */
const TLD_OPTIONS = ['.com', '.tv', '.net', '.org', '.io', '.dev', '.app', '.co'] as const

const DEFAULT_SELECTED_TLDS: string[] = ['.com', '.tv']

type Row = {
  domain: string
  available: boolean | null
  loading: boolean
  error: string | null
}

function normalizeLabel(raw: string): string {
  return raw.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0] ?? ''
}

function buildDomains(label: string, tlds: string[]): string[] {
  const s = normalizeLabel(label)
  if (!s) return []
  if (s.includes('.')) {
    return [s]
  }
  return tlds.map((tld) => `${s}${tld}`)
}

export default function App() {
  const [label, setLabel] = useState('')
  const [selectedTlds, setSelectedTlds] = useState<string[]>([...DEFAULT_SELECTED_TLDS])
  const [rows, setRows] = useState<Row[]>([])
  const [busy, setBusy] = useState(false)
  const [lastRemaining, setLastRemaining] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const domainsToCheck = useMemo(
    () => buildDomains(label, selectedTlds),
    [label, selectedTlds]
  )

  const toggleTld = (tld: string) => {
    setSelectedTlds((prev) =>
      prev.includes(tld) ? prev.filter((t) => t !== tld) : [...prev, tld]
    )
  }

  const runChecks = useCallback(async () => {
    const list = buildDomains(label, selectedTlds)
    if (list.length === 0) {
      setFormError('Enter a name (e.g. myproject) or a full domain (e.g. myproject.com).')
      return
    }
    setFormError(null)
    setBusy(true)
    setRows(
      list.map((domain) => ({
        domain,
        available: null,
        loading: true,
        error: null,
      }))
    )

    const batchSize = 3
    for (let i = 0; i < list.length; i += batchSize) {
      const chunk = list.slice(i, i + batchSize)
      await Promise.all(
        chunk.map(async (domain) => {
          try {
            const { data, remainingRequests } = await checkDomainAvailability(domain)
            setLastRemaining(remainingRequests)
            setRows((prev) => {
              const next = prev.map((row) =>
                row.domain === domain
                  ? { ...row, available: data.available, loading: false, error: null }
                  : row
              )
              return next
            })
          } catch (e) {
            const message = e instanceof Error ? e.message : 'Request failed'
            setRows((prev) => {
              const next = prev.map((row) =>
                row.domain === domain
                  ? { ...row, available: null, loading: false, error: message }
                  : row
              )
              return next
            })
          }
        })
      )
    }
    setBusy(false)
  }, [label, selectedTlds])

  return (
    <div className="app">
      <header className="header">
        <h1>Find my domain</h1>
        <p className="lede">
          See which names are still free to register using the{' '}
          <a href="https://whoisjson.com/documentation" target="_blank" rel="noreferrer">
            WhoisJSON
          </a>{' '}
          availability API (free tier: 1,000 lookups/month).
        </p>
      </header>

      <section className="panel" aria-labelledby="search-heading">
        <h2 id="search-heading" className="sr-only">
          Search
        </h2>
        <label className="field">
          <span className="field-label">Name or domain</span>
          <input
            type="text"
            className="input"
            placeholder="domia"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        </label>

        <fieldset className="tlds">
          <legend className="field-label">Extensions (for a single label)</legend>
          <div className="tld-grid">
            {TLD_OPTIONS.map((tld) => (
              <label key={tld} className="tld-chip">
                <input
                  type="checkbox"
                  checked={selectedTlds.includes(tld)}
                  onChange={() => toggleTld(tld)}
                />
                <span>{tld}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {formError && <p className="form-error">{formError}</p>}

        <button
          type="button"
          className="primary"
          onClick={() => void runChecks()}
          disabled={busy || domainsToCheck.length === 0}
        >
          {busy ? 'Checking…' : 'Check availability'}
        </button>
      </section>

      {rows.length > 0 && (
        <section className="results" aria-live="polite">
          <h2 className="results-title">Results</h2>
          <ul className="result-list">
            {rows.map((row) => (
              <li key={row.domain} className="result-row">
                <span className="result-domain">{row.domain}</span>
                {row.loading && <span className="badge muted">Checking…</span>}
                {!row.loading && row.error && (
                  <span className="badge error" title={row.error}>
                    Error
                  </span>
                )}
                {!row.loading && !row.error && row.available === true && (
                  <span className="badge success">Available</span>
                )}
                {!row.loading && !row.error && row.available === false && (
                  <span className="badge taken">Taken</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="footer">
        <p>
          Set <code>WHOISJSON_TOKEN</code> in <code>.env</code> for local dev (proxied; key stays
          off the client). For a static build with direct API calls, set{' '}
          <code>VITE_WHOISJSON_API_BASE</code> and <code>VITE_WHOISJSON_TOKEN</code> — see{' '}
          <code>.env.example</code>.
        </p>
        {lastRemaining != null && (
          <p className="quota">Remaining API requests (header): {lastRemaining}</p>
        )}
      </footer>
    </div>
  )
}
