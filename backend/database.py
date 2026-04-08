import sqlite3
import hashlib
import os
import secrets

DB_PATH = os.path.join(os.path.dirname(__file__), 'data', 'teams.db')

def get_conn():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    return sqlite3.connect(DB_PATH, check_same_thread=False)

def init_db():
    conn = get_conn()
    c = conn.cursor()
    c.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id            INTEGER PRIMARY KEY AUTOINCREMENT,
            email         TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            salt          TEXT NOT NULL,
            full_name     TEXT,
            role          TEXT DEFAULT 'coach',
            created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            last_login    TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS teams (
            id             INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id        INTEGER REFERENCES users(id),
            name           TEXT NOT NULL,
            sport          TEXT,
            level          TEXT,
            country        TEXT,
            num_athletes   INTEGER,
            phone          TEXT,
            created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS uploads (
            id              INTEGER PRIMARY KEY AUTOINCREMENT,
            team_id         INTEGER REFERENCES teams(id),
            filename        TEXT,
            activity_type   TEXT,
            columns_used    TEXT,
            uploaded_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS baselines (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            team_id     INTEGER REFERENCES teams(id),
            player      TEXT,
            metric      TEXT,
            avg_value   REAL,
            updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(team_id, player, metric) ON CONFLICT REPLACE
        );

        CREATE TABLE IF NOT EXISTS reports (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            team_id     INTEGER REFERENCES teams(id),
            upload_id   INTEGER REFERENCES uploads(id),
            title       TEXT,
            summary     TEXT,
            created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    """)
    conn.commit()
    conn.close()

# ── Auth helpers ──────────────────────────────────────────────────────────────
def _hash_password(password, salt=None):
    if salt is None:
        salt = secrets.token_hex(16)
    hashed = hashlib.sha256((password + salt).encode()).hexdigest()
    return hashed, salt

def register_user(email, password, full_name):
    """Returns (user_id, None) on success or (None, error_message)."""
    conn = get_conn()
    c = conn.cursor()
    c.execute("SELECT id FROM users WHERE email = ?", (email.lower().strip(),))
    if c.fetchone():
        conn.close()
        return None, "An account with this email already exists."
    password_hash, salt = _hash_password(password)
    c.execute(
        "INSERT INTO users (email, password_hash, salt, full_name) VALUES (?,?,?,?)",
        (email.lower().strip(), password_hash, salt, full_name)
    )
    user_id = c.lastrowid
    conn.commit()
    conn.close()
    return user_id, None

def login_user(email, password):
    """Returns user dict on success or None."""
    conn = get_conn()
    c = conn.cursor()
    c.execute(
        "SELECT id, password_hash, salt, full_name, role FROM users WHERE email = ?",
        (email.lower().strip(),)
    )
    row = c.fetchone()
    if not row:
        conn.close()
        return None
    user_id, stored_hash, salt, full_name, role = row
    attempt_hash, _ = _hash_password(password, salt)
    if attempt_hash != stored_hash:
        conn.close()
        return None
    c.execute("UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?", (user_id,))
    conn.commit()
    conn.close()
    return {'id': user_id, 'email': email, 'full_name': full_name, 'role': role}

# ── Teams ─────────────────────────────────────────────────────────────────────
def create_team(user_id, name, sport, level, country, num_athletes, phone):
    conn = get_conn()
    c = conn.cursor()
    c.execute("""
        INSERT INTO teams (user_id, name, sport, level, country, num_athletes, phone)
        VALUES (?,?,?,?,?,?,?)
    """, (user_id, name, sport, level, country, num_athletes, phone))
    team_id = c.lastrowid
    conn.commit()
    conn.close()
    return team_id

def get_team_by_user(user_id):
    conn = get_conn()
    c = conn.cursor()
    c.execute("SELECT * FROM teams WHERE user_id = ? LIMIT 1", (user_id,))
    row = c.fetchone()
    conn.close()
    if not row:
        return None
    keys = ['id','user_id','name','sport','level','country','num_athletes','phone','created_at']
    return dict(zip(keys, row))

def update_team(team_id, name, sport, level, country, num_athletes, phone):
    conn = get_conn()
    c = conn.cursor()
    c.execute("""
        UPDATE teams SET name=?, sport=?, level=?, country=?, num_athletes=?, phone=?
        WHERE id=?
    """, (name, sport, level, country, num_athletes, phone, team_id))
    conn.commit()
    conn.close()

def get_all_teams():
    conn = get_conn()
    c = conn.cursor()
    c.execute("""
        SELECT t.id, t.name, t.sport, t.level, t.country, t.num_athletes,
               u.email, u.full_name, t.created_at
        FROM teams t JOIN users u ON t.user_id = u.id
        ORDER BY t.created_at DESC
    """)
    rows = c.fetchall()
    conn.close()
    return rows

# ── Uploads ───────────────────────────────────────────────────────────────────
def save_upload(team_id, filename, activity_type, columns_used):
    conn = get_conn()
    c = conn.cursor()
    c.execute(
        "INSERT INTO uploads (team_id, filename, activity_type, columns_used) VALUES (?,?,?,?)",
        (team_id, filename, activity_type, ','.join(columns_used))
    )
    upload_id = c.lastrowid
    conn.commit()
    conn.close()
    return upload_id

def get_team_uploads(team_id):
    conn = get_conn()
    c = conn.cursor()
    c.execute("""
        SELECT id, filename, activity_type, uploaded_at
        FROM uploads WHERE team_id = ?
        ORDER BY uploaded_at DESC
    """, (team_id,))
    rows = c.fetchall()
    conn.close()
    return rows

# ── Baselines ─────────────────────────────────────────────────────────────────
def save_baselines(team_id, player_metric_dict):
    conn = get_conn()
    c = conn.cursor()
    for player, metrics in player_metric_dict.items():
        for metric, value in metrics.items():
            c.execute("""
                INSERT INTO baselines (team_id, player, metric, avg_value)
                VALUES (?,?,?,?)
                ON CONFLICT(team_id, player, metric) DO UPDATE SET
                    avg_value  = (avg_value + excluded.avg_value) / 2.0,
                    updated_at = CURRENT_TIMESTAMP
            """, (team_id, player, metric, float(value)))
    conn.commit()
    conn.close()

def get_baselines(team_id):
    conn = get_conn()
    c = conn.cursor()
    c.execute("SELECT player, metric, avg_value FROM baselines WHERE team_id = ?", (team_id,))
    rows = c.fetchall()
    conn.close()
    result = {}
    for player, metric, value in rows:
        result.setdefault(player, {})[metric] = value
    return result

# ── Reports ───────────────────────────────────────────────────────────────────
def save_report(team_id, upload_id, title, summary):
    conn = get_conn()
    c = conn.cursor()
    c.execute(
        "INSERT INTO reports (team_id, upload_id, title, summary) VALUES (?,?,?,?)",
        (team_id, upload_id, title, summary)
    )
    conn.commit()
    conn.close()

def get_team_reports(team_id):
    conn = get_conn()
    c = conn.cursor()
    c.execute("""
        SELECT r.id, r.title, r.summary, r.created_at, u.filename
        FROM reports r
        LEFT JOIN uploads u ON r.upload_id = u.id
        WHERE r.team_id = ?
        ORDER BY r.created_at DESC
    """, (team_id,))
    rows = c.fetchall()
    conn.close()
    return rows

# ── Admin ─────────────────────────────────────────────────────────────────────
def get_all_users():
    conn = get_conn()
    c = conn.cursor()
    c.execute("SELECT id, email, full_name, role, created_at, last_login FROM users ORDER BY created_at DESC")
    rows = c.fetchall()
    conn.close()
    return rows
