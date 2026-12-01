import React from 'react';

export default function OfferCard({ item, formatPrice, onBuy }) {
  return (
    <article className="card-item">
      <div style={{ marginBottom: '12px', overflow: 'hidden', borderRadius: '6px', border: '1px solid var(--border-dark)' }}>
        <img
          src={`/images/games/${item.game}.jpg`}
          alt={item.gameTitle}
          style={{ width: '100%', height: '115px', objectFit: 'cover', display: 'block' }}
        />
      </div>

      <div className="card-top">
        <span className={`badge badge-${item.game}`}>{item.gameTitle}</span>
        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{item.categoryName}</span>
      </div>

      <h3 className="card-title">{item.title}</h3>
      <p className="card-desc">{item.description}</p>

      <div className="card-seller">
        <span>{item.seller}</span>
        <span style={{ color: 'var(--warning)' }}>★ {item.sellerRating.toFixed(1)} ({item.reviewsCount})</span>
      </div>

      <div className="card-bottom">
        <span className="card-price">{formatPrice(item.priceRub)}</span>
        <button className="btn btn-primary" onClick={() => onBuy(item)}>
          Купить
        </button>
      </div>
    </article>
  );
}
