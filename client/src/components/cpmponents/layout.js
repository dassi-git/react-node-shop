import { Outlet } from "react-router-dom"
import Nav from "./Nav"
import Footer from "./Footer"
import CallButton from "./CallButton"
import { ScrollToTopOnNavigate, BackToTop } from "./ScrollHelpers"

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
        </>
    )
}
export default Layout
