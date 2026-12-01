-- ====================================================================
-- GameDeal Marketplace — Начальное заполнение базы данных (Seeds)
-- ====================================================================

-- Пользователи
INSERT INTO users (id, username, email, password_hash, role, balance, rating, reviews_count) VALUES
(1, 'ProPlayer123', 'pro@gamedeal.ru', '$2a$10$X8O0v09vH/mockHashImmortalSeller', 'seller', 42500.00, 4.90, 48),
(2, 'SkinKing_CS', 'skins@gamedeal.ru', '$2a$10$X8O0v09vH/mockHashKnifeTrader', 'seller', 89000.00, 4.95, 76),
(3, 'BuyerOne', 'buyer@gamedeal.ru', '$2a$10$X8O0v09vH/mockHashRegularBuyer', 'user', 20000.00, 5.00, 12),
(4, 'AdminMaster', 'admin@gamedeal.ru', '$2a$10$X8O0v09vH/mockHashSuperAdmin', 'admin', 150000.00, 5.00, 0)
ON CONFLICT (id) DO NOTHING;

-- Лоты
INSERT INTO offers (id, seller_id, game_id, category_id, title, description, price_rub, status, views_count) VALUES
(1, 1, 1, 1, 'Аккаунт MMR 8000 (Immortal топ-1000)', 'Родная почта, 12000 порядочности, 1-е письмо с чеками, без VAC и скрытого пула.', 15000.00, 'active', 342),
(2, 1, 1, 2, 'Arcana Phantom Assassin (Manifold Paradox Lv.3)', 'Все стили разблокированы (100+ побед), чистый предмет с моментальным обменом в Steam.', 2500.00, 'active', 512),
(3, 2, 2, 2, 'Нож-бабочка | Градиент (Прямо с завода)', 'Fade 98%, Float 0.012. Передача моментально через Steam Trade Offer.', 45000.00, 'active', 1280),
(4, 1, 1, 3, 'Калибровка и буст MMR от 2000 до 4500', 'Подъем ранга бустером уровня топ-300 Европы. До 300 MMR в день, оффлайн режим.', 1800.00, 'active', 190),
(5, 2, 3, 4, 'Склад ресурсов: 50к серы, 100к металла', 'Передача на серверах Facepunch EU, безопасный трейд в мирной зоне Outpost.', 1200.00, 'active', 84),
(6, 1, 4, 4, '1 000 000 Золота (The War Within)', 'Сервер Гордунни / Ревущий фьорд (Орда / Альянс). Передача через гильд-банк или аукцион.', 2800.00, 'active', 420),
(7, 1, 1, 2, 'Проданный предмет (пример)', 'История демонстрационной сделки.', 2500.00, 'sold', 10)
ON CONFLICT (id) DO NOTHING;

-- Сделки через гаранта
INSERT INTO deals (id, offer_id, buyer_id, seller_id, amount, status, delivery_contact) VALUES
(101, 7, 3, 1, 2500.00, 'completed', 'Демонстрационная сделка')
ON CONFLICT (id) DO NOTHING;

-- Отзыв
INSERT INTO reviews (id, deal_id, author_id, target_user_id, rating, comment) VALUES
(1, 101, 3, 1, 5, 'Отличный продавец, моментально передал предмет после блокировки средств гарантом!')
ON CONFLICT (id) DO NOTHING;

-- Начальные записи имеют явные ID. Синхронизируем последовательности для новых записей.
DO $$
DECLARE
    table_name TEXT;
    next_id BIGINT;
BEGIN
    FOREACH table_name IN ARRAY ARRAY['users', 'games', 'categories', 'offers', 'deals', 'reviews']
    LOOP
        EXECUTE format('SELECT COALESCE(MAX(id), 0) + 1 FROM %I', table_name) INTO next_id;
        EXECUTE format('ALTER SEQUENCE %I RESTART WITH %s', table_name || '_id_seq', next_id);
    END LOOP;
END $$;