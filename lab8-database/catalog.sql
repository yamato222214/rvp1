-- Игровые дисциплины
INSERT INTO games (id, slug, title, genre, icon_url) VALUES
(1, 'dota2', 'Dota 2', 'MOBA', '/images/games/dota2.jpg'),
(2, 'cs2', 'Counter-Strike 2', 'Шутер', '/images/games/cs2.jpg'),
(3, 'rust', 'Rust', 'Выживание', '/images/games/rust.jpg'),
(4, 'wow', 'World of Warcraft', 'MMORPG', '/images/games/wow.jpg'),
(5, 'afk-journey', 'AFK Journey', 'RPG / Gacha', '/images/games/afk-journey.jpg'),
(6, 'pvz2', 'Plants vs. Zombies', 'Tower Defense', '/images/games/pvz2.jpg')
ON CONFLICT (id) DO NOTHING;

-- Категории
INSERT INTO categories (id, slug, name, description) VALUES
(1, 'accounts', 'Аккаунты', 'Игровые учетные записи с высоким рейтингом или редкими скинами'),
(2, 'skins', 'Скины и предметы', 'Внутриигровые косметические предметы и инвентарь'),
(3, 'boost', 'Буст рейтинга', 'Прокачка ранга, калибровка и выполнение боевых пропусков'),
(4, 'gold', 'Валюта и ресурсы', 'Игровое золото, сера, металл и ресурсы'),
(5, 'coaching', 'Обучение', 'Персональные тренировки от топовых игроков')
ON CONFLICT (id) DO NOTHING;

ALTER SEQUENCE games_id_seq RESTART WITH 7;
ALTER SEQUENCE categories_id_seq RESTART WITH 6;
