// The order flow: quote request (/quote-request), the customer's orders (/my-orders),
// and the admin screens that answer them (/admin-quotes, /admin-orders).
import { screen, within, waitFor, fireEvent } from '@testing-library/react'
import { renderApp, currentPath } from '../test/renderApp'
import { reply } from '../test/fakeApi'
import { byId, basketLine } from '../test/fixtures'

const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const sendButton = () => screen.getByRole('button', { name: /שליחת הבקשה|שולח/ })
const basket = () => [
    basketLine(byId('p1'), { quantity: 2 }),
    basketLine(byId('p4'), { price: 279, selectedOptions: { 'גודל': 'large' } })
]

const openQuote = async ({ fromBasket = false, lines = [], routes = {} } = {}) => {
    const result = renderApp('/quote-request', {
        as: 'user',
        state: fromBasket ? { fromBasket: true } : undefined,
        routes: { 'GET /basket': () => lines, 'POST /order': () => reply(201, { _id: 'o1' }), 'DELETE /basket': () => ({}), ...routes }
    })
    await screen.findByRole('heading', { level: 1, name: 'ספרו לנו על האירוע' })
    await waitFor(() => expect(result.api.callsTo('GET /basket').length).toBeGreaterThan(0))
    return result
}

describe('Quote request form', () => {
    it('requires a city and a street, and sends nothing without them', async () => {
        const { api } = await openQuote()
        type(/עיר/, 'בני ברק')
        fireEvent.click(sendButton())
        expect(await screen.findByText('יש למלא את פרטי הכתובת והעיר')).toBeInTheDocument()
        expect(api.callsTo('POST /order')).toHaveLength(0)
    })

    it('sends a custom request when the basket is empty', async () => {
        const { api } = await openQuote()
        type('שם ההזמנה', 'מגשים לבר מצווה')
        type(/עיר/, 'בני ברק')
        type(/רחוב ומספר/, 'רבי עקיבא 10')
        type('הערות', '80 אורחים, בלי ענבים')
        fireEvent.click(sendButton())
        expect(await screen.findByText('בקשת ההצעת מחיר נשלחה בהצלחה למנהל')).toBeInTheDocument()
        const order = api.lastCall('POST /order').body
        expect(order.items).toHaveLength(1)
        expect(order.items[0]).toMatchObject({ productId: 'custom-order-item', productName: 'מגשים לבר מצווה', quantity: 1, customNotes: '80 אורחים, בלי ענבים' })
        expect(order.deliveryAddress).toMatchObject({ city: 'בני ברק', street: 'רבי עקיבא 10' })
        expect(order.notes).toBe('80 אורחים, בלי ענבים')
        expect(api.callsTo('DELETE /basket')).toHaveLength(0)
        await waitFor(() => expect(currentPath()).toBe('/my-orders'), { timeout: 2500 })
    })

    it('sends the basket lines, then empties the basket and opens my orders', async () => {
        const { api } = await openQuote({ fromBasket: true, lines: basket() })
        type(/עיר/, 'ירושלים')
        type(/רחוב ומספר/, 'יפו 1')
        fireEvent.click(sendButton())
        await screen.findByText('בקשת ההצעת מחיר נשלחה בהצלחה למנהל')
        const { items } = api.lastCall('POST /order').body
        expect(items).toEqual([
            expect.objectContaining({ productId: 'p1', productName: 'מגש פירות אישי', quantity: 2, unitPrice: 39, totalPrice: 78 }),
            expect.objectContaining({ productId: 'p4', quantity: 1, unitPrice: 279, totalPrice: 279, selectedOptions: { 'גודל': 'large' } })
        ])
        await waitFor(() => expect(api.callsTo('DELETE /basket')).toHaveLength(1))
        await waitFor(() => expect(currentPath()).toBe('/my-orders'), { timeout: 2500 })
    })

    it('still succeeds if the order was saved but the basket could not be emptied', async () => {
        const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
        await openQuote({ fromBasket: true, lines: basket(), routes: { 'DELETE /basket': () => reply(500, { message: 'x' }) } })
        type(/עיר/, 'ירושלים')
        type(/רחוב ומספר/, 'יפו 1')
        fireEvent.click(sendButton())
        expect(await screen.findByText('בקשת ההצעת מחיר נשלחה בהצלחה למנהל')).toBeInTheDocument()
        await waitFor(() => expect(currentPath()).toBe('/my-orders'), { timeout: 2500 })
        warn.mockRestore()
    })

    it('does not pull the visitor back to my orders after they leave the page', async () => {
        await openQuote()
        type(/עיר/, 'בני ברק')
        type(/רחוב ומספר/, 'רבי עקיבא 10')
        fireEvent.click(sendButton())
        await screen.findByText('בקשת ההצעת מחיר נשלחה בהצלחה למנהל')
        fireEvent.click(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'כל המוצרים' }))
        await waitFor(() => expect(currentPath()).toBe('/allProduct'))
        await new Promise((resolve) => setTimeout(resolve, 1500))
        expect(currentPath()).toBe('/allProduct')
    })

    it('lists the basket lines and their estimated total beside the form', async () => {
        await openQuote({ fromBasket: true, lines: basket() })
        const aside = await screen.findByRole('heading', { name: 'הפריטים בבקשה' })
        const card = aside.closest('.quote-side-card')
        expect(card).toHaveTextContent('מגש פירות אישי × 2')
        expect(card).toHaveTextContent('גודל: large')
        expect(card).toHaveTextContent('357 ₪')
    })

    it('explains the next steps and offers the phone when there is no basket', async () => {
        await openQuote()
        expect(screen.getByRole('heading', { name: 'מה קורה אחרי השליחה?' })).toBeInTheDocument()
        expect(screen.getByRole('link', { name: /מעדיפים לדבר/ })).toHaveAttribute('href', 'tel:0527194680')
    })

    it('blocks sending when it came from an empty basket', async () => {
        await openQuote({ fromBasket: true, lines: [] })
        expect(sendButton()).toBeDisabled()
    })

    it('blocks sending and offers a retry when the basket cannot be loaded', async () => {
        await openQuote({ fromBasket: true, routes: { 'GET /basket': () => reply(503, { message: 'down' }) } })
        expect(await screen.findByRole('alert')).toHaveTextContent('לא הצלחנו לטעון את פריטי הסל')
        expect(sendButton()).toBeDisabled()
    })

    it('shows the server message when the request fails', async () => {
        await openQuote({ routes: { 'POST /order': () => reply(400, { message: 'תאריך המשלוח אינו תקין' }) } })
        type(/עיר/, 'בני ברק')
        type(/רחוב ומספר/, 'רבי עקיבא 10')
        fireEvent.click(sendButton())
        expect(await screen.findByText('תאריך המשלוח אינו תקין')).toBeInTheDocument()
        expect(currentPath()).toBe('/quote-request')
    })
})

