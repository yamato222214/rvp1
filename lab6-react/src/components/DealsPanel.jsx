import React, { useEffect, useState } from 'react';
import { api } from '../api';

const statuses = {
  escrow_locked: 'Средства зарезервированы',
  goods_sent: 'Товар отправлен',
  completed: 'Завершена',
  disputed: 'Открыт спор',
  cancelled: 'Отменена'
};

export default function DealsPanel({ session, formatPrice, onChange, onClose }) {
  const [deals, setDeals] = useState(null);
  const [error, setError] = useState('');
  const [pendingId, setPendingId] = useState(null);
  const { token, user } = session;
  useEffect(() => {
    const controller = new AbortController();
    api('/deals', { token, signal: controller.signal }).then(result => setDeals(result.data)).catch(error => {
      if (!controller.signal.aborted) setError(error.message);
    });
    return () => controller.abort();
  }, [token]);

  async function confirm(id) {
    setPendingId(id);
    setError('');
    try {
      await api(`/deals/${id}/confirm`, { method: 'PATCH', token });
      onChange();
    } catch (error) {
      setError(error.message);
    } finally {
      setPendingId(null);
    }
  }

  return (
    <section className="filter-box" aria-labelledby="deals-title">
      <div className="header-flex">
        <h2 id="deals-title">Мои сделки</h2>
        <button className="btn btn-outline" onClick={onClose}>Закрыть</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!deals && !error && <p role="status">Загрузка сделок…</p>}
      {deals?.length === 0 && <p>У вас пока нет сделок.</p>}
      {deals?.map(deal => (
        <article className="card-item" key={deal.id}>
          <h3>{deal.offerTitle}</h3>
          <p>Сделка № {deal.id} · {formatPrice(deal.amount)} · {statuses[deal.status] || deal.status}</p>
          <p>Передача товара: {deal.deliveryContact}</p>
          {deal.buyerId === user.id && deal.status === 'escrow_locked' && (
            <button className="btn btn-primary" disabled={pendingId !== null} onClick={() => confirm(deal.id)}>
              Подтвердить получение
            </button>
          )}
        </article>
      ))}
    </section>
  );
}
