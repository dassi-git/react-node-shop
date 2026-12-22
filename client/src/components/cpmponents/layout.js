import { Outlet } from "react-router-dom"
import Nav from "./Nav"
import Footer from "./Footer"
import CallButton from "./CallButton"

const Layout = () => {
    return (
        <>
            <Nav />
            <main className="app-main">
                <Outlet />
            </main>
            <Footer />
            <CallButton />
        </>
    )
}
export default Layout
