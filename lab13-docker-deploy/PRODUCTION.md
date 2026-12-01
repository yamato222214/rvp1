# GameDeal на публичном сервере

GitHub хранит исходники. Для работы Express и PostgreSQL нужен Linux-сервер с Docker Compose, публичным IP и доступными портами TCP 80 и 443. Укажите IP сервера в DNS-записи домена. После этого Caddy сможет получить и обновлять сертификат HTTPS. [Настройка HTTPS в Caddy](https://caddyserver.com/docs/automatic-https).

В корне клона на сервере создайте файл `.env.production` со следующими переменными:

```dotenv
SITE_DOMAIN=game.example.com
POSTGRES_ADMIN_PASSWORD=
GAMEDEAL_DB_PASSWORD=
SESSION_SIGNING_KEY=
```

Для каждого из трёх секретов отдельно выполните `openssl rand -hex 32` и вставьте результат в соответствующую строку. Укажите свой домен без схемы и пути. Ограничьте доступ к файлу через `chmod 600 .env.production`.

```bash
docker compose --env-file .env.production -p gamedeal-public -f compose.production.yaml up -d --build --wait
docker compose --env-file .env.production -p gamedeal-public -f compose.production.yaml ps
```

Откройте сайт по HTTPS и проверьте `/api/health`. У публичного запуска отдельный том PostgreSQL. На старте в базу загружаются игры и категории, лоты можно создать через аккаунт продавца. Покупки используют учебный баланс.

Наружу опубликованы только порты Caddy. В этой конфигурации PostgreSQL, Express и Nginx доступны внутри сетей Docker. pgAdmin запускается только в локальной конфигурации. API работает под отдельной ролью PostgreSQL без прав суперпользователя. Ограничения входа и регистрации считаются по IP в пределах одного экземпляра API.
