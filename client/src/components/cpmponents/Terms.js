import { Link } from "react-router-dom"
import './LegalPage.css'

const UPDATED = "22.12.2026"

const Terms = () => (
    <article className="legal-page" aria-labelledby="terms-title">
        <header className="legal-head">
            <p className="legal-eyebrow">תקנון</p>
            <h1 id="terms-title">תקנון האתר</h1>
            <p className="legal-lead">
                האתר מאפשר להתרשם ממגשי הפירות ומעיצובי הפירות של Happily ולשלוח בקשה להצעת מחיר.
                השימוש באתר ושליחת בקשה מהווים הסכמה לתנאים שבתקנון. התקנון מנוסח בלשון רבים ומתייחס לכל המגדרים.
            </p>
        </header>

        <section aria-labelledby="terms-order">
            <h2 id="terms-order">איך מזמינים</h2>
            <ol>
                <li>בוחרים מוצרים ומתאימים אותם (גודל, פירות, תוספות), או מתארים בקשה מיוחדת.</li>
                <li>שולחים בקשה להצעת מחיר עם תאריך האירוע וכתובת המשלוח.</li>
                <li>Happily שולחת הצעת מחיר. אפשר לראות אותה בעמוד "ההזמנות שלי" ולאשר או לדחות אותה.</li>
                <li>ההזמנה נקבעת סופית רק אחרי שאישרתם את ההצעה ושהתשלום אושר.</li>
            </ol>
            <p>שליחת בקשה להצעת מחיר אינה מחייבת אתכם, ואינה מחייבת את Happily לקבל את ההזמנה.</p>
        </section>

        <section aria-labelledby="terms-price">
            <h2 id="terms-price">מחירים</h2>
            <ul>
                <li>המחירים באתר הם בשקלים וכוללים מע"מ, אם העסק חייב בו.</li>
                <li>המחיר שמוצג באתר הוא הערכה. המחיר המחייב הוא המחיר שבהצעת המחיר שאישרתם.</li>
                <li>אם נפלה טעות ברורה במחיר שבאתר, Happily רשאית לתקן אותה בהצעת המחיר.</li>
            </ul>
        </section>

        <section aria-labelledby="terms-pay">
            <h2 id="terms-pay">תשלום</h2>
            <p>
                אחרי אישור ההצעה אפשר לשלם בהעברה בנקאית או במזומן, בתיאום מול Happily.
                התשלום נחשב כשולם רק אחרי ש-Happily אישרה שקיבלה אותו. האתר אינו גובה תשלום בכרטיס אשראי.
            </p>
        </section>

        <section aria-labelledby="terms-products">
            <h2 id="terms-products">המוצרים</h2>
            <ul>
                <li>המגשים מוכנים בעבודת יד מפירות טבעיים, ולכן כל מגש מעט שונה. התמונות באתר נועדו להמחשה.</li>
                <li>זמינות הפירות משתנה לפי העונה. פרי שאינו זמין יסומן באתר, ושינויים יתואמו אתכם בהצעת המחיר.</li>
                <li>אם יש אלרגיה או רגישות למזון, חשוב לציין זאת בהערות לבקשה.</li>
            </ul>
        </section>

        <section aria-labelledby="terms-delivery">
            <h2 id="terms-delivery">משלוח ואיסוף</h2>
            <p>אזורי המשלוח, מועד ההגעה ודמי המשלוח, אם יש, מפורטים בהצעת המחיר. חשוב לוודא שהכתובת והטלפון שמסרתם נכונים ושיהיה מי שיקבל את ההזמנה.</p>
        </section>

        <section aria-labelledby="terms-cancel">
            <h2 id="terms-cancel">שינויים וביטולים</h2>
            <p>
                המגשים מוכנים במיוחד לכל הזמנה ומפירות טריים. תנאי השינוי והביטול, מועדיהם ודמי הביטול, אם יש,
                מפורטים בהצעת המחיר, בכפוף לחוק הגנת הצרכן, התשמ"א-1981, ולתקנות שהותקנו לפיו.
                בקשה לשינוי או לביטול כדאי לשלוח מוקדם ככל האפשר, בטלפון או במייל.
            </p>
        </section>

        <section aria-labelledby="terms-account">
            <h2 id="terms-account">חשבון משתמש</h2>
            <ul>
                <li>יש למסור פרטים נכונים ומעודכנים.</li>
                <li>אתם אחראים לשמור את הסיסמה בסוד. אם נראה לכם שמישהו אחר השתמש בחשבון, עדכנו אותנו.</li>
                <li>Happily רשאית לחסום חשבון שנעשה בו שימוש לרעה.</li>
            </ul>
        </section>

        <section aria-labelledby="terms-ip">
            <h2 id="terms-ip">זכויות יוצרים</h2>
            <p>התמונות, העיצובים והתכנים באתר שייכים ל-Happily. אין להעתיק או לפרסם אותם בלי אישור.</p>
        </section>

        <section aria-labelledby="terms-liability">
            <h2 id="terms-liability">אחריות</h2>
            <p>
                אנחנו משתדלים שהאתר יפעל כראוי ושהמידע בו יהיה מדויק, אבל ייתכנו תקלות או הפסקות בשירות.
                אם משהו לא עובד, אפשר תמיד להזמין בטלפון.
            </p>
        </section>

        <section aria-labelledby="terms-more">
            <h2 id="terms-more">פרטיות ונגישות</h2>
            <p>
                המידע שלכם מטופל לפי <Link to="/privacy">מדיניות הפרטיות</Link>.
                מידע על התאמות הנגישות באתר מופיע ב<Link to="/accessibility">הצהרת הנגישות</Link>.
            </p>
        </section>

        <section aria-labelledby="terms-contact">
            <h2 id="terms-contact">יצירת קשר</h2>
            <ul className="legal-contact-list">
                <li>טלפון: <a href="tel:0527194680">052-7194680</a></li>
                <li>מייל: <a href="mailto:100happily@gmail.com">100happily@gmail.com</a></li>
            </ul>
        </section>

        <footer className="legal-foot">
            <p>התקנון עודכן לאחרונה בתאריך {UPDATED}.</p>
            <Link to="/" className="legal-back">חזרה לדף הבית</Link>
        </footer>
    </article>
)

export default Terms
