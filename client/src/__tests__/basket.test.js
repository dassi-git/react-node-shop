// The basket (/basket): lines, quantities, totals, removing, emptying and moving on to a quote request.
import { screen, within, waitFor, fireEvent } from '@testing-library/react'
import { renderApp, currentPath } from '../test/renderApp'
import { reply } from '../test/fakeApi'
import { byId, basketLine } from '../test/fixtures'

// he-IL currency format puts the shekel sign after the number with a non-breaking space; compare digits only.
const digits = (text) => text.replace(/[^\d.]/g, '')
const lineFor = (name) => screen.getByRole('heading', { level: 3, name }).closest('.basket-item-card')
const summaryTotal = () => digits(document.querySelector('.order-summary-total-value').textContent)

const twoLines = () => [
    basketLine(byId('p1'), { quantity: 2 }),
    basketLine(byId('p4'), { price: 279, selectedOptions: { 'גודל': 'large', 'תוספות': ['nuts', 'chocolate'] }, _basketItemId: 'b-p4-large' })
]

const openBasket = async (lines = twoLines(), routes = {}) => {
    const result = renderApp('/basket', { as: 'user', routes: { 'GET /basket': () => lines, ...routes } })
    await screen.findByRole('heading', { level: 1, name: 'סל הקניות' })
    if (lines.length) await screen.findByRole('heading', { level: 3, name: lines[0].name })
    return result
}

describe('Basket contents', () => {
    it('shows each line with its quantity, unit price and line total', async () => {
        await openBasket()
        const line = lineFor('מגש פירות אישי')
        expect(within(line).getByText('2', { selector: '.basket-quantity-value' })).toBeInTheDocument()
        expect(digits(line.querySelector('.basket-unit-price').textContent)).toBe('39.00')
        expect(digits(line.querySelector('.basket-total-price').textContent)).toBe('78.00')
    })

    it('shows the options the customer chose', async () => {
        await openBasket()
        const line = lineFor('מגש פירות ופירות יבשים')
        expect(line).toHaveTextContent('גודל: large')
        expect(line).toHaveTextContent('תוספות: nuts, chocolate')
    })

    it('adds up the order summary, with delivery left for the quote', async () => {
        await openBasket()
        expect(summaryTotal()).toBe('357.00')
        expect(screen.getByText('יפורט בהצעה')).toBeInTheDocument()
        expect(screen.getByText(/המחיר הסופי נקבע בהצעת המחיר/)).toBeInTheDocument()
    })

    it('shows an empty basket with a link to the catalog', async () => {
        await openBasket([])
        expect(await screen.findByRole('heading', { name: 'הסל שלך ריק' })).toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', { name: /לכל המוצרים/ }))
        await waitFor(() => expect(currentPath()).toBe('/allProduct'))
    })

    it('shows an error with a retry button when the basket cannot be loaded', async () => {
        let fail = true
        renderApp('/basket', { as: 'user', routes: { 'GET /basket': () => (fail ? reply(503, { message: 'Basket is temporarily unavailable' }) : twoLines()) } })
        expect(await screen.findByRole('heading', { name: 'לא הצלחנו לטעון את הסל' })).toBeInTheDocument()
        fail = false
        fireEvent.click(screen.getByRole('button', { name: /נסה שוב/ }))
        expect(await screen.findByRole('heading', { level: 3, name: 'מגש פירות אישי' })).toBeInTheDocument()
    })
})

describe('Changing quantities', () => {
    const plus = (line) => within(line).getByRole('button', { name: 'הגדלת כמות' })
    const minus = (line) => within(line).getByRole('button', { name: 'הפחתת כמות' })

    it('adds one more of the same product with the same options', async () => {
        const { api } = await openBasket(undefined, { 'PUT /basket/:id': () => ({ message: 'ok' }) })
        fireEvent.click(plus(lineFor('מגש פירות ופירות יבשים')))
        await screen.findByText('הכמות עודכנה')
        const call = api.lastCall('PUT /basket/:id')
        expect(call.params.id).toBe('p4')
        expect(call.body.selectedOptions).toEqual({ 'גודל': 'large', 'תוספות': ['nuts', 'chocolate'] })
        expect(lineFor('מגש פירות ופירות יבשים').querySelector('.basket-quantity-value').textContent).toBe('2')
        expect(summaryTotal()).toBe('636.00')
    })

    it('removes one with minus, using the basket line id', async () => {
        const { api } = await openBasket(undefined, { 'DELETE /basket/:id': () => ({}) })
        fireEvent.click(minus(lineFor('מגש פירות אישי')))
        await screen.findByText('הכמות עודכנה')
        expect(api.lastCall('DELETE /basket/:id').params.id).toBe('b-p1')
        expect(lineFor('מגש פירות אישי').querySelector('.basket-quantity-value').textContent).toBe('1')
        expect(summaryTotal()).toBe('318.00')
    })

    it('disables minus when only one is left', async () => {
        await openBasket()
        expect(minus(lineFor('מגש פירות ופירות יבשים'))).toBeDisabled()
    })

    it('explains when there is no more stock', async () => {
        await openBasket(undefined, { 'PUT /basket/:id': () => reply(400, { outOfStock: true, productName: 'מגש פירות אישי', message: 'x' }) })
        fireEvent.click(plus(lineFor('מגש פירות אישי')))
        expect(await screen.findByText('מגש פירות אישי אזל מהמלאי')).toBeInTheDocument()
        expect(lineFor('מגש פירות אישי').querySelector('.basket-quantity-value').textContent).toBe('2')
    })
})

