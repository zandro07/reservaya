// APIs del navegador que jsdom no trae y que usan React Router y Framer Motion
const { TextEncoder, TextDecoder } = require('node:util')
Object.assign(globalThis, { TextEncoder, TextDecoder })

if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  })
}
class ObservadorFalso {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}
window.IntersectionObserver = window.IntersectionObserver || ObservadorFalso
window.ResizeObserver = window.ResizeObserver || ObservadorFalso
window.scrollTo = () => {}
Element.prototype.scrollIntoView = () => {}
