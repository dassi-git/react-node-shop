// The product page (/product/:id): details, options and live price, fruit choice, seasons, bundles and adding to the basket.
import { screen, within, waitFor, fireEvent } from '@testing-library/react'
import { renderApp, currentPath } from '../test/renderApp'
import { reply } from '../test/fakeApi'
import { byId } from '../test/fixtures'

const price = () => document.querySelector('.product-detail-price').textContent
const addButton = () => screen.getByRole('button', { name: /הוספה לסל|התחברות להזמנה/ })

const openProduct = async (id, options) => {
    const result = renderApp(`/product/${id}`, options)
    await screen.findByRole('heading', { level: 1, name: byId(id)?.name || /./ })
    return result
}

describe('Product details', () => {
    it('shows the name, category, price, rating and description', async () => {
        await openProduct('p3')
        expect(screen.getByText('מגשי פירות', { selector: '.product-detail-category' })).toBeInTheDocument()
        expect(price()).toBe('₪179')
        expect(screen.getByText('4.9/5')).toBeInTheDocument()
        expect(screen.getByText('מגש משפחתי עם שלושה פירות לבחירה.')).toBeInTheDocument()
    })

    it('has a breadcrumb back to the home page and the catalog', async () => {
        await openProduct('p1')
        const crumbs = screen.getByRole('navigation', { name: 'מיקום בדף' })
        expect(within(crumbs).getByRole('link', { name: 'דף הבית' })).toHaveAttribute('href', '/')
        expect(within(crumbs).getByRole('link', { name: 'המוצרים' })).toHaveAttribute('href', '/allProduct')
        expect(within(crumbs).getByText('מגש פירות אישי')).toHaveAttribute('aria-current', 'page')
    })

    it('shows the stock status in Hebrew, with a warning when stock is low', async () => {
        await openProduct('p6')
        expect(screen.getByText('מלאי נמוך', { selector: '.p-tag-value' })).toBeInTheDocument()
        expect(screen.getByRole('status')).toHaveTextContent('מלאי נמוך - מומלץ להזמין בהקדם')
    })

    it('switches the main photo from the thumbnails', async () => {
        const withImages = { ...byId('p1'), images: ['/a.jpg', '/b.jpg', '/c.jpg'] }
        await openProduct('p1', { routes: { 'GET /product/:id': () => withImages } })
        const main = () => document.querySelector('.product-detail-image')
        expect(main()).toHaveAttribute('src', 'http://localhost:8888/a.jpg')
        fireEvent.click(screen.getByRole('button', { name: 'תמונה 3' }))
        expect(main()).toHaveAttribute('src', 'http://localhost:8888/c.jpg')
        expect(screen.getByRole('button', { name: 'תמונה 3' })).toHaveClass('active')
    })

    it('suggests other products from the same category, and opens them', async () => {
        await openProduct('p3')
        const row = document.querySelector('.similar-products-row')
        const names = within(row).getAllByRole('button').map((b) => b.querySelector('strong').textContent)
        expect(names.sort()).toEqual(['מגש פירות ופירות יבשים', 'סלסלת פירות חורף'].sort())
        fireEvent.click(within(row).getByRole('button', { name: /מגש פירות ופירות יבשים/ }))
        await waitFor(() => expect(currentPath()).toBe('/product/p4'))
    })

    it('shows "המוצר לא נמצא" for an unknown product, with a way back', async () => {
        renderApp('/product/nope')
        expect(await screen.findByRole('heading', { name: 'המוצר לא נמצא' })).toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', { name: 'חזרה למוצרים' }))
        await waitFor(() => expect(currentPath()).toBe('/allProduct'))
    })

    it('makes no invented promises (no fast-delivery tag, no fake discounts)', async () => {
        await openProduct('p1')
        expect(screen.queryByText(/משלוח מהיר|משלוח חינם/)).toBeNull()
        expect(screen.getByText('הצעת מחיר לפני התשלום')).toBeInTheDocument()
    })
})

