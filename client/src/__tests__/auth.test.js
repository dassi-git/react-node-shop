// Signing in (/login) and registering (/register).
import { screen, within, waitFor, fireEvent } from '@testing-library/react'
import { renderApp, currentPath } from '../test/renderApp'
import { reply } from '../test/fakeApi'
import { demoUser } from '../test/fixtures'

const header = () => screen.getAllByRole('banner')[0]
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

// After sign-in the app loads the profile with the new session cookie, so the fake API answers it too.
describe('Sign-in', () => {
    const signIn = (userName = 'demo', password = 'secret123') => {
        type('שם משתמש', userName)
        type('סיסמה', password)
        fireEvent.click(screen.getByRole('button', { name: /התחבר/ }))
    }

    it('sends the user name and password, signs the visitor in and opens the catalog', async () => {
        const { api } = renderApp('/login', { routes: { 'POST /user/login': () => ({ user: demoUser }), 'GET /user/profile': () => demoUser } })
        signIn()
        expect(await screen.findByText('התחברת בהצלחה!')).toBeInTheDocument()
        expect(api.lastCall('POST /user/login').body).toEqual({ userName: 'demo', password: 'secret123' })
        expect(await within(header()).findByRole('button', { name: /רחל/ })).toBeInTheDocument()
        await waitFor(() => expect(currentPath()).toBe('/allProduct'), { timeout: 2500 })
    })

    it('returns to the page that asked for sign-in', async () => {
        renderApp('/my-orders', { routes: { 'POST /user/login': () => ({ user: demoUser }), 'GET /user/profile': () => demoUser } })
        await waitFor(() => expect(currentPath()).toBe('/login'))
        signIn()
        await waitFor(() => expect(currentPath()).toBe('/my-orders'), { timeout: 2500 })
        expect(await screen.findByRole('heading', { level: 1, name: 'ההזמנות שלי' })).toBeInTheDocument()
    })

    it('says in Hebrew that the user name or password is wrong', async () => {
        renderApp('/login', { routes: { 'POST /user/login': () => reply(401, { message: 'Unauthorized' }) } })
        signIn('demo', 'wrong-password')
        expect(await screen.findByText('שם משתמש או סיסמה שגויים')).toBeInTheDocument()
        expect(screen.queryByText('Unauthorized')).toBeNull()
        expect(currentPath()).toBe('/login')
        expect(within(header()).getByRole('link', { name: 'התחברות' })).toBeInTheDocument()
    })

    it('explains the wait after too many attempts', async () => {
        renderApp('/login', { routes: { 'POST /user/login': () => reply(429, { message: 'Too many requests' }) } })
        signIn()
        expect(await screen.findByText('בוצעו יותר מדי ניסיונות התחברות. נסה שוב בעוד 15 דקות')).toBeInTheDocument()
    })

    it('adds the product a guest picked before signing in, then opens the basket', async () => {
        sessionStorage.setItem('pendingProductId', 'p1')
        const { api } = renderApp('/login', {
            routes: { 'POST /user/login': () => ({ user: demoUser }), 'GET /user/profile': () => demoUser, 'PUT /basket/:id': () => ({ message: 'המוצר נוסף לסל' }) }
        })
        signIn()
        await waitFor(() => expect(api.callsTo('PUT /basket/:id')).toHaveLength(1))
        expect(api.lastCall('PUT /basket/:id').params.id).toBe('p1')
        await waitFor(() => expect(currentPath()).toBe('/allProduct/basket'), { timeout: 3500 })
        expect(sessionStorage.getItem('pendingProductId')).toBeNull()
    })

    it('tells the customer when the picked product ran out meanwhile', async () => {
        sessionStorage.setItem('pendingProductId', 'p6')
        renderApp('/login', {
            routes: { 'POST /user/login': () => ({ user: demoUser }), 'GET /user/profile': () => demoUser, 'PUT /basket/:id': () => reply(400, { outOfStock: true, productName: 'מגש אירוח גדול' }) }
        })
        signIn()
        expect(await screen.findByText(/מגש אירוח גדול אזל מהמלאי במהלך ההתחברות/, {}, { timeout: 3000 })).toBeInTheDocument()
        expect(sessionStorage.getItem('pendingProductId')).toBeNull()
    })

    it('links to password recovery and to registration', () => {
        renderApp('/login')
        expect(screen.getByRole('link', { name: 'שכחתי סיסמה' })).toHaveAttribute('href', '/forgot-password')
        expect(screen.getByRole('link', { name: 'הרשם עכשיו' })).toHaveAttribute('href', '/register')
    })
})

