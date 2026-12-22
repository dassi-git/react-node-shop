import { useLocation } from "react-router-dom"
import "./CallButton.css"

const PHONE_DISPLAY = "052-7194680"
const PHONE_TEL = "0527194680"

// Floating "call us" button for customers who order by phone.
// Hidden on the admin screens, where it would only get in the way.
const CallButton = () => {
    const { pathname } = useLocation()
    if (/admin|bundle-manager/i.test(pathname)) return null

    return (
        <a href={`tel:${PHONE_TEL}`} className="call-fab" aria-label={`חייגו אלינו ${PHONE_DISPLAY}`}>
            <span className="call-fab-icon" aria-hidden="true"><i className="pi pi-phone" /></span>
            <span className="call-fab-text">
                <small>חייגו אלינו</small>
                <strong>{PHONE_DISPLAY}</strong>
            </span>
        </a>
    )
}

export default CallButton
