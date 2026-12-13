# Выставочный дневник Винзавода

Дневник посещений и личных заметок о выставках. Вход работает через одноразовую ссылку из письма. Записи хранятся в Supabase с доступом по аккаунту.

[Открыть дневник](https://idskoflr.github.io/winzavod-diary/) · [Запуски GitHub Actions](https://github.com/idskoflr/winzavod-diary/actions/workflows/pages.yml)

## Локальный запуск

Нужны Node.js 24 и pnpm 11. Скопируйте `.env.example` в `.env.local` и заполните URL своего проекта Supabase и публичный ключ. Для нового проекта примените миграцию из `supabase/migrations/`. В Supabase Auth добавьте полный адрес Vite, который выведет `pnpm dev`, в список Redirect URLs.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm build
```

Для браузерной проверки уже опубликованной версии выполните:

```sh
pnpm exec playwright install chromium
pnpm test:smoke
```

По умолчанию тесты открывают этот сайт на GitHub Pages. Для другой сборки укажите полный адрес со слешем в конце в `SMOKE_BASE_URL`. Ошибки и названия тестов видны в терминале и в журнале шага `pnpm test:smoke` в Actions.

## Выпуск

В pull request выполняются локальные тесты и проверочная сборка. Push в `main` запускает те же проверки, затем собирает сайт в `dist` с относительными URL ресурсов и публикует его через GitHub Pages. После выпуска задача `smoke` получает адрес из результата публикации.

В **Settings → Pages** источником должны быть **GitHub Actions**. В окружении `github-pages` разрешена ветка `main`. Сборка читает две переменные окружения, перечисленные в `.env.example`. Используйте публичный ключ Supabase. Адрес проекта на Pages целиком указывается в **Authentication → URL Configuration** в Supabase.

План тестов, ручной сценарий и результаты аудита описаны в [памятке к сдаче](instructions/IDZ2.md).
