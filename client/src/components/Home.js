import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useGetAllProductQuery } from '../features/product/productSlice';
import './Home.css';
import useWheelScrollX from '../hooks/useWheelScrollX';
import { galleryItems, imageUrl } from './gallery/galleryData';
import { GalleryTile, useLightbox } from './gallery/Gallery';
import { responsiveProps } from '../utils/responsiveImage';
import { KASHRUT_TEXT } from './cpmponents/Kashrut';

// The opening photo is shown at once; the others load after it and cross-fade in turn.
// hero-* are crops of gallery photos framed so the watermark stays clear of the heading.
const heroSlides = [
    { src: '/C&A.JPG', position: '35% 60%', mobile: '30% 70%' },
    { src: '/hero-events.jpg', position: '50% 40%', mobile: '42% 50%' },
    { src: '/hero-tray.jpg', position: '30% 50%', mobile: '28% 50%' },
];
const HERO_INTERVAL = 7000;

const useHeroSlides = (count) => {
    const [active, setActive] = useState(0);
    const [loadRest, setLoadRest] = useState(false);
    // Kept here (not only by the motion helper) so re-renders don't drop the class.
    const [loaded, setLoaded] = useState(() => new Set());
    const markLoaded = (index) => setLoaded((current) => (current.has(index) ? current : new Set(current).add(index)));

    useEffect(() => {
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (reduce || count < 2) return undefined;
        const start = setTimeout(() => setLoadRest(true), 1200);
        const timer = setInterval(() => {
            if (!document.hidden) setActive((current) => (current + 1) % count);
        }, HERO_INTERVAL);
        return () => { clearTimeout(start); clearInterval(timer); };
    }, [count]);

    return { active, loadRest, loaded, markLoaded };
};

// Each chapter shows a large photo with a smaller one over its corner, and alternates sides.
const chapters = [
    {
        type: 'family',
        title: 'שמחות במשפחה',
        text: 'ברית, בר מצווה, אירוסין או חנוכת הבית: עיצובי פירות מגולפים שמתאימים לשמחה, ומגשים שכל האורחים נהנים מהם.',
        main: { src: '/ברית2.jpg', alt: 'עגלת תינוק מגולפת מאבטיח' },
        accent: { src: '/בנין עדי עד.jpg', alt: 'בית מגולף מאבטיח' },
    },
    {
        type: 'events',
        title: 'אירועים ומוסדות',
        text: 'שולחנות פירות לכנסים, לסיומים ולאירועי מוסדות, עם אפשרות לגילוף הלוגו או השם של הארגון.',
        main: { src: '/ארגונים.jpeg.jpg', alt: 'שולחן פירות לכנס עם אבטיח מגולף' },
        accent: { src: '/יחידה.jpg', alt: 'מגש פירות עם לוגו מגולף' },
    },
    {
        type: 'holidays',
        title: 'חגים ומועדים',
        text: 'מגשים לראש השנה, לפורים ולחגי השנה, ומארזים שמתאימים למתנה לבני משפחה, לצוות או ללקוחות.',
        main: { src: '/פירות הדר.jpg', alt: 'מגשי פירות הדר' },
        accent: { src: '/ראש השנה.jpg', alt: 'מגש פירות לראש השנה' },
    },
];

const teaser = ['/תחרה שושנים.jpg', '/הוקרה(2).jpg', '/מגש+לוגו.jpg', '/מגשים לאירוע.jpg', '/ברית(1).jpg', '/מארז.jpg']
    .map((src) => galleryItems.find((item) => item.src === src))
    .filter(Boolean);

const steps = [
    { icon: 'pi-search', title: 'בוחרים מוצר', text: 'מגש אישי, מגש אירוח או עיצוב פירות מרכזי לאירוע.' },
    { icon: 'pi-sliders-h', title: 'מתאימים אישית', text: 'גודל, סגנון ותאריך משלוח, לפי מה שמתאים לאירוע שלכם.' },
    { icon: 'pi-check-circle', title: 'מקבלים הצעת מחיר', text: 'מוצרים בהתאמה אישית מקבלים הצעת מחיר לאישור לפני התשלום.' },
];

const formatPrice = (value) => `₪${Number(value || 0).toLocaleString('he-IL')}`;

