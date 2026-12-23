import { Link } from "react-router-dom"
import './Footer.css'
import { KASHRUT_TEXT } from "./Kashrut"

const Footer = () => (
    <footer className="site-footer">
        <div className="site-footer-inner">
            <div className="footer-brand">
                <span className="footer-wordmark">happily</span>
                <p>אירוע. שמחה. יופי.</p>
                <p className="footer-blurb">מגשי פירות, מגשים אישיים ועיצובי פירות לאירועים, בהזמנה אישית.</p>
                <p className="footer-kashrut"><i className="pi pi-verified" aria-hidden="true" /> {KASHRUT_TEXT}</p>
            </div>
            <nav className="footer-col" aria-label="קישורים">
                <h3>באתר</h3>
                <Link to="/allProduct">כל המוצרים</Link>
                <Link to="/about">אודות</Link>
                <Link to="/faq">שאלות נפוצות</Link>
                <Link to="/quote-request">בקשת הצעת מחיר</Link>
                <Link to="/my-orders">ההזמנות שלי</Link>
            </nav>
            <div className="footer-col">
                <h3>יצירת קשר</h3>
                <a href="tel:0527194680"><i className="pi pi-phone" aria-hidden="true" /> 052-7194680</a>
                <a href="mailto:100happily@gmail.com"><i className="pi pi-envelope" aria-hidden="true" /> 100happily@gmail.com</a>
            </div>
        </div>
        <div className="site-footer-bottom">
            <span>© {new Date().getFullYear()} Happily</span>
            <nav className="footer-legal" aria-label="מידע משפטי">
                <Link to="/terms">תקנון</Link>
                <Link to="/privacy">מדיניות פרטיות</Link>
                <Link to="/accessibility">הצהרת נגישות</Link>
            </nav>
            <span className="footer-credit">
                עיצוב ופיתוח:{' '}
                <a href="https://github.com/dassi-git" target="_blank" rel="noopener noreferrer" aria-label="הדסה מילר ב-GitHub (נפתח בכרטיסייה חדשה)">
                    הדסה מילר
                </a>
            </span>
        </div>
    </footer>
)

export default Footer
