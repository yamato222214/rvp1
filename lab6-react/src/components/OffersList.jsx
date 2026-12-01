import React from 'react';
import OfferCard from './OfferCard';

export default function OffersList({ offers, formatPrice, onBuy }) {
  if (offers.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--surface-dark)', borderRadius: '10px' }}>
        <h3 style={{ marginBottom: '8px' }}>Ничего не найдено</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Попробуйте изменить поисковый запрос или фильтр категорий.</p>
      </div>
    );
  }

  return (
    <section className="offers-grid">
      {offers.map((item) => (
        <OfferCard
          key={item.id}
          item={item}
          formatPrice={formatPrice}
          onBuy={onBuy}
        />
      ))}
    </section>
  );
}
