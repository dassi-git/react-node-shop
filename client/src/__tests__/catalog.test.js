// The catalog page (/allProduct): listing, categories, search, sort, filters, cards and adding to the basket.
import { screen, within, waitFor, fireEvent } from '@testing-library/react'
import { renderApp, currentPath } from '../test/renderApp'
import { reply } from '../test/fakeApi'
import { products } from '../test/fixtures'

const cards = () => screen.queryAllByRole('article')
const cardNames = () => cards().map((card) => card.querySelector('.cat-card-name').textContent)
const cardFor = (name) => cards().find((card) => card.querySelector('.cat-card-name').textContent === name)
const resultsCount = () => screen.getByText(/^\d+ מוצרים$/).textContent
const chip = (name) => within(screen.getByRole('tablist', { name: 'קטגוריות' })).getByRole('tab', { name: new RegExp(`^${name}`) })

const openCatalog = async (options) => {
    const result = renderApp('/allProduct', options)
    await screen.findByText(`${products.length} מוצרים`)
    return result
}

// PrimeReact Dropdown: open it, then pick an option by its label.
// (jsdom doesn't lay out the overlay, so its options count as hidden.)
const pickFromDropdown = async (dropdownRoot, label) => {
    fireEvent.click(dropdownRoot)
    fireEvent.click(await screen.findByRole('option', { name: label, hidden: true }))
}

describe('Catalog listing', () => {
    it('shows skeleton cards while the products load', () => {
        renderApp('/allProduct')
        expect(document.querySelector('.cat-grid[aria-busy="true"]')).toBeInTheDocument()
    })

    it('lists every product with its category, price and rating', async () => {
        await openCatalog()
        expect(cards()).toHaveLength(products.length)
        const card = cardFor('מגש פירות אישי')
        expect(within(card).getByText('מגשים אישיים')).toBeInTheDocument()
        expect(within(card).getByText('₪39')).toBeInTheDocument()
        expect(within(card).getByLabelText('דירוג 4.8 מתוך 5')).toBeInTheDocument()
    })

    it('sorts by rating ("מומלצים") by default', async () => {
        await openCatalog()
        const ratings = products.map((p) => p.rating).sort((a, b) => b - a)
        const shown = cardNames().map((name) => products.find((p) => p.name === name).rating)
        expect(shown).toEqual(ratings)
    })

    it('links the image and the name of each card to the product page', async () => {
        await openCatalog()
        const card = cardFor('עיצוב אבטיח מרכזי')
        within(card).getAllByRole('link').forEach((link) => expect(link).toHaveAttribute('href', '/product/p5'))
    })

    it('flags featured, low-stock and sold-out products', async () => {
        await openCatalog()
        expect(within(cardFor('מגש פירות אישי')).getByText('מומלץ')).toBeInTheDocument()
        expect(within(cardFor('מגש אירוח גדול')).getByText('כמות מוגבלת')).toBeInTheDocument()
        expect(within(cardFor('סלסלת פירות חורף')).getByText('אזל מהמלאי')).toBeInTheDocument()
        expect(within(cardFor('מגש אישי עם ממרח')).queryByText('מומלץ')).toBeNull()
    })

    it('disables the button of a sold-out product', async () => {
        await openCatalog()
        expect(within(cardFor('סלסלת פירות חורף')).getByRole('button', { name: /הוספה לסל/ })).toBeDisabled()
    })

    it('shows the page hero without invented claims', async () => {
        await openCatalog()
        expect(screen.getByRole('heading', { level: 1, name: 'המוצרים שלנו' })).toBeInTheDocument()
        expect(screen.queryByText(/משלוח חינם|SSL|מבצע/)).toBeNull()
    })
})

describe('Categories', () => {
    it('shows a chip per category with the number of products in it', async () => {
        await openCatalog()
        expect(chip('הכול')).toHaveTextContent(String(products.length))
        expect(chip('מגשים אישיים')).toHaveTextContent('2')
        expect(chip('מגשי פירות')).toHaveTextContent('3')
        expect(chip('עיצובים לאירועים')).toHaveTextContent('2')
        expect(chip('הכול')).toHaveAttribute('aria-selected', 'true')
    })

    it('filters the products when a category is chosen, and back with "הכול"', async () => {
        await openCatalog()
        fireEvent.click(chip('עיצובים לאירועים'))
        expect(chip('עיצובים לאירועים')).toHaveAttribute('aria-selected', 'true')
        expect(cardNames().sort()).toEqual(['מגש אירוח גדול', 'עיצוב אבטיח מרכזי'].sort())
        expect(resultsCount()).toBe('2 מוצרים')
        fireEvent.click(chip('הכול'))
        expect(cards()).toHaveLength(products.length)
    })

    it('opens with the category from the address (links from the home page)', async () => {
        renderApp(`/allProduct?category=${encodeURIComponent('מגשי פירות')}`)
        await screen.findByText('3 מוצרים')
        expect(chip('מגשי פירות')).toHaveAttribute('aria-selected', 'true')
    })
})

