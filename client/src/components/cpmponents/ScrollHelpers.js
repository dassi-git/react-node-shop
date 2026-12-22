import { useEffect, useRef, useState } from "react"
import { useLocation, useNavigationType } from "react-router-dom"
import "./ScrollHelpers.css"

// A new page opens at its top; going Back keeps the browser's own position.
export const ScrollToTopOnNavigate = () => {
    const { pathname } = useLocation()
    const navType = useNavigationType()

    useEffect(() => {
        if (navType !== "POP") window.scrollTo({ top: 0, left: 0, behavior: "instant" })
    }, [pathname, navType])

    return null
}

// Drag scrolling: press the left mouse button anywhere on the page and drag up or down;
// the page follows the mouse like a touch screen, and a quick release glides on a little.
// A drag never counts as a click, so letting go over a product doesn't open it.
// Not on form fields, sliders, dropdowns, dialogs or the scrollbar; mouse (fine pointer) only.
const DRAG_THRESHOLD = 6          // px of movement before a press becomes a drag
const DRAG_FRICTION = 0.94        // glide slows by this factor each frame
const DRAG_MIN_GLIDE = 0.25       // px/ms; slower releases just stop
const NO_DRAG = 'input, textarea, select, [contenteditable="true"], .p-slider, .p-inputnumber, .p-dropdown, .p-dropdown-panel, .p-multiselect-panel, .p-datepicker, .p-dialog, .p-dialog-mask, .p-toast, .mobile-drawer, .cat-chips, .home-categories'

export const DragScroll = () => {
    useEffect(() => {
        if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return undefined

        let pressed = false
        let dragging = false
        let startY = 0, startX = 0, lastY = 0
        let samples = []            // recent [time, y] pairs for the release speed
        let glide = 0

        const stopGlide = () => { if (glide) cancelAnimationFrame(glide); glide = 0 }
        const endDrag = () => {
            pressed = false
            if (dragging) {
                dragging = false
                document.documentElement.classList.remove("is-drag-scrolling")
            }
        }

        const onDown = (e) => {
            stopGlide()
            if (e.button !== 0 || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return
            if (e.clientX >= document.documentElement.clientWidth) return          // the scrollbar
            if (!(e.target instanceof Element) || e.target.closest(NO_DRAG)) return
            if (document.body.classList.contains("p-overflow-hidden")) return       // a dialog is open
            pressed = true
            startY = lastY = e.clientY
            startX = e.clientX
            samples = [[performance.now(), e.clientY]]
        }

        const onMove = (e) => {
            if (!pressed) return
            if (!(e.buttons & 1)) { endDrag(); return }
            if (!dragging) {
                const dy = Math.abs(e.clientY - startY), dx = Math.abs(e.clientX - startX)
                if (dy < DRAG_THRESHOLD || dy < dx) {               // mostly sideways = text selection
                    if (dx >= DRAG_THRESHOLD) pressed = false
                    return
                }
                dragging = true
                lastY = e.clientY
                document.documentElement.classList.add("is-drag-scrolling")
                window.getSelection()?.removeAllRanges()
            }
            e.preventDefault()
            window.scrollBy({ top: lastY - e.clientY, behavior: "instant" })
            lastY = e.clientY
            const now = performance.now()
            samples.push([now, e.clientY])
            while (samples.length > 2 && now - samples[0][0] > 90) samples.shift()
        }

        const onUp = () => {
            if (!pressed) return
            const wasDragging = dragging
            endDrag()
            if (!wasDragging) return

            // The release is not a click on whatever is under the mouse
            const swallow = (ev) => { ev.preventDefault(); ev.stopPropagation() }
            window.addEventListener("click", swallow, { capture: true, once: true })
            setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0)

            // Glide on after a quick release
            const [t0, y0] = samples[0]
            const [t1, y1] = samples[samples.length - 1]
            let v = t1 > t0 ? (y0 - y1) / (t1 - t0) : 0             // px/ms, + = down
            if (Math.abs(v) < DRAG_MIN_GLIDE) return
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
            let last = performance.now()
            const step = (now) => {
                const dt = Math.min(32, now - last); last = now
                const before = window.scrollY
                window.scrollBy({ top: v * dt, behavior: "instant" })
                v *= Math.pow(DRAG_FRICTION, dt / 16.7)
                glide = (Math.abs(v) > 0.02 && window.scrollY !== before) ? requestAnimationFrame(step) : 0
            }
            glide = requestAnimationFrame(step)
        }

        // Stop links and images from starting the browser's own drag-and-drop
        const onDragStart = (e) => { if (pressed) e.preventDefault() }
        const onWheel = () => stopGlide()

        document.addEventListener("mousedown", onDown)
        document.addEventListener("mousemove", onMove)
        window.addEventListener("mouseup", onUp)
        window.addEventListener("blur", endDrag)
        document.addEventListener("dragstart", onDragStart)
        window.addEventListener("wheel", onWheel, { passive: true })
        return () => {
            stopGlide()
            document.documentElement.classList.remove("is-drag-scrolling")
            document.removeEventListener("mousedown", onDown)
            document.removeEventListener("mousemove", onMove)
            window.removeEventListener("mouseup", onUp)
            window.removeEventListener("blur", endDrag)
            document.removeEventListener("dragstart", onDragStart)
            window.removeEventListener("wheel", onWheel)
        }
    }, [])

    return null
}

