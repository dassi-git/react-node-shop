// Fills an empty database with demo products, seasonal fruits and a demo customer, for the online demo.
// Usage, from the server folder, with DATABASE_URI in server/.env:
//   node scripts/seedDemo.js            adds the data only if there are no products yet
//   node scripts/seedDemo.js --reset    deletes all products and seasonal fruits first
// Passwords come from DEMO_USER_PASSWORD / DEMO_ADMIN_PASSWORD, or are generated and printed once.
const path = require('path')
require('dotenv').config({ path: path.resolve(__dirname, '../.env') })
const crypto = require('crypto')
const mongoose = require('mongoose')
const bcrypt = require('bcrypt')
const Product = require('../models/Product')
const FruitSeason = require('../models/FruitSeason')
const User = require('../models/User')

const sizeOption = (small, large) => ({
    name: 'גודל',
    selectionType: 'single',
    required: true,
    values: [
        { label: 'רגיל', value: 'regular', priceAdjustment: 0, sortOrder: 0 },
        { label: 'גדול', value: 'large', priceAdjustment: small, sortOrder: 1 },
        { label: 'ענק', value: 'xl', priceAdjustment: large, sortOrder: 2 }
    ]
})

const fruits = [
    { fruitKey: 'watermelon', displayName: 'אבטיח' },
    { fruitKey: 'melon', displayName: 'מלון' },
    { fruitKey: 'grapes', displayName: 'ענבים' },
    { fruitKey: 'pineapple', displayName: 'אננס' },
    { fruitKey: 'strawberry', displayName: 'תות' },
    { fruitKey: 'mango', displayName: 'מנגו' },
    { fruitKey: 'kiwi', displayName: 'קיווי' }
]

const products = [
    {
        name: 'מגש פירות אישי',
        price: 39,
        body: 'מגש אישי ארוז עם מבחר פירות העונה, מתאים לחלוקה באירועים ובכנסים.',
        category: 'מגשים אישיים',
        quantity: 200,
        rating: 4.8,
        image: '/מארז.jpg',
        images: ['/מארז.jpg', '/item-2024-10-01-02.jpg', '/item-2024-10-01-01.jpg'],
        isFeatured: true
    },
    {
        name: 'מגש אישי עם ממרח',
        price: 45,
        body: 'מגש פירות אישי ארוז, עם צנצנת ממרח קטנה בצד.',
        category: 'מגשים אישיים',
        quantity: 150,
        rating: 4.7,
        image: '/ראש השנה.jpg',
        images: ['/ראש השנה.jpg', '/product-12.jpg', '/item-2024-10-01-05.jpg']
    },
    {
        name: 'מארז 10 מגשים אישיים',
        price: 349,
        body: 'עשרה מגשי פירות אישיים ארוזים, לכיבוד באירוע או במשרד.',
        category: 'מגשים אישיים',
        quantity: 40,
        rating: 4.9,
        image: '/item-2024-10-01-04.jpg',
        images: ['/item-2024-10-01-04.jpg', '/item-2024-10-01-03.jpg']
    },
    {
        name: 'מגש פירות משפחתי – בחירה אישית',
        price: 179,
        body: 'מגש פירות למשפחה. בוחרים שלושה פירות, ואנחנו מעצבים מהם את המגש.',
        category: 'מגשי פירות',
        quantity: 60,
        rating: 4.8,
        image: '/מגשים לאירוע.jpg',
        images: ['/מגשים לאירוע.jpg', '/פירות הדר.jpg', '/product-09.jpg'],
        isFeatured: true,
        fruitConfiguration: {
            enabled: true,
            selectionMode: 'customer',
            selectionCount: 3,
            additionalSelectionPrice: 0,
            fruits: fruits.map((fruit) => ({ ...fruit, active: true }))
        }
    },
    {
        name: 'סירות פירות קטנות',
        price: 129,
        body: 'שש סירות פירות צבעוניות, מוכנות להגשה.',
        category: 'מגשי פירות',
        quantity: 50,
        rating: 4.6,
        image: '/item-2024-08-20-01.jpg'
    },
    {
        name: 'מגש פירות ופירות יבשים',
        price: 219,
        body: 'פירות טריים לצד פירות יבשים ותמרים, על מגש הגשה.',
        category: 'מגשי פירות',
        quantity: 30,
        rating: 4.7,
        image: '/הולדת הבן.jpg',
        customizationOptions: [sizeOption(60, 120)]
    },
    {
        name: 'מגש אירוח עם ממרח',
        price: 159,
        body: 'מגש פירות מעוצב עם צנצנת ממרח במרכז.',
        category: 'מגשי פירות',
        quantity: 40,
        rating: 4.6,
        image: '/product-13.jpg'
    },
    {
        name: 'עיצוב אבטיח מרכזי',
        price: 289,
        body: 'אבטיח מגולף במרכז, מוקף פירות מעוצבים. מתאים לשולחן אירוח.',
        category: 'עיצובים לאירועים',
        quantity: 20,
        rating: 4.9,
        image: '/מזל טוב.jpg',
        images: ['/מזל טוב.jpg', '/תחרה שושנים.jpg', '/ברית2.jpg', '/product-06.jpg'],
        isFeatured: true,
        customizationOptions: [sizeOption(80, 160)]
    },
    {
        name: 'לב ענבים ותותים',
        price: 199,
        body: 'עיצוב בצורת לב מענבים ותותים, למתנה או לשולחן חגיגי.',
        category: 'עיצובים לאירועים',
        quantity: 25,
        rating: 4.8,
        image: '/סיום חידר.jpg'
    },
    {
        name: 'מגש אירוח גדול',
        price: 349,
        body: 'מגש אירוח גדול עם מרכז אבטיח, לאירועים של כמה עשרות אורחים.',
        category: 'עיצובים לאירועים',
        quantity: 5,
        productExist: 'LOWSTOCK',
        inventoryStatus: 'LOWSTOCK',
        rating: 4.7,
        image: '/חנוכת הבית.jpg',
        images: ['/חנוכת הבית.jpg', '/סיום מסכת.jpg', '/product-57.jpg']
    }
]