describe('Options and live price', () => {
    it('lists the options with their extra cost, hiding a zero extra', async () => {
        await openProduct('p4')
        const large = screen.getByRole('radio', { name: /גדול/ }).closest('label')
        const regular = screen.getByRole('radio', { name: /רגיל/ }).closest('label')
        expect(within(large).getByText('+₪60')).toBeInTheDocument()
        expect(regular.querySelector('.choice-price').textContent).toBe('')
        expect(screen.getByText(/תוספות \(רשות\) \(עד 2\)/)).toBeInTheDocument()
    })

    it('updates the price as the customer picks a size and extras', async () => {
        await openProduct('p4')
        expect(price()).toBe('₪219')
        fireEvent.click(screen.getByRole('radio', { name: /גדול/ }))
        expect(price()).toBe('₪279')
        fireEvent.click(screen.getByRole('radio', { name: /ענק/ }))
        expect(price()).toBe('₪339')
        fireEvent.click(screen.getByRole('checkbox', { name: /ממרח שוקולד/ }))
        expect(price()).toBe('₪354')
        fireEvent.click(screen.getByRole('checkbox', { name: /אגוזים/ }))
        expect(price()).toBe('₪374')
        fireEvent.click(screen.getByRole('checkbox', { name: /ממרח שוקולד/ }))
        expect(price()).toBe('₪359')
    })

    it('stops at the maximum number of extras and explains why', async () => {
        await openProduct('p4')
        fireEvent.click(screen.getByRole('checkbox', { name: /ממרח שוקולד/ }))
        fireEvent.click(screen.getByRole('checkbox', { name: /אגוזים/ }))
        fireEvent.click(screen.getByRole('checkbox', { name: /פרחים/ }))
        expect(await screen.findByText('ניתן לבחור עד 2 אפשרויות')).toBeInTheDocument()
        expect(screen.getByRole('checkbox', { name: /פרחים/ })).not.toBeChecked()
        expect(price()).toBe('₪254')
    })

    it('will not add to the basket until a required option is chosen', async () => {
        const { api } = await openProduct('p4', { as: 'user', routes: { 'PUT /basket/:id': () => ({}) } })
        fireEvent.click(addButton())
        expect(await screen.findByText('יש לבחור גודל')).toBeInTheDocument()
        expect(api.callsTo('PUT /basket/:id')).toHaveLength(0)
    })

    it('sends the chosen options and the delivery date with the basket request', async () => {
        const { api } = await openProduct('p4', { as: 'user', routes: { 'PUT /basket/:id': () => ({ message: 'ok' }) } })
        fireEvent.click(screen.getByRole('radio', { name: /גדול/ }))
        fireEvent.click(screen.getByRole('checkbox', { name: /אגוזים/ }))
        fireEvent.click(addButton())
        expect(await screen.findByText('המגש נוסף לסל')).toBeInTheDocument()
        const call = api.lastCall('PUT /basket/:id')
        expect(call.params.id).toBe('p4')
        expect(call.body.selectedOptions).toEqual({ 'גודל': 'large', 'תוספות': ['nuts'] })
        expect(new Date(call.body.seasonalDate).toString()).not.toBe('Invalid Date')
    })
})

