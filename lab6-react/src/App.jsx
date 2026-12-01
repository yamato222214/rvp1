import React, { useEffect, useState } from 'react';
import Header from './components/Header';
import HeroSlider from './components/HeroSlider';
import FilterBar from './components/FilterBar';
import OffersList from './components/OffersList';
import EscrowModal from './components/EscrowModal';
import AuthModal from './components/AuthModal';
import DealsPanel from './components/DealsPanel';
import PublishOfferModal from './components/PublishOfferModal';
import Footer from './components/Footer';
import { currencyRates } from './data/catalogSettings';
import { api } from './api';

export default function App() {
  const [catalog, setCatalog] = useState({ data: [], total: 0, pages: 1 });
  const [games, setGames] = useState([]);
  const [game, setGame] = useState('all');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('default');
  const [page, setPage] = useState(1);
  const [currency, setCurrency] = useState('rub');
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedLot, setSelectedLot] = useState(null);
  const [authModal, setAuthModal] = useState(null);
  const [session, setSession] = useState(null);
  const [showDeals, setShowDeals] = useState(false);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api('/games', { signal: controller.signal }).then(result => setGames(result.data)).catch(error => {
      if (!controller.signal.aborted) setError(error.message);
    });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ game, category, search, sort, page, limit: 12 });
    const timer = setTimeout(async () => {
      try {
        const result = await api(`/offers?${params}`, { signal: controller.signal });
        if (result.pages < page) setPage(result.pages);
        setCatalog(result);
      } catch (error) {
        if (!controller.signal.aborted) setError(error.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [game, category, search, sort, page, revision]);

  function changeFilter(setValue) {
    return value => {
      setValue(value);
      setPage(1);
    };
  }

  function refreshCatalog() {
    setRevision(value => value + 1);
  }

  function formatPrice(rub) {
    const { rate, symbol } = currencyRates[currency];
    return currency === 'rub'
      ? `${rub.toLocaleString('ru-RU')} ₽`
      : `${symbol} ${Math.round(rub * rate).toLocaleString('en-US')}`;
  }

  async function reserve(deliveryContact) {
    const result = await api('/deals', {
      method: 'POST', token: session.token, body: { offerId: selectedLot.id, deliveryContact }
    });
    setSession(current => current && ({ ...current, user: { ...current.user, balance: result.remainingBalance } }));
    setNotice(`Сделка № ${result.deal.id} создана. Средства зарезервированы.`);
    setSelectedLot(null);
    setShowDeals(true);
    refreshCatalog();
  }

  function chooseLot(lot) {
    if (session?.user.id === lot.sellerId) return setNotice('Этот лот выставлен вами.');
    if (session) setSelectedLot(lot);
    else setAuthModal('login');
  }

  function signOut() {
    setSession(null);
    setNotice('');
    setShowDeals(false);
    setPublishing(false);
  }

  return (
    <div>
      <Header
        currency={currency} setCurrency={setCurrency} user={session?.user}
        onOpenAuth={setAuthModal}
        onOpenDeals={() => setShowDeals(value => !value)} onSignOut={signOut}
        onPublish={() => setPublishing(true)}
      />
      <main className="container">
        {notice && <p role="status">{notice}</p>}
        {session && showDeals && (
          <DealsPanel key={revision} session={session} formatPrice={formatPrice}
            onChange={refreshCatalog} onClose={() => setShowDeals(false)} />
        )}
        <HeroSlider onSelectPromo={promo => { setSearch(''); changeFilter(setCategory)(promo.category); }} />
        <FilterBar searchQuery={search} setSearchQuery={changeFilter(setSearch)}
          selectedCategory={category} setSelectedCategory={changeFilter(setCategory)}
          games={games} game={game} setGame={changeFilter(setGame)}
          sortBy={sort} setSortBy={changeFilter(setSort)} itemsCount={catalog.total} />
        {error ? <p role="alert">{error} <button className="btn btn-outline" onClick={refreshCatalog}>Повторить</button></p>
          : loading ? <p role="status">Загрузка лотов…</p>
            : <OffersList offers={catalog.data} formatPrice={formatPrice} onBuy={chooseLot} />}
        {!error && catalog.pages > 1 && (
          <nav className="chips-row" aria-label="Страницы каталога">
            <button className="btn btn-outline" disabled={loading || page === 1} onClick={() => setPage(page - 1)}>Назад</button>
            <span>{page} из {catalog.pages}</span>
            <button className="btn btn-outline" disabled={loading || page >= catalog.pages} onClick={() => setPage(page + 1)}>Далее</button>
          </nav>
        )}
      </main>
      {selectedLot && <EscrowModal lot={selectedLot} formatPrice={formatPrice} onConfirm={reserve} onClose={() => setSelectedLot(null)} />}
      {publishing && session && (
        <PublishOfferModal games={games} token={session.token} onClose={() => setPublishing(false)}
          onPublished={offer => {
            setPublishing(false);
            setSearch(offer.title);
            setGame(offer.game);
            setCategory(offer.category);
            setSort('default');
            setPage(1);
            setNotice(`Лот «${offer.title}» опубликован.`);
            refreshCatalog();
          }} />
      )}
      {authModal && <AuthModal initialTab={authModal} onClose={() => setAuthModal(null)} onAuth={result => {
        setSession(result);
        setAuthModal(null);
        setNotice('');
      }} />}
      <Footer />
    </div>
  );
}