describe('Search', () => {
    it('finds products by name', async () => {
        await openCatalog()
        fireEvent.change(screen.getByRole('searchbox', { name: 'חיפוש מוצר' }), { target: { value: 'אבטיח' } })
        expect(cardNames()).toEqual(['עיצוב אבטיח מרכזי'])
    })

    it('finds products by category name too', async () => {
        await openCatalog()
        fireEvent.change(screen.getByRole('searchbox', { name: 'חיפוש מוצר' }), { target: { value: 'אישיים' } })
        expect(cards()).toHaveLength(2)
    })

    it('combines search with the chosen category', async () => {
        await openCatalog()
        fireEvent.click(chip('מגשי פירות'))
        fireEvent.change(screen.getByRole('searchbox', { name: 'חיפוש מוצר' }), { target: { value: 'משפחתי' } })
        expect(cardNames()).toEqual(['מגש פירות משפחתי'])
    })

    it('shows an empty state with a reset button when nothing matches', async () => {
        await openCatalog()
        const search = screen.getByRole('searchbox', { name: 'חיפוש מוצר' })
        fireEvent.change(search, { target: { value: 'פיצה' } })
        expect(screen.getByRole('heading', { name: 'לא נמצאו מוצרים' })).toBeInTheDocument()
        expect(resultsCount()).toBe('0 מוצרים')
        fireEvent.click(screen.getByRole('button', { name: 'ניקוי הסינון' }))
        expect(search).toHaveValue('')
        expect(cards()).toHaveLength(products.length)
    })
})

describe('Sorting', () => {
    const prices = () => cardNames().map((name) => products.find((p) => p.name === name).price)
    const sortDropdown = () => document.querySelector('.cat-sort')

    it('sorts by price, low to high', async () => {
        await openCatalog()
        await pickFromDropdown(sortDropdown(), 'מחיר: מהנמוך לגבוה')
        expect(prices()).toEqual([...prices()].sort((a, b) => a - b))
        expect(prices()[0]).toBe(39)
    })

    it('sorts by price, high to low', async () => {
        await openCatalog()
        await pickFromDropdown(sortDropdown(), 'מחיר: מהגבוה לנמוך')
        expect(prices()[0]).toBe(349)
        expect(prices()).toEqual([...prices()].sort((a, b) => b - a))
    })

    it('sorts by newest', async () => {
        await openCatalog()
        await pickFromDropdown(sortDropdown(), 'החדשים ביותר')
        expect(cardNames()[0]).toBe('מגש אירוח גדול')
        expect(cardNames().at(-1)).toBe('סלסלת פירות חורף')
    })
})

describe('Filters panel', () => {
    const toggle = () => screen.getByRole('button', { name: /^סינון/ })

    it('is closed by default and opens with the "סינון" button', async () => {
        await openCatalog()
        expect(toggle()).toHaveAttribute('aria-expanded', 'false')
        expect(screen.queryByLabelText('דירוג')).toBeNull()
        fireEvent.click(toggle())
        expect(toggle()).toHaveAttribute('aria-expanded', 'true')
        expect(screen.getByText(/מחיר: ₪0 – ₪349/)).toBeInTheDocument()
    })

    it('filters by availability and counts the active filters on the button', async () => {
        await openCatalog()
        fireEvent.click(toggle())
        await pickFromDropdown(document.getElementById('stock-filter'), 'כמות מוגבלת')
        expect(cardNames()).toEqual(['מגש אירוח גדול'])
        expect(toggle()).toHaveTextContent('1')
    })

    it('filters by minimum rating', async () => {
        await openCatalog()
        fireEvent.click(toggle())
        await pickFromDropdown(document.getElementById('rating-filter'), '4.5 ומעלה')
        expect(cards()).toHaveLength(products.filter((p) => p.rating >= 4.5).length)
        expect(cardFor('סלסלת פירות חורף')).toBeUndefined()
    })

    it('"ניקוי הסינון" clears every filter, the search and the category', async () => {
        await openCatalog()
        fireEvent.click(chip('מגשי פירות'))
        fireEvent.click(toggle())
        await pickFromDropdown(document.getElementById('stock-filter'), 'במלאי')
        fireEvent.click(screen.getAllByRole('button', { name: 'ניקוי הסינון' })[0])
        expect(cards()).toHaveLength(products.length)
        expect(chip('הכול')).toHaveAttribute('aria-selected', 'true')
    })
})

