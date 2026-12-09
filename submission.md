# Здача ПР13

ПІБ, група: Суганяка Надія КНК23

## Три запити після виконання

Для кожного: URL, метод, ім’я поля file, назва файла, HTTP-статус, JSON. Повний токен замінено на `<JWT>`.

### valid.png → 201

- URL: `http://127.0.0.1:3013/events/1/materials`
- Метод: `POST`
- Поле: `file`
- Файл: `fixtures/valid.png`
- Authorization: `Bearer <JWT>` (токен власника)
- HTTP: `201 Created`
- JSON: `{"id":"d26f4b66-ea03-4a49-8ffa-c95c08dc6c8c","size":69,"type":"image/png"}`

### too-large.png → 413

- URL: `http://127.0.0.1:3013/events/1/materials`
- Метод: `POST`
- Поле: `file`
- Файл: `fixtures/too-large.png`
- Authorization: `Bearer <JWT>` (токен власника)
- HTTP: `413 Content Too Large`
- JSON: `{"code":"FILE_TOO_LARGE"}`

### spoofed.png → 415

- URL: `http://127.0.0.1:3013/events/1/materials`
- Метод: `POST`
- Поле: `file`
- Файл: `fixtures/spoofed.png` (текст із назвою .png, MIME image/png)
- Authorization: `Bearer <JWT>` (токен власника)
- HTTP: `415 Unsupported Media Type`
- JSON: `{"code":"UNSUPPORTED_MEDIA_TYPE"}`

## Перевірка відмов

Список матеріалів після успішного завантаження, до двох відмов:

```json
{"materials":[]}
```

Список після 413 і 415:

```json
{"materials":[{"id":"d26f4b66-ea03-4a49-8ffa-c95c08dc6c8c","size":69,"type":"image/png"}]}
```

Список до відмов був порожнім, після успішного `valid.png` містить один запис, після відмов 413 і 415 не змінився: нового файла та нового запису немає.

## Пояснення

Чому назва .png та MIME image/png не є доказом формату?

Назву файла і MIME-тип `Content-Type` задає клієнт, тож їх можна підставити будь-якими. Текстовий файл можна назвати `spoofed.png` і відправити з `image/png`, і сервер не має способу дізнатися з цього, що всередині. Формат визначається за самими байтами, тому сервер перевіряє сигнатуру PNG (перші 8 байтів).

Чи гарантує перевірка 8 байтів, що весь PNG справний?

Ні. `isPng` перевіряє лише сигнатуру. Файл із правильними першими байтами, але пошкодженою структурою, пройде перевірку. Для повної гарантії потрібне декодування зображення з лімітами розміру та пікселів.

Навіщо сервер генерує нове ім’я?

Ім’я, яке дає клієнт, може містити небезпечні символи, шляхи на кшталт `../` або збігатися з уже збереженим файлом. Серверне ім’я (UUID) виключає перезапис і path traversal, а `originalname` клієнта не впливає на шлях зберігання. Повторне завантаження дає новий id і не перезаписує попередній файл.

## Команди

`npm run typecheck` — результат:

```
> campushub-b-p13-start@1.0.0 typecheck
> tsc --noEmit
```
Помилок немає.

`npm run check` — результат:

```
PASS: valid PNG 201; oversized PNG 413; spoofed MIME/name 415; rejected uploads never call save
PASS: inclusive 1 MiB boundary; +1 byte rejected; generated names; repeated filename does not overwrite; public metadata only
PASS: missing/empty/wrong/two files; auth 401/403/404; ADMIN; storage 500 without path leak
```
