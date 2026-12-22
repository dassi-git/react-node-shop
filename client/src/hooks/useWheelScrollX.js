import { useCallback, useRef } from "react"

// Lets a horizontal strip (chips, a card carousel) scroll sideways with an ordinary
// mouse wheel. When the strip can't move further in that direction the page scrolls
// as usual, so the wheel never gets "stuck" on the strip.
const onWheel = (e) => {
    const el = e.currentTarget
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return  // zoom / trackpad sideways
    const max = el.scrollWidth - el.clientWidth
    if (max <= 1) return

    // Wheel down = move toward the end of the strip. In RTL the end is on the left,
    // and browsers report scrollLeft from 0 down to -max.
    const rtl = getComputedStyle(el).direction === "rtl"
    const delta = (e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY) * (rtl ? -1 : 1)
    const pos = el.scrollLeft
    const min = rtl ? -max : 0
    const top = rtl ? 0 : max
    if ((delta < 0 && pos <= min + 1) || (delta > 0 && pos >= top - 1)) return

    e.preventDefault()
    el.scrollBy({ left: delta, behavior: "auto" })
}

// Returns a callback ref: it works even when the strip only appears after data loads.
const useWheelScrollX = () => {
    const current = useRef(null)
    return useCallback((el) => {
        if (current.current) current.current.removeEventListener("wheel", onWheel)
        current.current = el
        if (el) el.addEventListener("wheel", onWheel, { passive: false })
    }, [])
}

export default useWheelScrollX
