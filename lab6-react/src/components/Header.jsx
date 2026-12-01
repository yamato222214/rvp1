import React from 'react';

export default function Header({ currency, setCurrency, user, onOpenAuth, onOpenDeals, onPublish, onSignOut }) {
  return (
    <header className="app-header">
      <div className="container header-flex">
        <div className="brand">GameDeal</div>
        <div className="chips-row">
          <label htmlFor="curr">Валюта</label>
          <select id="curr" className="select-input" value={currency} onChange={e => setCurrency(e.target.value)}>
            <option value="rub">₽ Рубли</option>
            <option value="usd">$ Доллары</option>
            <option value="eur">€ Евро</option>
          </select>
          {user ? <>
            <span>{user.username} · {user.balance.toLocaleString('ru-RU')} ₽</span>
            {['seller', 'admin'].includes(user.role) && (
              <button className="btn btn-outline" onClick={onPublish}>Выставить лот</button>
            )}
            <button className="btn btn-primary" onClick={onOpenDeals}>Мои сделки</button>
            <button className="btn btn-outline" onClick={onSignOut}>Выйти</button>
          </> : <>
            <button className="btn btn-outline" onClick={() => onOpenAuth('login')}>Войти</button>
            <button className="btn btn-primary" onClick={() => onOpenAuth('register')}>Регистрация</button>
          </>}
        </div>
      </div>
    </header>
  );
}
