const mongoose = require('mongoose')
const Product = require('../models/Product')

// Public pages that search engines may list. Sign-in, the basket, orders and admin pages stay out.
const STATIC_PAGES = [
    { path: '/', changefreq: 'weekly', priority: '1.0' },
    { path: '/allProduct', changefreq: 'weekly', priority: '0.9' },
    { path: '/gallery', changefreq: 'monthly', priority: '0.7' },
    { path: '/about', changefreq: 'monthly', priority: '0.6' },
    { path: '/faq', changefreq: 'monthly', priority: '0.6' },
    { path: '/terms', changefreq: 'yearly', priority: '0.2' },
    { path: '/privacy', changefreq: 'yearly', priority: '0.2' },
    { path: '/accessibility', changefreq: 'yearly', priority: '0.2' }
]

const escapeXml = (value) => String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

// The site's own address: the first CLIENT_URL, or the address this request came to.
const siteUrl = (req) => {
    const configured = (process.env.CLIENT_URL || '').split(',')[0].trim()
    const base = configured || `${req.protocol}://${req.get('host')}`
    return base.replace(/\/$/, '')
}

const urlEntry = (loc, { lastmod, changefreq, priority }) => [
    '  <url>',
    `    <loc>${escapeXml(loc)}</loc>`,
    lastmod ? `    <lastmod>${lastmod}</lastmod>` : null,
    changefreq ? `    <changefreq>${changefreq}</changefreq>` : null,
    priority ? `    <priority>${priority}</priority>` : null,
    '  </url>'
].filter(Boolean).join('\n')

const getSitemap = async (req, res) => {
    const base = siteUrl(req)
    const entries = STATIC_PAGES.map((page) => urlEntry(`${base}${page.path}`, page))

    // Without the database the sitemap still lists the fixed pages.
    if (mongoose.connection.readyState === 1) {
        try {
            const products = await Product.find({}, { _id: 1, updatedAt: 1 }).sort({ _id: 1 }).lean()
            for (const product of products) {
                const lastmod = product.updatedAt ? new Date(product.updatedAt).toISOString().slice(0, 10) : undefined
                entries.push(urlEntry(`${base}/product/${product._id}`, { lastmod, changefreq: 'monthly', priority: '0.8' }))
            }
        } catch (error) {
            console.error('Sitemap could not list products:', error.message)
        }
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`
    res.set('Cache-Control', 'public, max-age=3600')
    return res.type('application/xml').send(xml)
}

const getRobots = (req, res) => {
    // '/admin' also covers /adminproduct, /adminusers and /admin-orders, /admin-quotes, /admin-seasons
    const disallow = ['/login', '/register', '/forgot-password', '/reset-password/', '/my-orders', '/quote-request', '/payment-success',
        '/allProduct/basket', '/admin', '/adProduct', '/updateProduct', '/bundle-manager', '/api/']
    const lines = ['User-agent: *', ...disallow.map((path) => `Disallow: ${path}`), '', `Sitemap: ${siteUrl(req)}/sitemap.xml`, '']
    res.set('Cache-Control', 'public, max-age=3600')
    return res.type('text/plain').send(lines.join('\n'))
}

module.exports = { getSitemap, getRobots, STATIC_PAGES }