describe('Removing and emptying', () => {
    it('asks before removing a line, and can be cancelled', async () => {
        const { api } = await openBasket(undefined, { 'DELETE /basket/:id': () => ({}) })
        fireEvent.click(lineFor('מגש פירות אישי').querySelector('.pi-trash').closest('button'))
        const dialog = await screen.findByRole('dialog')
        expect(dialog).toHaveTextContent('האם אתה בטוח שברצונך למחוק את מגש פירות אישי מהסל?')
        fireEvent.click(within(dialog).getByRole('button', { name: /ביטול/ }))
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
        expect(api.callsTo('DELETE /basket/:id')).toHaveLength(0)
    })

    it('removes the line after confirming', async () => {
        const { api } = await openBasket(undefined, { 'DELETE /basket/:id': () => ({}) })
        fireEvent.click(lineFor('מגש פירות אישי').querySelector('.pi-trash').closest('button'))
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: /אישור/ }))
        expect(await screen.findByText('המוצר הוסר מהסל')).toBeInTheDocument()
        expect(api.lastCall('DELETE /basket/:id').params.id).toBe('b-p1')
        expect(screen.queryByRole('heading', { level: 3, name: 'מגש פירות אישי' })).toBeNull()
        expect(summaryTotal()).toBe('279.00')
    })

    it('empties the whole basket after confirming', async () => {
        let lines = twoLines()
        const { api } = await openBasket(lines, { 'GET /basket': () => lines, 'DELETE /basket': () => { lines = []; return {} } })
        fireEvent.click(screen.getByRole('button', { name: /רוקן סל/ }))
        const dialog = await screen.findByRole('dialog')
        expect(dialog).toHaveTextContent('לרוקן את כל סל הקניות')
        fireEvent.click(within(dialog).getByRole('button', { name: /אישור/ }))
        expect(await screen.findByText('הסל נוקה בהצלחה')).toBeInTheDocument()
        expect(api.callsTo('DELETE /basket')).toHaveLength(1)
        expect(await screen.findByRole('heading', { name: 'הסל שלך ריק' })).toBeInTheDocument()
    })
})

describe('Next steps', () => {
    it('continues to the quote request, carrying the basket', async () => {
        await openBasket()
        fireEvent.click(screen.getByRole('button', { name: /המשך לבקשת הצעת מחיר/ }))
        await waitFor(() => expect(currentPath()).toBe('/quote-request'))
        expect(window.history.state?.usr).toEqual({ fromBasket: true })
    })

    it('"המשך לקנות" returns to the catalog', async () => {
        await openBasket()
        fireEvent.click(screen.getByRole('button', { name: /המשך לקנות/ }))
        await waitFor(() => expect(currentPath()).toBe('/allProduct'))
    })
})

describe('Order steps', () => {
    it('marks the basket as step one of four', async () => {
        await openBasket()
        const steps = screen.getByRole('list', { name: 'שלבי ההזמנה' })
        expect(within(steps).getAllByRole('listitem')).toHaveLength(4)
        expect(within(steps).getByText('סל הקניות').closest('li')).toHaveAttribute('aria-current', 'step')
    })

    it('is not shown while the basket is empty', async () => {
        renderApp('/basket', { as: 'user', routes: { 'GET /basket': () => [] } })
        await screen.findByText('הסל שלך ריק')
        expect(screen.queryByRole('list', { name: 'שלבי ההזמנה' })).toBeNull()
    })
})
