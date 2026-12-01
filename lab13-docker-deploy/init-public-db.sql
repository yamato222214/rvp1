\getenv app_password GAMEDEAL_DB_PASSWORD
\getenv app_database POSTGRES_DB

CREATE ROLE gamedeal_app LOGIN PASSWORD :'app_password';
ALTER DATABASE :"app_database" OWNER TO gamedeal_app;
REVOKE CONNECT ON DATABASE :"app_database" FROM PUBLIC;