const Home = () => {
    const categoriesRef = useWheelScrollX();
    const { data: products = [], isLoading } = useGetAllProductQuery();
    const { openAt, lightbox } = useLightbox(teaser);
    const hero = useHeroSlides(heroSlides.length);

    const categories = useMemo(() => {
        const map = new Map();
        products.forEach((product) => {
            const name = product.category || product.body;
            if (!name) return;
            if (!map.has(name)) map.set(name, { name, count: 0, image: product.image || product.images?.[0] });
            map.get(name).count += 1;
        });
        return [...map.values()].slice(0, 3);
    }, [products]);

    const featured = useMemo(() => {
        const list = [...products];
        list.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)) || (Number(b.rating) || 0) - (Number(a.rating) || 0));
        return list.slice(0, 4);
    }, [products]);

    return (
        <div className="home">
            <section className="home-hero">
                <div className="home-hero-slides" aria-hidden="true">
                    {heroSlides.map((slide, index) => (index === 0 || hero.loadRest) && (
                        <img
                            key={slide.src}
                            className={`home-hero-bg${index === hero.active ? ' is-active' : ''}${hero.loaded.has(index) ? ' is-loaded' : ''}`}
                            onLoad={() => hero.markLoaded(index)}
                            src={imageUrl(slide.src)}
                            {...responsiveProps(slide.src, '100vw')}
                            style={{ '--hero-pos': slide.position, '--hero-pos-m': slide.mobile }}
                            alt=""
                        />
                    ))}
                </div>
                <div className="home-hero-inner">
                    <div className="home-hero-copy">
                        <span className="home-hero-kicker">מגשי פירות ועיצובים לאירועים</span>
                        <h1>פירות טריים,<br />מעוצבים לרגע שלכם</h1>
                        <p>
                            Happily מכינה מגשי פירות, מגשים אישיים ועיצובי פירות מרכזיים לשמחות,
                            לחגים ולאירועים, בהתאמה אישית לכל הזמנה.
                        </p>
                        <div className="home-hero-actions">
                            <Link to="/allProduct" className="btn-light">
                                לכל המוצרים <i className="pi pi-arrow-left" aria-hidden="true" />
                            </Link>
                            <Link to="/gallery" className="btn-outline-light">לגלריית העיצובים</Link>
                        </div>
                        <a href="tel:0527194680" className="home-hero-phone">
                            <i className="pi pi-phone" aria-hidden="true" />
                            להזמנות ושאלות: <strong>052-7194680</strong>
                        </a>
                    </div>
                </div>
            </section>

            <section className="home-intro">
                <p className="home-intro-statement">
                    כל עיצוב מתחיל בשיחה על האירוע שלכם, ונגמר בשולחן פירות שמתאים בדיוק לשמחה.
                </p>
                <ul className="home-intro-points">
                    <li><i className="pi pi-heart" aria-hidden="true" />בהתאמה אישית</li>
                    <li><i className="pi pi-sun" aria-hidden="true" />פירות טריים</li>
                    <li><i className="pi pi-truck" aria-hidden="true" />משלוח לאירוע</li>
                </ul>
                <p className="home-kashrut">
                    <i className="pi pi-verified" aria-hidden="true" />
                    <span>{KASHRUT_TEXT}</span>
                    <Link to="/about" className="text-link">קצת עלינו <i className="pi pi-arrow-left" aria-hidden="true" /></Link>
                </p>
            </section>

            <section className="home-chapters" aria-label="עיצובים לפי סוג אירוע">
                {chapters.map((chapter, index) => (
                    <article key={chapter.type} className={`home-chapter${index % 2 ? ' is-flipped' : ''}`}>
                        <div className="home-chapter-media">
                            <img className="home-chapter-main" src={imageUrl(chapter.main.src)} {...responsiveProps(chapter.main.src, '(max-width: 860px) 100vw, 55vw')} alt={chapter.main.alt} loading="lazy" />
                            <img className="home-chapter-accent" src={imageUrl(chapter.accent.src)} {...responsiveProps(chapter.accent.src, '(max-width: 860px) 45vw, 22vw')} alt={chapter.accent.alt} loading="lazy" />
                        </div>
                        <div className="home-chapter-copy">
                            <span className="home-chapter-num">{String(index + 1).padStart(2, '0')}</span>
                            <h2>{chapter.title}</h2>
                            <p>{chapter.text}</p>
                            <div className="home-chapter-links">
                                <Link to={`/gallery?type=${chapter.type}`} className="text-link">
                                    לעיצובים בגלריה <i className="pi pi-arrow-left" aria-hidden="true" />
                                </Link>
                                <Link to="/quote-request" className="text-link text-link--muted">בקשת הצעת מחיר</Link>
                            </div>
                        </div>
                    </article>
                ))}
            </section>

            {categories.length > 0 && (
                <section className="home-section">
                    <div className="home-section-head">
                        <div>
                            <span className="home-kicker">הקטגוריות</span>
                            <h2>מה תרצו להזמין?</h2>
                        </div>
                        <Link to="/allProduct" className="text-link">לכל המוצרים <i className="pi pi-arrow-left" aria-hidden="true" /></Link>
                    </div>
                    <div className="home-categories" ref={categoriesRef}>
                        {categories.map((category) => (
                            <Link
                                key={category.name}
                                to={`/allProduct?category=${encodeURIComponent(category.name)}`}
                                className="home-category"
                            >
                                <img src={imageUrl(category.image)} {...responsiveProps(category.image, '(max-width: 640px) 75vw, 34vw')} alt="" loading="lazy" />
                                <div className="home-category-label">
                                    <h3>{category.name}</h3>
                                    <span>{category.count} מוצרים <i className="pi pi-arrow-left" aria-hidden="true" /></span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            <section className="home-section">
                <div className="home-section-head">
                    <div>
                        <span className="home-kicker">מהקטלוג</span>
                        <h2>מוצרים נבחרים</h2>
                    </div>
                    <Link to="/allProduct" className="text-link">לקטלוג המלא <i className="pi pi-arrow-left" aria-hidden="true" /></Link>
                </div>
                <div className="home-products">
                    {isLoading && [0, 1, 2, 3].map((i) => <div key={i} className="home-product skeleton" />)}
                    {featured.map((product) => (
                        <Link key={product._id} to={`/product/${product._id}`} className="home-product">
                            <div className="home-product-media">
                                <img src={imageUrl(product.image || product.images?.[0])} {...responsiveProps(product.image || product.images?.[0], '(max-width: 1024px) 50vw, 25vw')} alt={product.name} loading="lazy" />
                            </div>
                            <div className="home-product-body">
                                <span className="home-product-cat">{product.category}</span>
                                <h3>{product.name}</h3>
                                <span className="home-product-price">{formatPrice(product.price)}</span>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            <section className="home-section">
                <div className="home-section-head">
                    <div>
                        <span className="home-kicker">מהגלריה</span>
                        <h2>עיצובים שהכנו</h2>
                    </div>
                    <Link to="/gallery" className="text-link">לגלריה המלאה <i className="pi pi-arrow-left" aria-hidden="true" /></Link>
                </div>
                <div className="home-gallery">
                    {teaser.map((item, index) => (
                        <GalleryTile key={item.src} item={item} sizes={index === 0 ? '(max-width: 640px) 100vw, 50vw' : '(max-width: 640px) 50vw, 25vw'} onOpen={() => openAt(index)} />
                    ))}
                </div>
                <Link to="/gallery" className="btn-ghost home-gallery-more">לגלריה המלאה</Link>
            </section>

            <section className="home-section">
                <div className="home-steps">
                    <div className="home-steps-head">
                        <span className="home-kicker">איך מזמינים</span>
                        <h2>שלושה צעדים להזמנה</h2>
                    </div>
                    <ol className="home-steps-list">
                        {steps.map((step, index) => (
                            <li key={step.title}>
                                <span className="home-step-num">{index + 1}</span>
                                <div>
                                    <h3>{step.title}</h3>
                                    <p>{step.text}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            <section className="home-section">
                <div className="home-cta">
                    <img src={imageUrl('/אירוע(1).jpg')} {...responsiveProps('/אירוע(1).jpg', '100vw')} alt="" aria-hidden="true" loading="lazy" />
                    <div className="home-cta-copy">
                        <h2>מתכננים אירוע?</h2>
                        <p>ספרו לנו על האירוע, הכמות והתאריך, ונחזור אליכם עם הצעת מחיר מותאמת.</p>
                        <div className="home-hero-actions">
                            <Link to="/quote-request" className="btn-light">בקשת הצעת מחיר</Link>
                            <a href="tel:0527194680" className="btn-outline-light"><i className="pi pi-phone" aria-hidden="true" /> 052-7194680</a>
                        </div>
                    </div>
                </div>
            </section>

            {lightbox}
        </div>
    );
};

export default Home;