describe('Fruit choice and seasons', () => {
    const fruit = (name) => screen.getByRole('checkbox', { name: new RegExp(name) })

    it('asks for an exact number of fruits and counts the choices', async () => {
        await openProduct('p3')
        expect(screen.getByText('בחרו בדיוק 3 פירות (נבחרו 0)')).toBeInTheDocument()
        fireEvent.click(fruit('אבטיח'))
        fireEvent.click(fruit('ענבים'))
        expect(screen.getByText('בחרו בדיוק 3 פירות (נבחרו 2)')).toBeInTheDocument()
        fireEvent.click(fruit('אבטיח'))
        expect(screen.getByText('בחרו בדיוק 3 פירות (נבחרו 1)')).toBeInTheDocument()
    })

    it('hides fruits that are out of season and marks seasonal ones', async () => {
        await openProduct('p3')
        expect(screen.queryByRole('checkbox', { name: /דובדבנים/ })).toBeNull()
        expect(fruit('מנגו').closest('label')).toHaveTextContent('מנגו (עונתי)')
        expect(fruit('מלון').closest('label')).not.toHaveTextContent('עונתי')
    })

    it('does not show a seasonal surcharge on the fruit choices (the server does not charge one here)', async () => {
        await openProduct('p3')
        fireEvent.click(fruit('מנגו'))
        expect(price()).toBe('₪179')
        expect(document.querySelector('.product-choice-grid')).not.toHaveTextContent('₪')
    })

    it('asks the server which fruits are in season for the delivery date', async () => {
        const { api } = await openProduct('p3')
        await waitFor(() => expect(api.callsTo('GET /fruit-season').length).toBeGreaterThan(0))
        expect(api.lastCall('GET /fruit-season').query.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })

    it('sends the chosen fruits to the basket', async () => {
        const { api } = await openProduct('p3', { as: 'user', routes: { 'PUT /basket/:id': () => ({}) } })
        fireEvent.click(fruit('אבטיח'))
        fireEvent.click(fruit('מלון'))
        fireEvent.click(fruit('מנגו'))
        fireEvent.click(addButton())
        await screen.findByText('המגש נוסף לסל')
        expect(api.lastCall('PUT /basket/:id').body.selectedOptions.fruits).toEqual(['watermelon', 'melon', 'mango'])
    })

    it('stops at the required number of fruits and explains why', async () => {
        await openProduct('p3')
        fireEvent.click(fruit('אבטיח'))
        fireEvent.click(fruit('מלון'))
        fireEvent.click(fruit('ענבים'))
        fireEvent.click(fruit('מנגו'))
        expect(await screen.findByText('ניתן לבחור עד 3 פירות')).toBeInTheDocument()
        expect(fruit('מנגו')).not.toBeChecked()
        expect(screen.getByText('בחרו בדיוק 3 פירות (נבחרו 3)')).toBeInTheDocument()
        // Un-ticking one frees a place again.
        fireEvent.click(fruit('ענבים'))
        fireEvent.click(fruit('מנגו'))
        expect(fruit('מנגו')).toBeChecked()
    })

    it('will not add to the basket with too few fruits, and sends nothing', async () => {
        const { api } = await openProduct('p3', { as: 'user', routes: { 'PUT /basket/:id': () => ({}) } })
        fireEvent.click(fruit('אבטיח'))
        fireEvent.click(addButton())
        expect(await screen.findByText('יש לבחור בדיוק 3 פירות')).toBeInTheDocument()
        expect(api.callsTo('PUT /basket/:id')).toHaveLength(0)
    })

    it('still shows the server explanation if the server refuses the fruits', async () => {
        await openProduct('p3', { as: 'user', routes: { 'PUT /basket/:id': () => reply(400, { message: 'אחד הפירות אינו זמין בתאריך שנבחר' }) } })
        fireEvent.click(fruit('אבטיח'))
        fireEvent.click(fruit('מלון'))
        fireEvent.click(fruit('ענבים'))
        fireEvent.click(addButton())
        expect(await screen.findByText('אחד הפירות אינו זמין בתאריך שנבחר')).toBeInTheDocument()
    })
})

describe('Bundles', () => {
    it('offers bundles that include the product and shows the bundle price when one is chosen', async () => {
        const bundle = { _id: 'bd1', title: 'חבילת אירוח', description: 'שני מגשים במחיר מיוחד', discountPercent: 10, productIds: ['p4', 'p6'] }
        await openProduct('p4', { routes: { 'GET /bundle': () => [bundle, { _id: 'bd2', title: 'לא קשורה', discountPercent: 5, productIds: ['p1'] }] } })
        expect(await screen.findByRole('heading', { name: 'הצעות חבילה' })).toBeInTheDocument()
        expect(screen.queryByText('לא קשורה')).toBeNull()
        expect(screen.getByText('-10%')).toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', { name: 'בחר חבילה' }))
        expect(screen.getByText('נבחרה: חבילת אירוח')).toBeInTheDocument()
        expect(screen.getByText(/חבילה: ₪197\.1/)).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'נבחר' })).toBeInTheDocument()
    })
})

describe('Ordering as a guest', () => {
    it('labels the button "התחברות להזמנה" and sends the guest to sign in', async () => {
        const { api } = await openProduct('p1')
        expect(addButton()).toHaveTextContent('התחברות להזמנה')
        fireEvent.click(addButton())
        await waitFor(() => expect(currentPath()).toBe('/login'))
        expect(api.callsTo('PUT /basket/:id')).toHaveLength(0)
    })

    it('"חזרה למוצרים" returns to the catalog', async () => {
        await openProduct('p1')
        fireEvent.click(screen.getByRole('button', { name: 'חזרה למוצרים' }))
        await waitFor(() => expect(currentPath()).toBe('/allProduct'))
    })
})

describe('Product photo viewer', () => {
    it('opens the main photo full screen and closes with Escape', async () => {
        await openProduct('p1')
        fireEvent.click(screen.getByRole('button', { name: 'הגדלת התמונה למסך מלא' }))
        const dialog = screen.getByRole('dialog')
        expect(within(dialog).getByText(/^1 \/ \d+$/)).toBeInTheDocument()
        fireEvent.keyDown(document, { key: 'Escape' })
        expect(screen.queryByRole('dialog')).toBeNull()
    })
})
