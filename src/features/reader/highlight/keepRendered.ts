import type { BookIndex } from '@/engine/book/bookIndex'

/**
 * Sections of the reflowed text are laid out lazily (`content-visibility: auto`, an estimated 1200px until rendered).
 * Measuring text inside a section that is not rendered gives wrong positions, so auto-scroll aimed at a chapter the
 * voice just entered would fly thousands of pixels off and then bounce back as the chapters it passed got laid out.
 * Keep the section of the current sentence and of the next one always rendered (class `cv-on`), so the positions
 * auto-scroll reads are real.
 */
export function keepVoiceRendered(container: HTMLElement | null, index: BookIndex | null, i: number) {
  if (!container || !index) return
  const want = new Set<string>()
  for (const k of [i, i + 1]) {
    const s = index.sentences[k]?.section
    if (s !== undefined) want.add(String(s))
  }
  container.querySelectorAll<HTMLElement>('section.cv-on').forEach((el) => {
    if (!want.has(el.dataset.s ?? '')) el.classList.remove('cv-on')
  })
  for (const s of want) container.querySelector<HTMLElement>(`section[data-s="${s}"]`)?.classList.add('cv-on')
}
