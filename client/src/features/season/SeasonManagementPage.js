import React, { useMemo, useRef, useState } from 'react'
import { Button } from 'primereact/button'
import { Calendar } from 'primereact/calendar'
import { Dropdown } from 'primereact/dropdown'
import { InputNumber } from 'primereact/inputnumber'
import { InputText } from 'primereact/inputtext'
import { InputTextarea } from 'primereact/inputtextarea'
import { Tag } from 'primereact/tag'
import { Toast } from 'primereact/toast'
import { useCancelSeasonMutation, useCreateSeasonMutation, useGetAllSeasonsQuery, useGetCurrentSeasonsQuery, useUpdateSeasonMutation } from './seasonSlice'
import './SeasonManagementPage.css'

const createEmptyForm = () => ({ fruitKey: '', displayName: '', validFrom: null, validUntil: null, status: 'available', priceAdjustment: 0, active: true, customerMessage: '', internalNote: '' })
const statuses = [{ label: 'זמין', value: 'available' }, { label: 'פרימיום עם תוספת', value: 'premium' }, { label: 'לא זמין', value: 'unavailable' }]
const statusLabels = { available: 'זמין', premium: 'פרימיום', unavailable: 'לא זמין' }

const toDate = (value) => value ? new Date(value) : null
const toDateString = (value) => value instanceof Date ? value.toISOString().slice(0, 10) : value

