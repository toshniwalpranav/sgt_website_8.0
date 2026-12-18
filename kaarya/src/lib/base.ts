/** Kaarya runs under www.shreegajanantechnologies.com/kaarya. Plain links (not <Link>) need this prefix. */
export const BASE = "/kaarya";
export const withBase = (p: string) => (p.startsWith(BASE + "/") || p === BASE ? p : BASE + (p.startsWith("/") ? p : "/" + p));
