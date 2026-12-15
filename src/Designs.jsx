import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// Website Designs: every ready-made website, grouped by business type. View only: no editing, no download.
// The designs come from the website editor's own files in public/builder, so the site and the editor never differ.
let loading
// Loaded as text and run from memory: works the same with npm run dev (where Vite will not serve public/ files as
// modules) and on the live site. Both files are self-contained (no imports of their own).
const loadModule = url => fetch(url).then(r => r.ok ? r.text() : Promise.reject(new Error(url)))
  .then(code => { const blob = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })); return import(/* @vite-ignore */ blob).finally(() => URL.revokeObjectURL(blob)) })
export function loadDesigns() {
  loading ||= Promise.all([loadModule('/builder/render.js'), loadModule('/builder/templates-data.js')])
    .then(([r, t]) => ({ ...r, ...t }))
  loading.catch(() => { loading = null })
  return loading
}
// the chosen design is remembered for the request form
export const pickedDesign = { get: () => { try { return sessionStorage.getItem('sgt-design') || '' } catch { return '' } }, set: t => { try { sessionStorage.setItem('sgt-design', t) } catch {} } }

const page = (d, type, mode) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="${d.fontsUrl.replaceAll('&', '&amp;')}"><style>*{box-sizing:border-box}body{margin:0}${d.css}${mode === 'thumb' ? '.wa,.disc{display:none!important}html{overflow:hidden}' : ''}</style></head>
<body>${mode === 'thumb' ? d.siteHtml({ ...d.templates[type], _edit: true }, type, 'home').replace(/ onclick="[^"]*"/g, '') : d.siteHtml({ ...d.templates[type], _edit: true }, type, 'home')}</body></html>`
const nameOf = (d, t) => d.designs[t]?.name || t[0].toUpperCase() + t.slice(1)
const noteOf = (d, t) => d.designs[t]?.note || 'Classic'

function Thumb({ d, type, onOpen }) {
  const box = useRef(null)
  const [scale, setScale] = useState(0.22)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / 1280))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  return (
    <button className="dz-thumb" ref={box} onClick={onOpen} aria-label={`Preview the ${nameOf(d, type)} design`}>
      <iframe title="" aria-hidden="true" tabIndex={-1} loading="lazy" sandbox="" srcDoc={page(d, type, 'thumb')} style={{ transform: `scale(${scale})` }} />
    </button>
  )
}

export default function Designs({ onApply }) {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  const [fam, setFam] = useState('all')
  const [view, setView] = useState(() => window.location.hash.match(/^#\/designs\/([\w-]+)/)?.[1] || '')
  const close = useRef(null)
  useEffect(() => { loadDesigns().then(setD, () => setError('The designs could not be loaded. Please refresh the page.')) }, [])
  useEffect(() => {
    if (!view) return
    close.current?.focus()
    const esc = e => e.key === 'Escape' && setView('')
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [view])
  const apply = t => { pickedDesign.set(t); setView(''); onApply(t) }
  const valid = d && view && d.templates[view]
  return (
    <section id="designs">
      <div className="wrap">
        <h2>Website Designs</h2>
        <p className="sub">Pick a design you like for your business, then press Apply now. We will email you a private link to make it yours, free.</p>
        {!d ? <p role="status">{error || 'Loading designs...'}</p> : <>
          <div className="dz-tabs" role="group" aria-label="Business type">
            {[{ id: 'all', label: 'All' }, ...d.catalog].map(c => <button key={c.id} aria-pressed={fam === c.id} onClick={() => setFam(c.id)}>{c.label}</button>)}
          </div>
          {d.catalog.filter(c => fam === 'all' || c.id === fam).map(c => (
            <div key={c.id} className="dz-group">
              <h3>{c.label}</h3>
              <div className="dz-grid">
                {c.items.map(t => (
                  <article key={t} className="dz-card">
                    <Thumb d={d} type={t} onOpen={() => setView(t)} />
                    <div className="dz-info">
                      <b>{nameOf(d, t)}</b><small>{noteOf(d, t)}</small>
                      <div className="dz-btns"><button className="btn ghost" onClick={() => setView(t)}>Preview</button><button className="btn" onClick={() => apply(t)}>Apply now</button></div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </>}
      </div>
      {valid && createPortal(
        <div className="dz-modal" role="dialog" aria-modal="true" aria-label={`${nameOf(d, view)} design`}>
          <div className="dz-bar">
            <b>{nameOf(d, view)} <small>{noteOf(d, view)}</small></b>
            <span>Click the menu inside to see each page.</span>
            <button className="btn" onClick={() => apply(view)}>Apply now</button>
            <button className="btn ghost" ref={close} onClick={() => setView('')}>Close</button>
          </div>
          <iframe title={`${nameOf(d, view)} design preview`} sandbox="allow-scripts allow-popups" srcDoc={page(d, view, 'view')} />
        </div>, document.body
      )}
    </section>
  )
}
