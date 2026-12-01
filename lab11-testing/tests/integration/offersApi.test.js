import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// Тестирование логики API фильтрации и каталога
const mockCatalog = [
  { id: 1, game: 'dota2', category: 'accounts', title: 'Аккаунт MMR 8000', price: 15000, rating: 4.9 },
  { id: 2, game: 'dota2', category: 'skins', title: 'Arcana Phantom Assassin', price: 2500, rating: 5.0 },
  { id: 3, game: 'cs2', category: 'skins', title: 'Нож-бабочка Градиент', price: 45000, rating: 4.95 },
  { id: 4, game: 'rust', category: 'gold', title: 'Склад ресурсов 50к', price: 1200, rating: 4.8 }
];

function filterOffers(items, { game, category, search, sort }) {
  let list = [...items];

  if (game && game !== 'all') {
    list = list.filter(i => i.game.toLowerCase() === game.toLowerCase());
  }
  if (category && category !== 'all') {
    list = list.filter(i => i.category.toLowerCase() === category.toLowerCase());
  }
  if (search) {
    const q = search.toLowerCase().trim();
    list = list.filter(i => i.title.toLowerCase().includes(q));
  }

  if (sort === 'price-asc') {
    list.sort((a, b) => a.price - b.price);
  } else if (sort === 'price-desc') {
    list.sort((a, b) => b.price - a.price);
  }

  return list;
}

describe('Интеграционные тесты каталога лотов (Catalog & Filter Suite)', () => {
  it('TC-CAT-01: Фильтрация по конкретной дисциплине', () => {
    const dotaOffers = filterOffers(mockCatalog, { game: 'dota2' });
    assert.equal(dotaOffers.length, 2);
    assert.ok(dotaOffers.every(o => o.game === 'dota2'));
  });

  it('TC-CAT-02: Регистронезависимый поиск лотов', () => {
    const foundUpper = filterOffers(mockCatalog, { search: 'ARCANA' });
    const foundLower = filterOffers(mockCatalog, { search: 'arcana' });
    assert.equal(foundUpper.length, 1);
    assert.equal(foundLower.length, 1);
    assert.equal(foundUpper[0].id, 2);
  });

  it('TC-CAT-03: Сортировка по возрастанию и убыванию цены', () => {
    const asc = filterOffers(mockCatalog, { sort: 'price-asc' });
    assert.equal(asc[0].price, 1200); // Самый дешевый
    assert.equal(asc[asc.length - 1].price, 45000); // Самый дорогой

    const desc = filterOffers(mockCatalog, { sort: 'price-desc' });
    assert.equal(desc[0].price, 45000);
    assert.equal(desc[desc.length - 1].price, 1200);
  });
});
