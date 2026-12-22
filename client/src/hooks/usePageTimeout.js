import { useCallback, useEffect, useRef } from 'react'

// setTimeout for a page: every pending timer is cancelled when the page closes,
// so a delayed "move to the next page" never fires after the visitor has left.
const usePageTimeout = () => {
    const timers = useRef(new Set())

    useEffect(() => {
        const pending = timers.current
        return () => {
            pending.forEach(clearTimeout)
            pending.clear()
        }
    }, [])

    return useCallback((callback, delay) => {
        const id = setTimeout(() => {
            timers.current.delete(id)
            callback()
        }, delay)
        timers.current.add(id)
        return id
    }, [])
}

export default usePageTimeout
