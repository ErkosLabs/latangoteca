/**
 * What a version is CALLED. The one place that decides it.
 *
 * Piero, 2026-11-17: "change it to beta 1. Any previous version will be called
 * Alpha X (the number). Lets start fresh as Beta 1. Make all the changes
 * necessary to avoid confusion in the future."
 *
 * Two things, never to be mixed up:
 *   • the VERSION, in package.json — what the computer compares:  1.0.0-beta.1
 *   • the NAME, what people say and what is printed everywhere:   Beta 1
 *
 * The first era's builds were numbered 0.1.0-beta.1 … 0.1.0-beta.10. They are
 * the ALPHAS now: Alpha 1 … Alpha 10. The Beta era starts at 1.0.0-beta.1.
 * The numbers were not reused on purpose: a new build numbered 0.1.0-beta.1
 * would have had the same app name and the same identity as the very first
 * tester build, and macOS refuses an unsigned app that turns up where another
 * with its identity was approved.
 *
 * Plain JavaScript, with its types beside it (version-name.d.mts), because the
 * release script and the manual's build run in Node and the app is TypeScript:
 * all of them import THIS file. Never write a version's name by hand.
 *
 *   1.0.0-beta.3   → Beta 3          0.1.0-beta.7 → Alpha 7
 *   1.0.0          → 1.0             0.1.0-beta   → Alpha 0
 *   1.0.0-beta.1.5 → Beta 1.5        (a build between two: 2026-12-08)
 *   1.1.0-beta.2   → 1.1 Beta 2      beta.7       → Alpha 7   (the short form
 *                                    the first era stored as a report's "fixed in")
 */
function versionName(version) {
  const s = String(version ?? '').trim()
  let m
  if ((m = /^0\.1\.0-beta(?:\.(\d+))?$/.exec(s))) return `Alpha ${m[1] ?? 0}`
  if ((m = /^beta\.(\d+)$/.exec(s))) return `Alpha ${m[1]}`
  // the number after the word may carry a point: 1.0.0-beta.1.5 is Beta 1.5, a build between Beta 1 and Beta 2
  if ((m = /^(\d+)\.(\d+)\.(\d+)(?:-([a-z]+)\.(\d+(?:\.\d+)?))?$/i.exec(s))) {
    const [, a, b, c, kind, n] = m
    const base = c === '0' ? `${a}.${b}` : `${a}.${b}.${c}`
    if (!kind) return base
    const word = kind[0].toUpperCase() + kind.slice(1).toLowerCase()
    return a === '1' && b === '0' && c === '0' ? `${word} ${n}` : `${base} ${word} ${n}`
  }
  return s
}

/** the name with the version beside it, for a place that must be exact: "Beta 1 (1.0.0-beta.1)" */
function versionFull(version) {
  const name = versionName(version)
  return name === String(version ?? '').trim() ? name : `${name} (${String(version).trim()})`
}

window.versionName = versionName