describe('My orders', () => {
    const order = (overrides) => ({
        _id: 'o1', orderNumber: 'ORD-1001', createdAt: '2026-12-01T10:00:00Z', status: 'quote_requested', totalPrice: 357,
        items: [{ productName: 'מגש פירות אישי', quantity: 2, totalPrice: 78 }, { productName: 'מגש פירות ופירות יבשים', quantity: 1, totalPrice: 279 }],
        ...overrides
    })
    const withQuote = (status) => order({ status, finalPrice: 420, quote: { _id: 'q1', quotePrice: 380, deliveryFee: 40, depositAmount: 100, notes: 'כולל עיצוב' } })

    const openOrders = async (orders, routes = {}) => {
        const result = renderApp('/my-orders', { as: 'user', routes: { 'GET /order/my': () => orders, ...routes } })
        await screen.findByRole('heading', { level: 1, name: 'ההזמנות שלי' })
        return result
    }

    it('shows an empty state with a link to the catalog', async () => {
        await openOrders([])
        expect(await screen.findByRole('heading', { name: 'עדיין אין הזמנות' })).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'לכל המוצרים' })).toHaveAttribute('href', '/allProduct')
    })

    it('lists each order with its number, Hebrew status, lines and total', async () => {
        await openOrders([order()])
        const card = (await screen.findByText('ORD-1001')).closest('article')
        expect(within(card).getByText('ממתין להצעת מחיר')).toBeInTheDocument()
        expect(card).toHaveTextContent('מגש פירות אישי')
        expect(card).toHaveTextContent('78 ₪')
        expect(card).toHaveTextContent('357 ₪')
    })

    it('shows a received quote with its price, delivery and deposit', async () => {
        await openOrders([withQuote('quote_sent')])
        const card = (await screen.findByText('ORD-1001')).closest('article')
        expect(within(card).getByText('380 ₪')).toBeInTheDocument()
        expect(within(card).getByText('40 ₪')).toBeInTheDocument()
        expect(within(card).getByText('100 ₪')).toBeInTheDocument()
        expect(within(card).getByText('כולל עיצוב')).toBeInTheDocument()
        expect(within(card).getByText('420 ₪')).toBeInTheDocument()
    })

    it('accepts a quote', async () => {
        const { api } = await openOrders([withQuote('quote_sent')], { 'PUT /quote/:id/accept': () => ({}) })
        fireEvent.click(await screen.findByRole('button', { name: /אישור ההצעה/ }))
        expect(await screen.findByText('הצעת המחיר אושרה')).toBeInTheDocument()
        expect(api.lastCall('PUT /quote/:id/accept').params.id).toBe('q1')
    })

    it('rejects a quote', async () => {
        const { api } = await openOrders([withQuote('quote_sent')], { 'PUT /quote/:id/reject': () => ({}) })
        fireEvent.click(await screen.findByRole('button', { name: /דחיית ההצעה/ }))
        expect(await screen.findByText('הצעת המחיר נדחתה')).toBeInTheDocument()
        expect(api.lastCall('PUT /quote/:id/reject').params.id).toBe('q1')
    })

    it('after accepting, offers payment by bank transfer or cash, approved by hand', async () => {
        const { api } = await openOrders([withQuote('quote_accepted')], { 'POST /payment/manual': () => ({}) })
        expect(await screen.findByRole('note')).toHaveTextContent('האישור מתבצע ידנית על ידי מנהל בלבד')
        expect(screen.queryByRole('button', { name: /אישור ההצעה/ })).toBeNull()
        fireEvent.click(screen.getByRole('button', { name: /בקשת תשלום בהעברה/ }))
        expect(await screen.findByText('הבקשה תיבדק ותאושר ידנית על ידי מנהל')).toBeInTheDocument()
        expect(api.lastCall('POST /payment/manual').body).toEqual({ orderId: 'o1', paymentMethod: 'bank_transfer' })
    })

    it('shows the server message when accepting fails', async () => {
        await openOrders([withQuote('quote_sent')], { 'PUT /quote/:id/accept': () => reply(400, { message: 'תוקף ההצעה פג' }) })
        fireEvent.click(await screen.findByRole('button', { name: /אישור ההצעה/ }))
        expect(await screen.findByText('תוקף ההצעה פג')).toBeInTheDocument()
    })

    it('has no quote buttons on a paid order', async () => {
        await openOrders([withQuote('paid')])
        const card = (await screen.findByText('ORD-1001')).closest('article')
        expect(within(card).getByText('שולם')).toBeInTheDocument()
        expect(within(card).queryByRole('button')).toBeNull()
    })
})

