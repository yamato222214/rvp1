import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { calculateEscrowFee } from '../../../lab7-server/src/config/escrow.js';
describe('Модуль расчета комиссий эскроу-гаранта (Unit Tests)', () => {
  it('TC-ESCROW-03a: Расчет стандартной комиссии (5%) для сумм до 5000 руб', () => {
    const res = calculateEscrowFee(2500);
    assert.equal(res.ratePercent, 5);
    assert.equal(res.commission, 125);
    assert.equal(res.sellerPayout, 2375);
    assert.equal(res.commission + res.sellerPayout, 2500);
  });

  it('TC-ESCROW-03b: Расчет средней ставки (3.5%) для сумм от 5000 до 20000 руб', () => {
    const res = calculateEscrowFee(10000);
    assert.equal(res.ratePercent, 3.5);
    assert.equal(res.commission, 350);
    assert.equal(res.sellerPayout, 9650);
  });

  it('TC-ESCROW-03c: Расчет льготной ставки (2.5%) для крупных сделок от 20000 руб', () => {
    const res = calculateEscrowFee(45000);
    assert.equal(res.ratePercent, 2.5);
    assert.equal(res.commission, 1125);
    assert.equal(res.sellerPayout, 43875);
  });

  it('TC-ESCROW-03d: Выброс ошибки при недопустимой сумме', () => {
    assert.throws(() => calculateEscrowFee(0), /положительным числом/);
    assert.throws(() => calculateEscrowFee(-100), /положительным числом/);
  });
});
