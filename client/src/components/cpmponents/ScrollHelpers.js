import { useEffect, useState } from "react"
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
