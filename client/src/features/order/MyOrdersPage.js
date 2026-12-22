import React from 'react'
import { Link } from 'react-router-dom'
import { Button } from 'primereact/button'
import { Tag } from 'primereact/tag'
import { Toast } from 'primereact/toast'
import { useGetMyOrdersQuery, useAcceptQuoteMutation, useRejectQuoteMutation, useCreateManualPaymentMutation } from './orderSlice'
import './MyOrdersPage.css'

export const statusLabels = {
    draft: 'טיוטה',
    quote_requested: 'ממתין להצעת מחיר',
    quote_sent: 'הצעת מחיר נשלחה',
    quote_accepted: 'הצעה אושרה',
    quote_rejected: 'הצעה נדחתה',
    payment_pending: 'ממתין לתשלום',
    paid: 'שולם',
    confirmed: 'מאושר',
    preparing: 'בהכנה',
    ready_for_delivery: 'מוכן למשלוח',
    in_delivery: 'במשלוח',
    completed: 'הושלם',
    cancelled: 'בוטל'
}

const MyOrdersPage = () => {
    const { data: orders = [], isLoading, refetch } = useGetMyOrdersQuery()
    const [acceptQuote, { isLoading: isAccepting }] = useAcceptQuoteMutation()
    const [rejectQuote, { isLoading: isRejecting }] = useRejectQuoteMutation()
    const [createManualPayment, { isLoading: isManualPaying }] = useCreateManualPaymentMutation()
    const toast = React.useRef(null)

    const handleAcceptQuote = async (quoteId) => {
        try {
            await acceptQuote(quoteId).unwrap()
            toast.current?.show({
                severity: 'success',
                summary: 'הצלחה',
                detail: 'הצעת המחיר אושרה',
                life: 3000
            })
            refetch()
        } catch (error) {
            toast.current?.show({
                severity: 'error',
                summary: 'שגיאה',
                detail: error?.data?.message || 'לא הצלחנו לאשר את ההצעה',
                life: 3000
            })
        }
    }

    const handleRejectQuote = async (quoteId) => {
        try {
            await rejectQuote(quoteId).unwrap()
            toast.current?.show({
                severity: 'warn',
                summary: 'הצעה נדחתה',
                detail: 'הצעת המחיר נדחתה',
                life: 3000
            })
            refetch()
        } catch (error) {
            toast.current?.show({
                severity: 'error',
                summary: 'שגיאה',
                detail: error?.data?.message || 'לא הצלחנו לדחות את ההצעה',
                life: 3000
            })
        }
    }

    const handleManualPayment = async (order, paymentMethod) => {
        try {
            await createManualPayment({ orderId: order._id, paymentMethod }).unwrap()
            toast.current?.show({
                severity: 'success',
                summary: 'הבקשה התקבלה',
                detail: 'הבקשה תיבדק ותאושר ידנית על ידי מנהל',
                life: 5000
            })
            refetch()
        } catch (error) {
            toast.current?.show({
                severity: 'error',
                summary: 'שגיאה',
                detail: error?.data?.message || 'לא הצלחנו לשלוח את בקשת התשלום',
                life: 3000
            })
        }
    }

    return (
        <div className="hp-page hp-page--narrow my-orders-page">
            <Toast ref={toast} />
            <header className="hp-page-head">
                <div>
                    <span className="hp-eyebrow">החשבון שלי</span>
                    <h1 className="hp-page-title">ההזמנות שלי</h1>
                    <p className="hp-page-sub">כאן מופיעות הבקשות שלכם, הצעות המחיר והסטטוס של כל הזמנה.</p>
                </div>
            </header>
            {isLoading ? (
                <div className="hp-card mo-state"><i className="pi pi-spin pi-spinner" aria-hidden="true" /><p>טוען הזמנות...</p></div>
            ) : orders.length === 0 ? (
                <div className="hp-card mo-state">
                    <i className="pi pi-receipt" aria-hidden="true" />
                    <h2>עדיין אין הזמנות</h2>
                    <p>אחרי ששולחים בקשת הצעת מחיר, היא תופיע כאן.</p>
                    <Link to="/allProduct" className="mo-link">לכל המוצרים</Link>
                </div>
            ) : (
                <div className="mo-list">
                    {orders.map((order) => (
                        <article key={order._id} className="hp-card mo-order">
                            <header className="mo-order-head">
                                <div>
                                    <strong className="mo-order-number">{order.orderNumber}</strong>
                                    <span className="mo-order-date">{new Date(order.createdAt).toLocaleDateString('he-IL')}</span>
                                </div>
                                <Tag value={statusLabels[order.status] || order.status} severity={order.status === 'paid' || order.status === 'confirmed' ? 'success' : 'info'} />
                            </header>

                            <ul className="mo-items">
                                {order.items?.map((item, index) => (
                                    <li key={`${order._id}-${index}`}>
                                        <span>
                                            {item.productName}
                                            {item.seasonalSnapshot?.length > 0 && (
                                                <small>
                                                    {item.seasonalSnapshot.map((season) => `${season.displayName}${season.status === 'premium' ? ` (+${season.priceAdjustment} ₪)` : ''}`).join(', ')}
                                                </small>
                                            )}
                                        </span>
                                        <span>{item.totalPrice || 0} ₪</span>
                                    </li>
                                ))}
                            </ul>

                            {order.quote && (
                                <dl className="mo-quote">
                                    <div><dt>הצעת מחיר</dt><dd>{order.quote.quotePrice || 0} ₪</dd></div>
                                    <div><dt>דמי משלוח</dt><dd>{order.quote.deliveryFee || 0} ₪</dd></div>
                                    <div><dt>מקדמה</dt><dd>{order.quote.depositAmount || 0} ₪</dd></div>
                                    {order.quote.notes && <div className="mo-quote-notes"><dt>הערות</dt><dd>{order.quote.notes}</dd></div>}
                                </dl>
                            )}

                            <footer className="mo-order-foot">
                                <div className="mo-total"><span>סך הכל</span><strong>{order.finalPrice || order.totalPrice || 0} ₪</strong></div>

                                {order.quote && (
                                    <div className="mo-actions">
                                        {(order.status === 'quote_sent' || order.status === 'quote_requested') && (
                                            <>
                                                <Button
                                                    label={isAccepting ? 'מאשר...' : 'אישור ההצעה'}
                                                    icon="pi pi-check"
                                                    onClick={() => handleAcceptQuote(order.quote._id)}
                                                    disabled={isAccepting || isRejecting}
                                                />
                                                <Button
                                                    label={isRejecting ? 'דוחה...' : 'דחיית ההצעה'}
                                                    className="p-button-outlined"
                                                    onClick={() => handleRejectQuote(order.quote._id)}
                                                    disabled={isAccepting || isRejecting}
                                                />
                                            </>
                                        )}

                                        {order.status === 'quote_accepted' && (
                                            <>
                                                <div className="mo-note" role="note">
                                                    <strong>פתרון תשלום זמני</strong>
                                                    <div>עד להגדרת סליקה עסקית, ניתן לבקש תשלום בהעברה בנקאית או במזומן. האישור מתבצע ידנית על ידי מנהל בלבד.</div>
                                                </div>
                                                <Button
                                                    label={isManualPaying ? 'שולח בקשה...' : 'בקשת תשלום בהעברה'}
                                                    icon="pi pi-building"
                                                    onClick={() => handleManualPayment(order, 'bank_transfer')}
                                                    disabled={isManualPaying}
                                                />
                                                <Button
                                                    label={isManualPaying ? 'שולח בקשה...' : 'בקשת תשלום במזומן'}
                                                    icon="pi pi-money-bill"
                                                    className="p-button-outlined"
                                                    onClick={() => handleManualPayment(order, 'cash')}
                                                    disabled={isManualPaying}
                                                />
                                            </>
                                        )}
                                    </div>
                                )}
                            </footer>
                        </article>
                    ))}
                </div>
            )}
        </div>
    )
}

export default MyOrdersPage
