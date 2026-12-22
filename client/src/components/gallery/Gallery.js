import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { galleryItems, galleryTypes, imageUrl } from './galleryData';
import './Gallery.css';
import { responsiveProps } from '../../utils/responsiveImage';

// Full-screen viewer. Arrow keys move between photos (in RTL the left arrow is "next"),
// Escape closes. The body gets PrimeReact's p-overflow-hidden class, which stops the
// page from scrolling and pauses the edge and drag scrolling while it is open.
export const Lightbox = ({ items, index, onClose, onMove }) => {
    const closeRef = useRef(null);
    const item = items[index];

    useEffect(() => {
        const previousFocus = document.activeElement;
        document.body.classList.add('p-overflow-hidden');
        closeRef.current?.focus();
        return () => {
            document.body.classList.remove('p-overflow-hidden');
            if (previousFocus instanceof HTMLElement) previousFocus.focus();
        };
    }, []);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
            else if (e.key === 'ArrowLeft') onMove(1);
            else if (e.key === 'ArrowRight') onMove(-1);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose, onMove]);

    if (!item) return null;

    return (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={item.title} onClick={onClose}>
            <button ref={closeRef} type="button" className="lightbox-btn lightbox-close" onClick={onClose} aria-label="סגירה">
                <i className="pi pi-times" aria-hidden="true" />
            </button>
            {items.length > 1 && (
                <>
                    <button type="button" className="lightbox-btn lightbox-prev" aria-label="התמונה הקודמת"
                        onClick={(e) => { e.stopPropagation(); onMove(-1); }}>
                        <i className="pi pi-angle-right" aria-hidden="true" />
                    </button>
                    <button type="button" className="lightbox-btn lightbox-next" aria-label="התמונה הבאה"
                        onClick={(e) => { e.stopPropagation(); onMove(1); }}>
                        <i className="pi pi-angle-left" aria-hidden="true" />
                    </button>
                </>
            )}
            <figure className="lightbox-figure" onClick={(e) => e.stopPropagation()}>
                <img key={item.src} src={imageUrl(item.src)} {...responsiveProps(item.src, '100vw')} alt={item.title} />
                <figcaption>
                    <span>{item.title}</span>
                    <span className="lightbox-count">{index + 1} / {items.length}</span>
                </figcaption>
            </figure>
        </div>
    );
};

export const useLightbox = (items) => {
    const [open, setOpen] = useState(null);
    const close = useCallback(() => setOpen(null), []);
    const move = useCallback(
        (step) => setOpen((i) => (i === null ? i : (i + step + items.length) % items.length)),
        [items.length]
    );
    const lightbox = open === null ? null : <Lightbox items={items} index={open} onClose={close} onMove={move} />;
    return { openAt: setOpen, lightbox };
};

export const GalleryTile = ({ item, onOpen, eager = false, sizes = '(max-width: 640px) 50vw, (max-width: 1024px) 34vw, 25vw' }) => (
    <button type="button" className="gallery-tile" onClick={onOpen} aria-label={`הגדלת התמונה: ${item.title}`}>
        <img
            src={imageUrl(item.src)}
            {...responsiveProps(item.src, sizes)}
            alt={item.title}
            width={item.w}
            height={item.h}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
        />
        <span className="gallery-tile-caption">
            {item.title}
            <i className="pi pi-search-plus" aria-hidden="true" />
        </span>
    </button>
);

const Gallery = () => {
    const [params, setParams] = useSearchParams();
    const active = galleryTypes.some((t) => t.id === params.get('type')) ? params.get('type') : 'all';

    const items = useMemo(
        () => (active === 'all' ? galleryItems : galleryItems.filter((item) => item.type === active)),
        [active]
    );
    const { openAt, lightbox } = useLightbox(items);

    const choose = (id) => setParams(id === 'all' ? {} : { type: id }, { replace: true });

    return (
        <div className="gallery-page">
            <header className="gallery-head">
                <span className="home-kicker">גלריה</span>
                <h1>עיצובים שיצאו מהמטבח שלנו</h1>
                <p>מגשים, מארזים ועיצובי פירות שהכנו לשמחות, לחגים ולאירועים. לחצו על תמונה כדי לראות אותה בגדול.</p>
            </header>

            <div className="gallery-filters" role="group" aria-label="סינון לפי סוג">
                {[{ id: 'all', label: 'הכול' }, ...galleryTypes].map((type) => (
                    <button
                        key={type.id}
                        type="button"
                        className={`gallery-filter${active === type.id ? ' is-active' : ''}`}
                        aria-pressed={active === type.id}
                        onClick={() => choose(type.id)}
                    >
                        {type.label}
                    </button>
                ))}
            </div>

            <div className="gallery-masonry">
                {items.map((item, index) => (
                    <GalleryTile key={item.src} item={item} eager={index < 6} onOpen={() => openAt(index)} />
                ))}
            </div>

            <section className="gallery-cta">
                <div>
                    <h2>רוצים עיצוב כזה לאירוע שלכם?</h2>
                    <p>ספרו לנו על האירוע ונחזור אליכם עם הצעה מותאמת.</p>
                </div>
                <div className="gallery-cta-actions">
                    <Link to="/quote-request" className="btn-primary">בקשת הצעת מחיר <i className="pi pi-arrow-left" aria-hidden="true" /></Link>
                    <Link to="/allProduct" className="btn-ghost">למוצרים</Link>
                </div>
            </section>

            {lightbox}
        </div>
    );
};

export default Gallery;
