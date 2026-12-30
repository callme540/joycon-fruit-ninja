export function renderGameTitle(element: HTMLHeadingElement, title: string) {
  const isHomeTitle = title === '防災小英雄'
  element.classList.toggle('cartoon-title', isHomeTitle)
  if (!isHomeTitle) {
    element.textContent = title
    element.removeAttribute('aria-label')
    return
  }
  element.setAttribute('aria-label', title)
  element.replaceChildren(...Array.from(title, (character, index) => {
    const glyph = document.createElement('span')
    glyph.className = `title-glyph title-glyph-${index + 1}`
    glyph.setAttribute('aria-hidden', 'true')
    glyph.textContent = character
    return glyph
  }))
}
