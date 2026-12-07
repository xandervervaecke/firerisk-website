/**
 * ORCID publications
 * ------------------
 * Reads the `orcid` field of every team profile and downloads that person's
 * public works from the ORCID public API (no key needed) while the site is
 * built. Pages import the result from the virtual module
 * `virtual:publications`:
 *
 *   { "0000-0002-1825-0097": [{ title, year, month, venue, type, doi, url, authors }] }
 *
 * ORCID already groups duplicate records of one work (same DOI etc.). We take
 * one record per group and also drop records with the same title and year,
 * so every publication is listed once.
 *
 * If ORCID cannot be reached, the build still succeeds: that person simply
 * shows no publications until the next build.
 */
import fs from 'node:fs'
import path from 'node:path'
import { load as loadYaml } from 'js-yaml'

const VIRTUAL_ID = 'virtual:publications'
const RESOLVED_ID = '\0' + VIRTUAL_ID
const API = 'https://pub.orcid.org/v3.0'
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---/
const ORCID_PATTERN = /(\d{4}-\d{4}-\d{4}-\d{3}[\dX])/i

/** Accepts "0000-0002-1825-0097" or "https://orcid.org/0000-0002-1825-0097". */
export function normalizeOrcid(value) {
  const match = String(value || '').match(ORCID_PATTERN)
  return match ? match[1].toUpperCase() : ''
}

function orcidsFromTeam(teamDir) {
  if (!fs.existsSync(teamDir)) return []
  const ids = new Set()
  for (const file of fs.readdirSync(teamDir)) {
    if (!file.endsWith('.md') || file.startsWith('_')) continue
    const raw = fs.readFileSync(path.join(teamDir, file), 'utf8')
    const front = raw.match(FRONTMATTER)
    if (!front) continue
    const id = normalizeOrcid((loadYaml(front[1]) || {}).orcid)
    if (id) ids.add(id)
  }
  return [...ids]
}

async function getJson(url) {
  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'FireRisk-website-build' },
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return res.json()
}

const val = (o) => (o && typeof o === 'object' ? o.value : o) ?? ''
const titleKey = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '')
const capitalise = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '')

function doiOf(work) {
  const ids = work['external-ids']?.['external-id'] || []
  const doi = ids.find((x) => x['external-id-type'] === 'doi' && x['external-id-relationship'] !== 'part-of')
  return doi ? val(doi['external-id-normalized']) || doi['external-id-value'] : ''
}

function toPublication(work) {
  const date = work['publication-date'] || {}
  const doi = doiOf(work)
  const authors = (work.contributors?.contributor || [])
    .filter((c) => !c['contributor-attributes'] || c['contributor-attributes']['contributor-role'] !== 'editor')
    .map((c) => val(c['credit-name']))
    .filter(Boolean)
  return {
    title: val(work.title?.title),
    year: Number(val(date.year)) || null,
    month: Number(val(date.month)) || null,
    venue: val(work['journal-title']),
    type: capitalise(String(work.type || '').replace(/-/g, ' ')),
    doi,
    url: doi ? `https://doi.org/${doi}` : val(work.url),
    authors,
  }
}

async function fetchPublications(orcid) {
  const summary = await getJson(`${API}/${orcid}/works`)
  // One record per ORCID group = one per unique work.
  const putCodes = (summary.group || []).map((g) => g['work-summary']?.[0]?.['put-code']).filter(Boolean)

  // Full records (with authors) come in batches of at most 100.
  const works = []
  for (let i = 0; i < putCodes.length; i += 100) {
    const bulk = await getJson(`${API}/${orcid}/works/${putCodes.slice(i, i + 100).join(',')}`)
    for (const item of bulk.bulk || []) if (item.work) works.push(item.work)
  }

  const seen = new Set()
  return works
    .map(toPublication)
    .filter((p) => {
      if (!p.title) return false
      const key = p.doi ? p.doi.toLowerCase() : `${titleKey(p.title)}-${p.year}`
      const altKey = `${titleKey(p.title)}-${p.year}`
      if (seen.has(key) || seen.has(altKey)) return false
      seen.add(key)
      seen.add(altKey)
      return true
    })
    .sort((a, b) => (b.year || 0) - (a.year || 0) || (b.month || 0) - (a.month || 0) || a.title.localeCompare(b.title))
}

export default function orcidPublications({ teamDir = 'src/content/team' } = {}) {
  let root = process.cwd()
  const cache = new Map()

  async function load() {
    const ids = orcidsFromTeam(path.resolve(root, teamDir))
    const result = {}
    await Promise.all(
      ids.map(async (id) => {
        if (!cache.has(id)) {
          try {
            const list = await fetchPublications(id)
            cache.set(id, list)
            console.log(`[orcid] ${id}: ${list.length} publications`)
          } catch (err) {
            console.warn(`[orcid] Could not load publications for ${id}: ${err.message}`)
            return
          }
        }
        result[id] = cache.get(id)
      }),
    )
    return result
  }

  return {
    name: 'firerisk-orcid',
    configResolved(config) {
      root = config.root
    },
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID
    },
    async load(id) {
      if (id !== RESOLVED_ID) return
      const data = await load()
      return `export const updated = ${JSON.stringify(new Date().toISOString().slice(0, 10))}\nexport default ${JSON.stringify(data)}`
    },
    // In dev: re-read when a team file changes (e.g. an ORCID iD was added).
    handleHotUpdate({ file, server }) {
      if (!file.replace(/\\/g, '/').includes(`${teamDir}/`)) return
      const mod = server.moduleGraph.getModuleById(RESOLVED_ID)
      if (mod) server.moduleGraph.invalidateModule(mod)
    },
  }
}
