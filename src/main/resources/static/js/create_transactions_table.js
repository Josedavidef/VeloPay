const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('data/wallet.db');

db.run(`CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    amount REAL NOT NULL,
    description TEXT,
    date TEXT DEFAULT CURRENT_TIMESTAMP,
    related_user_id INTEGER,
    FOREIGN KEY(user_id) REFERENCES users(id)
)`, (err) => {
    if (err) {
        console.error('Error creating transactions table: ' + err.message);
    } else {
        console.log('Transactions table created successfully.');
    }
    db.close();
});
