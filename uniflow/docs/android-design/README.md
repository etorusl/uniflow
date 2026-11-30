# Проектирование UniFlow для Android

Комплект описывает пользовательские сценарии, интерфейс, архитектуру и API приложения UniFlow для Android.

## Материалы

- [Отчёт Word](deliverables/uniflow-android-design.docx).
- [Отчёт PDF](deliverables/uniflow-android-design.pdf).
- [Отдельный проект Figma](https://www.figma.com/design/G5td2BUaPyTcOFqbkGbQQR): дизайн-система Android и шесть мобильных экранов. Результаты проверки указаны в [figma.json](figma.json).
- [Полный справочник API HTML](api-reference.html) и [Markdown](07-api.md).

Для передачи вне репозитория приложите всю папку `android-design`. Справочник отражает все операции и схемы из `apps/server/openapi.json`. Их количество и контрольная сумма исходного контракта записаны в [индексе API](api-index.json).

## Разделы

1. [Назначение и границы](01-overview.md).
2. [36 алгоритмических Use Case](02-functional.md).
3. [Интерфейс и дизайн-система](03-interface.md).
4. [Архитектура и технологии](04-architecture.md).
5. [База данных и связи](05-database.md).
6. [Аутентификация и авторизация](06-security.md).
7. [Документация API](07-api.md).

## Обновление

После изменения API обновите контракт командой `pnpm api:generate`. Для генерации и проверки материалов нужны Python, Pillow, python-docx, pypdf и LibreOffice. Запускайте команды из корня репозитория.

```sh
python3 docs/android-design/tools/build_design.py
python3 docs/android-design/tools/build_api.py
python3 docs/android-design/tools/build_diagrams.py
python3 docs/android-design/tools/build_report.py
soffice --headless --convert-to pdf --outdir docs/android-design/deliverables docs/android-design/deliverables/uniflow-android-design.docx
python3 docs/android-design/tools/validate_docs.py
```

Если меняется только контракт, можно пропустить `build_design.py` и `build_diagrams.py`. Эти два генератора используют системные шрифты macOS. Генератор макетов создаёт предварительные изображения и код импорта. Он сохраняет проверенные PNG шести экранов без перезаписи и не отправляет изменения в Figma. В `figma-plugin` есть защита от повторного импорта в заполненный файл.

## Проверка результата

`validate_docs.py` сверяет 36 сценариев, покрытие операций и схем OpenAPI, модели Prisma, локальные ссылки и шесть макетов шириной 390 dp. После конвертации проверьте разрывы страниц, таблицы и подписи к иллюстрациям в PDF.
