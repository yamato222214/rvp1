import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// Имитация бизнес-логики сервиса безопасных сделок
class EscrowService {
  constructor() {
    this.deals = [];
    this.offers = [
      { id: 1, title: 'Arcana PA', price: 2500, status: 'active', sellerId: 10 },
      { id: 2, title: 'Butterfly Fade', price: 45000, status: 'active', sellerId: 20 }
    ];
    this.users = [
      { id: 1, username: 'RichBuyer', balance: 50000 },
      { id: 2, username: 'PoorBuyer', balance: 500 },
      { id: 10, username: 'SellerOne', balance: 1000 }
    ];
  }

  createDeal(buyerId, offerId, deliveryContact) {
    const buyer = this.users.find(u => u.id === buyerId);
    const offer = this.offers.find(o => o.id === offerId);

    if (!buyer) throw new Error('Покупатель не найден');
    if (!offer) throw new Error('Лот не найден');
    if (offer.status !== 'active') throw new Error('Лот уже зарезервирован');
    if (buyer.balance < offer.price) {
      throw new Error(`Недостаточно средств на балансе. Требуется: ${offer.price}, на балансе: ${buyer.balance}`);
    }

    // Депонирование
    buyer.balance -= offer.price;
    offer.status = 'reserved';

    const deal = {
      id: this.deals.length + 1,
      buyerId,
      sellerId: offer.sellerId,
      offerId,
      amount: offer.price,
      status: 'escrow_locked',
      deliveryContact
    };
    this.deals.push(deal);
    return deal;
  }

  confirmDelivery(dealId) {
    const deal = this.deals.find(d => d.id === dealId);
    if (!deal) throw new Error('Сделка не найдена');
    if (deal.status !== 'escrow_locked') throw new Error('Некорректный статус сделки');

    const seller = this.users.find(u => u.id === deal.sellerId);
    const offer = this.offers.find(o => o.id === deal.offerId);

    // Начисление продавцу (за вычетом 5% комиссии)
    const commission = Math.round(deal.amount * 0.05);
    const payout = deal.amount - commission;
    seller.balance += payout;

    deal.status = 'completed';
    offer.status = 'sold';
    return { deal, payout, commission };
  }
}

describe('Сквозное тестирование бизнес-процесса эскроу-сделки (Escrow Lifecycle)', () => {
  it('TC-ESCROW-01: Отказ в открытии сделки при дефиците баланса', () => {
    const service = new EscrowService();
    assert.throws(() => {
      service.createDeal(2, 1, 'steam_trade'); // У PoorBuyer всего 500 руб., лот 2500 руб.
    }, /Недостаточно средств/);

    // Проверяем, что лот остался активным
    assert.equal(service.offers[0].status, 'active');
  });

  it('TC-ESCROW-02: Успешное депонирование средств и смена статуса лота', () => {
    const service = new EscrowService();
    const deal = service.createDeal(1, 1, 'https://steamcommunity.com/tradeoffer/123');

    assert.equal(deal.status, 'escrow_locked');
    assert.equal(deal.amount, 2500);
    assert.equal(service.users.find(u => u.id === 1).balance, 47500); // 50000 - 2500
    assert.equal(service.offers[0].status, 'reserved');
  });

  it('TC-ESCROW-04: Завершение сделки, выплата продавцу и присвоение статуса sold', () => {
    const service = new EscrowService();
    const deal = service.createDeal(1, 1, 'steam_trade');
    const completion = service.confirmDelivery(deal.id);

    assert.equal(completion.deal.status, 'completed');
    assert.equal(service.offers[0].status, 'sold');
    // Продавец получил 2500 - 125 (5%) = 2375 + исходные 1000 = 3375
    assert.equal(service.users.find(u => u.id === 10).balance, 3375);
  });
});
