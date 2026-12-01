import React from 'react';

export const categories = [
  ['all', 'Все предложения'],
  ['accounts', 'Аккаунты'],
  ['skins', 'Скины и Арканы'],
  ['boost', 'Буст MMR'],
  ['gold', 'Золото и ресурсы'],
  ['coaching', 'Обучение']
];

export default function FilterBar({
  searchQuery, setSearchQuery, selectedCategory, setSelectedCategory,
  games, game, setGame, sortBy, setSortBy, itemsCount
}) {
  return (
    <div className="filter-box">
      <div className="filter-top">
        <input type="search" className="search-input" aria-label="Поиск лотов"
          placeholder="Название, игра или продавец" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
        <select className="select-input" aria-label="Игра" value={game} onChange={e => setGame(e.target.value)}>
          <option value="all">Все игры</option>
          {games.map(item => <option key={item.slug} value={item.slug}>{item.title}</option>)}
        </select>
        <select className="select-input" aria-label="Сортировка" value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="default">По умолчанию</option>
          <option value="price-asc">Сначала дешевле</option>
          <option value="price-desc">Сначала дороже</option>
          <option value="rating">По рейтингу продавца</option>
        </select>
      </div>
      <div className="chips-row">
        {categories.map(([id, label]) => (
          <button key={id} aria-pressed={selectedCategory === id}
            className={`chip-btn ${selectedCategory === id ? 'active' : ''}`}
            onClick={() => setSelectedCategory(id)}>{label}</button>
        ))}
      </div>
      <p>Найдено актуальных лотов: <strong>{itemsCount}</strong></p>
    </div>
  );
}
