import React, { useState } from 'react';
import { api } from '../api';
import { calculatePasswordStrength } from '../passwordStrength';

export default function AuthModal({ initialTab, onClose, onAuth }) {
  const [mode, setMode] = useState(initialTab);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const registering = mode === 'register';
  const strengths = { too_short: 'короткий пароль', weak: 'низкая', medium: 'средняя', strong: 'высокая' };
  const strength = strengths[calculatePasswordStrength(password)];

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setPending(true);
    try {
      onAuth(await api(`/auth/${mode}`, { method: 'POST', body: fields }));
    } catch (error) {
      setError(error.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="modal-overlay">
      <section className="modal-box" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <h2 id="auth-title">{registering ? 'Регистрация' : 'Вход'}</h2>
        <form className="dialog-form" onSubmit={submit}>
          {registering && <label>Имя пользователя
            <input name="username" className="search-input" autoComplete="username"
              pattern="[a-zA-Z0-9_]{3,16}" title="3–16 латинских букв, цифр или знаков подчёркивания" required />
          </label>}
          <label>Email
            <input name="email" type="email" className="search-input" autoComplete="email" maxLength={120} required />
          </label>
          <label>Пароль
            <input name="password" type="password" className="search-input" value={password}
              onChange={event => setPassword(event.target.value)} minLength={registering ? 8 : undefined}
              maxLength={128} autoComplete={registering ? 'new-password' : 'current-password'} required />
          </label>
          {registering && <>
            <label>Тип аккаунта
              <select name="role" className="select-input">
                <option value="buyer">Покупатель</option>
                <option value="seller">Продавец</option>
              </select>
            </label>
            <p>Надёжность пароля: {strength}</p>
            <label>
              <input name="acceptRules" type="checkbox" required /> Принимаю правила безопасных сделок
            </label>
            <details>
              <summary>Правила безопасных сделок</summary>
              <p>Используйте учебный баланс. Подтверждайте получение только после передачи товара. Не передавайте пароль или платёжные данные через поле контакта.</p>
            </details>
          </>}
          {error && <p role="alert">{error}</p>}
          <div className="chips-row">
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {registering ? 'Зарегистрироваться' : 'Войти'}
            </button>
            <button type="button" className="btn btn-outline" disabled={pending} onClick={() => {
              setMode(registering ? 'login' : 'register');
              setError('');
            }}>{registering ? 'Уже есть аккаунт' : 'Создать аккаунт'}</button>
            <button type="button" className="btn btn-outline" disabled={pending} onClick={onClose}>Закрыть</button>
          </div>
        </form>
      </section>
    </div>
  );
}
