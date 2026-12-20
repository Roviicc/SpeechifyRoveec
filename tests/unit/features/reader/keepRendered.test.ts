import { describe, expect, it } from 'vitest'
import { buildBookIndex } from '@/engine/book/bookIndex'
import type { BookDoc } from '@/engine/book/types'
import { DEFAULT_SKIP as SKIP } from '@/engine/text/types'
import { keepVoiceRendered } from '@/features/reader/highlight/keepRendered'

const p = (text: string) => ({ text, kind: 'p' as const })
const doc: BookDoc = {
  version: 1,
  type: 'epub',
  title: 'T',
  sections: [
    { title: 'A', blocks: [p('One. Two.')] },
    { title: 'B', blocks: [p('Three.')] },
    { title: 'C', blocks: [p('Four. Five.')] },
  ],
  toc: [],
}

describe('keepVoiceRendered', () => {
  it("keeps the voice's section and the next sentence's section laid out, and only those", () => {
    const index = buildBookIndex(doc, { skip: SKIP, dictionary: [] })
    const root = document.createElement('div')
    root.innerHTML = '<section data-s="0"></section><section data-s="1"></section><section data-s="2"></section>'
    const on = () => [...root.querySelectorAll<HTMLElement>('section.cv-on')].map((e) => e.dataset.s)
    keepVoiceRendered(root, index, 0) // "One." -> next "Two." in the same section
    expect(on()).toEqual(['0'])
    keepVoiceRendered(root, index, 1) // last sentence of A: the next one is in B
    expect(on()).toEqual(['0', '1'])
    keepVoiceRendered(root, index, 3) // "Four." in C
    expect(on()).toEqual(['2'])
  })
})
