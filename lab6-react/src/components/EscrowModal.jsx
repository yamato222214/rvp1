import React, { useState } from 'react';

export default function EscrowModal({ lot, formatPrice, onClose, onConfirm }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    const contact = new FormData(event.currentTarget).get('contact');
    setLoading(true);
    setError('');
    try {
      await onConfirm(contact);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay">
      <section className="modal-box" role="dialog" aria-modal="true" aria-labelledby="escrow-title">
        <h2 id="escrow-title">Оформление сделки</h2>
        <h3>{lot.title}</h3>
        <p>{lot.description}</p>
        <p>Продавец: {lot.seller} · ★ {lot.sellerRating.toFixed(1)}</p>
        <p>К резервированию: <strong>{formatPrice(lot.priceRub)}</strong></p>
        <form className="dialog-form" onSubmit={submit}>
          <label>Контакт для передачи товара
            <input className="search-input" name="contact" required maxLength={255} />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="chips-row">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={loading}>Отмена</button>
            <button className="btn btn-primary" disabled={loading}>
              {loading ? 'Резервирование…' : 'Оплатить с гарантией'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
