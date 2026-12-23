// Site-wide behaviour: header, footer, routing, and who may open which page.
import { screen, within, waitFor, fireEvent } from '@testing-library/react'
import { renderApp, currentPath } from '../test/renderApp'
import { reply } from '../test/fakeApi'

// The first banner is the site header (some pages have their own hero <header>).
const header = () => screen.getAllByRole('banner')[0]
const mainNav = () => screen.getByRole('navigation', { name: 'ניווט ראשי' })

describe('Home page', () => {
    it('shows the hero, the call-to-action links and the business phone', async () => {
        renderApp('/')
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('פירות טריים')
        expect(screen.getAllByRole('link', { name: /בקשת הצעת מחיר/ })[0]).toHaveAttribute('href', '/quote-request')
        expect(screen.getAllByRole('link', { name: /052-7194680/ })[0]).toHaveAttribute('href', 'tel:0527194680')
    })

    it('lists featured products from the API first, linking to each product page', async () => {
        renderApp('/')
        const featured = await screen.findByRole('link', { name: /מגש פירות אישי/ })
        expect(featured).toHaveAttribute('href', '/product/p1')
        const section = screen.getByRole('heading', { name: 'מוצרים נבחרים' }).closest('section')
        const names = within(section).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
        expect(names).toHaveLength(4)
        // The three featured products come before the others.
        expect(names.slice(0, 3).sort()).toEqual(['מגש פירות אישי', 'מגש פירות משפחתי', 'עיצוב אבטיח מרכזי'].sort())
    })

    it('builds category cards with product counts that open the filtered catalog', async () => {
        renderApp('/')
        const card = await screen.findByRole('link', { name: /^מגשי פירות/ })
        expect(card).toHaveTextContent('3 מוצרים')
        expect(card).toHaveAttribute('href', `/allProduct?category=${encodeURIComponent('מגשי פירות')}`)
    })

    it('shows the ordering steps, the occasion chapters and the gallery preview', () => {
        renderApp('/')
        expect(screen.getByRole('heading', { name: 'שלושה צעדים להזמנה' })).toBeInTheDocument()
        expect(screen.getAllByRole('listitem').filter((li) => li.closest('.home-steps-list'))).toHaveLength(3)
        expect(screen.getByRole('heading', { name: 'שמחות במשפחה' })).toBeInTheDocument()
        expect(screen.getAllByRole('link', { name: /לעיצובים בגלריה/ })[0]).toHaveAttribute('href', '/gallery?type=family')
        expect(screen.getAllByRole('button', { name: /הגדלת התמונה/ })).toHaveLength(6)
    })
})

describe('Gallery page', () => {
    it('filters by occasion and opens a photo full screen, with arrows and Escape', () => {
        renderApp('/gallery')
        const all = screen.getAllByRole('button', { name: /הגדלת התמונה/ }).length
        fireEvent.click(screen.getByRole('button', { name: 'חגים ומועדים' }))
        const holidays = screen.getAllByRole('button', { name: /הגדלת התמונה/ })
        expect(holidays.length).toBeGreaterThan(0)
        expect(holidays.length).toBeLessThan(all)

        fireEvent.click(holidays[0])
        const dialog = screen.getByRole('dialog')
        expect(within(dialog).getByText(`1 / ${holidays.length}`)).toBeInTheDocument()
        expect(document.body).toHaveClass('p-overflow-hidden')
        fireEvent.keyDown(document, { key: 'ArrowLeft' })
        expect(within(dialog).getByText(`2 / ${holidays.length}`)).toBeInTheDocument()
        fireEvent.keyDown(document, { key: 'Escape' })
        expect(screen.queryByRole('dialog')).toBeNull()
        expect(document.body).not.toHaveClass('p-overflow-hidden')
    })
})

