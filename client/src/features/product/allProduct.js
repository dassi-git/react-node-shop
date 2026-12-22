// import { DataView, DataViewLayoutOptions } from 'primereact/dataview';

/* eslint-disable no-unused-vars */
import { useGetAllProductQuery } from "./productSlice"
import React, { useState, useEffect, useRef, useMemo } from 'react';
import './allProduct.css';
import './catalog.css';
import useWheelScrollX from '../../hooks/useWheelScrollX';
import { Button } from 'primereact/button';
import { DataView, DataViewLayoutOptions } from 'primereact/dataview';
import { Rating } from 'primereact/rating';
import { Tag } from 'primereact/tag';
import { classNames } from 'primereact/utils';
import { Skeleton } from 'primereact/skeleton';
import { useSelector } from 'react-redux';
import { Toast } from 'primereact/toast';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { Slider } from 'primereact/slider';
// import { useUppdateProductMutation } from "../basket/basketSlise";
// import DeleteProduct from "./deleteProduct";
import { useNavigate, useSearchParams } from "react-router-dom"
import { Link } from "react-router-dom"
import GetBasket from "../basket/getBasket";
import AddProductToBasket from "../basket/addProductToBasket";
import { useUpdeteProductMutation } from "../basket/basketSlise";
import useAuth from '../user/useAuth';
import { responsiveProps } from '../../utils/responsiveImage';

