const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('data/wallet.db');

db.all("PRAGMA table_info(transactions)", (err, rows) => {
    if (err) {
        console.error(err);
        return;
    }
    console.log('Columns in transactions table:');
    rows.forEach(row => {
        console.log(row.name);
    });
});

db.close();
