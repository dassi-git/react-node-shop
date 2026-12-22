import { Outlet } from "react-router-dom"
import Nav from "./Nav"
import Footer from "./Footer"
import CallButton from "./CallButton"
import Motion from "./Motion"
import { ScrollToTopOnNavigate, BackToTop, EdgeScroll, DragScroll } from "./ScrollHelpers"

const Layout = () => {
    return (
        <>
            <ScrollToTopOnNavigate />
            <Nav />
            <main className="app-main">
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
