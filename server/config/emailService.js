const nodemailer = require('nodemailer');

const BRAND = 'Happily';
const COLORS = { ink: '#2a1f1c', brand: '#9c4f43', bg: '#fbf7f2', line: '#eadfd6', muted: '#7a6a64' };

const escapeHtml = (value) => String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

const createTransporter = () => nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    }
});

// Tests swap the transporter so no real mail is sent.
let transporterFactory = createTransporter;
const setTransporterFactory = (factory) => { transporterFactory = factory || createTransporter; };

const isEmailConfigured = () => Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASSWORD);
const clientUrl = () => (process.env.CLIENT_URL || 'http://localhost:3000').split(',')[0].trim().replace(/\/$/, '');
const fromAddress = () => `"${BRAND}" <${process.env.EMAIL_USER}>`;

const layout = (title, body) => `
<div dir="rtl" style="direction: rtl; text-align: right; font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; padding: 24px; background: ${COLORS.bg}; color: ${COLORS.ink};">
    <div style="padding: 8px 4px 20px; font-size: 28px; font-weight: bold; direction: ltr; text-align: right;">happily</div>
    <div style="background: #ffffff; border: 1px solid ${COLORS.line}; border-radius: 16px; padding: 28px;">
        <h1 style="font-size: 20px; margin: 0 0 18px;">${escapeHtml(title)}</h1>
        ${body}
    </div>
    <p style="color: ${COLORS.muted}; font-size: 12px; text-align: center; margin-top: 20px;">${BRAND} · מגשי פירות ועיצובים לאירועים</p>
</div>`;

const button = (href, label) => `
<div style="margin: 26px 0 8px;">
    <a href="${escapeHtml(href)}" style="background: ${COLORS.ink}; color: #ffffff; padding: 13px 28px; border-radius: 999px; text-decoration: none; font-weight: bold; display: inline-block;">${escapeHtml(label)}</a>
</div>`;

const send = async (mailOptions, label) => {
    if (!isEmailConfigured()) return { success: false, skipped: true, error: 'Email is not configured.' };
    try {
        await transporterFactory().sendMail({ from: fromAddress(), ...mailOptions });
        return { success: true };
    } catch (error) {
        console.error(`${label} email failed:`, {
            message: error.message,
            code: error.code,
            response: error.response,
            command: error.command
        });
        return { success: false, error: error.message };
    }
};

const sendPasswordResetEmail = async (email, resetToken, userName) => {
    const resetUrl = `${clientUrl()}/reset-password/${encodeURIComponent(resetToken)}`;
    const body = `
        <p style="font-size: 16px; line-height: 1.7;">שלום ${escapeHtml(userName)},</p>
        <p style="font-size: 16px; line-height: 1.7;">קיבלנו בקשה לאיפוס הסיסמה של החשבון שלך. אפשר לבחור סיסמה חדשה בלחיצה על הכפתור:</p>
        ${button(resetUrl, 'איפוס סיסמה')}
        <p style="font-size: 13px; color: ${COLORS.muted}; line-height: 1.7;">או להעתיק את הקישור לדפדפן:<br><span style="word-break: break-all; direction: ltr; display: inline-block;">${escapeHtml(resetUrl)}</span></p>
        <p style="font-size: 13px; color: ${COLORS.muted}; line-height: 1.7; border-top: 1px solid ${COLORS.line}; padding-top: 16px; margin-top: 24px;">הקישור תקף לשעה אחת. אם לא ביקשת איפוס סיסמה, אפשר להתעלם מהמייל הזה.</p>`;
    return send({ to: email, subject: `איפוס סיסמה - ${BRAND}`, html: layout('איפוס סיסמה', body) }, 'Password reset');
};

