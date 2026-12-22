// The sitemap and robots.txt that tell search engines which pages to list.
const test = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const { MongoMemoryServer } = require('mongodb-memory-server')

mongoose.set('bufferTimeoutMS', 100)

const { app } = require('./server')
const Product = require('./models/Product')

const savedClientUrl = process.env.CLIENT_URL
let mongoServer
let server
let baseUrl
let products

const get = async (path) => {
    const response = await fetch(`${baseUrl}${path}`)
    return { response, text: await response.text() }
}

test.before(async () => {
    process.env.CLIENT_URL = 'https://shop.example.com/,http://localhost:3000'
    mongoServer = await MongoMemoryServer.create()
    await mongoose.connect(mongoServer.getUri(), { serverSelectionTimeoutMS: 5000 })
    products = await Product.create([
        { name: 'מגש פירות אישי', price: 39, quantity: 10, productExist: 'INSTOCK', inventoryStatus: 'INSTOCK' },
        { name: 'מגש <משפחתי> & גדול', price: 179, quantity: 0, productExist: 'OUTOFSTOCK', inventoryStatus: 'OUTOFSTOCK' }
    ])
    server = await new Promise((resolve) => { const instance = app.listen(0, () => resolve(instance)) })
    baseUrl = `http://127.0.0.1:${server.address().port}`
})

test.after(async () => {
    if (savedClientUrl === undefined) delete process.env.CLIENT_URL
    else process.env.CLIENT_URL = savedClientUrl
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    await mongoose.disconnect()
    await mongoServer.stop()
})

const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])

test('the sitemap lists the public pages and every product on the site address', async () => {
    const { response, text } = await get('/sitemap.xml')
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type'), /application\/xml/)
    assert.ok(text.startsWith('<?xml version="1.0" encoding="UTF-8"?>'))
    assert.ok(text.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'))

    const urls = locs(text)
    for (const path of ['/', '/allProduct', '/gallery', '/about', '/faq', '/terms', '/privacy', '/accessibility']) {
        assert.ok(urls.includes(`https://shop.example.com${path}`), `missing ${path}`)
    }
    for (const product of products) {
        assert.ok(urls.includes(`https://shop.example.com/product/${product._id}`), `missing product ${product.name}`)
    }
    assert.equal(urls.length, 8 + products.length)
    assert.match(text, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/)
})

test('the sitemap leaves out private pages and never prints raw product text', async () => {
    const { text } = await get('/sitemap.xml')
    for (const path of ['/login', '/register', '/my-orders', '/quote-request', '/admin', '/allProduct/basket']) {
        assert.ok(!locs(text).some((url) => url.endsWith(path)), `${path} should not be listed`)
    }
    // Only ids go into the sitemap, so names with < or & cannot break the XML.
    assert.ok(!text.includes('משפחתי'))
})

test('the sitemap still lists the fixed pages when the database is down', async () => {
    const original = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState')
    Object.defineProperty(mongoose.connection, 'readyState', { value: 0, configurable: true })
    try {
        const { response, text } = await get('/sitemap.xml')
        assert.equal(response.status, 200)
        assert.equal(locs(text).length, 8)
    } finally {
        if (original) Object.defineProperty(mongoose.connection, 'readyState', original)
        else delete mongoose.connection.readyState
    }
})

test('robots.txt keeps private pages out and points to the sitemap', async () => {
    const { response, text } = await get('/robots.txt')
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type'), /text\/plain/)
    const lines = text.split('\n')
    assert.equal(lines[0], 'User-agent: *')
    for (const path of ['/login', '/register', '/my-orders', '/quote-request', '/admin', '/allProduct/basket', '/api/']) {
        assert.ok(lines.includes(`Disallow: ${path}`), `robots.txt should block ${path}`)
    }
    assert.ok(!lines.includes('Disallow: /'), 'the whole site must stay open')
    assert.ok(!lines.some((line) => /^Disallow: \/(allProduct|product|gallery)?$/.test(line)))
    assert.ok(lines.includes('Sitemap: https://shop.example.com/sitemap.xml'))
})
