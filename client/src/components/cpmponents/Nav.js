import { useEffect, useRef, useState } from "react"
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom"
import { useSelector, useDispatch } from "react-redux"
import useAuth from "../../features/user/useAuth"
import { logOut } from "../../features/user/authSlice"
import { useLogoutMutation } from "../../features/user/userSlice"
import './Nav.css'

const adminLinks = [
    { to: '/admin-orders', label: 'ניהול הזמנות', icon: 'pi-inbox' },
    { to: '/admin-quotes', label: 'הצעות מחיר', icon: 'pi-file-edit' },
    { to: '/adminproduct', label: 'ניהול מוצרים', icon: 'pi-box' },
    { to: '/bundle-manager', label: 'ניהול חבילות', icon: 'pi-th-large' },
    { to: '/admin-seasons', label: 'ניהול עונתיות', icon: 'pi-calendar' },
    { to: '/adminusers', label: 'ניהול משתמשים', icon: 'pi-users' },
]

const userLinks = [
    { to: '/my-orders', label: 'ההזמנות שלי', icon: 'pi-receipt' },
    { to: '/profile', label: 'הפרופיל שלי', icon: 'pi-user' },
]

const useDismiss = (open, setOpen) => {
    const ref = useRef(null)
    useEffect(() => {
        if (!open) return undefined
        const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
        const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
        document.addEventListener('mousedown', onDown)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('mousedown', onDown)
            document.removeEventListener('keydown', onKey)
        }
    }, [open, setOpen])
    return ref
}

const Nav = () => {
    const { isUserLoggedIn } = useSelector((state) => state.auth)
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const location = useLocation()
    const [logout] = useLogoutMutation()

    const objToken = useAuth()
    const isLoggedIn = Boolean(isUserLoggedIn && objToken)
    const isAdmin = isLoggedIn && objToken?.role === "Admin"
    const firstName = (objToken?.name || '').split(' ')[0]

    const [menuOpen, setMenuOpen] = useState(false)
    const [adminOpen, setAdminOpen] = useState(false)
    const [userOpen, setUserOpen] = useState(false)
    const adminRef = useDismiss(adminOpen, setAdminOpen)
    const userRef = useDismiss(userOpen, setUserOpen)

    useEffect(() => {
        setMenuOpen(false)
        setAdminOpen(false)
        setUserOpen(false)
    }, [location.pathname])

    useEffect(() => {
        document.body.style.overflow = menuOpen ? 'hidden' : ''
        return () => { document.body.style.overflow = '' }
    }, [menuOpen])

    const handleLogout = async () => {
        try {
            await logout().unwrap()
        } finally {
            dispatch(logOut())
            navigate('/')
        }
    }

    const adminActive = adminLinks.some((l) => location.pathname.startsWith(l.to))

    return (
        <header className="site-header">
            <div className="site-header-inner">
                <Link to="/" className="brand-logo" aria-label="Happily - דף הבית">
                    <img src="/logo.png" alt="happily" />
                </Link>

                <nav className="main-nav" aria-label="ניווט ראשי">
                    <NavLink to="/" end>דף הבית</NavLink>
                    <NavLink to="/allProduct">המוצרים</NavLink>
                    <NavLink to="/gallery">גלריה</NavLink>
                    <NavLink to="/about">אודות</NavLink>
                    <NavLink to="/faq">שאלות נפוצות</NavLink>
                    <NavLink to="/quote-request">הצעת מחיר</NavLink>
                    {isAdmin && (
                        <div className="nav-dropdown" ref={adminRef}>
                            <button
                                type="button"
                                className={`nav-dropdown-toggle${adminActive ? ' active' : ''}`}
                                aria-expanded={adminOpen}
                                aria-haspopup="menu"
                                onClick={() => setAdminOpen((v) => !v)}
                            >
                                ניהול <i className="pi pi-angle-down" aria-hidden="true" />
                            </button>
                            {adminOpen && (
                                <div className="nav-menu" role="menu">
                                    {adminLinks.map((l) => (
                                        <Link key={l.to} to={l.to} role="menuitem" className="nav-menu-item">
                                            <i className={`pi ${l.icon}`} aria-hidden="true" />{l.label}
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </nav>

                <div className="header-actions">
                    {isLoggedIn ? (
                        <>
                            <Link to="/basket" className="icon-link" aria-label="סל הקניות">
                                <i className="pi pi-shopping-bag" aria-hidden="true" />
                            </Link>
                            <div className="nav-dropdown user-dropdown" ref={userRef}>
                                <button
                                    type="button"
                                    className="user-chip"
                                    aria-expanded={userOpen}
                                    aria-haspopup="menu"
                                    onClick={() => setUserOpen((v) => !v)}
                                >
                                    <span className="user-avatar" aria-hidden="true">{(firstName || '?').charAt(0)}</span>
                                    <span className="user-chip-name">{firstName}</span>
                                    <i className="pi pi-angle-down" aria-hidden="true" />
                                </button>
                                {userOpen && (
                                    <div className="nav-menu nav-menu--end" role="menu">
                                        <div className="nav-menu-head">שלום, {objToken?.name}</div>
                                        {userLinks.map((l) => (
                                            <Link key={l.to} to={l.to} role="menuitem" className="nav-menu-item">
                                                <i className={`pi ${l.icon}`} aria-hidden="true" />{l.label}
                                            </Link>
                                        ))}
                                        <button type="button" role="menuitem" className="nav-menu-item danger" onClick={handleLogout}>
                                            <i className="pi pi-sign-out" aria-hidden="true" />יציאה
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className="header-link">התחברות</Link>
                            <Link to="/register" className="header-cta">הרשמה</Link>
                        </>
                    )}
                    <button
                        type="button"
                        className="menu-toggle"
                        aria-label={menuOpen ? 'סגירת תפריט' : 'פתיחת תפריט'}
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen((v) => !v)}
                    >
                        <i className={`pi ${menuOpen ? 'pi-times' : 'pi-bars'}`} aria-hidden="true" />
                    </button>
                </div>
            </div>

            {menuOpen && (
                <div className="mobile-drawer" role="dialog" aria-label="תפריט">
                    <nav className="mobile-drawer-inner">
                        <NavLink to="/" end>דף הבית</NavLink>
                        <NavLink to="/allProduct">המוצרים</NavLink>
                        <NavLink to="/gallery">גלריה</NavLink>
                        <NavLink to="/about">אודות</NavLink>
                        <NavLink to="/faq">שאלות נפוצות</NavLink>
                        <NavLink to="/quote-request">בקשת הצעת מחיר</NavLink>
                        {isLoggedIn && <NavLink to="/basket">סל הקניות</NavLink>}
                        {isLoggedIn && userLinks.map((l) => <NavLink key={l.to} to={l.to}>{l.label}</NavLink>)}
                        {isAdmin && (
                            <>
                                <span className="mobile-drawer-label">ניהול</span>
                                {adminLinks.map((l) => <NavLink key={l.to} to={l.to}>{l.label}</NavLink>)}
                            </>
                        )}
                        <div className="mobile-drawer-foot">
                            {isLoggedIn ? (
                                <button type="button" className="mobile-logout" onClick={handleLogout}>
                                    <i className="pi pi-sign-out" aria-hidden="true" /> יציאה
                                </button>
                            ) : (
                                <>
                                    <Link to="/login" className="header-link">התחברות</Link>
                                    <Link to="/register" className="header-cta">הרשמה</Link>
                                </>
                            )}
                        </div>
                    </nav>
                </div>
            )}
        </header>
    )
}
export default Nav