// Edge scrolling: resting the mouse near the bottom of the window scrolls the page down,
// and near the top (over the header bar or just below it) scrolls it up. Faster the closer to the edge.
// Mouse (fine pointer) only; paused over the corner buttons, form fields, dialogs and the menus,
// while a mouse button is held (the browser's own drag-scroll takes over) and outside the window.
const EDGE_ZONE = 64        // px from the edge where scrolling starts
const EDGE_DELAY = 250      // ms the mouse must rest in the zone first
const EDGE_MIN_SPEED = 2    // px per frame at the inner edge of the zone
const EDGE_MAX_SPEED = 18   // px per frame right at the window edge
// Fixed controls and form fields the visitor may be aiming at; ordinary in-page links don't pause it
const PAUSE_OVER = '.site-header a, .site-header button, .nav-menu, .call-fab, .back-to-top, input, select, textarea, [contenteditable="true"], .p-dropdown, .p-dropdown-panel, .p-multiselect-panel, .p-datepicker, .p-dialog, .p-toast, .p-menu, .p-overlaypanel, .mobile-drawer'

export const EdgeScroll = () => {
    const topHint = useRef(null)
    const bottomHint = useRef(null)

    useEffect(() => {
        if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return undefined

        let dir = 0             // -1 up, 1 down, 0 none
        let strength = 0        // 0..1, how deep into the zone
        let since = 0           // when the mouse entered the current zone
        let overControl = false
        let frame = 0

        const headerBottom = () => {
            const header = document.querySelector(".site-header")
            return header ? Math.max(0, header.getBoundingClientRect().bottom) : 0
        }
        const blocked = () =>
            document.hidden ||
            overControl ||
            document.body.classList.contains("p-overflow-hidden") ||
            document.querySelector(".p-dialog-mask, .mobile-drawer")
        const canScroll = (d) => {
            const max = document.documentElement.scrollHeight - window.innerHeight
            return d > 0 ? window.scrollY < max - 1 : window.scrollY > 0
        }
        const showHint = (d) => {
            if (topHint.current) {
                topHint.current.style.top = `${headerBottom()}px`
                topHint.current.classList.toggle("is-active", d < 0)
            }
            if (bottomHint.current) bottomHint.current.classList.toggle("is-active", d > 0)
        }

        const tick = () => {
            frame = 0
            if (!dir) { showHint(0); return }
            const ready = performance.now() - since >= EDGE_DELAY
            if (!blocked() && ready && canScroll(dir)) {
                const speed = EDGE_MIN_SPEED + (EDGE_MAX_SPEED - EDGE_MIN_SPEED) * strength * strength
                window.scrollBy({ top: dir * speed, behavior: "instant" })
                showHint(dir)
            } else {
                showHint(0)
            }
            frame = requestAnimationFrame(tick)
        }
        const start = () => { if (!frame) frame = requestAnimationFrame(tick) }
        const stop = () => { dir = 0; showHint(0) }

        const onMove = (e) => {
            if (e.buttons) { stop(); return }
            overControl = !!(e.target instanceof Element && e.target.closest(PAUSE_OVER))
            const y = e.clientY
            const hb = headerBottom()
            const h = window.innerHeight
            let next = 0
            if (y > h - EDGE_ZONE) { next = 1; strength = Math.min(1, (y - (h - EDGE_ZONE)) / EDGE_ZONE) }
            else if (y < hb + EDGE_ZONE) { next = -1; strength = Math.min(1, Math.max(0, (hb + EDGE_ZONE - y) / (hb + EDGE_ZONE))) }
            if (next !== dir) { dir = next; since = performance.now() }
            if (dir) start()
        }
        const onLeave = (e) => { if (!e.relatedTarget) stop() }

        document.addEventListener("mousemove", onMove, { passive: true })
        document.addEventListener("mouseout", onLeave)
        window.addEventListener("blur", stop)
        return () => {
            document.removeEventListener("mousemove", onMove)
            document.removeEventListener("mouseout", onLeave)
            window.removeEventListener("blur", stop)
            if (frame) cancelAnimationFrame(frame)
        }
    }, [])

    return (
        <>
            <div ref={topHint} className="edge-scroll-hint edge-scroll-hint--top" aria-hidden="true">
                <i className="pi pi-chevron-up" />
            </div>
            <div ref={bottomHint} className="edge-scroll-hint edge-scroll-hint--bottom" aria-hidden="true">
                <i className="pi pi-chevron-down" />
            </div>
        </>
    )
}

// "Back to top" button that appears once the visitor has scrolled down a long page.
export const BackToTop = () => {
    const [visible, setVisible] = useState(false)

    useEffect(() => {
        const onScroll = () => setVisible(window.scrollY > 700)
        onScroll()
        window.addEventListener("scroll", onScroll, { passive: true })
        return () => window.removeEventListener("scroll", onScroll)
    }, [])

    const toTop = () => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })
    }

    return (
        <button
            type="button"
            className={`back-to-top${visible ? " is-visible" : ""}`}
            onClick={toTop}
            aria-label="חזרה לראש העמוד"
            title="חזרה לראש העמוד"
            tabIndex={visible ? 0 : -1}
        >
            <i className="pi pi-arrow-up" aria-hidden="true" />
        </button>
    )
}
