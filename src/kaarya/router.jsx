import { useEffect, useState } from 'react'

// Kaarya uses hash addresses: /kaarya/#/board, /kaarya/#/stories/SGT-101?task=3
const parse = () => {
  const h = window.location.hash.replace(/^#/, '') || '/board'
  const [path, qs = ''] = h.split('?')
  return { path: path || '/board', query: Object.fromEntries(new URLSearchParams(qs)) }
}

export function useRoute() {
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const on = () => { setRoute(parse()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export const go = (to) => { window.location.hash = to.startsWith('#') ? to : '#' + to }

/** A link inside Kaarya: <A href="/stories/SGT-101">. */
export const A = ({ href, children, ...rest }) => <a href={'#' + href} {...rest}>{children}</a>
