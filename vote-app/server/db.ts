import Database from 'better-sqlite3'
import path from 'node:path'
import fs from 'node:fs'

const DB_DIR = path.join(import.meta.dirname, '..', 'data')
const DB_PATH = path.join(DB_DIR, 'vote.db')

// Ensure data directory exists
fs.mkdirSync(DB_DIR, { recursive: true })

const db = new Database(DB_PATH)

// Enable WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

// Schema migration
function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS periods (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      submit_start TEXT NOT NULL,
      submit_end TEXT NOT NULL,
      vote_start TEXT NOT NULL,
      vote_end TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft'
        CHECK(status IN ('draft','submitting','locked','voting','ended','published')),
      max_votes_per_category INTEGER NOT NULL DEFAULT 3,
      max_unvotes_per_category INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      period_id INTEGER NOT NULL REFERENCES periods(id),
      name TEXT NOT NULL,
      label TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS works (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      period_id INTEGER NOT NULL REFERENCES periods(id),
      category_id INTEGER NOT NULL REFERENCES categories(id),
      serial_no INTEGER NOT NULL,
      submitter_id TEXT NOT NULL,
      submitter_name TEXT NOT NULL,
      sku TEXT NOT NULL DEFAULT '',
      highlights TEXT NOT NULL DEFAULT '',
      cover_image_id INTEGER,
      vote_count INTEGER NOT NULL DEFAULT 0,
      is_hidden INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      UNIQUE(period_id, category_id, submitter_id)
    );

    CREATE TABLE IF NOT EXISTS images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      work_id INTEGER NOT NULL REFERENCES works(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      original_key TEXT NOT NULL,
      medium_key TEXT,
      thumb_key TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      prompt_text TEXT,
      classification TEXT,
      confidence REAL,
      file_size INTEGER,
      original_name TEXT
    );

    CREATE TABLE IF NOT EXISTS prompt_screenshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      image_id INTEGER NOT NULL REFERENCES images(id) ON DELETE CASCADE,
      minio_key TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS prompt_files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      image_id INTEGER NOT NULL REFERENCES images(id) ON DELETE CASCADE,
      minio_key TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_type TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      work_id INTEGER NOT NULL REFERENCES works(id),
      voter_id TEXT NOT NULL,
      voter_name TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      UNIQUE(work_id, voter_id)
    );

    CREATE TABLE IF NOT EXISTS unvote_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      work_id INTEGER NOT NULL,
      voter_id TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS tiebreakers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      period_id INTEGER NOT NULL REFERENCES periods(id),
      category_id INTEGER NOT NULL REFERENCES categories(id),
      work_ids TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','ended')),
      vote_start TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS tiebreaker_votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tiebreaker_id INTEGER NOT NULL REFERENCES tiebreakers(id),
      work_id INTEGER NOT NULL,
      voter_id TEXT NOT NULL,
      UNIQUE(tiebreaker_id, voter_id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      period_id INTEGER REFERENCES periods(id),
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );
  `)

  // Vote count triggers
  db.exec(`
    CREATE TRIGGER IF NOT EXISTS trg_vote_insert AFTER INSERT ON votes
    BEGIN
      UPDATE works SET vote_count = vote_count + 1 WHERE id = NEW.work_id;
    END;

    CREATE TRIGGER IF NOT EXISTS trg_vote_delete AFTER DELETE ON votes
    BEGIN
      UPDATE works SET vote_count = vote_count - 1 WHERE id = OLD.work_id;
    END;
  `)

  // Indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_works_period ON works(period_id);
    CREATE INDEX IF NOT EXISTS idx_works_category ON works(category_id);
    CREATE INDEX IF NOT EXISTS idx_images_work ON images(work_id);
    CREATE INDEX IF NOT EXISTS idx_votes_work ON votes(work_id);
    CREATE INDEX IF NOT EXISTS idx_votes_voter ON votes(voter_id);
    CREATE INDEX IF NOT EXISTS idx_unvote_voter ON unvote_logs(voter_id, work_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
  `)
}

migrate()

export default db
