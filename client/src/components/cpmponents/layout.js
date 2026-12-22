import { Outlet } from "react-router-dom"
import Nav from "./Nav"
import Footer from "./Footer"
import CallButton from "./CallButton"
import Motion from "./Motion"
import "./Accessibility.css"
import { ScrollToTopOnNavigate, BackToTop, EdgeScroll, DragScroll } from "./ScrollHelpers"

const Layout = () => {
    return (
        <>
            <a href="#main-content" className="skip-link">דילוג לתוכן הראשי</a>
            <ScrollToTopOnNavigate />
            <Nav />
            <main className="app-main" id="main-content" tabIndex={-1}>
                <Outlet />
            </main>
            <Footer />
            <CallButton />
            <BackToTop />
            <EdgeScroll />
            <DragScroll />
            <Motion />
        </>
    )
}
export default Layout