describe('Admin: quotes', () => {
    const orders = [
        { _id: 'o1', orderNumber: 'ORD-1001', status: 'quote_requested', totalPrice: 357, userId: { name: 'רחל לוי' }, items: [{ productName: 'מגש פירות אישי', quantity: 2, unitPrice: 39 }], deliveryAddress: { city: 'ירושלים', street: 'יפו 1' }, notes: 'בלי ענבים' },
        { _id: 'o2', orderNumber: 'ORD-1002', status: 'quote_sent', totalPrice: 120, userId: { name: 'לאה כהן' }, items: [] }
    ]
    const openAdminQuotes = async (routes = {}) => {
        const result = renderApp('/admin-quotes', { as: 'admin', routes: { 'GET /order/admin': () => orders, ...routes } })
        await screen.findByText('ORD-1001')
        return result
    }

    it('lists the orders with customer, lines, address and notes', async () => {
        await openAdminQuotes()
        const card = screen.getByText('ORD-1001').closest('article')
        expect(card).toHaveTextContent('רחל לוי')
        expect(card).toHaveTextContent('ממתין להצעת מחיר')
        expect(card).toHaveTextContent('מגש פירות אישי × 2')
        expect(card).toHaveTextContent('ירושלים יפו 1')
        expect(card).toHaveTextContent('בלי ענבים')
        expect(screen.getByText('ORD-1002').closest('article')).toHaveTextContent('לא נמצאו פריטים בהזמנה')
    })

    it('will not send a quote before an order is chosen', async () => {
        const { api } = await openAdminQuotes({ 'POST /quote': () => ({}) })
        fireEvent.click(screen.getByRole('button', { name: /שליחת הצעת מחיר/ }))
        expect(await screen.findByText('יש לבחור הזמנה')).toBeInTheDocument()
        expect(api.callsTo('POST /quote')).toHaveLength(0)
    })

    it('sends a quote for the chosen order, starting from the order total', async () => {
        const { api } = await openAdminQuotes({ 'POST /quote': () => reply(201, {}) })
        fireEvent.click(within(screen.getByText('ORD-1001').closest('article')).getByRole('button', { name: 'בחירה להצעה' }))
        expect(screen.getByText('סכום ההזמנה: 357 ₪')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /נבחרה/ })).toBeInTheDocument()
        type('הערות להצעה', 'כולל משלוח לירושלים')
        fireEvent.click(screen.getByRole('button', { name: /שליחת הצעת מחיר/ }))
        expect(await screen.findByText('ההצעה נשלחה ללקוח')).toBeInTheDocument()
        const sent = api.lastCall('POST /quote').body
        expect(sent).toMatchObject({ orderId: 'o1', quotePrice: 357, deliveryFee: 0, depositAmount: 0, notes: 'כולל משלוח לירושלים' })
        expect(new Date(sent.validUntil).getTime()).toBeGreaterThan(Date.now())
    })

    it('shows an empty state when there are no orders', async () => {
        renderApp('/admin-quotes', { as: 'admin', routes: { 'GET /order/admin': () => [] } })
        expect(await screen.findByText('אין הזמנות כרגע.')).toBeInTheDocument()
    })
})

