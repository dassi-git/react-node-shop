// Runs before every test file (Create React App picks this file up automatically).
import '@testing-library/jest-dom'
// jsdom has no fetch/Request/Response; RTK Query needs them. Each test replaces fetch itself (see test/fakeApi.js).
import 'whatwg-fetch'
import { TextEncoder, TextDecoder } from 'util'

if (!global.TextEncoder) global.TextEncoder = TextEncoder
if (!global.TextDecoder) global.TextDecoder = TextDecoder

// Browser APIs that jsdom doesn't implement but the layout and PrimeReact touch.
window.scrollTo = jest.fn()
Element.prototype.scrollTo = jest.fn()
Element.prototype.scrollIntoView = jest.fn()
window.alert = jest.fn()

if (!window.matchMedia) {
    window.matchMedia = (query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false
    })
}

class NoopObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
if (!window.ResizeObserver) window.ResizeObserver = NoopObserver
if (!window.IntersectionObserver) window.IntersectionObserver = NoopObserver

afterEach(() => {
    sessionStorage.clear()
    document.cookie.split(';').forEach((c) => {
        const name = c.split('=')[0].trim()
        if (name) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`
    })
})

// PrimeReact injects modern CSS that jsdom's parser can't read; it is harmless noise in test output.
const originalConsoleError = console.error
beforeAll(() => {
    jest.spyOn(console, 'error').mockImplementation((...args) => {
        const first = args[0]
        const text = typeof first === 'string' ? first : first?.message || ''
        if (text.includes('Could not parse CSS stylesheet')) return
        originalConsoleError(...args)
    })
})
