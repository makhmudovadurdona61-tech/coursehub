require('dotenv').config();
const express = require('express');
const path = require('path');
const db = require('./db');


const mongoose = require('mongoose');
mongoose.connect(process.env.MONGODB_URI)
  .then(() => app.listen(PORT, () => console.log('ishladi')))
  .catch(e => console.error(e.message));

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateCourse(b) {
  const title = str(b.title), teacher = str(b.teacher), description = str(b.description);
  const capacity = Number(b.capacity);
  if (title.length < 3 || title.length > 100) return { error: "Kurs nomi 3-100 belgidan iborat bo‘lishi kerak" };
  if (teacher.length < 3 || teacher.length > 80) return { error: "O‘qituvchi ismi 3-80 belgidan iborat bo‘lishi kerak" };
  if (description.length > 500) return { error: "Tavsif 500 belgidan oshmasligi kerak" };
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 500) return { error: "O‘rinlar soni 1 dan 500 gacha butun son bo‘lishi kerak" };
  return { data: { title, teacher, description, capacity } };
}

function validateEnrollment(b) {
  const student_name = str(b.student_name), email = str(b.email).toLowerCase();
  if (student_name.length < 2 || student_name.length > 80) return { error: "Talaba ismi 2-80 belgidan iborat bo‘lishi kerak" };
  if (!emailRe.test(email)) return { error: "Email noto‘g‘ri formatda" };
  return { data: { student_name, email } };
}

const courseSelect = `SELECT c.*, (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrolled FROM courses c`;

// ---- Courses ----
app.get('/api/courses', (req, res) => {
  const q = str(req.query.search), only = req.query.available === '1';
  let rows = db.prepare(`${courseSelect} WHERE c.title LIKE ? OR c.teacher LIKE ? ORDER BY c.id DESC`).all(`%${q}%`, `%${q}%`);
  if (only) rows = rows.filter((r) => r.enrolled < r.capacity);
  res.json(rows);
});

app.get('/api/courses/:id', (req, res) => {
  const row = db.prepare(`${courseSelect} WHERE c.id = ?`).get(req.params.id);
  if (!row) return bad(res, 'Kurs topilmadi', 404);
  res.json(row);
});

app.post('/api/courses', (req, res) => {
  const v = validateCourse(req.body || {});
  if (v.error) return bad(res, v.error);
  const { title, teacher, description, capacity } = v.data;
  const r = db.prepare('INSERT INTO courses (title, teacher, description, capacity) VALUES (?,?,?,?)').run(title, teacher, description, capacity);
  res.status(201).json(db.prepare(`${courseSelect} WHERE c.id = ?`).get(r.lastInsertRowid));
});

app.put('/api/courses/:id', (req, res) => {
  const cur = db.prepare(`${courseSelect} WHERE c.id = ?`).get(req.params.id);
  if (!cur) return bad(res, 'Kurs topilmadi', 404);
  const v = validateCourse(req.body || {});
  if (v.error) return bad(res, v.error);
  if (v.data.capacity < cur.enrolled) return bad(res, `Hozir ${cur.enrolled} ta talaba yozilgan, o‘rinlar sonini bundan kam qilib bo‘lmaydi`, 409);
  const { title, teacher, description, capacity } = v.data;
  db.prepare('UPDATE courses SET title=?, teacher=?, description=?, capacity=? WHERE id=?').run(title, teacher, description, capacity, cur.id);
  res.json(db.prepare(`${courseSelect} WHERE c.id = ?`).get(cur.id));
});

app.delete('/api/courses/:id', (req, res) => {
  const r = db.prepare('DELETE FROM courses WHERE id = ?').run(req.params.id);
  if (!r.changes) return bad(res, 'Kurs topilmadi', 404);
  res.status(204).end();
});

// ---- Enrollments ----
app.get('/api/enrollments', (req, res) => {
  const q = str(req.query.search);
  const params = [`%${q}%`, `%${q}%`];
  let sql = 'SELECT * FROM enrollments WHERE (student_name LIKE ? OR email LIKE ?)';
  if (req.query.course_id) { sql += ' AND course_id = ?'; params.push(req.query.course_id); }
  res.json(db.prepare(sql + ' ORDER BY id DESC').all(...params));
});

app.post('/api/enrollments', (req, res) => {
  const b = req.body || {};
  const course = db.prepare(`${courseSelect} WHERE c.id = ?`).get(b.course_id);
  if (!course) return bad(res, 'Kurs topilmadi', 404);
  const v = validateEnrollment(b);
  if (v.error) return bad(res, v.error);
  // Biznes qoida: o‘rinlar soni cheklangan; bitta email bitta kursga bir marta yoziladi
  if (course.enrolled >= course.capacity) return bad(res, "Bu kursda bo‘sh o‘rin qolmagan", 409);
  try {
    const r = db.prepare('INSERT INTO enrollments (course_id, student_name, email) VALUES (?,?,?)').run(course.id, v.data.student_name, v.data.email);
    res.status(201).json(db.prepare('SELECT * FROM enrollments WHERE id = ?').get(r.lastInsertRowid));
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) return bad(res, 'Bu email allaqachon shu kursga yozilgan', 409);
    throw e;
  }
});

app.put('/api/enrollments/:id', (req, res) => {
  const cur = db.prepare('SELECT * FROM enrollments WHERE id = ?').get(req.params.id);
  if (!cur) return bad(res, 'Yozuv topilmadi', 404);
  const v = validateEnrollment(req.body || {});
  if (v.error) return bad(res, v.error);
  try {
    db.prepare('UPDATE enrollments SET student_name=?, email=? WHERE id=?').run(v.data.student_name, v.data.email, cur.id);
    res.json(db.prepare('SELECT * FROM enrollments WHERE id = ?').get(cur.id));
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) return bad(res, 'Bu email allaqachon shu kursga yozilgan', 409);
    throw e;
  }
});

app.delete('/api/enrollments/:id', (req, res) => {
  const r = db.prepare('DELETE FROM enrollments WHERE id = ?').run(req.params.id);
  if (!r.changes) return bad(res, 'Yozuv topilmadi', 404);
  res.status(204).end();
});

app.use('/api', (req, res) => bad(res, 'Yo‘l topilmadi', 404));
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return bad(res, 'JSON noto‘g‘ri formatda');
  console.error(err);
  bad(res, 'Server xatosi', 500);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
