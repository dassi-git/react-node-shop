import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Gives each page its own browser-tab title (also what shows in history and
// bookmarks). Product pages set their own title from the product's name.
export const SITE_TITLE = 'Happily | מגשי פירות ועיצובים לאירועים';

const titles = {
    '/': SITE_TITLE,
    '/allProduct': 'המוצרים',
    '/gallery': 'גלריית עיצובים',
    '/about': 'אודות',
    '/faq': 'שאלות נפוצות',
    '/basket': 'סל הקניות',
    '/allProduct/basket': 'סל הקניות',
    '/quote-request': 'בקשת הצעת מחיר',
    '/my-orders': 'ההזמנות שלי',
    '/payment-success': 'התשלום התקבל',
    '/profile': 'הפרופיל שלי',
    '/login': 'התחברות',
    '/register': 'הרשמה',
    '/forgot-password': 'שחזור סיסמה',
    '/accessibility': 'הצהרת נגישות',
    '/privacy': 'מדיניות פרטיות',
    '/terms': 'תקנון',
    '/admin-quotes': 'ניהול הצעות מחיר',
    '/admin-orders': 'ניהול הזמנות',
    '/adminproduct': 'ניהול מוצרים',
    '/adminusers': 'ניהול משתמשים',
    '/adProduct': 'הוספת מוצר',
    '/updateProduct': 'עריכת מוצר',
    '/bundle-manager': 'ניהול מארזים',
    '/admin-seasons': 'ניהול עונות',
};

export const setPageTitle = (title) => {
    document.title = !title || title === SITE_TITLE ? SITE_TITLE : `${title} | Happily`;
};

const PageTitle = () => {
    const { pathname } = useLocation();

    useEffect(() => {
        if (pathname.startsWith('/product/')) return;
        if (pathname.startsWith('/reset-password/')) setPageTitle('איפוס סיסמה');
        else setPageTitle(titles[pathname] ?? 'הדף לא נמצא');
    }, [pathname]);

    return null;
};

export default PageTitle;
