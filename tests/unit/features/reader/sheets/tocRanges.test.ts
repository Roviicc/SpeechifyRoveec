import { describe, expect, it } from 'vitest'
import { buildBookIndex } from '@/engine/book/bookIndex'
import type { BookDoc } from '@/engine/book/types'
import { tocRanges } from '@/features/reader/sheets/tocRanges'
import { DEFAULT_SKIP as SKIP } from '@/engine/text/types'

const p = (text: string) => ({ text, kind: 'p' as const })
const doc: BookDoc = {
  version: 1,
  type: 'epub',
  title: 'T',
  sections: [
    { title: 'A', blocks: [p('One. Two.'), p('Three.')] },
    { title: 'B', blocks: [p('Four.'), p('Five. Six.')] },
  ],
  toc: [
    { title: 'A', section: 0, level: 0 },
    { title: 'B', section: 1, level: 0 },
    { title: 'B.1', section: 1, block: 1, level: 1 },
  ],
}

describe('tocRanges', () => {
  it('spans each entry to the next entry at the same or a higher level', () => {
    const index = buildBookIndex(doc, { skip: SKIP, dictionary: [] })
    expect(index.sentences).toHaveLength(6)
    const r = tocRanges(doc.toc, index)
    expect(r[0]).toEqual({ block: 0, start: 0, end: 2 })
    expect(r[1]).toEqual({ block: 2, start: 3, end: 5 })
    expect(r[2]).toEqual({ block: 3, start: 4, end: 5 })
  })
})

describe('tocRanges for PDF outlines (entries name only a page)', () => {
  const at = (page: number) => (b: { text: string; kind: 'p' | 'h' }) => ({ ...b, page })
  const h = (text: string) => ({ text, kind: 'h' as const })
  const pdf: BookDoc = {
    version: 1,
    type: 'pdf',
    title: 'T',
    sections: [
      { title: 'p1', blocks: [h('1 Introduction'), p('Some text.'), h('1.1 Background'), p('More text.')].map(at(0)) },
      { title: 'p2', blocks: [p('Running on.'), h('1.2'), h('Getting started'), p('Even more.')].map(at(1)) },
    ],
    toc: [
      { title: 'Introduction', section: 0, level: 0 },
      { title: '1.1 Background', section: 0, level: 1 },
      { title: '1.2 Getting Started', section: 1, level: 1 },
      { title: 'Not on the page', section: 1, level: 1 },
    ],
  }
  it("starts a subtitle at its own heading on the page, not at the page's top", () => {
    const index = buildBookIndex(pdf, { skip: SKIP, dictionary: [] })
    const r = tocRanges(pdf.toc, index)
    expect(r.map((x) => x.block)).toEqual([0, 2, 5, 4])
    expect(index.blocks[r[1].block].text).toBe('1.1 Background')
    // a heading split over two lines: the first part matches the start of the title
    expect(index.blocks[r[2].block].text).toBe('1.2')
  })
})