describe('Card button', () => {
    it('asks to choose options for products that need configuration, and opens the product page', async () => {
        await openCatalog({ as: 'user' })
        const button = within(cardFor('מגש פירות משפחתי')).getByRole('button', { name: /בחירת התאמות/ })
        expect(within(cardFor('מגש פירות ופירות יבשים')).getByRole('button', { name: /בחירת התאמות/ })).toBeInTheDocument()
        fireEvent.click(button)
        await waitFor(() => expect(currentPath()).toBe('/product/p3'))
    })

    it('adds a simple product straight to the basket for a signed-in customer', async () => {
        const { api } = await openCatalog({ as: 'user', routes: { 'PUT /basket/:id': () => ({ message: 'ok' }) } })
        fireEvent.click(within(cardFor('מגש פירות אישי')).getByRole('button', { name: /הוספה לסל/ }))
        expect(await screen.findByText('המוצר נוסף לסל הקניות')).toBeInTheDocument()
        expect(api.lastCall('PUT /basket/:id').params.id).toBe('p1')
    })

    it('shows the server message when the product cannot be added', async () => {
        await openCatalog({ as: 'user', routes: { 'PUT /basket/:id': () => reply(400, { message: 'לא ניתן להוסיף מעבר לכמות הקיימת במלאי', outOfStock: true }) } })
        fireEvent.click(within(cardFor('מגש פירות אישי')).getByRole('button', { name: /הוספה לסל/ }))
        expect(await screen.findByText('לא ניתן להוסיף מעבר לכמות הקיימת במלאי')).toBeInTheDocument()
    })

    it('sends a guest to sign in, remembering the product for after sign-in', async () => {
        const { api } = await openCatalog()
        fireEvent.click(within(cardFor('מגש פירות אישי')).getByRole('button', { name: /הוספה לסל/ }))
        expect(await screen.findByText('עליך להירשם או להתחבר כדי לבצע רכישות')).toBeInTheDocument()
        expect(sessionStorage.getItem('pendingProductId')).toBe('p1')
        await waitFor(() => expect(currentPath()).toBe('/login'), { timeout: 3000 })
        expect(api.callsTo('PUT /basket/:id')).toHaveLength(0)
    })

    it('shows an edit button on every card for an admin only', async () => {
        await openCatalog({ as: 'admin' })
        expect(screen.getAllByRole('button', { name: 'עריכת מוצר' })).toHaveLength(products.length)
    })

    it('has no edit buttons for a customer', async () => {
        await openCatalog({ as: 'user' })
        expect(screen.queryByRole('button', { name: 'עריכת מוצר' })).toBeNull()
    })
})

describe('Loading problems and pagination', () => {
    it('shows an error with a retry button when the products cannot be loaded, and recovers', async () => {
        let fail = true
        renderApp('/allProduct', { routes: { 'GET /product': () => (fail ? reply(500, { message: 'down' }) : products) } })
        expect(await screen.findByRole('heading', { name: 'לא הצלחנו לטעון את המוצרים' })).toBeInTheDocument()
        fail = false
        fireEvent.click(screen.getByRole('button', { name: /נסו שוב/ }))
        expect(await screen.findByText(`${products.length} מוצרים`)).toBeInTheDocument()
    })

    it('shows a friendly message when there are no products', async () => {
        renderApp('/allProduct', { routes: { 'GET /product': () => [] } })
        expect(await screen.findByRole('heading', { name: 'אין מוצרים זמינים כרגע' })).toBeInTheDocument()
    })

    it('splits more than 12 products into pages', async () => {
        const many = Array.from({ length: 15 }, (_, i) => ({ _id: `m${i}`, name: `מוצר ${i + 1}`, price: 10 + i, category: 'מגשי פירות', rating: 4, inventoryStatus: 'INSTOCK' }))
        renderApp('/allProduct', { routes: { 'GET /product': () => many } })
        await screen.findByText('15 מוצרים')
        expect(cards()).toHaveLength(12)
        expect(screen.getByText('עמוד 1 מתוך 2')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /הקודם/ })).toBeDisabled()
        fireEvent.click(screen.getByRole('button', { name: /הבא/ }))
        expect(cards()).toHaveLength(3)
        expect(screen.getByText('עמוד 2 מתוך 2')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /הבא/ })).toBeDisabled()
    })

    it('goes back to page 1 when the search changes', async () => {
        const many = Array.from({ length: 15 }, (_, i) => ({ _id: `m${i}`, name: `מוצר ${i + 1}`, price: 10 + i, category: 'מגשי פירות', rating: 4, inventoryStatus: 'INSTOCK' }))
        renderApp('/allProduct', { routes: { 'GET /product': () => many } })
        await screen.findByText('15 מוצרים')
        fireEvent.click(screen.getByRole('button', { name: /הבא/ }))
        fireEvent.change(screen.getByRole('searchbox', { name: 'חיפוש מוצר' }), { target: { value: 'מוצר 1' } })
        expect(screen.queryByText(/עמוד 2/)).toBeNull()
        expect(cards().length).toBeGreaterThan(0)
    })
})