const seasonsFor = (now) => {
    const from = new Date(now.getFullYear(), 0, 1)
    const until = new Date(now.getFullYear() + 1, 11, 31)
    return fruits.map((fruit) => ({
        ...fruit,
        validFrom: from,
        validUntil: until,
        status: fruit.fruitKey === 'mango' ? 'premium' : 'available',
        priceAdjustment: fruit.fruitKey === 'mango' ? 15 : 0,
        customerMessage: fruit.fruitKey === 'mango' ? 'מנגו מחוץ לעונה: תוספת מחיר' : ''
    }))
}

const randomPassword = () => crypto.randomBytes(12).toString('base64url')

const ensureUser = async ({ userName, name, email, role, envVar }) => {
    if (await User.exists({ userName })) {
        console.log(`User "${userName}" already exists; not changed.`)
        return
    }
    const password = process.env[envVar] || randomPassword()
    await User.create({
        name,
        userName,
        email,
        address: 'כתובת לדוגמה',
        phone: '000-0000000',
        password: await bcrypt.hash(password, 10),
        role
    })
    console.log(`Created ${role} "${userName}"${process.env[envVar] ? '' : ` with password: ${password}`}`)
}

const run = async () => {
    const uri = process.env.DATABASE_URI || process.env.MONGO_URI
    if (!uri) throw new Error('Set DATABASE_URI in server/.env first.')
    const reset = process.argv.includes('--reset')

    await mongoose.connect(uri)
    const host = mongoose.connection.host
    console.log(`Connected to ${host}`)

    if (reset) {
        await Product.deleteMany({})
        await FruitSeason.deleteMany({})
        console.log('Deleted existing products and seasonal fruits.')
    }

    if (await Product.countDocuments() > 0) {
        console.log('Products already exist; skipping products. Use --reset to replace them.')
    } else {
        await Product.insertMany(products)
        console.log(`Inserted ${products.length} products.`)
    }

    if (await FruitSeason.countDocuments() === 0) {
        await FruitSeason.insertMany(seasonsFor(new Date()))
        console.log(`Inserted ${fruits.length} seasonal fruits.`)
    }

    await ensureUser({ userName: 'demo', name: 'לקוחה לדוגמה', email: 'demo@example.com', role: 'User', envVar: 'DEMO_USER_PASSWORD' })
    await ensureUser({ userName: 'admin', name: 'מנהלת החנות', email: 'admin@example.com', role: 'Admin', envVar: 'DEMO_ADMIN_PASSWORD' })
}

run()
    .then(() => mongoose.disconnect())
    .catch(async (error) => {
        console.error(error.message)
        await mongoose.disconnect()
        process.exit(1)
    })
