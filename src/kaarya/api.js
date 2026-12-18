import { useCallback, useEffect, useRef, useState } from 'react'

// Talks to the Kaarya server at /api/kaarya. The x-kaarya header blocks cross-site form posts.
export class ApiError extends Error {}

export async function api(path, { method = 'GET', json, form } = {}) {
  const res = await fetch('/api/kaarya' + path, {
    method, credentials: 'same-origin',
    headers: { 'x-kaarya': '1', ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    body: json !== undefined ? JSON.stringify(json) : form,
  })
  let data = {}
  try { data = await res.json() } catch { /* empty body */ }
  if (res.status === 401 && data.signedOut) window.dispatchEvent(new Event('kaarya:signedout'))
  if (!res.ok) throw new ApiError(data.error || (res.status === 413 ? 'The upload is too large (4 MB at most).' : 'Something went wrong. Please try again.'))
  return data
}

/** Ask every open screen to load its data again (after a change). */
export const refreshAll = () => window.dispatchEvent(new Event('kaarya:refresh'))

/** Loads data for a screen, reloads after changes, and refreshes every 15 seconds while the tab is visible. */
export function useData(path, { poll = true } = {}) {
  const [state, setState] = useState({ data: null, error: '', loading: true })
  const latest = useRef(path)
  latest.current = path
  const load = useCallback(async () => {
    if (!path) return
    try {
      const data = await api(path)
      if (latest.current === path) setState({ data, error: '', loading: false })
    } catch (e) {
      if (latest.current === path) setState((s) => ({ ...s, error: e.message, loading: false }))
    }
  }, [path])
  useEffect(() => {
    setState((s) => ({ ...s, loading: true }))
    load()
    const onRefresh = () => load()
    window.addEventListener('kaarya:refresh', onRefresh)
    const t = poll ? setInterval(() => document.visibilityState === 'visible' && load(), 15000) : null
    return () => { window.removeEventListener('kaarya:refresh', onRefresh); if (t) clearInterval(t) }
  }, [load, poll])
  return { ...state, reload: load }
}

/** Form helper: runs `fn(formData)`, shows its { ok, error, link } and resets the form on success if asked. */
export function useForm(fn, { reset = false, onDone } = {}) {
  const [state, setState] = useState(null)
  const [pending, setPending] = useState(false)
  const onSubmit = async (e) => {
    e.preventDefault()
    const el = e.currentTarget
    setPending(true)
    try {
      const r = (await fn(new FormData(el))) || {}
      setState(r.ok || r.link ? r : null)
      if (reset) el.reset()
      refreshAll()
      onDone?.(r)
    } catch (err) {
      setState({ error: err.message })
    } finally {
      setPending(false)
    }
  }
  return { state, setState, pending, onSubmit }
}

/** FormData → plain object; repeated names become arrays when listed in `many`, checkboxes become true/false. */
export function formJson(fd, { many = [], checks = [] } = {}) {
  const o = {}
  for (const [k, v] of fd.entries()) {
    if (many.includes(k)) (o[k] ||= []).push(v)
    else o[k] = v
  }
  for (const c of checks) o[c] = fd.get(c) === 'on'
  return o
}
