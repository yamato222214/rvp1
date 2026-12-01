BEGIN READ ONLY;

SELECT current_database() AS database_name,
       current_user AS connected_as,
       current_setting('server_version') AS postgres_version;

SELECT 'categories' AS table_name, count(*) AS rows FROM public.categories
UNION ALL SELECT 'deals', count(*) FROM public.deals
UNION ALL SELECT 'games', count(*) FROM public.games
UNION ALL SELECT 'offers', count(*) FROM public.offers
UNION ALL SELECT 'reviews', count(*) FROM public.reviews
UNION ALL SELECT 'users', count(*) FROM public.users
ORDER BY table_name;

SELECT g.title AS game, count(o.id) AS active_offers
FROM public.games g
LEFT JOIN public.offers o ON o.game_id = g.id AND o.status = 'active'
GROUP BY g.id, g.title
ORDER BY g.title;

COMMIT;