describe('Admin: orders', () => {
    const orders = [
        { _id: 'o1', orderNumber: 'ORD-1001', status: 'quote_requested', totalPrice: 357, createdAt: '2026-12-01T10:00:00Z', userId: { name: 'רחל לוי', email: 'rachel@example.com' }, items: [{ productName: 'מגש פירות אישי', quantity: 2, totalPrice: 78 }] },
        { _id: 'o2', orderNumber: 'ORD-1002', status: 'preparing', totalPrice: 120, createdAt: '2026-12-02T10:00:00Z', userId: { name: 'לאה כהן' }, items: [] },
        { _id: 'o3', orderNumber: 'ORD-1003', status: 'completed', totalPrice: 90, createdAt: '2026-11-02T10:00:00Z', userId: { name: 'שרה' }, items: [] }
    ]
    const openAdminOrders = async (routes = {}) => {
        const result = renderApp('/admin-orders', { as: 'admin', routes: { 'GET /order/admin': () => orders, ...routes } })
        await screen.findByText('ORD-1001')
        return result
    }
    const stat = (label) => screen.getByText(label).parentElement.querySelector('strong').textContent

    it('counts the orders by stage', async () => {
        await openAdminOrders()
        expect(stat('סה״כ הזמנות')).toBe('3')
        expect(stat('ממתינות לטיפול')).toBe('1')
        expect(stat('בטיפול ומשלוח')).toBe('1')
        expect(stat('הושלמו')).toBe('1')
    })

    it('searches by order number or customer', async () => {
        await openAdminOrders()
        fireEvent.change(screen.getByPlaceholderText('חיפוש לפי מספר הזמנה או לקוח'), { target: { value: 'לאה' } })
        expect(screen.queryByText('ORD-1001')).toBeNull()
        expect(screen.getByText('ORD-1002')).toBeInTheDocument()
        fireEvent.change(screen.getByPlaceholderText('חיפוש לפי מספר הזמנה או לקוח'), { target: { value: 'rachel@' } })
        expect(screen.getByText('ORD-1001')).toBeInTheDocument()
        expect(screen.queryByText('ORD-1002')).toBeNull()
    })

    it('changes an order status from its details window', async () => {
        const { api } = await openAdminOrders({ 'PUT /order/:id/status': () => ({}) })
        const row = screen.getByText('ORD-1001').closest('tr')
        fireEvent.click(row.querySelector('.pi-eye').closest('button'))
        const dialog = await screen.findByRole('dialog')
        expect(dialog).toHaveTextContent('הזמנה ORD-1001')
        expect(within(dialog).getByRole('button', { name: /שמור סטטוס/ })).toBeDisabled()
        fireEvent.click(dialog.querySelector('#order-status'))
        fireEvent.click(await screen.findByRole('option', { name: 'בהכנה', hidden: true }))
        fireEvent.click(within(dialog).getByRole('button', { name: /שמור סטטוס/ }))
        await waitFor(() => expect(api.callsTo('PUT /order/:id/status')).toHaveLength(1))
        expect(api.lastCall('PUT /order/:id/status')).toMatchObject({ params: { id: 'o1' }, body: { status: 'preparing' } })
    })

    it('shows an error with a retry button when the orders cannot be loaded', async () => {
        renderApp('/admin-orders', { as: 'admin', routes: { 'GET /order/admin': () => reply(500, { message: 'down' }) } })
        expect(await screen.findByRole('heading', { name: 'לא הצלחנו לטעון את ההזמנות' })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /נסה שוב/ })).toBeInTheDocument()
    })
})
