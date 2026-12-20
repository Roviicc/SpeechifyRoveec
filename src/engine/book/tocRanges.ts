import type { BookIndex, FlatBlock } from '@/engine/book/bookIndex'
import type { TocEntry } from '@/engine/book/types'

export interface TocRange {
  /** first global block of the entry */
  block: number
  /** first and last sentence (end < start when the entry has nothing to read) */
  start: number
  end: number
}

/** First sentence whose block is >= `block` (sentences are ordered by block). */
function firstSentenceAt(index: BookIndex, block: number): number {
  const s = index.sentences
  let lo = 0
  let hi = s.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (s[mid].block < block) lo = mid + 1
    else hi = mid
  }
  return lo
}

/** Letters and digits only, lower case: "1.2  Getting Started" -> "12gettingstarted". */
const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '')

/**
 * A PDF outline entry only names its page, so a subtitle further down the page would open at the top of the page.
 * Find the entry's own heading on that page by its title: a heading that starts with the title (or a heading that
 * is the start of the title, when the PDF split it over lines), else any block that starts with the title.
 */
function headingOnPage(index: BookIndex, section: number, title: string): number | undefined {
  const t = norm(title)
  if (t.length < 2) return undefined
  const from = index.sectionBlockStart[section] ?? 0
  const to = index.sectionBlockStart[section + 1] ?? index.blocks.length
  const blocks: FlatBlock[] = index.blocks.slice(from, to).filter((b) => !b.skippedAll && b.page !== undefined)
  const heading = blocks.find((b, k) => {
    if (b.kind !== 'h') return false
    const n = norm(b.text)
    if (!n) return false
    if (n.startsWith(t)) return true
    // split heading ("1.2" / "Getting started"): this line and the next must spell the title together
    if (!t.startsWith(n)) return false
    const joined = n + norm(blocks[k + 1]?.text ?? '')
    return joined.startsWith(t) || (joined.length > n.length && t.startsWith(joined))
  })
  return (heading ?? blocks.find((b) => norm(b.text).startsWith(t)))?.index
}

/** First global block of every TOC entry. */
export function tocBlocks(toc: TocEntry[], index: BookIndex): number[] {
  return toc.map((t) => {
    if (t.block !== undefined) return (index.sectionBlockStart[t.section] ?? 0) + t.block
    return headingOnPage(index, t.section, t.title) ?? index.sectionBlockStart[t.section] ?? 0
  })
}

/** Sentence range of every TOC entry: from its start to the next entry at the same or a higher level. */
export function tocRanges(toc: TocEntry[], index: BookIndex): TocRange[] {
  const blocks = tocBlocks(toc, index)
  const starts = blocks.map((b) => firstSentenceAt(index, b))
  return toc.map((t, i) => {
    let j = i + 1
    while (j < toc.length && toc[j].level > t.level) j++
    const end = (j < toc.length ? starts[j] : index.sentences.length) - 1
    return { block: blocks[i], start: starts[i], end }
  })
}
