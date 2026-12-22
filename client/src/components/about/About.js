import { Link } from 'react-router-dom';
import { imageUrl } from '../gallery/galleryData';
import { responsiveProps } from '../../utils/responsiveImage';
import { KashrutBadge, KASHRUT } from '../cpmponents/Kashrut';
import './About.css';

const values = [
    { icon: 'pi-sun', title: 'טרי, ליום האירוע', text: 'כל הזמנה מוכנה בנפרד, מפירות טבעיים לפי העונה, כדי שתגיע לשולחן במיטבה.' },
    { icon: 'pi-palette', title: 'עבודת יד', text: 'החיתוך, הסידור והגילוף נעשים ביד, ולכן כל מגש שונה מעט מקודמו.' },
    { icon: 'pi-sliders-h', title: 'בהתאמה אישית', text: 'גודל, פירות, תוספות וגילוף של שם, ברכה או לוגו, לפי האירוע שלכם.' },
    { icon: 'pi-verified', title: 'כשרות', text: `בהשגחת ${KASHRUT.join(' ו')}.` },
];

const strip = [
    { src: '/ברית1.jpg', alt: 'אבטיח מגולף לברית' },
    { src: '/ראש השנה.jpg', alt: 'מגש פירות לראש השנה' },
    { src: '/הוקרה.jpg', alt: 'מגש הוקרה עגול' },
    { src: '/מארז.jpg', alt: 'מארז פירות שקוף' },
];

const Photo = ({ src, alt, sizes, className, eager = false }) => (
    <img className={className} src={imageUrl(src)} {...responsiveProps(src, sizes)} alt={alt}
        loading={eager ? 'eager' : 'lazy'} decoding="async" />
);

const About = () => (
    <article className="about">
        <header className="about-hero">
            <div className="about-hero-copy">
                <span className="home-kicker">אודות Happily</span>
                <h1>עיצובי פירות שנעשים ביד, לשמחות שלכם</h1>
                <p className="about-lead">
                    Happily מכינה מגשי פירות, מגשים אישיים ועיצובי פירות מגולפים לשמחות, לחגים ולאירועים.
                    כל הזמנה מוכנה במיוחד, מפירות טריים ובעבודת יד.
                </p>
                <KashrutBadge />
            </div>
            <div className="about-hero-media">
                <Photo className="about-hero-main" src="/תחרה שושנים.jpg" alt="אבטיח מגולף בשושנים"
                    sizes="(max-width: 860px) 92vw, 45vw" eager />
                <Photo className="about-hero-accent" src="/יחידה.jpg" alt="עיצוב פירות עם לוגו מגולף"
                    sizes="(max-width: 860px) 42vw, 18vw" eager />
            </div>
        </header>

        <section className="about-story" aria-labelledby="about-story-title">
            <Photo className="about-story-photo" src="/C&A.JPG" alt="שולחן פירות עם אבטיח מגולף וכוסות שייק"
                sizes="(max-width: 860px) 100vw, 50vw" />
            <div className="about-story-copy">
                <h2 id="about-story-title">יותר ממגש פירות</h2>
                <p>
                    שולחן פירות יפה הוא חלק מהשמחה. זה המקום שהאורחים ניגשים אליו ראשון, והוא מופיע כמעט בכל תמונה מהאירוע.
                    לכן כל עיצוב ב-Happily מתוכנן סביב האירוע: מה חוגגים, כמה אורחים מגיעים ואיזה רושם רוצים להשאיר.
                </p>
                <p>
                    הפירות נחתכים ומסודרים ביד, והאבטיחים מגולפים לפי ההזמנה: שושנים, עגלת תינוק לברית, ברכה לאורחים,
                    או השם והלוגו של הארגון.
                </p>
                <p>
                    אפשר לבחור מגש מהקטלוג ולהתאים אותו בגודל ובתוספות, או לספר לנו על רעיון מיוחד ולקבל הצעת מחיר.
                </p>
            </div>
        </section>

        <section className="about-values" aria-labelledby="about-values-title">
            <h2 id="about-values-title" className="about-section-title">על מה אנחנו מקפידים</h2>
            <ul>
                {values.map((value) => (
                    <li key={value.title}>
                        <span className="about-value-icon" aria-hidden="true"><i className={`pi ${value.icon}`} /></span>
                        <h3>{value.title}</h3>
                        <p>{value.text}</p>
                    </li>
                ))}
            </ul>
        </section>

        <section className="about-work" aria-labelledby="about-work-title">
            <div className="about-work-head">
                <h2 id="about-work-title" className="about-section-title">מהעבודות שלנו</h2>
                <Link to="/gallery" className="text-link">לכל הגלריה <i className="pi pi-arrow-left" aria-hidden="true" /></Link>
            </div>
            <div className="about-work-strip">
                {strip.map((photo) => (
                    <Link key={photo.src} to="/gallery" className="about-work-item" aria-label={`${photo.alt}, לגלריה`}>
                        <Photo src={photo.src} alt="" sizes="(max-width: 640px) 50vw, 25vw" />
                    </Link>
                ))}
            </div>
        </section>

        <section className="about-cta">
            <h2>רוצים לספר לנו על האירוע?</h2>
            <p>שלחו בקשה להצעת מחיר, או התקשרו ונחשוב יחד מה יתאים.</p>
            <div className="about-cta-actions">
                <Link to="/quote-request" className="btn-primary">בקשת הצעת מחיר <i className="pi pi-arrow-left" aria-hidden="true" /></Link>
                <a href="tel:0527194680" className="btn-ghost"><i className="pi pi-phone" aria-hidden="true" /> 052-7194680</a>
            </div>
            <Link to="/faq" className="text-link text-link--muted">שאלות נפוצות</Link>
        </section>
    </article>
);

export default About;