const formatDate = (value) => {
    if (!value) return 'לא צוין';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'לא צוין';
    return date.toLocaleDateString('he-IL', { timeZone: 'Asia/Jerusalem', weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric' });
};

const formatPrice = (value) => `${Number(value || 0).toLocaleString('he-IL')} ₪`;

const formatOptions = (options) => {
    const entries = Object.entries(options || {})
        .map(([name, value]) => [name, Array.isArray(value) ? value.join(', ') : value])
        .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== '');
    return entries.map(([name, value]) => `${escapeHtml(name)}: ${escapeHtml(value)}`).join(' · ');
};

const detailRow = (label, value) => `
<tr>
    <td style="padding: 6px 0 6px 16px; color: ${COLORS.muted}; white-space: nowrap; vertical-align: top;">${escapeHtml(label)}</td>
    <td style="padding: 6px 0; vertical-align: top;">${value}</td>
</tr>`;

// Tells the business that a customer has asked for a quote.
const sendNewOrderAdminEmail = async ({ order, customer = {} }) => {
    const to = process.env.ADMIN_NOTIFY_EMAIL || process.env.EMAIL_USER;
    if (!to) return { success: false, skipped: true, error: 'No admin address.' };

    const address = order.deliveryAddress || {};
    const phone = address.phone || customer.phone || '';
    const items = (order.items || []).map((item) => {
        const options = formatOptions(item.selectedOptions);
        return `
        <tr>
            <td style="padding: 10px 0; border-top: 1px solid ${COLORS.line};">
                <strong>${escapeHtml(item.productName)}</strong> × ${escapeHtml(item.quantity)}
                ${options ? `<div style="color: ${COLORS.muted}; font-size: 13px; margin-top: 4px;">${options}</div>` : ''}
            </td>
            <td style="padding: 10px 0; border-top: 1px solid ${COLORS.line}; text-align: left; white-space: nowrap;">${formatPrice(item.totalPrice)}</td>
        </tr>`;
    }).join('');

    const body = `
        <p style="font-size: 15px; line-height: 1.7; margin: 0 0 16px;">התקבלה באתר בקשה חדשה להצעת מחיר.</p>
        <table style="width: 100%; border-collapse: collapse; font-size: 15px;">
            ${detailRow('מספר הזמנה', `<span style="direction: ltr; display: inline-block;">${escapeHtml(order.orderNumber)}</span>`)}
            ${detailRow('לקוח/ה', escapeHtml(customer.name || 'לא צוין'))}
            ${detailRow('טלפון', phone ? `<a href="tel:${escapeHtml(phone.replace(/[^\d+]/g, ''))}" style="color: ${COLORS.brand};">${escapeHtml(phone)}</a>` : 'לא צוין')}
            ${detailRow('מייל', customer.email ? `<a href="mailto:${escapeHtml(customer.email)}" style="color: ${COLORS.brand};">${escapeHtml(customer.email)}</a>` : 'לא צוין')}
            ${detailRow('תאריך האירוע', escapeHtml(formatDate(order.deliveryDate)))}
            ${detailRow('כתובת', escapeHtml([address.street, address.city].filter(Boolean).join(', ') || 'לא צוינה'))}
            ${order.notes ? detailRow('הערות', `<span style="white-space: pre-line;">${escapeHtml(order.notes)}</span>`) : ''}
        </table>
        <h2 style="font-size: 16px; margin: 24px 0 4px;">פריטים</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 15px;">
            ${items}
            <tr>
                <td style="padding: 12px 0; border-top: 2px solid ${COLORS.ink}; font-weight: bold;">הערכת מחיר</td>
                <td style="padding: 12px 0; border-top: 2px solid ${COLORS.ink}; text-align: left; font-weight: bold; white-space: nowrap;">${formatPrice(order.totalPrice)}</td>
            </tr>
        </table>
        <p style="font-size: 13px; color: ${COLORS.muted}; margin-top: 8px;">המחיר הוא הערכה לפי האתר. המחיר הסופי נקבע בהצעת המחיר.</p>
        ${button(`${clientUrl()}/admin-orders`, 'פתיחת ניהול ההזמנות')}`;

    return send({
        to,
        replyTo: customer.email || undefined,
        subject: `בקשת הצעת מחיר חדשה - ${customer.name || order.orderNumber}`,
        html: layout('בקשה חדשה להצעת מחיר', body)
    }, 'New order notification');
};

module.exports = {
    sendPasswordResetEmail,
    sendNewOrderAdminEmail,
    setTransporterFactory,
    isEmailConfigured,
    escapeHtml
};
