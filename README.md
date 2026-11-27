# CourseHub — EdTech

**Muammo:** kichik o‘quv markazlarida kurslar va talabalar ro‘yxati Excel/Telegram’da yuritiladi: o‘rinlar soni nazoratsiz, bir talaba ikki marta yoziladi, ma’lumot yo‘qoladi.
**Kim uchun:** o‘quv markazi administratorlari.
**Yechim:** kurslarni yaratish, talabalarni yozish, o‘rinlar chegarasini avtomatik nazorat qilish.

## Texnologiyalar
Node.js, Express, SQLite (better-sqlite3), vanilla HTML/CSS/JS.

## Ishga tushirish
```bash
npm install
cp .env.example .env
npm start        # http://localhost:3000
```

## Ma’lumot obyektlari (bog‘langan)
- `courses` (id, title, teacher, description, capacity)
- `enrollments` (id, **course_id → courses.id**, student_name, email) — kurs o‘chirilsa, yozuvlar ham o‘chadi

## Biznes qoida
Kursda o‘rinlar soni cheklangan: to‘lgan kursga talaba yozib bo‘lmaydi (409); bitta email bir kursga faqat bir marta yoziladi (409); o‘rinlar sonini yozilgan talabalar sonidan kam qilib bo‘lmaydi.

## REST API
| Metod | Yo‘l | Tavsif |
|---|---|---|
| GET | `/api/courses?search=&available=1` | Ro‘yxat, qidiruv, filtr |
| GET | `/api/courses/:id` | Bitta kurs |
| POST | `/api/courses` | Yaratish (201) |
| PUT | `/api/courses/:id` | Tahrirlash |
| DELETE | `/api/courses/:id` | O‘chirish (204) |
| GET | `/api/enrollments?course_id=&search=` | Talabalar ro‘yxati |
| POST | `/api/enrollments` | Kursga yozish (201) |
| PUT | `/api/enrollments/:id` | Tahrirlash |
| DELETE | `/api/enrollments/:id` | Chiqarish (204) |

Xato formati: `{ "error": "..." }` (400 validatsiya, 404 topilmadi, 409 konflikt).

## Frontend
2 sahifa: `index.html` (kurslar), `course.html` (kurs talabalari). Forma, ro‘yxat, loading/xato/bo‘sh holatlar, telefonda ishlaydi.

## Deploy (Render)
Build: `npm install`, Start: `npm start`. Environment: `PORT`, `DB_PATH`.
