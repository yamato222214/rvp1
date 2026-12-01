import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { isValidUsername, isValidEmail, isValidOfferPrice } from '../../../lab7-server/src/config/validation.js';
import { calculatePasswordStrength } from '../../../lab6-react/src/passwordStrength.js';
describe('Модуль валидации пользовательских данных (Unit Tests)', () => {
  it('TC-AUTH-01: Валидация логина (корректные и некорректные символы)', () => {
    assert.equal(isValidUsername('pro_player26'), true, 'Корректный логин должен проходить проверку');
    assert.equal(isValidUsername('abc'), true, 'Минимум 3 символа допустимо');
    assert.equal(isValidUsername('ab'), false, 'Менее 3 символов недопустимо');
    assert.equal(isValidUsername('gamer!@#$'), false, 'Спецсимволы запрещены');
    assert.equal(isValidUsername(''), false, 'Пустая строка недопустима');
    assert.equal(isValidUsername('very_long_username_exceeding_sixteen'), false, 'Более 16 символов запрещено');
  });

  it('TC-AUTH-02: Валидация формата электронной почты', () => {
    assert.equal(isValidEmail('gamer@gamedeal.ru'), true);
    assert.equal(isValidEmail('player.one+trade@domain.com'), true);
    assert.equal(isValidEmail('plainaddress'), false, 'Email без собаки недопустим');
    assert.equal(isValidEmail('user@domain'), false, 'Email без доменной зоны недопустим');
    assert.equal(isValidEmail('@nodomain.com'), false);
  });

  it('TC-AUTH-03: Анализ надежности пароля', () => {
    assert.equal(calculatePasswordStrength('123'), 'too_short');
    assert.equal(calculatePasswordStrength('password'), 'weak');
    assert.equal(calculatePasswordStrength('pass1234'), 'medium');
    assert.equal(calculatePasswordStrength('P@ssw0rdSecure!'), 'strong');
  });

  it('TC-OFFER-01: Проверка допустимого диапазона цен лота', () => {
    assert.equal(isValidOfferPrice(1500), true);
    assert.equal(isValidOfferPrice(0), false, 'Цена 0 рублей недопустима');
    assert.equal(isValidOfferPrice(-500), false, 'Отрицательная цена недопустима');
    assert.equal(isValidOfferPrice(9999999), false, 'Цена свыше лимита недопустима');
  });
});
