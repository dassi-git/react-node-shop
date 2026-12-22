import React, { useState } from 'react';
import { useGetAllProductQuery } from './productSlice';
import { useCreateBundleMutation } from './bundleSlice';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { InputNumber } from 'primereact/inputnumber';
import { MultiSelect } from 'primereact/multiselect';

const BundleManager = () => {
  const { data: products = [] } = useGetAllProductQuery();
  const [createBundle, { isLoading }] = useCreateBundleMutation();

  const [form, setForm] = useState({
    title: '',
    description: '',
    discountPercent: 10,
    productIds: []
  });

  const handleSubmit = async () => {
    if (!form.title || form.productIds.length === 0) return;

    await createBundle({
      title: form.title,
      description: form.description,
      discountPercent: form.discountPercent,
      productIds: form.productIds
    });

    setForm({
      title: '',
      description: '',
      discountPercent: 10,
      productIds: []
    });
  };

  return (
    <div className="hp-page hp-page--narrow">
      <header className="hp-page-head">
        <div>
          <span className="hp-eyebrow">ניהול</span>
          <h1 className="hp-page-title">חבילות מוצרים</h1>
          <p className="hp-page-sub">חבילה מצרפת כמה מוצרים בהנחה, ומוצגת ללקוחות בעמוד המוצר.</p>
        </div>
      </header>
      <section className="hp-card hp-card-pad">
        <h2 className="hp-section-title">חבילה חדשה</h2>
        <div className="hp-form">
          <div className="hp-field">
            <label htmlFor="bundle-title">שם החבילה</label>
            <InputText id="bundle-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="hp-field">
            <label htmlFor="bundle-description">תיאור</label>
            <InputText id="bundle-description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="hp-field-row">
            <div className="hp-field">
              <label htmlFor="bundle-discount">אחוז הנחה</label>
              <InputNumber inputId="bundle-discount" value={form.discountPercent} onValueChange={(e) => setForm({ ...form, discountPercent: e.value || 0 })} min={0} max={100} suffix=" %" />
            </div>
          </div>
          <div className="hp-field">
            <label htmlFor="bundle-products">מוצרים בחבילה</label>
            <MultiSelect
              inputId="bundle-products"
              value={form.productIds}
              options={products.map((product) => ({ label: product.name, value: product._id }))}
              onChange={(e) => setForm({ ...form, productIds: e.value })}
              placeholder="בחרו מוצרים"
              display="chip"
            />
          </div>
          <div className="hp-form-actions">
            <Button label={isLoading ? 'שומר...' : 'יצירת חבילה'} icon="pi pi-plus" className="hp-btn-dark" onClick={handleSubmit} disabled={isLoading} />
          </div>
        </div>
      </section>
    </div>
  );
};

export default BundleManager;
