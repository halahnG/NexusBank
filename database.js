const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'bank.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        initDB();
    }
});

function initDB() {
    db.serialize(() => {
        // Create users table
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            password TEXT,
            name TEXT,
            balance REAL
        )`, () => {
            db.run(`ALTER TABLE users ADD COLUMN credit_limit REAL DEFAULT 50000.00`, (err) => {});
            db.run(`ALTER TABLE users ADD COLUMN credit_used REAL DEFAULT 7500.00`, (err) => {});
            db.run(`ALTER TABLE users ADD COLUMN debit_locked INTEGER DEFAULT 0`, (err) => {});
            db.run(`ALTER TABLE users ADD COLUMN credit_locked INTEGER DEFAULT 0`, (err) => {});
            db.run(`ALTER TABLE users ADD COLUMN savings_balance REAL DEFAULT 0.00`, (err) => {});
            db.run(`ALTER TABLE users ADD COLUMN investments_balance REAL DEFAULT 0.00`, (err) => {});
            db.run(`ALTER TABLE external_cards ADD COLUMN card_number TEXT`, (err) => {});
        });

        // Create transactions table
        db.run(`CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            type TEXT,
            amount REAL,
            category TEXT,
            date TEXT,
            description TEXT,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )`);

        // Create external_cards table
        db.run(`CREATE TABLE IF NOT EXISTS external_cards (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            bank_name TEXT,
            card_type TEXT,
            last_four TEXT,
            balance REAL,
            debt REAL,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )`);

        // Create investments table
        db.run(`CREATE TABLE IF NOT EXISTS investments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            fund_name TEXT,
            amount REAL,
            return_rate REAL,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )`);

        // Seed original demo user if not exists
        db.get("SELECT * FROM users WHERE username = 'demo'", (err, row) => {
            if (!row) {
                const insertUser = db.prepare("INSERT INTO users (username, password, name, balance, credit_limit, credit_used) VALUES (?, ?, ?, ?, ?, ?)");
                insertUser.run('demo', '1234', 'Usuario Demo', 1254000, 5000000, 750000, function(err) {
                    if (err) return console.error(err);
                    const userId = this.lastID;
                    
                    const insertTx = db.prepare("INSERT INTO transactions (user_id, type, amount, category, date, description) VALUES (?, ?, ?, ?, ?, ?)");
                    const today = new Date();
                    
                    const t1 = new Date(today); t1.setDate(today.getDate() - 1);
                    const t2 = new Date(today); t2.setDate(today.getDate() - 3);
                    const t3 = new Date(today); t3.setDate(today.getDate() - 5);
                    const t4 = new Date(today); t4.setDate(today.getDate() - 10);
                    
                    insertTx.run(userId, 'expense', 45000, 'Comida', t1.toISOString(), 'Restaurante El Valle');
                    insertTx.run(userId, 'expense', 120000, 'Servicios', t2.toISOString(), 'Luz y Agua');
                    insertTx.run(userId, 'expense', 800000, 'Alquiler', t3.toISOString(), 'Renta Mensual');
                    insertTx.run(userId, 'expense', 30000, 'Transporte', t4.toISOString(), 'Gasolina');
                    insertTx.run(userId, 'income', 2500000, 'Salario', t4.toISOString(), 'Nómina Mensual');
                    
                    insertTx.finalize();
                    
                    // Seed some initial savings balance
                    db.run("UPDATE users SET savings_balance = 500000, investments_balance = 2500000 WHERE id = ?", [userId]);
                    
                    // Seed demo external cards
                    db.run("INSERT INTO external_cards (user_id, bank_name, card_type, last_four, balance, debt) VALUES (?, ?, ?, ?, ?, ?)", [userId, 'Banco de Chile', 'credit', '1234', 1500000, 250000]);
                    db.run("INSERT INTO external_cards (user_id, bank_name, card_type, last_four, balance, debt) VALUES (?, ?, ?, ?, ?, ?)", [userId, 'Banco Estado', 'debit', '5678', 120000, 0]);

                    // Seed demo investments
                    db.run("INSERT INTO investments (user_id, fund_name, amount, return_rate) VALUES (?, ?, ?, ?)", [userId, 'Fondo Mutuo Acciones Globales', 1500000, 12.5]);
                    db.run("INSERT INTO investments (user_id, fund_name, amount, return_rate) VALUES (?, ?, ?, ?)", [userId, 'Depósito a Plazo Fijo', 1000000, 5.2]);

                    console.log('Database seeded with demo user and transactions.');
                });
                insertUser.finalize();
            }
        });

        // Seed additional users for transfer testing
        const seedUser = (username, name, balance) => {
            db.get("SELECT * FROM users WHERE username = ?", [username], (err, row) => {
                if (!row) {
                    db.run("INSERT INTO users (username, password, name, balance, credit_limit, credit_used) VALUES (?, ?, ?, ?, ?, ?)", 
                    [username, '1234', name, balance, 2000000, 0], (err) => {
                        if (!err) console.log(`Seeded user: ${username}`);
                    });
                }
            });
        };
        seedUser('maria', 'María González', 450000);
        seedUser('carlos', 'Carlos Pérez', 1200000);
        seedUser('sofia', 'Sofía Rojas', 85000);
        seedUser('test', 'Usuario Test', 500000);
    });
}

module.exports = db;
