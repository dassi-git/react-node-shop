import { useEffect } from "react"
import "./Motion.css"

// Blocks that rise gently into place the first time they scroll into view.
const REVEAL = [
    ".home-intro", ".home-chapter", ".home-section-head", ".home-category", ".home-product",
    ".home-gallery .gallery-tile", ".home-steps", ".home-cta",
    ".gallery-head", ".gallery-masonry .gallery-tile", ".gallery-cta",
    ".cat-card", ".similar-product-card",
].join(", ")

// Photos that fade in once loaded; their frame shimmers softly until then.
const FADE_IMG = [
    ".home-hero-bg", ".home-chapter-media img", ".home-category img", ".home-product-media img",
    ".gallery-tile img", ".cat-card-media img", ".similar-product-media img", ".home-cta > img",
].join(", ")

const STAGGER_MS = 70
const STAGGER_MAX = 6

const markLoaded = (img) => img.classList.add("is-loaded")

// Reveal on scroll and image fade-in. Nothing is hidden unless this runs: the CSS only
// applies under html.motion-on, and it is never set without IntersectionObserver or when
// the user asks for reduced motion.
export const Motion = () => {
    useEffect(() => {
        const onLoad = (e) => { if (e.target instanceof HTMLImageElement) markLoaded(e.target) }
        document.addEventListener("load", onLoad, true)
        document.addEventListener("error", onLoad, true)
        return () => {
            document.removeEventListener("load", onLoad, true)
            document.removeEventListener("error", onLoad, true)
        }
    }, [])

    useEffect(() => {
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
        if (typeof IntersectionObserver === "undefined" || reduce) return undefined

        const root = document.documentElement
        root.classList.add("motion-on")

        const io = new IntersectionObserver((entries) => {
            const shown = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target)
            // Blocks that arrive together (a row of cards) come in one after another.
            shown.forEach((el, i) => {
                el.style.setProperty("--reveal-delay", `${Math.min(i, STAGGER_MAX) * STAGGER_MS}ms`)
                el.classList.add("is-revealed")
                io.unobserve(el)
            })
        }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 })

        const scan = () => {
            document.querySelectorAll(REVEAL).forEach((el) => {
                if (el.dataset.reveal) return
                el.dataset.reveal = "1"
                io.observe(el)
            })
            document.querySelectorAll(FADE_IMG).forEach((img) => {
                if (img.complete && img.naturalWidth) markLoaded(img)
            })
        }

        // A fast jump (End key, back-to-top, a link) can skip blocks without them ever
        // intersecting: show anything already above the window straight away.
        let ticking = false
        const onScroll = () => {
            if (ticking) return
            ticking = true
            requestAnimationFrame(() => {
                ticking = false
                document.querySelectorAll("[data-reveal]:not(.is-revealed)").forEach((el) => {
                    if (el.getBoundingClientRect().bottom < 0) {
                        el.classList.add("is-revealed")
                        io.unobserve(el)
                    }
                })
            })
        }
        window.addEventListener("scroll", onScroll, { passive: true })

        let frame = 0
        const mo = new MutationObserver(() => {
            cancelAnimationFrame(frame)
            frame = requestAnimationFrame(scan)
        })
        mo.observe(document.body, { childList: true, subtree: true })
        scan()

        return () => {
            cancelAnimationFrame(frame)
            window.removeEventListener("scroll", onScroll)
            mo.disconnect()
            io.disconnect()
            root.classList.remove("motion-on")
        }
    }, [])

    return null
}

export default Motion
