import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useGetAllProductQuery } from '../features/product/productSlice';
import './Home.css';
import useWheelScrollX from '../hooks/useWheelScrollX';

const imageBase = process.env.REACT_APP_API_URL ?? 'http://localhost:8888';
const imageUrl = (path) => (path ? encodeURI(`${imageBase}${path.startsWith('/') ? '' : '/'}${path}`) : '/logo.png');

const heroImages = {
    main: '/תחרה שושנים.jpg',
    top: '/פורים.jpg',
    bottom: '/פירות הדר.jpg',
};

const occasions = [
    { title: 'ברית', image: '/ברית2.jpg' },
    { title: 'אירוסין', image: '/C&A.JPG' },
    { title: 'בנין עדי עד', image: '/בנין עדי עד.jpg' },
    { title: 'חנוכת הבית', image: '/חנוכת הבית.jpg' },
    { title: 'סיום מסכת', image: '/סיום מסכת.jpg' },
    { title: 'ראש השנה', image: '/ראש השנה.jpg' },
    { title: 'הוקרה ומתנות', image: '/הוקרה(1).jpg' },
    { title: 'ארגונים ומוסדות', image: '/מגש+לוגו.jpg' },
];

const steps = [
    { icon: 'pi-search', title: 'בוחרים מוצר', text: 'מגש אישי, מגש אירוח או עיצוב פירות מרכזי לאירוע.' },
    { icon: 'pi-sliders-h', title: 'מתאימים אישית', text: 'גודל, סגנון ותאריך משלוח, לפי מה שמתאים לאירוע שלכם.' },
    { icon: 'pi-check-circle', title: 'מקבלים הצעת מחיר', text: 'מוצרים בהתאמה אישית מקבלים הצעת מחיר לאישור לפני התשלום.' },
];

const formatPrice = (value) => `₪${Number(value || 0).toLocaleString('he-IL')}`;

const Home = () => {
    const categoriesRef = useWheelScrollX();
    const { data: products = [], isLoading } = useGetAllProductQuery();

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
                <div className="home-hero-inner">
                    <div className="home-hero-copy">
                        <span className="home-kicker">מגשי פירות ועיצובים לאירועים</span>
                        <h1>פירות טריים,<br />מעוצבים לרגע שלכם</h1>
                        <p>
                            Happily מכינה מגשי פירות, מגשים אישיים ועיצובי פירות מרכזיים לאירועים,
                            לשמחות ולכנסים, בהתאמה אישית לכל הזמנה.
                        </p>
                        <div className="home-hero-actions">
                            <Link to="/allProduct" className="btn-primary">
                                לכל המוצרים <i className="pi pi-arrow-left" aria-hidden="true" />
                            </Link>
                            <Link to="/quote-request" className="btn-ghost">בקשת הצעת מחיר</Link>
                        </div>
                        <a href="tel:0527194680" className="home-hero-phone">
                            <i className="pi pi-phone" aria-hidden="true" />
                            להזמנות ושאלות: <strong>052-7194680</strong>
                        </a>
                    </div>

                    <div className="home-hero-gallery" aria-hidden="true">
                        <img className="hg-main" src={imageUrl(heroImages.main)} alt="" />
                        <img className="hg-top" src={imageUrl(heroImages.top)} alt="" />
                        <img className="hg-bottom" src={imageUrl(heroImages.bottom)} alt="" />
                    </div>
                </div>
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
                                <img src={imageUrl(category.image)} alt="" loading="lazy" />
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
                                <img src={imageUrl(product.image || product.images?.[0])} alt={product.name} loading="lazy" />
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
                        <span className="home-kicker">מהאירועים שלנו</span>
                        <h2>עיצובים לכל שמחה</h2>
                    </div>
                    <Link to="/quote-request" className="text-link">לתכנון האירוע שלכם <i className="pi pi-arrow-left" aria-hidden="true" /></Link>
                </div>
                <div className="home-occasions">
                    {occasions.map((occasion) => (
                        <figure key={occasion.title} className="home-occasion">
                            <img src={imageUrl(occasion.image)} alt={`עיצוב פירות ל${occasion.title}`} loading="lazy" />
                            <figcaption>{occasion.title}</figcaption>
                        </figure>
                    ))}
                </div>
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
                    <img src={imageUrl('/אירוע(1).jpg')} alt="" aria-hidden="true" loading="lazy" />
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
        </div>
    );
};

export default Home;
