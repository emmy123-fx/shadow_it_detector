import sqlite3
from datetime import datetime

conn = sqlite3.connect("alerts.db", check_same_thread=False)
cursor = conn.cursor()

cursor.execute("""
CREATE TABLE IF NOT EXISTS alerts(
id INTEGER PRIMARY KEY AUTOINCREMENT,
timestamp TEXT,
source_ip TEXT,
domain TEXT,
category TEXT,
severity TEXT DEFAULT 'low'
)
""")

# Add severity column if it doesn't exist
try:
    cursor.execute("ALTER TABLE alerts ADD COLUMN severity TEXT DEFAULT 'low'")
except sqlite3.OperationalError:
    pass  # Column already exists

def add_alert(ip, domain, category, severity="low"):

    cursor.execute(
        "INSERT INTO alerts(timestamp,source_ip,domain,category,severity) VALUES(?,?,?,?,?)",
        (datetime.now(), ip, domain, category, severity)
    )

    conn.commit()


def get_alerts():
    cursor.execute("SELECT id, timestamp, source_ip, domain, category, severity FROM alerts ORDER BY id DESC")
    rows = cursor.fetchall()
    return [{
        "id": row[0],
        "timestamp": row[1],
        "ip": row[2],
        "domain": row[3],
        "category": row[4],
        "severity": row[5] or "low"
    } for row in rows]