const SeasonManagementPage = () => {
    const { data: seasons = [], isLoading, isError, refetch } = useGetAllSeasonsQuery()
    const [previewDate, setPreviewDate] = useState(new Date())
    const { data: preview = [] } = useGetCurrentSeasonsQuery(toDateString(previewDate))
    const [createSeason, { isLoading: isCreating }] = useCreateSeasonMutation()
    const [updateSeason, { isLoading: isUpdating }] = useUpdateSeasonMutation()
    const [cancelSeason] = useCancelSeasonMutation()
    const [form, setForm] = useState(createEmptyForm)
    const [editingId, setEditingId] = useState(null)
    const toast = useRef(null)

    const activePreview = useMemo(() => new Map(preview.map((item) => [item.fruitKey, item])), [preview])
    const updateField = (name, value) => setForm((current) => ({ ...current, [name]: value }))

    const submit = async (event) => {
        event.preventDefault()
        if (!form.fruitKey || !form.displayName || !form.validFrom || !form.validUntil) {
            toast.current?.show({ severity: 'warn', summary: 'פרטים חסרים', detail: 'יש למלא מפתח פרי, שם פרי, תאריך התחלה ותאריך סיום', life: 3000 })
            return
        }
        if (form.validUntil < form.validFrom) {
            toast.current?.show({ severity: 'warn', summary: 'טווח תאריכים שגוי', detail: 'תאריך הסיום חייב להיות אחרי תאריך ההתחלה', life: 3000 })
            return
        }
        const payload = { ...form, validFrom: toDateString(form.validFrom), validUntil: toDateString(form.validUntil), priceAdjustment: form.status === 'premium' ? Number(form.priceAdjustment || 0) : 0 }
        try {
            if (editingId) await updateSeason({ id: editingId, ...payload }).unwrap()
            else await createSeason(payload).unwrap()
            toast.current?.show({ severity: 'success', summary: 'נשמר', detail: 'הגדרת העונתיות נשמרה', life: 2500 })
            setForm(createEmptyForm())
            setEditingId(null)
        } catch (error) {
            toast.current?.show({ severity: 'error', summary: 'שגיאה', detail: error?.data?.message || 'לא ניתן לשמור את התקופה', life: 3500 })
        }
    }

    const startEdit = (season) => {
        setEditingId(season._id)
        setForm({ ...season, validFrom: toDate(season.validFrom), validUntil: toDate(season.validUntil) })
    }
    const cancel = async (season) => {
        try { await cancelSeason(season._id).unwrap(); toast.current?.show({ severity: 'success', summary: 'בוטל', detail: 'התקופה בוטלה', life: 2200 }) } catch (error) { toast.current?.show({ severity: 'error', summary: 'שגיאה', detail: error?.data?.message || 'לא ניתן לבטל את התקופה', life: 3000 }) }
    }

    return <div className="hp-page season-page">
        <Toast ref={toast} />
        <header className="hp-page-head">
            <div>
                <span className="hp-eyebrow">ניהול</span>
                <h1 className="hp-page-title">פירות עונתיים</h1>
                <p className="hp-page-sub">הגדרה גלובלית שמשפיעה על כל המוצרים באתר.</p>
            </div>
            <Button label="רענון" icon="pi pi-refresh" className="p-button-outlined" onClick={refetch} />
        </header>
        <div className="season-grid">
            <section className="hp-card hp-card-pad">
                <h2 className="hp-section-title">{editingId ? 'עריכת תקופה' : 'הוספת תקופה'}</h2>
                <form onSubmit={submit} className="hp-form">
                    <div className="hp-field-row">
                        <div className="hp-field"><label htmlFor="season-name">שם הפרי</label><InputText id="season-name" value={form.displayName} onChange={(event) => updateField('displayName', event.target.value)} placeholder="למשל מנגו" required /></div>
                        <div className="hp-field"><label htmlFor="season-key">מזהה (fruitKey)</label><InputText id="season-key" value={form.fruitKey} onChange={(event) => updateField('fruitKey', event.target.value)} placeholder="למשל mango" required dir="ltr" /></div>
                    </div>
                    <div className="hp-field-row">
                        <div className="hp-field"><label htmlFor="season-from">מתאריך</label><Calendar inputId="season-from" value={form.validFrom} onChange={(event) => updateField('validFrom', event.value)} dateFormat="yy-mm-dd" showIcon required /></div>
                        <div className="hp-field"><label htmlFor="season-until">עד תאריך</label><Calendar inputId="season-until" value={form.validUntil} onChange={(event) => updateField('validUntil', event.value)} dateFormat="yy-mm-dd" showIcon required /></div>
                    </div>
                    <div className="hp-field-row">
                        <div className="hp-field"><label htmlFor="season-status">סטטוס</label><Dropdown inputId="season-status" value={form.status} options={statuses} onChange={(event) => updateField('status', event.value)} /></div>
                        {form.status === 'premium' && <div className="hp-field"><label htmlFor="season-price">תוספת מחיר</label><InputNumber inputId="season-price" value={form.priceAdjustment} onValueChange={(event) => updateField('priceAdjustment', event.value)} mode="currency" currency="ILS" locale="he-IL" min={0} /></div>}
                    </div>
                    <div className="hp-field"><label htmlFor="season-message">הודעה ללקוח</label><InputText id="season-message" value={form.customerMessage} onChange={(event) => updateField('customerMessage', event.target.value)} /></div>
                    <div className="hp-field"><label htmlFor="season-note">הערה פנימית</label><InputTextarea id="season-note" value={form.internalNote} onChange={(event) => updateField('internalNote', event.target.value)} rows={3} /></div>
                    <div className="hp-form-actions"><Button type="submit" className="hp-btn-dark" label={isCreating || isUpdating ? 'שומר...' : editingId ? 'עדכון תקופה' : 'שמירת תקופה'} loading={isCreating || isUpdating} /><Button type="button" label="ניקוי" className="p-button-text" onClick={() => { setForm(createEmptyForm()); setEditingId(null) }} /></div>
                </form>
            </section>
            <section className="hp-card hp-card-pad">
                <h2 className="hp-section-title">תצוגה לפי תאריך</h2>
                <div className="hp-field"><label htmlFor="season-preview">תאריך</label><Calendar inputId="season-preview" value={previewDate} onChange={(event) => setPreviewDate(event.value)} dateFormat="yy-mm-dd" showIcon /></div>
                <ul className="season-preview-list">{Array.from(activePreview.values()).map((season) => <li key={season.fruitKey}><span>{season.displayName}</span><span className="season-status"><Tag value={statusLabels[season.status]} severity={season.status === 'premium' ? 'warning' : season.status === 'available' ? 'success' : 'danger'} /> {season.status === 'premium' && <span className="hp-muted">+{season.priceAdjustment} ₪</span>}</span></li>)}</ul>
                {preview.length === 0 && <p className="hp-empty">אין הגדרות פעילות בתאריך זה</p>}
            </section>
        </div>
        <section className="hp-card hp-card-pad season-all">
            <h2 className="hp-section-title">כל התקופות</h2>
            {isLoading ? <p className="hp-empty">טוען...</p> : isError ? <Button label="נסה שוב" onClick={refetch} /> : seasons.map((season) => <div key={season._id} className={`season-row${season.active ? '' : ' is-cancelled'}`}><div><strong>{season.displayName}</strong><small className="hp-muted" dir="ltr">{season.fruitKey}</small></div><span className="season-dates">{new Date(season.validFrom).toLocaleDateString('he-IL')} – {new Date(season.validUntil).toLocaleDateString('he-IL')}</span><span className="season-status"><Tag value={statusLabels[season.status]} severity={season.status === 'premium' ? 'warning' : season.status === 'available' ? 'success' : 'danger'} /> {season.status === 'premium' && <span className="hp-muted">+{season.priceAdjustment} ₪</span>} {!season.active && <span className="hp-muted">(מבוטל)</span>}</span><div className="season-actions"><Button icon="pi pi-pencil" rounded text onClick={() => startEdit(season)} tooltip="עריכה" aria-label="עריכה" /><Button icon="pi pi-ban" rounded text severity="danger" disabled={!season.active} onClick={() => cancel(season)} tooltip="ביטול תקופה" aria-label="ביטול תקופה" /></div></div>)}
        </section>
    </div>
}

export default SeasonManagementPage