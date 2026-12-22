// Demo data shaped like the real API responses (see server/scripts/seedDemo.js).

export const demoUser = { _id: 'u1', userName: 'demo', name: 'רחל לוי', role: 'User', email: 'demo@example.com' }
export const adminUser = { _id: 'a1', userName: 'admin', name: 'מנהלת החנות', role: 'Admin', email: 'admin@example.com' }

const sizeOption = {
    name: 'גודל',
    selectionType: 'single',
    required: true,
    sortOrder: 1,
    values: [
        { label: 'רגיל', value: 'regular', priceAdjustment: 0 },
        { label: 'גדול', value: 'large', priceAdjustment: 60 },
        { label: 'ענק', value: 'xl', priceAdjustment: 120 }
    ]
}

const extrasOption = {
    name: 'תוספות',
    selectionType: 'multiple',
    required: false,
    maxSelections: 2,
    sortOrder: 2,
    values: [
        { label: 'ממרח שוקולד', value: 'chocolate', priceAdjustment: 15 },
        { label: 'אגוזים', value: 'nuts', priceAdjustment: 20 },
        { label: 'פרחים', value: 'flowers', priceAdjustment: 25 }
    ]
}

export const products = [
    { _id: 'p1', name: 'מגש פירות אישי', price: 39, category: 'מגשים אישיים', rating: 4.8, image: '/p1.jpg', isFeatured: true, inventoryStatus: 'INSTOCK', createdAt: '2026-01-01' },
    { _id: 'p2', name: 'מגש אישי עם ממרח', price: 45, category: 'מגשים אישיים', rating: 4.7, image: '/p2.jpg', inventoryStatus: 'INSTOCK', createdAt: '2026-03-01' },
    {
        _id: 'p3', name: 'מגש פירות משפחתי', price: 179, category: 'מגשי פירות', rating: 4.9, image: '/p3.jpg', isFeatured: true, inventoryStatus: 'INSTOCK', createdAt: '2026-02-01',
        body: 'מגש משפחתי עם שלושה פירות לבחירה.',
        fruitConfiguration: {
            enabled: true, selectionMode: 'customer', selectionCount: 3,
            fruits: [
                { fruitKey: 'watermelon', displayName: 'אבטיח' },
                { fruitKey: 'melon', displayName: 'מלון' },
                { fruitKey: 'grapes', displayName: 'ענבים' },
                { fruitKey: 'mango', displayName: 'מנגו' },
                { fruitKey: 'cherries', displayName: 'דובדבנים' }
            ]
        }
    },
    { _id: 'p4', name: 'מגש פירות ופירות יבשים', price: 219, category: 'מגשי פירות', rating: 4.6, image: '/p4.jpg', inventoryStatus: 'INSTOCK', createdAt: '2026-04-01', customizationOptions: [sizeOption, extrasOption] },
    { _id: 'p5', name: 'עיצוב אבטיח מרכזי', price: 289, category: 'עיצובים לאירועים', rating: 4.9, image: '/p5.jpg', isFeatured: true, inventoryStatus: 'INSTOCK', createdAt: '2026-05-01' },
    { _id: 'p6', name: 'מגש אירוח גדול', price: 349, category: 'עיצובים לאירועים', rating: 4.5, image: '/p6.jpg', inventoryStatus: 'LOWSTOCK', createdAt: '2026-06-01' },
    { _id: 'p7', name: 'סלסלת פירות חורף', price: 99, category: 'מגשי פירות', rating: 3.9, image: '/p7.jpg', inventoryStatus: 'OUTOFSTOCK', createdAt: '2025-12-01' }
]

export const seasons = [
    { fruitKey: 'watermelon', displayName: 'אבטיח', status: 'available' },
    { fruitKey: 'melon', displayName: 'מלון', status: 'available' },
    { fruitKey: 'grapes', displayName: 'ענבים', status: 'available' },
    { fruitKey: 'mango', displayName: 'מנגו', status: 'premium', priceAdjustment: 15 },
    { fruitKey: 'cherries', displayName: 'דובדבנים', status: 'unavailable' }
]

// What GET /basket returns: the product, plus quantity, the price with options and the basket line id.
export const basketLine = (product, extra = {}) => ({
    ...product,
    quantity: 1,
    selectedOptions: {},
    seasonalSnapshot: [],
    _basketItemId: `b-${product._id}`,
    ...extra
})

export const byId = (id) => products.find((p) => p._id === id)
