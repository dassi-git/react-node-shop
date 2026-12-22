import { Link } from "react-router-dom"
import './LegalPage.css'

const UPDATED = "22.12.2026"

const Privacy = () => (
    <article className="legal-page" aria-labelledby="privacy-title">
        <header className="legal-head">
            <p className="legal-eyebrow">פרטיות</p>
            <h1 id="privacy-title">מדיניות פרטיות</h1>
            <p className="legal-lead">
                המדיניות מסבירה איזה מידע נאסף באתר של Happily, למה הוא משמש, עם מי הוא משותף,
                ומה הזכויות שלכם לגביו. אנחנו אוספים רק את מה שנדרש כדי לטפל בהזמנות שלכם.
            </p>
        </header>

        <section aria-labelledby="privacy-collect">
            <h2 id="privacy-collect">איזה מידע נאסף</h2>
            <h3>כשנרשמים לאתר</h3>
            <ul>
                <li>שם, שם משתמש, כתובת מייל, מספר טלפון וכתובת.</li>
                <li>סיסמה. היא נשמרת מוצפנת (hash), ואף אחד, כולל צוות האתר, לא יכול לקרוא אותה.</li>
            </ul>
            <h3>כששולחים בקשה להצעת מחיר</h3>
            <ul>
                <li>המוצרים והבחירות שלכם, תאריך האירוע, כתובת המשלוח, טלפון והערות שכתבתם.</li>
                <li>היסטוריית ההזמנות והסטטוס של כל אחת מהן.</li>
            </ul>
            <h3>תשלום</h3>
            <p>האתר אינו אוסף ואינו שומר פרטי כרטיס אשראי. נשמר רק תיעוד של אמצעי התשלום שנבחר (למשל העברה בנקאית) ושל אישור התשלום.</p>
        </section>

        <section aria-labelledby="privacy-use">
            <h2 id="privacy-use">למה המידע משמש</h2>
            <ul>
                <li>הכנת הצעת מחיר, טיפול בהזמנה, תיאום משלוח ויצירת קשר בנוגע להזמנה.</li>
                <li>ניהול החשבון שלכם: התחברות, הצגת ההזמנות שלכם ואיפוס סיסמה.</li>
                <li>אבטחת האתר ומניעת שימוש לרעה.</li>
            </ul>
            <p>לא נשלח לכם דיוור פרסומי, ולא נמכור או נשכיר את המידע שלכם לאף אחד.</p>
        </section>

        <section aria-labelledby="privacy-share">
            <h2 id="privacy-share">שירותים חיצוניים שהאתר נעזר בהם</h2>
            <p>כדי שהאתר יפעל, חלק מהמידע עובר דרך ספקי שירות. ייתכן שהשרתים שלהם נמצאים מחוץ לישראל.</p>
            <ul>
                <li><strong>Vercel</strong>: אחסון האתר והשרת.</li>
                <li><strong>MongoDB Atlas</strong>: מסד הנתונים שבו נשמרים החשבונות וההזמנות.</li>
                <li><strong>Gmail</strong>: שליחת מיילים, כמו איפוס סיסמה והודעה לעסק על בקשה חדשה.</li>
                <li><strong>Google Fonts</strong>: הגופנים של האתר נטענים משרתי Google, ולכן Google מקבלת את כתובת ה-IP של הדפדפן.</li>
            </ul>
            <p>מעבר לכך, נמסור מידע רק אם נידרש לכך על פי דין.</p>
        </section>

        <section aria-labelledby="privacy-cookies">
            <h2 id="privacy-cookies">עוגיות (Cookies)</h2>
            <p>האתר משתמש רק בעוגיות שנדרשות כדי שההתחברות תעבוד:</p>
            <ul>
                <li><strong>accessToken</strong>: מזהה את החשבון המחובר. תקפה ל-24 שעות ונמחקת ביציאה מהחשבון.</li>
                <li><strong>csrfToken</strong>: מגינה מפני פעולות שמתחזות אליכם. תקפה ל-24 שעות.</li>
            </ul>
            <p>אין באתר עוגיות פרסום ואין כלי מעקב או סטטיסטיקה.</p>
        </section>

        <section aria-labelledby="privacy-security">
            <h2 id="privacy-security">אבטחת מידע</h2>
            <p>
                התקשורת עם האתר מוצפנת (HTTPS), הסיסמאות נשמרות מוצפנות, ורק מנהלי האתר יכולים לצפות בהזמנות של כל הלקוחות.
                אנחנו נוקטים אמצעים סבירים להגנה על המידע, אבל אף מערכת אינה חסינה לחלוטין.
            </p>
        </section>

        <section aria-labelledby="privacy-rights">
            <h2 id="privacy-rights">הזכויות שלכם</h2>
            <ul>
                <li>לעיין במידע שנשמר עליכם. את רוב הפרטים אפשר לראות ולעדכן בעמוד הפרופיל.</li>
                <li>לבקש לתקן מידע שגוי.</li>
                <li>לבקש למחוק את החשבון. נמחק את פרטי החשבון, אבל ייתכן שנשמור פרטי הזמנות שבוצעו ככל שהחוק מחייב.</li>
            </ul>
            <p>הזכויות האלה ניתנות לפי חוק הגנת הפרטיות, התשמ"א-1981. לפנייה, ראו את פרטי הקשר בהמשך.</p>
        </section>

        <section aria-labelledby="privacy-contact">
            <h2 id="privacy-contact">יצירת קשר</h2>
            <p>שאלות על המדיניות או בקשות לגבי המידע שלכם:</p>
            <ul className="legal-contact-list">
                <li>טלפון: <a href="tel:0527194680">052-7194680</a></li>
                <li>מייל: <a href="mailto:100happily@gmail.com">100happily@gmail.com</a></li>
            </ul>
        </section>

        <footer className="legal-foot">
            <p>המדיניות עודכנה לאחרונה בתאריך {UPDATED}. אם נשנה אותה, הגרסה המעודכנת תופיע בעמוד הזה.</p>
            <Link to="/terms" className="legal-back">לתקנון האתר</Link>
        </footer>
    </article>
)

export default Privacy
