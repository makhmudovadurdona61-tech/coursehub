const Database = require('better-sqlite3');
const db = new Database(process.env.DB_PATH || './data.db');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  teacher TEXT NOT NULL,
  description TEXT DEFAULT '',
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS enrollments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (course_id, email)
);`);
if (db.prepare('SELECT COUNT(*) c FROM courses').get().c === 0) {
  const ins = db.prepare('INSERT INTO courses (title, teacher, description, capacity) VALUES (?,?,?,?)');
  ins.run('Web dasturlash asoslari', 'Aziz Karimov', 'HTML, CSS va JavaScript', 20);
  ins.run('Ingliz tili (IELTS)', 'Malika Yusupova', 'IELTS 6.5+ tayyorlov', 12);
}
module.exports = db;
