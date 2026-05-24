# Load Balancer Lab

Минимальный стенд для экспериментов с балансировкой нагрузки:

- NGINX как reverse proxy и load balancer.
- Два Express.js микросервиса: `catalog-service` и `orders-service`.
- По два экземпляра каждого микросервиса.
- Locust для генерации нагрузки.
- Elasticsearch, Logstash и Kibana для сбора и просмотра логов.

## Первый запуск

Первый раз соберите образы и поднимите весь стенд:

```bash
docker compose up --build -d
```

После этого можно переключать режимы без пересборки образов:

```bash
./start-active-active.sh
./start-active-passive.sh
```

Скрипты используют `--no-build`, поэтому подходят для случая, когда образы уже собраны.

## Адреса

- NGINX: http://localhost:8080
- Locust UI: http://localhost:8089
- Kibana: http://localhost:5601
- Elasticsearch: http://localhost:9200

В Locust host должен быть:

```text
http://nginx
```

## Сервисы

В стенде запускаются четыре экземпляра приложений:

- `catalog-service-a`
- `catalog-service-b`
- `orders-service-a`
- `orders-service-b`

Основные маршруты:

- `/` балансируется между всеми живыми экземплярами.
- `/products` балансируется только между экземплярами `catalog-service`.
- `/orders` балансируется только между экземплярами `orders-service`.
- `/health` отвечает сам NGINX, без проксирования в микросервисы.

У Express-сервисов тоже есть свои `/health`, но текущий внешний маршрут `/health` перехватывается NGINX.

## Режимы Балансировки

Active-active:

```bash
./start-active-active.sh
```

В этом режиме оба экземпляра каждого микросервиса получают трафик. Конфиг upstream:

```text
nginx/upstreams.active-active.conf
```

Active-passive:

```bash
./start-active-passive.sh
```

В этом режиме `catalog-service-a` и `orders-service-a` основные, а `catalog-service-b` и `orders-service-b` помечены как `backup`. Backup-экземпляры получают трафик только если основной экземпляр недоступен. Конфиг upstream:

```text
nginx/upstreams.active-passive.conf
```

Override-файл для active-passive:

```text
docker-compose.active-passive.yml
```

Он не описывает весь стенд заново, а только подменяет upstream-конфиг NGINX.

## Ручное Отключение Экземпляров

Остановить один экземпляр:

```bash
docker compose stop catalog-service-b
```

Вернуть обратно:

```bash
docker compose start catalog-service-b
```

То же самое можно делать с:

- `catalog-service-a`
- `catalog-service-b`
- `orders-service-a`
- `orders-service-b`

Лучше использовать `docker compose stop/start`, а не `docker stop`, чтобы управление стендом оставалось в Compose.

NGINX использует Docker DNS resolver `127.0.0.11` и динамическое обновление upstream-адресов. Если контейнер был пересоздан или конфиг менялся вручную, можно перечитать конфиг:

```bash
docker compose exec nginx nginx -s reload
```

## Как Увидеть Перераспределение Нагрузки

Если остановить `catalog-service-b`, заметный рост надо искать не на общем графике всех контейнеров, а по catalog-трафику:

```text
app.event: "http_request" and app.service: "catalog-service" and app.path: "/products"
```

Разбейте визуализацию по полю:

```text
app.instance
```

До остановки `catalog-service-b` должно быть примерно:

```text
catalog-a ~50%
catalog-b ~50%
```

После остановки `catalog-service-b`:

```text
catalog-a ~100%
catalog-b 0%
```

Для `orders-service` аналогично смотрите `/orders`.

Важно: общий `/` балансируется между всеми живыми экземплярами, поэтому при остановке `catalog-service-b` его доля перераспределяется не только на `catalog-service-a`, но и на `orders-service-a` / `orders-service-b`.

## Locust

Сценарий нагрузки находится здесь:

```text
locust/locustfile.py
```

Текущие веса задач:

- `/` - 4
- `/products` - 2
- `/orders` - 2
- `/health` - 1

Если нужно явно увидеть, как `catalog-service-a` берет нагрузку после отключения `catalog-service-b`, увеличьте вес `/products` и перезапустите Locust:

```bash
docker compose restart locust
```

## ELK

Логи идут так:

```text
container stdout -> Docker GELF logging driver -> Logstash -> Elasticsearch -> Kibana
```

Logstash принимает GELF на UDP `12201` и пишет документы в индекс:

```text
load-balancer-logs-*
```

В Kibana создайте Data View:

```text
load-balancer-logs-*
```

Полезные поля:

- `app.event`
- `app.service`
- `app.instance`
- `app.path`
- `app.status`
- `app.response_time_ms`
- `app.request_time`
- `app.upstream_addr`
- `app.upstream_status`
- `container`

## Особенности NGINX

В этом стенде используются пассивные health checks NGINX open source. NGINX понимает, что upstream недоступен, после неудачной попытки запроса.

Поэтому сразу после остановки контейнера в логах может появиться запись вроде:

```text
upstream_status: "502, 200"
```

Это значит: первая попытка попала в недоступный upstream, затем NGINX повторил запрос на живой экземпляр и клиент получил успешный ответ.

Чтобы failover был быстрее, в `nginx.conf` настроены:

- `proxy_connect_timeout 200ms`
- `proxy_next_upstream error timeout http_502 http_503 http_504`
- `proxy_next_upstream_tries 3`

## Остановка Стенда

Остановить контейнеры:

```bash
docker compose down
```

Остановить и удалить данные Elasticsearch:

```bash
docker compose down -v
```