describe('About, FAQ and kashrut', () => {
    it('shows the about page with the kashrut supervisions and a way to order', () => {
        renderApp('/about')
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('עיצובי פירות')
        const main = screen.getByRole('main')
        expect(within(main).getAllByText(/בד"ץ העדה החרדית/).length).toBeGreaterThan(0)
        expect(within(main).getAllByText(/הרב אפרתי/).length).toBeGreaterThan(0)
        expect(within(main).getByRole('link', { name: /בקשת הצעת מחיר/ })).toHaveAttribute('href', '/quote-request')
        expect(document.title).toBe('אודות | Happily')
    })

    it('opens an answer on the FAQ page when its question is clicked', () => {
        renderApp('/faq')
        const question = screen.getByText('איך משלמים?')
        const item = question.closest('details')
        expect(item).not.toHaveAttribute('open')
        fireEvent.click(question.closest('summary'))
        expect(item).toHaveAttribute('open')
        expect(within(item).getByText(/בהעברה בנקאית או במזומן/)).toBeInTheDocument()
    })

    it('links to both pages from the header and the footer, and shows kashrut on the home page', () => {
        renderApp('/')
        expect(within(mainNav()).getByRole('link', { name: 'אודות' })).toHaveAttribute('href', '/about')
        expect(within(mainNav()).getByRole('link', { name: 'שאלות נפוצות' })).toHaveAttribute('href', '/faq')
        const footer = screen.getByRole('contentinfo')
        expect(within(footer).getByRole('link', { name: 'שאלות נפוצות' })).toHaveAttribute('href', '/faq')
        expect(within(footer).getByText(/בהשגחת בד"ץ העדה החרדית והרב אפרתי/)).toBeInTheDocument()
        expect(within(screen.getByRole('main')).getByText(/בהשגחת בד"ץ העדה החרדית והרב אפרתי/)).toBeInTheDocument()
    })
})

describe('Header', () => {
    it('offers sign-in and registration to guests, with no basket or admin menu', () => {
        renderApp('/')
        expect(within(header()).getByRole('link', { name: 'התחברות' })).toHaveAttribute('href', '/login')
        expect(within(header()).getByRole('link', { name: 'הרשמה' })).toHaveAttribute('href', '/register')
        expect(within(header()).queryByRole('link', { name: 'סל הקניות' })).toBeNull()
        expect(within(mainNav()).queryByRole('button', { name: /ניהול/ })).toBeNull()
    })

    it('shows the basket and the user menu to a signed-in customer, without the admin menu', () => {
        renderApp('/', { as: 'user' })
        expect(within(header()).getByRole('link', { name: 'סל הקניות' })).toHaveAttribute('href', '/basket')
        expect(within(header()).getByRole('button', { name: /רחל/ })).toBeInTheDocument()
        expect(within(header()).queryByRole('link', { name: 'התחברות' })).toBeNull()
        expect(within(mainNav()).queryByRole('button', { name: /ניהול/ })).toBeNull()
    })

    it('opens the user menu with orders, profile and sign-out', () => {
        renderApp('/', { as: 'user' })
        fireEvent.click(within(header()).getByRole('button', { name: /רחל/ }))
        const menu = screen.getByRole('menu')
        expect(within(menu).getByText('שלום, רחל לוי')).toBeInTheDocument()
        expect(within(menu).getByRole('menuitem', { name: 'ההזמנות שלי' })).toHaveAttribute('href', '/my-orders')
        expect(within(menu).getByRole('menuitem', { name: 'הפרופיל שלי' })).toHaveAttribute('href', '/profile')
    })

    it('closes an open menu with Escape', () => {
        renderApp('/', { as: 'user' })
        fireEvent.click(within(header()).getByRole('button', { name: /רחל/ }))
        expect(screen.getByRole('menu')).toBeInTheDocument()
        fireEvent.keyDown(document, { key: 'Escape' })
        expect(screen.queryByRole('menu')).toBeNull()
    })

    it('signs out: calls the API, clears the session and returns to the home page', async () => {
        const { api } = renderApp('/allProduct', { as: 'user' })
        fireEvent.click(within(header()).getByRole('button', { name: /רחל/ }))
        fireEvent.click(screen.getByRole('menuitem', { name: 'יציאה' }))
        await waitFor(() => expect(currentPath()).toBe('/'))
        expect(api.callsTo('POST /user/logout')).toHaveLength(1)
        expect(within(header()).getByRole('link', { name: 'התחברות' })).toBeInTheDocument()
    })

    it('gives an admin the management menu with every admin page', () => {
        renderApp('/', { as: 'admin' })
        fireEvent.click(within(mainNav()).getByRole('button', { name: /ניהול/ }))
        const items = within(screen.getByRole('menu')).getAllByRole('menuitem')
        expect(items.map((i) => i.getAttribute('href'))).toEqual([
            '/admin-orders', '/admin-quotes', '/adminproduct', '/bundle-manager', '/admin-seasons', '/adminusers'
        ])
    })

    it('opens the mobile drawer with the same links, and closes it after navigating', async () => {
        renderApp('/', { as: 'user' })
        fireEvent.click(screen.getByRole('button', { name: 'פתיחת תפריט' }))
        const drawer = screen.getByRole('dialog', { name: 'תפריט' })
        expect(within(drawer).getByRole('link', { name: 'סל הקניות' })).toBeInTheDocument()
        expect(within(drawer).getByRole('link', { name: 'ההזמנות שלי' })).toBeInTheDocument()
        fireEvent.click(within(drawer).getByRole('link', { name: 'המוצרים' }))
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'תפריט' })).toBeNull())
        expect(currentPath()).toBe('/allProduct')
    })

    it('navigates between pages from the main links', async () => {
        renderApp('/')
        fireEvent.click(within(mainNav()).getByRole('link', { name: 'המוצרים' }))
        expect(await screen.findByRole('heading', { name: 'המוצרים שלנו' })).toBeInTheDocument()
        fireEvent.click(within(mainNav()).getByRole('link', { name: 'דף הבית' }))
        expect(await screen.findByRole('heading', { name: 'שלושה צעדים להזמנה' })).toBeInTheDocument()
    })
})

describe('Footer and call button', () => {
    it('show the phone, the e-mail and the main links on every page', () => {
        renderApp('/allProduct')
        const footer = screen.getByRole('contentinfo')
        expect(within(footer).getByRole('link', { name: /052-7194680/ })).toHaveAttribute('href', 'tel:0527194680')
        expect(within(footer).getByText(/100happily@gmail.com/)).toBeInTheDocument()
        expect(within(footer).getByRole('link', { name: 'כל המוצרים' })).toHaveAttribute('href', '/allProduct')
        expect(screen.getByRole('link', { name: /חייגו אלינו/ })).toHaveAttribute('href', 'tel:0527194680')
    })

    it('credits the site to its developer, linking to her GitHub in a new tab', () => {
        renderApp('/')
        const footer = screen.getByRole('contentinfo')
        expect(within(footer).getByText(/עיצוב ופיתוח/)).toBeInTheDocument()
        const credit = within(footer).getByRole('link', { name: /הדסה מילר/ })
        expect(credit).toHaveAttribute('href', 'https://github.com/dassi-git')
        expect(credit).toHaveAttribute('target', '_blank')
        expect(credit).toHaveAttribute('rel', expect.stringContaining('noopener'))
    })
})

describe('Access control', () => {
    it.each(['/basket', '/quote-request', '/my-orders', '/profile'])('sends a guest from %s to the sign-in page', async (path) => {
        renderApp(path)
        await waitFor(() => expect(currentPath()).toBe('/login'))
        expect(screen.getByRole('heading', { name: 'התחברות' })).toBeInTheDocument()
    })

    it.each(['/admin-orders', '/admin-quotes', '/adminproduct', '/adminusers', '/admin-seasons', '/bundle-manager'])(
        'keeps a regular customer out of %s', async (path) => {
            renderApp(path, { as: 'user' })
            await waitFor(() => expect(currentPath()).toBe('/'))
        }
    )

    it('lets an admin open the admin pages', async () => {
        renderApp('/admin-orders', { as: 'admin', routes: { 'GET /order/admin': () => [] } })
        await waitFor(() => expect(currentPath()).toBe('/admin-orders'))
    })
})

describe('Expired session', () => {
    it('tells the customer to sign in again and signs them out when the server rejects the session', async () => {
        // jsdom can't follow the full-page redirect to /login; that part is the browser's job.
        const consoleError = console.error
        console.error = (...args) => { if (!String(args[0]?.message || args[0]).includes('Not implemented: navigation')) consoleError(...args) }
        renderApp('/basket', { as: 'user', routes: { 'GET /basket': () => reply(401, { message: 'Unauthorized' }) } })
        await waitFor(() => expect(window.alert).toHaveBeenCalledWith('החיבור פקע, נא להתחבר מחדש'))
        await waitFor(() => expect(within(header()).getByRole('link', { name: 'התחברות' })).toBeInTheDocument())
        console.error = consoleError
    })
})

describe('Unknown addresses', () => {
    it('show the 404 page, whose home button goes to the home page', async () => {
        renderApp('/no-such-page')
        expect(screen.getByRole('heading', { name: 'הדף לא נמצא' })).toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', { name: /חזרה לדף הבית/ }))
        await waitFor(() => expect(currentPath()).toBe('/'))
    })
})

describe('Accessibility', () => {
    it('links to the accessibility statement from the footer', async () => {
        renderApp('/')
        const footer = screen.getByRole('contentinfo')
        fireEvent.click(within(footer).getByRole('link', { name: 'הצהרת נגישות' }))
        expect(await screen.findByRole('heading', { level: 1, name: 'הצהרת נגישות' })).toBeInTheDocument()
        expect(currentPath()).toBe('/accessibility')
    })

    it('states the standard, its limits, a contact and the update date', async () => {
        renderApp('/accessibility')
        expect(screen.getByText(/5568/)).toBeInTheDocument()
        expect(screen.getByRole('heading', { name: 'מה עוד לא נגיש במלואו' })).toBeInTheDocument()
        const contact = screen.getByRole('heading', { name: 'פנייה בנושא נגישות' }).closest('section')
        expect(within(contact).getByRole('link', { name: '052-7194680' })).toHaveAttribute('href', 'tel:0527194680')
        expect(within(contact).getByRole('link', { name: '100happily@gmail.com' })).toHaveAttribute('href', 'mailto:100happily@gmail.com')
        expect(screen.getByText(/עודכנה לאחרונה בתאריך \d{2}\.\d{2}\.\d{4}/)).toBeInTheDocument()
    })

    it('starts every page with a skip link to the main content', async () => {
        renderApp('/allProduct')
        const skip = screen.getAllByRole('link')[0]
        expect(skip).toHaveTextContent('דילוג לתוכן הראשי')
        expect(skip).toHaveAttribute('href', '#main-content')
        const main = screen.getByRole('main')
        expect(main).toHaveAttribute('id', 'main-content')
        expect(main).toHaveAttribute('tabindex', '-1')
    })
})

describe('Privacy policy and terms', () => {
    const legalNav = () => within(screen.getByRole('contentinfo')).getByRole('navigation', { name: 'מידע משפטי' })

    it('links to the terms, the privacy policy and the accessibility statement from every page', () => {
        renderApp('/allProduct')
        const links = within(legalNav()).getAllByRole('link')
        expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
            ['תקנון', '/terms'],
            ['מדיניות פרטיות', '/privacy'],
            ['הצהרת נגישות', '/accessibility']
        ])
    })

    it('opens the privacy policy from the footer', async () => {
        renderApp('/')
        fireEvent.click(within(legalNav()).getByRole('link', { name: 'מדיניות פרטיות' }))
        expect(await screen.findByRole('heading', { level: 1, name: 'מדיניות פרטיות' })).toBeInTheDocument()
        expect(currentPath()).toBe('/privacy')
    })

    it('says what is collected, which cookies are used, and that no card details are kept', () => {
        renderApp('/privacy')
        for (const heading of ['איזה מידע נאסף', 'למה המידע משמש', 'שירותים חיצוניים שהאתר נעזר בהם', 'עוגיות (Cookies)', 'הזכויות שלכם', 'יצירת קשר']) {
            expect(screen.getByRole('heading', { level: 2, name: heading })).toBeInTheDocument()
        }
        expect(screen.getByText(/אינו אוסף ואינו שומר פרטי כרטיס אשראי/)).toBeInTheDocument()
        const cookies = screen.getByRole('heading', { name: 'עוגיות (Cookies)' }).closest('section')
        expect(within(cookies).getByText('accessToken')).toBeInTheDocument()
        expect(within(cookies).getByText('csrfToken')).toBeInTheDocument()
        expect(screen.getByText(/עודכנה לאחרונה בתאריך \d{2}\.\d{2}\.\d{4}/)).toBeInTheDocument()
    })

    it('opens the terms from the footer', async () => {
        renderApp('/')
        fireEvent.click(within(legalNav()).getByRole('link', { name: 'תקנון' }))
        expect(await screen.findByRole('heading', { level: 1, name: 'תקנון האתר' })).toBeInTheDocument()
        expect(currentPath()).toBe('/terms')
    })

    it('explains that the quote, not the site price, is binding, and links to privacy and accessibility', () => {
        renderApp('/terms')
        expect(screen.getByText(/המחיר המחייב הוא המחיר שבהצעת המחיר שאישרתם/)).toBeInTheDocument()
        const more = screen.getByRole('heading', { name: 'פרטיות ונגישות' }).closest('section')
        expect(within(more).getByRole('link', { name: 'מדיניות הפרטיות' })).toHaveAttribute('href', '/privacy')
        expect(within(more).getByRole('link', { name: 'הצהרת הנגישות' })).toHaveAttribute('href', '/accessibility')
        const contact = screen.getByRole('heading', { level: 2, name: 'יצירת קשר' }).closest('section')
        expect(within(contact).getByRole('link', { name: '052-7194680' })).toHaveAttribute('href', 'tel:0527194680')
    })
})
