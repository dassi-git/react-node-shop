// The email the business gets when a customer asks for a quote.
const test = require('node:test')
const assert = require('node:assert/strict')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const mongoose = require('mongoose')
const { MongoMemoryReplSet } = require('mongodb-memory-server')

mongoose.set('bufferTimeoutMS', 100)
process.env.ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || 'notify-test-secret'

const { app } = require('./server')
const User = require('./models/User')
const Product = require('./models/Product')
const Order = require('./models/Order')
const Basket = require('./models/Basket')
const emailService = require('./config/emailService')

const ENV_KEYS = ['EMAIL_USER', 'EMAIL_PASSWORD', 'ADMIN_NOTIFY_EMAIL', 'CLIENT_URL']
const savedEnv = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]))

let mongoServer
let server
let baseUrl
let customer
let token
let product
let sent

const configureEmail = () => {
    process.env.EMAIL_USER = 'shop@example.com'
    process.env.EMAIL_PASSWORD = 'app-password'
    process.env.ADMIN_NOTIFY_EMAIL = 'owner@example.com'
    process.env.CLIENT_URL = 'https://shop.example.com,http://localhost:3000'
}

const placeOrder = async (body = {}) => {
    await Basket.updateOne(
        { userId: customer._id },
        { $set: { Products: [{ type: product._id, quantity: 2, selectedOptions: { 'גודל': 'large' } }] } },
        { upsert: true }
    )
    const response = await fetch(`${baseUrl}/api/order`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
            deliveryDate: '2027-01-14T10:00:00.000Z',
            deliveryAddress: { city: 'בני ברק', street: 'רבי עקיבא 10' },
            notes: '80 אורחים <b>בלי ענבים</b>',
            ...body
        })
    })
    return { response, body: await response.json() }
}

test.before(async () => {
    mongoServer = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
    await mongoose.connect(mongoServer.getUri(), { serverSelectionTimeoutMS: 5000 })
    customer = await User.create({
        name: 'רחל <לוי>', userName: 'notify-user', address: 'x', phone: '050-1234567',
        email: 'rachel@example.com', password: await bcrypt.hash('Test1234', 10)
    })
    token = jwt.sign({ _id: customer._id.toString(), role: 'User' }, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '1h' })
    product = await Product.create({
        name: 'מגש פירות משפחתי', price: 179, quantity: 100, productExist: 'INSTOCK', inventoryStatus: 'INSTOCK',
        customizationOptions: [{
            name: 'גודל', selectionType: 'single', required: false,
            values: [{ label: 'גדול', value: 'large', priceAdjustment: 60 }]
        }]
    })
    server = await new Promise((resolve) => { const instance = app.listen(0, () => resolve(instance)) })
    baseUrl = `http://127.0.0.1:${server.address().port}`
})

test.beforeEach(() => {
    sent = []
    emailService.setTransporterFactory(() => ({ sendMail: async (mail) => { sent.push(mail) } }))
    configureEmail()
})

test.after(async () => {
    emailService.setTransporterFactory(null)
    for (const key of ENV_KEYS) {
        if (savedEnv[key] === undefined) delete process.env[key]
        else process.env[key] = savedEnv[key]
    }
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    await mongoose.disconnect()
    await mongoServer.stop()
})

test('a new quote request emails the business with the order details', async () => {
    const { response, body } = await placeOrder()
    assert.equal(response.status, 201)
    assert.equal(sent.length, 1)

    const mail = sent[0]
    assert.equal(mail.to, 'owner@example.com')
    assert.equal(mail.replyTo, 'rachel@example.com')
    assert.match(mail.from, /Happily/)
    assert.match(mail.subject, /בקשת הצעת מחיר חדשה/)
    assert.ok(mail.html.includes(body.order.orderNumber))
    assert.ok(mail.html.includes('מגש פירות משפחתי'))
    assert.ok(mail.html.includes('גודל: large'))
    assert.ok(mail.html.includes('050-1234567'))
    assert.ok(mail.html.includes('href="tel:0501234567"'))
    assert.ok(mail.html.includes('רבי עקיבא 10, בני ברק'))
    assert.ok(mail.html.includes((478).toLocaleString('he-IL')), 'shows the estimated total (2 x 239)')
    // Only the first site address is used for the link to the admin page.
    assert.ok(mail.html.includes('href="https://shop.example.com/admin-orders"'))
})

test('what the customer typed is escaped, never sent as HTML', async () => {
    await placeOrder()
    const { html } = sent[0]
    assert.ok(!html.includes('<b>בלי ענבים</b>'))
    assert.ok(html.includes('&lt;b&gt;בלי ענבים&lt;/b&gt;'))
    assert.ok(html.includes('רחל &lt;לוי&gt;'))
})

test('without ADMIN_NOTIFY_EMAIL the shop address gets the email', async () => {
    delete process.env.ADMIN_NOTIFY_EMAIL
    await placeOrder()
    assert.equal(sent[0].to, 'shop@example.com')
})

test('the order is saved even when the email cannot be sent', async () => {
    const quiet = test.mock.method(console, 'error', () => {})
    const warn = test.mock.method(console, 'warn', () => {})
    emailService.setTransporterFactory(() => ({ sendMail: async () => { throw new Error('SMTP down') } }))
    const { response, body } = await placeOrder()
    assert.equal(response.status, 201)
    assert.ok(await Order.findById(body.order._id))
    assert.ok(warn.mock.calls.some((call) => String(call.arguments.join(' ')).includes('SMTP down')))
    quiet.mock.restore()
    warn.mock.restore()
})

test('nothing is sent when email is not configured, and the order still succeeds', async () => {
    delete process.env.EMAIL_USER
    delete process.env.EMAIL_PASSWORD
    const { response } = await placeOrder()
    assert.equal(response.status, 201)
    assert.equal(sent.length, 0)
})

test('a failed order sends no email', async () => {
    const { response } = await placeOrder({ deliveryAddress: { city: '', street: '' } })
    assert.equal(response.status, 400)
    assert.equal(sent.length, 0)
})

test('the password reset email carries the Happily name and the first site address', async () => {
    const result = await emailService.sendPasswordResetEmail('rachel@example.com', 'abc123', 'רחל')
    assert.equal(result.success, true)
    assert.match(sent[0].subject, /Happily/)
    assert.ok(!sent[0].html.includes('My Store'))
    assert.ok(sent[0].html.includes('https://shop.example.com/reset-password/abc123'))
})