const AllProduct = () => {
    const chipsRef = useWheelScrollX();
    const navigate = useNavigate();
    const { data: products = [], isError, isLoading, refetch } = useGetAllProductQuery()
    const normalizedProducts = useMemo(
        () => products.map((product, index) => ({
            ...product,
            _id: product._id || product.id || `product-${index}`,
            category: product.category || product.body || 'General',
            inventoryStatus: product.inventoryStatus || product.productExist || product.productExit || 'INSTOCK',
            rating: Number(product.rating) || 0
        })),
        [products]
    );
    const [updateProduct, { isLoading: isAddingToCart }] = useUpdeteProductMutation()
    const { isUserLoggedIn } = useSelector((state) => state.auth)
    const objToken = useAuth();
    const isAdmin = objToken?.role === 'Admin';
    const toast = useRef(null);
    const [addingProductId, setAddingProductId] = useState(null);

    const [showFilters, setShowFilters] = useState(false);
    const [searchParams] = useSearchParams();
    const [selectedCategory, setSelectedCategory] = useState(() => searchParams.get('category') || 'All');
    const [searchTerm, setSearchTerm] = useState('');
    const [priceRange, setPriceRange] = useState([0, 1000]);
    const [minimumRating, setMinimumRating] = useState(0);
    const [stockFilter, setStockFilter] = useState('all');
    const [sortOption, setSortOption] = useState('rating');
    const [currentPage, setCurrentPage] = useState(1);
    const productsPerPage = 12;

    const categoryOptions = useMemo(() => {
        const unique = [...new Set(normalizedProducts.map((product) => product.category || 'General'))];
        return ['All', ...unique];
    }, [normalizedProducts]);

    const maxProductPrice = Math.max(100, ...normalizedProducts.map((product) => Number(product.price || 0)));
    const activePriceMin = normalizedProducts.length > 0 ? Math.min(priceRange[0], maxProductPrice) : priceRange[0];
    const activePriceMax = normalizedProducts.length > 0 ? Math.min(Math.max(priceRange[1], maxProductPrice), maxProductPrice) : priceRange[1];

    const filteredProducts = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();
        let items = normalizedProducts;

        if (selectedCategory && selectedCategory !== 'All') {
            items = items.filter((product) => (product.category || 'General') === selectedCategory);
        }

        if (term) {
            items = items.filter((product) => {
                const name = (product.name || '').toLowerCase();
                const category = (product.category || '').toLowerCase();
                return name.includes(term) || category.includes(term);
            });
        }

        items = items.filter((product) => {
            const price = Number(product.price || 0);
            const rating = Number(product.rating || 0);
            return price >= activePriceMin && price <= activePriceMax
                && rating >= minimumRating
                && (stockFilter === 'all' || product.inventoryStatus === stockFilter);
        });

        return [...items].sort((a, b) => {
            if (sortOption === 'priceAsc') return Number(a.price || 0) - Number(b.price || 0);
            if (sortOption === 'priceDesc') return Number(b.price || 0) - Number(a.price || 0);
            if (sortOption === 'newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
            return (Number(b.rating) || 0) - (Number(a.rating) || 0);
        });
    }, [normalizedProducts, selectedCategory, searchTerm, activePriceMin, activePriceMax, minimumRating, stockFilter, sortOption]);

    const pageCount = Math.max(1, Math.ceil(filteredProducts.length / productsPerPage));
    const paginatedProducts = useMemo(() => {
        const start = (currentPage - 1) * productsPerPage;
        return filteredProducts.slice(start, start + productsPerPage);
    }, [currentPage, filteredProducts]);

    useEffect(() => {
        if (normalizedProducts.length > 0) {
            setPriceRange((currentRange) => {
                const nextMinimum = Math.min(currentRange[0], maxProductPrice);
                const nextMaximum = currentRange[1] === 1000 || currentRange[1] < maxProductPrice
                    ? maxProductPrice
                    : currentRange[1];
                return [nextMinimum, nextMaximum];
            });
        }
    }, [maxProductPrice, normalizedProducts.length]);

    useEffect(() => {
        setCurrentPage(1);
    }, [selectedCategory, searchTerm, activePriceMin, activePriceMax, minimumRating, stockFilter, sortOption]);

    useEffect(() => {
        if (currentPage > pageCount) setCurrentPage(pageCount);
    }, [currentPage, pageCount]);

    const resetFilters = () => {
        setSelectedCategory('All');
        setSearchTerm('');
        setPriceRange([0, maxProductPrice]);
        setMinimumRating(0);
        setStockFilter('all');
        setSortOption('rating');
    };

    // Products with fruit selection or options are configured on the product page before adding to the basket.
    const needsConfiguration = (product) => Boolean(product.customizationOptions?.length || product.fruitConfiguration?.enabled);

    const addproduct = async (id) => {
        if (!isUserLoggedIn) {
            // שמירת מזהה המוצר ב-sessionStorage
            sessionStorage.setItem('pendingProductId', id);
            
            toast.current.show({ 
                severity: 'warn', 
                summary: 'נדרשת התחברות', 
                detail: 'עליך להירשם או להתחבר כדי לבצע רכישות', 
                life: 3000 
            });
            setTimeout(() => {
                navigate('/login');
            }, 1500);
            return;
        }
        
        // סימון המוצר שנמצא בתהליך הוספה
        setAddingProductId(id);
        
        try {
            await updateProduct({ id }).unwrap();
            toast.current.show({ 
                severity: 'success', 
                summary: 'נוסף בהצלחה', 
                detail: 'המוצר נוסף לסל הקניות', 
                life: 2000 
            });
        } catch (error) {
            toast.current.show({ 
                severity: 'error', 
                summary: 'שגיאה', 
                detail: error?.data?.message || 'לא הצלחנו להוסיף את המוצר לסל', 
                life: 3000 
            });
        } finally {
            setAddingProductId(null);
        }
    }


    const statusLabels = { INSTOCK: 'במלאי', LOWSTOCK: 'מלאי נמוך', OUTOFSTOCK: 'אזל מהמלאי' };

    const getSeverity = (product) => {
        switch (product.inventoryStatus) {
            case 'INSTOCK':
                return 'success';

            case 'LOWSTOCK':
                return 'warning';

            case 'OUTOFSTOCK':
                return 'danger';

            default:
                return null;
        }
    };


    const imageSrc = (product) => product.image
        ? `${process.env.REACT_APP_API_URL ?? 'http://localhost:8888'}${product.image.startsWith('/') ? '' : '/'}${product.image}`
        : '/logo.png';

    const categoryCount = (category) => category === 'All'
        ? normalizedProducts.length
        : normalizedProducts.filter((product) => (product.category || 'General') === category).length;

    const activeFilterCount = [
        activePriceMin > 0 || activePriceMax < maxProductPrice,
        minimumRating > 0,
        stockFilter !== 'all'
    ].filter(Boolean).length;

    const cardAction = (product) => {
        if (needsConfiguration(product)) return { label: 'בחירת התאמות', icon: 'pi pi-sliders-h', onClick: () => navigate(`/product/${product._id}`) };
        return {
            label: addingProductId === product._id ? 'מוסיף...' : 'הוספה לסל',
            icon: addingProductId === product._id ? 'pi pi-spin pi-spinner' : 'pi pi-shopping-bag',
            onClick: () => addproduct(product._id)
        };
    };

    const productCard = (product) => {
        const action = cardAction(product);
        const soldOut = product.inventoryStatus === 'OUTOFSTOCK';

        return (
            <article className="cat-card" key={product._id}>
                <Link to={`/product/${product._id}`} className="cat-card-media" aria-label={product.name}>
                    <img loading="lazy" src={imageSrc(product)} {...responsiveProps(product.image, '(max-width: 640px) 50vw, (max-width: 1024px) 34vw, 25vw')} alt={product.name} />
                    <div className="cat-card-flags">
                        {product.isFeatured && <span className="cat-flag">מומלץ</span>}
                        {product.inventoryStatus === 'LOWSTOCK' && <span className="cat-flag warn">כמות מוגבלת</span>}
                        {soldOut && <span className="cat-flag muted">אזל מהמלאי</span>}
                    </div>
                </Link>

                <div className="cat-card-info">
                    <span className="cat-card-category">{product.category || 'General'}</span>
                    <Link to={`/product/${product._id}`} className="cat-card-name">{product.name}</Link>
                    <div className="cat-card-meta">
                        <span className="cat-card-price">₪{Number(product.price || 0).toLocaleString('he-IL')}</span>
                        {product.rating > 0 && (
                            <span className="cat-card-rating" aria-label={`דירוג ${Number(product.rating).toFixed(1)} מתוך 5`}>
                                <i className="pi pi-star-fill" aria-hidden="true"></i>
                                {Number(product.rating).toFixed(1)}
                            </span>
                        )}
                    </div>
                </div>

                <div className="cat-card-actions">
                    <button type="button" className="cat-card-button" onClick={action.onClick} disabled={soldOut || addingProductId === product._id}>
                        <i className={action.icon} aria-hidden="true"></i>
                        <span>{action.label}</span>
                    </button>
                    {isAdmin && (
                        <button type="button" className="cat-card-edit" onClick={() => navigate('/updateProduct', { state: { product } })} aria-label="עריכת מוצר" title="עריכת מוצר">
                            <i className="pi pi-pencil" aria-hidden="true"></i>
                        </button>
                    )}
                </div>
            </article>
        );
    };

    const skeletonCard = (key) => (
        <div className="cat-card" key={key}>
            <Skeleton className="cat-skeleton-media" borderRadius="20px" />
            <div className="cat-card-info">
                <Skeleton width="35%" height="0.8rem" />
                <Skeleton width="80%" height="1.1rem" />
                <Skeleton width="30%" height="1.3rem" />
            </div>
        </div>
    );

    const hero = (
        <header className="cat-hero">
            <div className="cat-hero-inner">
                <span className="cat-eyebrow">Happily · מגשי פירות ועיצובים לאירועים</span>
                <h1>המוצרים שלנו</h1>
                <p>מגשים אישיים, מגשי אירוח ועיצובי פירות. במוצרים בהתאמה אישית מקבלים הצעת מחיר לפני התשלום.</p>
            </div>
        </header>
    );

    if (isLoading) {
        return (
            <div className="cat-page">
                <Toast ref={toast} />
                {hero}
                <div className="cat-main">
                    <div className="cat-grid" aria-busy="true">
                        {Array.from({ length: 8 }).map((_, i) => skeletonCard(`skeleton-${i}`))}
                    </div>
                </div>
            </div>
        );
    }

    if (isError || products.length === 0) {
        return (
            <div className="cat-page">
                <Toast ref={toast} />
                {hero}
                <div className="cat-main">
                    <div className="cat-empty">
                        <i className={isError ? 'pi pi-exclamation-circle' : 'pi pi-inbox'} aria-hidden="true"></i>
                        <h2>{isError ? 'לא הצלחנו לטעון את המוצרים' : 'אין מוצרים זמינים כרגע'}</h2>
                        <p>{isError ? 'כדאי לנסות שוב בעוד רגע.' : 'מוצרים חדשים יעלו בקרוב.'}</p>
                        {isError && <Button label="נסו שוב" icon="pi pi-refresh" onClick={refetch} />}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="cat-page">
            <Toast ref={toast} />
            {hero}

            <div className="cat-main">
                <div className="cat-toolbar">
                    <div className="cat-chips" ref={chipsRef} role="tablist" aria-label="קטגוריות">
                        {categoryOptions.map((category) => (
                            <button
                                key={category}
                                type="button"
                                role="tab"
                                aria-selected={selectedCategory === category}
                                className={selectedCategory === category ? 'cat-chip active' : 'cat-chip'}
                                onClick={() => setSelectedCategory(category)}
                            >
                                {category === 'All' ? 'הכול' : category}
                                <span className="cat-chip-count">{categoryCount(category)}</span>
                            </button>
                        ))}
                    </div>

                    <div className="cat-tools">
                        <label className="cat-search">
                            <i className="pi pi-search" aria-hidden="true"></i>
                            <input
                                type="search"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="חיפוש מוצר"
                                aria-label="חיפוש מוצר"
                            />
                        </label>
                        <Dropdown
                            className="cat-sort"
                            value={sortOption}
                            options={[{ label: 'מומלצים', value: 'rating' }, { label: 'מחיר: מהנמוך לגבוה', value: 'priceAsc' }, { label: 'מחיר: מהגבוה לנמוך', value: 'priceDesc' }, { label: 'החדשים ביותר', value: 'newest' }]}
                            onChange={(e) => setSortOption(e.value)}
                            aria-label="מיון"
                        />
                        <button
                            type="button"
                            className={showFilters ? 'cat-filter-toggle open' : 'cat-filter-toggle'}
                            onClick={() => setShowFilters((open) => !open)}
                            aria-expanded={showFilters}
                        >
                            <i className="pi pi-sliders-h" aria-hidden="true"></i>
                            סינון
                            {activeFilterCount > 0 && <span className="cat-filter-count">{activeFilterCount}</span>}
                        </button>
                    </div>
                </div>

                {showFilters && (
                    <div className="cat-filters">
                        <div className="cat-filter-field cat-filter-price">
                            <label>מחיר: ₪{activePriceMin} – ₪{activePriceMax}</label>
                            <Slider value={[activePriceMin, activePriceMax]} onChange={(e) => setPriceRange(e.value)} range min={0} max={maxProductPrice} step={1} />
                        </div>
                        <div className="cat-filter-field">
                            <label htmlFor="rating-filter">דירוג</label>
                            <Dropdown id="rating-filter" value={minimumRating} options={[{ label: 'כל הדירוגים', value: 0 }, { label: '4 ומעלה', value: 4 }, { label: '4.5 ומעלה', value: 4.5 }]} onChange={(e) => setMinimumRating(e.value)} />
                        </div>
                        <div className="cat-filter-field">
                            <label htmlFor="stock-filter">זמינות</label>
                            <Dropdown id="stock-filter" value={stockFilter} options={[{ label: 'כל המוצרים', value: 'all' }, { label: 'במלאי', value: 'INSTOCK' }, { label: 'כמות מוגבלת', value: 'LOWSTOCK' }]} onChange={(e) => setStockFilter(e.value)} />
                        </div>
                        <button type="button" className="cat-reset" onClick={resetFilters}>ניקוי הסינון</button>
                    </div>
                )}

                <p className="cat-results" aria-live="polite">{filteredProducts.length} מוצרים</p>

                {filteredProducts.length === 0 ? (
                    <div className="cat-empty">
                        <i className="pi pi-search" aria-hidden="true"></i>
                        <h2>לא נמצאו מוצרים</h2>
                        <p>אפשר לשנות את החיפוש או לנקות את הסינון.</p>
                        <button type="button" className="cat-reset" onClick={resetFilters}>ניקוי הסינון</button>
                    </div>
                ) : (
                    <div className="cat-grid">
                        {paginatedProducts.map(productCard)}
                    </div>
                )}

                {pageCount > 1 && (
                    <nav className="cat-pagination" aria-label="ניווט בין עמודי מוצרים">
                        <button type="button" onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} disabled={currentPage === 1}>
                            <i className="pi pi-chevron-right" aria-hidden="true"></i> הקודם
                        </button>
                        <span>עמוד {currentPage} מתוך {pageCount}</span>
                        <button type="button" onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))} disabled={currentPage === pageCount}>
                            הבא <i className="pi pi-chevron-left" aria-hidden="true"></i>
                        </button>
                    </nav>
                )}
            </div>
        </div>
    )
}

export default AllProduct
