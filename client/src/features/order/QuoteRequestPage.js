import React, { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from 'primereact/button'
import { InputText } from 'primereact/inputtext'
import { InputNumber } from 'primereact/inputnumber'
import { Calendar } from 'primereact/calendar'
import { Toast } from 'primereact/toast'
import { useCreateOrderMutation } from './orderSlice'
import './QuoteRequestPage.css'
import { useDeletebasketMutation, useGetBasketQuery } from '../basket/basketSlise'
import OrderSteps from '../../components/cpmponents/OrderSteps'

const QuoteRequestPage = () => {
    const navigate = useNavigate()
    const location = useLocation()
    const [createOrder, { isLoading }] = useCreateOrderMutation()
    const { data: basket = [], isLoading: isBasketLoading, isError: isBasketError, refetch: refetchBasket } = useGetBasketQuery()
    const [deleteBasket] = useDeletebasketMutation()
    const toast = React.useRef(null)
    // The move to /my-orders after sending; cancelled if the page closes first.
    const redirectTimer = React.useRef(null)
    React.useEffect(() => () => clearTimeout(redirectTimer.current), [])

    const [form, setForm] = useState({
        productName: 'עיצוב פירות מותאם אישית',
        quantity: 1,
        deliveryDate: null,
        city: '',
        street: '',
        notes: '',
        unitPrice: 0
    })

    const handleChange = (name, value) => {
        setForm((prev) => ({ ...prev, [name]: value }))
    }

    const handleSubmit = async () => {
        if (!form.city || !form.street) {
            toast.current?.show({
                severity: 'warn',
                summary: 'שגיאה',
                detail: 'יש למלא את פרטי הכתובת והעיר',
                life: 3000
            })
            return
        }

        const basketItems = basket.filter((item) => item?._id && item?.name)
        if (location.state?.fromBasket && (isBasketError || basketItems.length === 0)) {
            toast.current?.show({
                severity: 'warn',
                summary: 'הסל לא זמין',
                detail: isBasketError ? 'לא הצלחנו לטעון את פריטי הסל. נסה שוב.' : 'הסל ריק, יש לבחור מוצר לפני שליחת בקשה.',
                life: 3500
            })
            return
        }
        const orderItems = basketItems.length > 0
            ? basketItems.map((item) => ({
                productId: item._id,
                productName: item.name,
                quantity: Number(item.quantity || 1),
                selectedOptions: item.selectedOptions || {},
                customNotes: form.notes,
                unitPrice: Number(item.price || 0),
                totalPrice: Number(item.price || 0) * Number(item.quantity || 1)
            }))
            : [{
                productId: 'custom-order-item',
                productName: form.productName,
                quantity: Number(form.quantity || 1),
                selectedOptions: {
                    city: form.city,
                    deliveryDate: form.deliveryDate ? new Date(form.deliveryDate).toISOString() : null,
                    notes: form.notes
                },
                customNotes: form.notes,
                unitPrice: Number(form.unitPrice || 0),
                totalPrice: Number(form.unitPrice || 0) * Number(form.quantity || 1)
            }]

        const payload = {
            items: orderItems,
            deliveryDate: form.deliveryDate ? new Date(form.deliveryDate).toISOString() : null,
            deliveryAddress: {
                city: form.city,
                street: form.street,
                zipCode: '',
                phone: ''
            },
            notes: form.notes,
            deliveryFee: 0
        }

        try {
            await createOrder(payload).unwrap()
            if (basketItems.length > 0) {
                try {
                    await deleteBasket().unwrap()
                } catch (clearError) {
                    console.warn('Order created, but basket could not be cleared:', clearError)
                }
            }
            toast.current?.show({
                severity: 'success',
                summary: 'הזמנה נשלחה',
                detail: 'בקשת ההצעת מחיר נשלחה בהצלחה למנהל',
                life: 3000
            })
            redirectTimer.current = setTimeout(() => navigate('/my-orders'), 1200)
        } catch (error) {
            toast.current?.show({
                severity: 'error',
                summary: 'שגיאה',
                detail: error?.data?.message || 'לא הצלחנו לשלוח את הבקשה',
                life: 3000
            })
        }
    }

    const basketTotal = basket.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0)
    const describeOptions = (item) => {
        if (item.optionLabels) return item.optionLabels.map(({ name, value }) => `${name}: ${value}`).join(' | ')
        return item.selectedOptions && Object.keys(item.selectedOptions).length > 0
            ? Object.entries(item.selectedOptions).map(([name, value]) => `${name}: ${Array.isArray(value) ? value.join(', ') : value}`).join(' | ')
            : ''
    }

    return (
        <div className="hp-page quote-page">
            <Toast ref={toast} />
            {location.state?.fromBasket && <OrderSteps current={1} />}
            <header className="hp-page-head">
                <div>
                    <span className="hp-eyebrow">בקשת הצעת מחיר</span>
                    <h1 className="hp-page-title">ספרו לנו על האירוע</h1>
                    <p className="hp-page-sub">ממלאים את הפרטים, ואנחנו חוזרים עם הצעת מחיר מותאמת לאישור לפני התשלום.</p>
                </div>
            </header>

            <div className="quote-layout">
                <section className="hp-card quote-form" aria-label="פרטי הבקשה">
                    {location.state?.fromBasket && isBasketError && (
                        <div className="quote-alert" role="alert">
                            <div>
                                <h3>לא הצלחנו לטעון את פריטי הסל</h3>
                                <p>הבקשה לא תישלח עד שפריטי הסל ייטענו בהצלחה.</p>
                            </div>
                            <Button label="נסה שוב" icon="pi pi-refresh" className="p-button-outlined p-button-sm" onClick={refetchBasket} />
                        </div>
                    )}

                    <fieldset className="quote-fieldset">
                        <legend>פרטי ההזמנה</legend>
                        <div className="quote-grid">
                            <div className="quote-field quote-field--wide">
                                <label htmlFor="quote-product-name">שם ההזמנה</label>
                                <InputText id="quote-product-name" value={form.productName} onChange={(e) => handleChange('productName', e.target.value)} />
                            </div>
                            <div className="quote-field">
                                <label htmlFor="quote-quantity">כמות</label>
                                <InputNumber inputId="quote-quantity" value={form.quantity} onValueChange={(e) => handleChange('quantity', e.value)} min={1} />
                            </div>
                            <div className="quote-field">
                                <label htmlFor="quote-unit-price">תקציב משוער ליחידה</label>
                                <InputNumber inputId="quote-unit-price" value={form.unitPrice} onValueChange={(e) => handleChange('unitPrice', e.value)} mode="currency" currency="ILS" locale="he-IL" />
                            </div>
                        </div>
                    </fieldset>

                    <fieldset className="quote-fieldset">
                        <legend>משלוח</legend>
                        <div className="quote-grid">
                            <div className="quote-field">
                                <label htmlFor="quote-city">עיר <span className="quote-required" aria-hidden="true">*</span></label>
                                <InputText id="quote-city" value={form.city} onChange={(e) => handleChange('city', e.target.value)} aria-required="true" />
                            </div>
                            <div className="quote-field">
                                <label htmlFor="quote-street">רחוב ומספר <span className="quote-required" aria-hidden="true">*</span></label>
                                <InputText id="quote-street" value={form.street} onChange={(e) => handleChange('street', e.target.value)} aria-required="true" />
                            </div>
                            <div className="quote-field quote-field--wide">
                                <label htmlFor="quote-delivery-date">תאריך משלוח</label>
                                <Calendar inputId="quote-delivery-date" value={form.deliveryDate} onChange={(e) => handleChange('deliveryDate', e.value)} dateFormat="dd/mm/yy" showIcon minDate={new Date()} placeholder="בחרו תאריך" />
                            </div>
                        </div>
                    </fieldset>

                    <fieldset className="quote-fieldset">
                        <legend>הערות</legend>
                        <div className="quote-field">
                            <label htmlFor="quote-notes" className="quote-sr-only">הערות</label>
                            <textarea id="quote-notes" className="p-inputtext p-component" value={form.notes} onChange={(e) => handleChange('notes', e.target.value)} rows={5} placeholder="סוג האירוע, מספר אורחים, העדפות עיצוב או פירות..." />
                        </div>
                    </fieldset>

                    <div className="quote-actions">
                        <Button label={isLoading ? 'שולח...' : 'שליחת הבקשה'} icon="pi pi-send" onClick={handleSubmit} disabled={isLoading || isBasketLoading || isBasketError || (location.state?.fromBasket && basket.length === 0)} />
                        <Button label="חזרה למוצרים" className="p-button-text" onClick={() => navigate('/allProduct')} />
                    </div>
                </section>

                <aside className="quote-aside">
                    {basket.length > 0 && !isBasketError ? (
                        <div className="hp-card quote-side-card">
                            <h2>הפריטים בבקשה</h2>
                            <ul>
                                {basket.map((item) => (
                                    <li key={item._basketItemId || `${item._id}-${item.selectedOptions ? JSON.stringify(item.selectedOptions) : ''}`}>
                                        <div>
                                            <strong>{item.name} <span className="quote-qty">× {item.quantity}</span></strong>
                                            {describeOptions(item) && <small>{describeOptions(item)}</small>}
                                        </div>
                                        <span>{(Number(item.price || 0) * Number(item.quantity || 1)).toLocaleString('he-IL')} ₪</span>
                                    </li>
                                ))}
                            </ul>
                            <div className="quote-side-card-total">
                                <span>סכום מוצרים משוער</span>
                                <strong>{basketTotal.toLocaleString('he-IL')} ₪</strong>
                            </div>
                        </div>
                    ) : (
                        <div className="hp-card quote-side-card">
                            <h2>מה קורה אחרי השליחה?</h2>
                            <ol className="quote-steps">
                                <li>הבקשה מגיעה אלינו עם כל הפרטים.</li>
                                <li>אנחנו בונים הצעת מחיר לפי הכמות, העיצוב והתאריך.</li>
                                <li>ההצעה מופיעה ב"ההזמנות שלי" לאישור ולתשלום.</li>
                            </ol>
                        </div>
                    )}
                    <a href="tel:0527194680" className="quote-contact">
                        <i className="pi pi-phone" aria-hidden="true" />
                        <span>מעדיפים לדבר?<strong>052-7194680</strong></span>
                    </a>
                </aside>
            </div>
        </div>
    )
}

export default QuoteRequestPage
