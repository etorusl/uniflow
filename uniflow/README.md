# UniFlow для Android

UniFlow объединяет расписание, дедлайны и совместную работу студентов. В основе приложения лежат личные планы студента и закрытые группы по предметам.

[Архитектура](docs/architecture.md) · [План разработки](docs/development-plan.md)

## Локальная разработка

Для запуска нужны Node.js 24.22.1, pnpm 11.25.0, Docker Compose, JDK 17 и Android SDK.

```sh
pnpm install --frozen-lockfile
pnpm env:init
pnpm infra:up
pnpm build:server
pnpm db:migrate
pnpm storage:init
pnpm dev
```

Подключите Android с USB-отладкой или откройте эмулятор. В другом терминале выполните `pnpm dev:android`. Metro использует порт 8081, API — 3000.

Регистрация использует email как логин. После входа токен сохраняется в SecureStore. Для восстановления пароля откройте письмо в Mailpit и перейдите по ссылке на Android.

В расписании можно добавить предмет и преподавателя, выбрать семестр, задать чётность занятий и перенести отдельную пару.