describe('Registration', () => {
    const fillValid = () => {
        type('שם מלא', 'רחל לוי')
        type('שם משתמש', 'rachel')
        type('אימייל', 'rachel@example.com')
        type('סיסמה', 'secret123')
        type('אימות סיסמה', 'secret123')
        type('כתובת', 'הרצל 1, בני ברק')
        type('טלפון', '052-1234567')
    }
    const consent = () => screen.getByRole('checkbox', { name: /קראתי ואני מסכים\/ה/ })
    const fillAndAgree = () => { fillValid(); fireEvent.click(consent()) }
    const submit = () => fireEvent.click(screen.getByRole('button', { name: 'הרשמה' }))
    const form = () => document.querySelector('form.auth-form')

    it('marks every required field when the empty form is sent, and sends nothing', async () => {
        const { api } = renderApp('/register')
        submit()
        expect(await screen.findByText('יש לתקן את השגיאות בטופס')).toBeInTheDocument()
        ;['שם מלא הוא שדה חובה', 'שם משתמש הוא שדה חובה', 'אימייל הוא שדה חובה', 'סיסמה היא שדה חובה', 'אימות סיסמה הוא שדה חובה', 'כתובת היא שדה חובה', 'טלפון הוא שדה חובה']
            .forEach((message) => expect(within(form()).getByText(message)).toBeInTheDocument())
        expect(within(form()).getByText('יש לאשר את התקנון ומדיניות הפרטיות')).toBeInTheDocument()
        expect(api.callsTo('POST /user/register')).toHaveLength(0)
    })

    it('does not register until the terms and privacy policy are accepted', async () => {
        const { api } = renderApp('/register', { routes: { 'POST /user/register': () => reply(201, { message: 'ok' }) } })
        fillValid()
        expect(consent()).not.toBeChecked()
        submit()
        expect(await screen.findByText('יש לתקן את השגיאות בטופס')).toBeInTheDocument()
        expect(within(form()).getByText('יש לאשר את התקנון ומדיניות הפרטיות')).toBeInTheDocument()
        expect(consent()).toHaveAttribute('aria-invalid', 'true')
        expect(api.callsTo('POST /user/register')).toHaveLength(0)

        fireEvent.click(consent())
        expect(within(form()).queryByText('יש לאשר את התקנון ומדיניות הפרטיות')).toBeNull()
        submit()
        await waitFor(() => expect(api.callsTo('POST /user/register')).toHaveLength(1))
        await waitFor(() => expect(currentPath()).toBe('/login'), { timeout: 2500 })
    })

    it('does not pull the visitor to sign-in after they leave the page', async () => {
        renderApp('/register', { routes: { 'POST /user/register': () => reply(201, { message: 'ok' }) } })
        fillAndAgree()
        submit()
        await screen.findByText('נרשמת בהצלחה! מעביר לדף התחברות...')
        fireEvent.click(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'כל המוצרים' }))
        await waitFor(() => expect(currentPath()).toBe('/allProduct'))
        await new Promise((resolve) => setTimeout(resolve, 1300))
        expect(currentPath()).toBe('/allProduct')
    })

    it('links the consent to the terms and the privacy policy', () => {
        renderApp('/register')
        const label = consent().closest('.auth-consent')
        expect(within(label).getByRole('link', { name: 'תקנון' })).toHaveAttribute('href', '/terms')
        expect(within(label).getByRole('link', { name: 'מדיניות הפרטיות' })).toHaveAttribute('href', '/privacy')
    })

    it.each([
        ['שם משתמש', 'ab', 'שם משתמש חייב להיות לפחות 3 תווים'],
        ['אימייל', 'not-an-email', 'פורמט האימייל אינו תקין'],
        ['סיסמה', '123', 'הסיסמה חייבת להיות לפחות 6 תווים'],
        ['טלפון', '12345', 'מספר טלפון לא תקין']
    ])('checks the %s field while typing', (label, value, message) => {
        renderApp('/register')
        type(label, value)
        expect(within(form()).getByText(message)).toBeInTheDocument()
    })

    it('requires the two passwords to match', () => {
        renderApp('/register')
        type('סיסמה', 'secret123')
        type('אימות סיסמה', 'secret124')
        expect(within(form()).getByText('הסיסמאות אינן תואמות')).toBeInTheDocument()
        type('אימות סיסמה', 'secret123')
        expect(within(form()).queryByText('הסיסמאות אינן תואמות')).toBeNull()
    })

    it('accepts a phone number written with dashes', () => {
        renderApp('/register')
        type('טלפון', '052-719-4680')
        expect(within(form()).queryByText('מספר טלפון לא תקין')).toBeNull()
    })

    it('registers without sending the password confirmation, then opens sign-in', async () => {
        const { api } = renderApp('/register', { routes: { 'POST /user/register': () => reply(201, { message: 'New user rachel created' }) } })
        fillAndAgree()
        submit()
        expect(await screen.findByText('נרשמת בהצלחה! מעביר לדף התחברות...')).toBeInTheDocument()
        expect(api.lastCall('POST /user/register').body).toEqual({
            name: 'רחל לוי', userName: 'rachel', email: 'rachel@example.com', password: 'secret123', address: 'הרצל 1, בני ברק', phone: '052-1234567', acceptTerms: true
        })
        await waitFor(() => expect(currentPath()).toBe('/login'), { timeout: 2500 })
    })

    it.each([
        ['Duplicate username', 409, 'שם המשתמש כבר קיים במערכת'],
        ['Email already exists', 409, 'האימייל כבר קיים במערכת'],
        ['Server error during registration', 500, 'שגיאת שרת, נסה שוב מאוחר יותר'],
        ['Terms must be accepted', 400, 'יש לאשר את התקנון ומדיניות הפרטיות']
    ])('translates the server answer "%s" into Hebrew', async (serverMessage, status, hebrew) => {
        renderApp('/register', { routes: { 'POST /user/register': () => reply(status, { message: serverMessage }) } })
        fillAndAgree()
        submit()
        expect(await screen.findByText(hebrew)).toBeInTheDocument()
        expect(currentPath()).toBe('/register')
    })
})
