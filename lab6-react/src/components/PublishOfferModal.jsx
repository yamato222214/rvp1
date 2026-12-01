import React, { useState } from 'react';
import { api } from '../api';
import { categories } from './FilterBar';

export default function PublishOfferModal({ games, token, onPublished, onClose }) {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError('');
    try {
      const { data } = await api('/offers', { method: 'POST', token, body });
      onPublished(data);
    } catch (error) {
      setError(error.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="modal-overlay">
      <section className="modal-box" role="dialog" aria-modal="true" aria-labelledby="offer-title">
        <h2 id="offer-title">Выставить лот</h2>
        <form className="dialog-form" onSubmit={submit}>
          <label>Игра
            <select name="game" className="select-input" required defaultValue="">
              <option value="" disabled>Выберите игру</option>
              {games.map(game => <option key={game.slug} value={game.slug}>{game.title}</option>)}
            </select>
          </label>
          <label>Категория
            <select name="category" className="select-input" required defaultValue="">
              <option value="" disabled>Выберите категорию</option>
              {categories.slice(1).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          <label>Название
            <input name="title" className="search-input" required maxLength={150} />
          </label>
          <label>Описание
            <textarea name="description" className="search-input" rows={3} />
          </label>
          <label>Цена в рублях
            <input name="priceRub" className="search-input" type="number" step="0.01" min="0.01" max="500000" required />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="chips-row">
            <button type="submit" className="btn btn-primary" disabled={pending || !games.length}>Опубликовать</button>
            <button type="button" className="btn btn-outline" disabled={pending} onClick={onClose}>Закрыть</button>
          </div>
        </form>
      </section>
    </div>
  );
}
