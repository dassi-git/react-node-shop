import React, { useState } from 'react'
import { useGetAllOrdersQuery, useCreateQuoteMutation } from './orderSlice'
import { Button } from 'primereact/button'
import { InputNumber } from 'primereact/inputnumber'
import { InputText } from 'primereact/inputtext'
import { Toast } from 'primereact/toast'
import { statusLabels } from './MyOrdersPage'
import './AdminQuotePage.css'

const AdminQuotePage = () => {
    const { data: orders = [], isLoading } = useGetAllOrdersQuery()
    const [createQuote, { isLoading: isSendingQuote }] = useCreateQuoteMutation()
    const toast = React.useRef(null)
    const [quoteForm, setQuoteForm] = useState({
        orderId: '',
        quotePrice: 0,
        deliveryFee: 0,
        depositAmount: 0,
        notes: ''
    })

    const handleSubmitQuote = async () => {
        if (!quoteForm.orderId) {
            toast.current?.show({
                severity: 'warn',
                summary: 'שגיאה',
                detail: 'יש לבחור הזמנה',
                life: 3000
            })
            return
        }

        try {
            await createQuote({
                orderId: quoteForm.orderId,
                quotePrice: quoteForm.quotePrice,
                deliveryFee: quoteForm.deliveryFee,
                depositAmount: quoteForm.depositAmount,
                notes: quoteForm.notes,
                validUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString()
            }).unwrap()

            toast.current?.show({
                severity: 'success',
                summary: 'הצעת מחיר נשלחה',
                detail: 'ההצעה נשלחה ללקוח',
                life: 3000
            })

            setQuoteForm({
                orderId: '',
                quotePrice: 0,
                deliveryFee: 0,
                depositAmount: 0,
                notes: ''
            })
        } catch (error) {
            toast.current?.show({
                severity: 'error',
                summary: 'שגיאה',
                detail: error?.data?.message || 'לא הצלחנו לשלח הצעת מחיר',
                life: 3000
            })
        }
    }

    const selectedOrder = orders.find((order) => order._id === quoteForm.orderId)

    return (
        <div className="hp-page admin-quote-page">
            <Toast ref={toast} />
            <header className="hp-page-head">
                <div>
                    <span className="hp-eyebrow">ניהול</span>
                    <h1 className="hp-page-title">הצעות מחיר</h1>
                    <p className="hp-page-sub">בוחרים הזמנה מהרשימה, ממלאים מחיר, משלוח ומקדמה, ושולחים ללקוח לאישור.</p>
                </div>
            </header>

            <div className="aq-layout">
                <section className="aq-orders" aria-label="הזמנות">
                    <h2 className="aq-section-title">הזמנות <span>{orders.length}</span></h2>
                    {orders.length === 0 ? (
                        <div className="hp-card aq-empty">
                            <i className="pi pi-inbox" aria-hidden="true" />
                            <p>אין הזמנות כרגע.</p>
                        </div>
                    ) : (
                        <div className="aq-order-list">
                            {orders.map((order) => (
                                <article key={order._id} className={`hp-card aq-order${quoteForm.orderId === order._id ? ' is-selected' : ''}`}>
                                    <header className="aq-order-head">
                                        <div>
                                            <strong className="aq-order-number">{order.orderNumber}</strong>
                                            <span className="aq-order-customer">{order.userId?.name || 'לא ידוע'}</span>
                                        </div>
                                        <span className="aq-status">{statusLabels[order.status] || order.status}</span>
                                    </header>
                                    {order.items?.length ? (
                                        <ul className="aq-items">
                                            {order.items.map((item, index) => (
                                                <li key={`${order._id}-item-${index}`}>
                                                    <span>{item.productName} <span className="aq-muted">× {item.quantity}</span></span>
                                                    <span className="aq-muted">{item.unitPrice || 0} ₪ ליחידה</span>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="aq-muted">לא נמצאו פריטים בהזמנה</p>
                                    )}
                                    <dl className="aq-meta">
                                        <div><dt>סכום</dt><dd>{order.totalPrice || 0} ₪</dd></div>
                                        {order.deliveryAddress && <div><dt>כתובת</dt><dd>{order.deliveryAddress.city || '-'} {order.deliveryAddress.street || ''}</dd></div>}
                                        {order.notes && <div className="aq-meta-wide"><dt>הערות לקוח</dt><dd>{order.notes}</dd></div>}
                                    </dl>
                                    <Button
                                        label={quoteForm.orderId === order._id ? 'נבחרה' : 'בחירה להצעה'}
                                        icon={quoteForm.orderId === order._id ? 'pi pi-check' : undefined}
                                        className="p-button-outlined p-button-sm"
                                        onClick={() => setQuoteForm((prev) => ({ ...prev, orderId: order._id, quotePrice: order.totalPrice || 0 }))}
                                    />
                                </article>
                            ))}
                        </div>
                    )}
                </section>

                <aside className="hp-card aq-form" aria-label="טופס הצעת מחיר">
                    <h2 className="aq-section-title">הצעה חדשה</h2>
                    <div className="aq-field">
                        <label htmlFor="quote-order">הזמנה</label>
                        <select id="quote-order" className="p-inputtext p-component" value={quoteForm.orderId} onChange={(e) => setQuoteForm((prev) => ({ ...prev, orderId: e.target.value }))}>
                            <option value="">בחרו הזמנה...</option>
                            {orders.map((order) => (
                                <option key={order._id} value={order._id}>
                                    {order.orderNumber} – {order.userId?.name || 'לקוח'}
                                </option>
                            ))}
                        </select>
                        {selectedOrder && <small className="aq-muted">סכום ההזמנה: {selectedOrder.totalPrice || 0} ₪</small>}
                    </div>
                    <div className="aq-field">
                        <label htmlFor="quote-price">מחיר מוצע</label>
                        <InputNumber inputId="quote-price" value={quoteForm.quotePrice} onValueChange={(e) => setQuoteForm((prev) => ({ ...prev, quotePrice: e.value || 0 }))} mode="currency" currency="ILS" locale="he-IL" />
                    </div>
                    <div className="aq-field-row">
                        <div className="aq-field">
                            <label htmlFor="quote-delivery-fee">דמי משלוח</label>
                            <InputNumber inputId="quote-delivery-fee" value={quoteForm.deliveryFee} onValueChange={(e) => setQuoteForm((prev) => ({ ...prev, deliveryFee: e.value || 0 }))} mode="currency" currency="ILS" locale="he-IL" />
                        </div>
                        <div className="aq-field">
                            <label htmlFor="quote-deposit">מקדמה</label>
                            <InputNumber inputId="quote-deposit" value={quoteForm.depositAmount} onValueChange={(e) => setQuoteForm((prev) => ({ ...prev, depositAmount: e.value || 0 }))} mode="currency" currency="ILS" locale="he-IL" />
                        </div>
                    </div>
                    <div className="aq-field">
                        <label htmlFor="quote-notes">הערות להצעה</label>
                        <InputText id="quote-notes" value={quoteForm.notes} onChange={(e) => setQuoteForm((prev) => ({ ...prev, notes: e.target.value }))} />
                    </div>
                    <Button label={isSendingQuote ? 'שולח...' : 'שליחת הצעת מחיר'} icon="pi pi-send" className="aq-submit" onClick={handleSubmitQuote} disabled={isSendingQuote || isLoading} />
                </aside>
            </div>
        </div>
    )
}

export default AdminQuotePage
