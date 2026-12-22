// Photos of past work, served from server/public. Width and height are the
// real pixel sizes, so the browser can reserve space before an image loads.

const imageBase = process.env.REACT_APP_API_URL ?? 'http://localhost:8888';

export const imageUrl = (path) =>
    path ? encodeURI(`${imageBase}${path.startsWith('/') ? '' : '/'}${path}`) : '/logo.png';

export const galleryTypes = [
    { id: 'family', label: 'שמחות במשפחה' },
    { id: 'events', label: 'אירועים ומוסדות' },
    { id: 'holidays', label: 'חגים ומועדים' },
    { id: 'trays', label: 'מגשים ומארזים' },
];

export const galleryItems = [
    { src: '/C&A.JPG', w: 2000, h: 1333, type: 'events', title: 'עיצוב מרכזי עם כוסות שייק' },
    { src: '/ברית2.jpg', w: 2000, h: 1333, type: 'family', title: 'עגלת תינוק מאבטיח לברית' },
    { src: '/תחרה שושנים.jpg', w: 2000, h: 1333, type: 'family', title: 'אבטיח מגולף בשושנים' },
    { src: '/ארגונים.jpeg.jpg', w: 1620, h: 1080, type: 'events', title: 'שולחן פירות לכנס' },
    { src: '/הוקרה(2).jpg', w: 768, h: 1024, type: 'trays', title: 'מגש הוקרה עם תעודה' },
    { src: '/בנין עדי עד.jpg', w: 1024, h: 682, type: 'family', title: 'בית מאבטיח לחתונה' },
    { src: '/ראש השנה.jpg', w: 1024, h: 1024, type: 'holidays', title: 'מגש לראש השנה' },
    { src: '/מגש+לוגו.jpg', w: 2000, h: 1126, type: 'events', title: 'מגש עם לוגו מגולף' },
    { src: '/ברית(1).jpg', w: 2000, h: 1333, type: 'family', title: 'אבטיח מגולף לברית' },
    { src: '/מגשים לאירוע.jpg', w: 2000, h: 1126, type: 'trays', title: 'מגשי אירוח לאירוע' },
    { src: '/פורים.jpg', w: 1024, h: 682, type: 'holidays', title: 'מגשים לפורים' },
    { src: '/אירוסין(1).jpg', w: 1200, h: 1600, type: 'family', title: 'מארז מתנה עטוף' },
    { src: '/יחידה.jpg', w: 1024, h: 1024, type: 'events', title: 'עיצוב פירות למוסד' },
    { src: '/חנוכת הבית.jpg', w: 1024, h: 768, type: 'family', title: 'עיצוב לחנוכת הבית' },
    { src: '/פירות הדר.jpg', w: 1024, h: 768, type: 'holidays', title: 'מגשי פירות הדר' },
    { src: '/ברוכים הבאים.JPG', w: 2000, h: 1333, type: 'family', title: 'אבטיח "ברוכים הבאים"' },
    { src: '/אירוע.jpg', w: 1024, h: 768, type: 'trays', title: 'מגשי פירות אישיים' },
    { src: '/הולדת הבן.jpg', w: 1024, h: 1024, type: 'family', title: 'מגש להולדת הבן' },
    { src: '/סיום מסכת.jpg', w: 1024, h: 682, type: 'events', title: 'עיצוב לסיום מסכת' },
    { src: '/מארז.jpg', w: 2000, h: 1500, type: 'trays', title: 'מארז פירות שקוף' },
    { src: '/מזל טוב.jpg', w: 1024, h: 682, type: 'family', title: 'עיצוב "מזל טוב"' },
    { src: '/סיום חידר.jpg', w: 1024, h: 768, type: 'events', title: 'מגש לסיום חדר' },
    { src: '/הוקרה.jpg', w: 2000, h: 1404, type: 'trays', title: 'מגש הוקרה עגול' },
    { src: '/מגש חורף.jpg', w: 1024, h: 768, type: 'holidays', title: 'מגשי חורף' },
    { src: '/קובץ מפרשים.JPG', w: 2000, h: 1333, type: 'trays', title: 'מארז מתנה עם אבטיח מגולף' },
    { src: '/בר מצווה.jpg', w: 2000, h: 1126, type: 'family', title: 'מארז לבר מצווה' },
    { src: '/ברית1.jpg', w: 2000, h: 1333, type: 'family', title: 'אבטיח "Baby" לברית' },
    { src: '/אירוע(1).jpg', w: 1024, h: 768, type: 'trays', title: 'שולחן מגשים לאירוע' },
];
