const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API Routes

// Login route (simple validation for prototype)
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ success: false, message: 'Faltan credenciales' });
    }

    db.get("SELECT id, name FROM users WHERE username = ? AND password = ?", [username, password], (err, row) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Error en el servidor' });
        }
        if (row) {
            res.json({ success: true, user: row });
        } else {
            res.status(401).json({ success: false, message: 'Usuario o contraseña incorrectos' });
        }
    });
});

// Dashboard data route
app.get('/api/dashboard/:userId', (req, res) => {
    const userId = req.params.userId;
    
    db.get("SELECT balance, savings_balance, investments_balance, name, credit_limit, credit_used, debit_locked, credit_locked FROM users WHERE id = ?", [userId], (err, userRow) => {
        if (err || !userRow) {
            return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
        }
        
        db.all("SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC", [userId], (err, txRows) => {
            if (err) {
                return res.status(500).json({ success: false, message: 'Error obteniendo transacciones' });
            }
            
            db.all("SELECT * FROM external_cards WHERE user_id = ?", [userId], (err, cardRows) => {
                db.all("SELECT * FROM investments WHERE user_id = ?", [userId], (err, investmentRows) => {
                    res.json({
                        success: true,
                        data: {
                            balance: userRow.balance,
                            savings_balance: userRow.savings_balance || 0,
                            investments_balance: userRow.investments_balance || 0,
                            name: userRow.name,
                            credit_limit: userRow.credit_limit || 50000.00,
                            credit_used: userRow.credit_used || 7500.00,
                            debit_locked: userRow.debit_locked === 1,
                            credit_locked: userRow.credit_locked === 1,
                            transactions: txRows,
                            external_cards: cardRows || [],
                            investments: investmentRows || []
                        }
                    });
                });
            });
        });
    });
});

// Filter transactions route
app.get('/api/transactions/:userId', (req, res) => {
    const userId = req.params.userId;
    const search = req.query.search || '';
    const category = req.query.category || '';
    
    let query = "SELECT * FROM transactions WHERE user_id = ?";
    let params = [userId];
    
    if (search) {
        query += " AND (description LIKE ? OR category LIKE ?)";
        params.push(`%${search}%`, `%${search}%`);
    }
    if (category) {
        query += " AND category = ?";
        params.push(category);
    }
    query += " ORDER BY date DESC";
    
    db.all(query, params, (err, rows) => {
        if (err) return res.status(500).json({ success: false, message: 'Error en la base de datos' });
        res.json({ success: true, transactions: rows });
    });
});

// Fast transfer route
app.post('/api/transfer', (req, res) => {
    const { userId, targetAccount, amount } = req.body;
    
    if (!userId || !targetAccount || !amount || amount <= 0) {
        return res.status(400).json({ success: false, message: 'Datos de transferencia inválidos' });
    }

    db.serialize(() => {
        // Check if target user exists (targetAccount is username)
        db.get("SELECT id, name, balance FROM users WHERE username = ?", [targetAccount.toLowerCase()], (err, targetRow) => {
            if (err) return res.status(500).json({ success: false, message: 'Error buscando destinatario' });
            if (!targetRow) return res.status(404).json({ success: false, message: `El usuario '${targetAccount}' no existe` });
            if (targetRow.id === userId) return res.status(400).json({ success: false, message: 'No puedes transferir a ti mismo' });

            // Check sender funds
            db.get("SELECT balance, name FROM users WHERE id = ?", [userId], (err, senderRow) => {
                if (err || !senderRow) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
                
                if (senderRow.balance < amount) {
                    return res.status(400).json({ success: false, message: 'Fondos insuficientes' });
                }

                const newSenderBalance = senderRow.balance - amount;
                const newTargetBalance = targetRow.balance + amount;
                
                // Deduct from sender
                db.run("UPDATE users SET balance = ? WHERE id = ?", [newSenderBalance, userId], (err) => {
                    if (err) return res.status(500).json({ success: false, message: 'Error actualizando tu saldo' });
                    
                    // Add to target
                    db.run("UPDATE users SET balance = ? WHERE id = ?", [newTargetBalance, targetRow.id]);

                    const date = new Date().toISOString();
                    const stmt = db.prepare("INSERT INTO transactions (user_id, type, amount, category, date, description) VALUES (?, ?, ?, ?, ?, ?)");
                    
                    // Transaction for Sender
                    stmt.run(userId, 'transfer_out', amount, 'Transferencia', date, `Transferencia enviada a ${targetRow.name}`);
                    
                    // Transaction for Target
                    stmt.run(targetRow.id, 'income', amount, 'Transferencia', date, `Transferencia recibida de ${senderRow.name}`);
                    
                    stmt.finalize();

                    res.json({ success: true, message: `Transferencia a ${targetRow.name} enviada con éxito`, newBalance: newSenderBalance });
                });
            });
        });
    });
});

// Pay Card route
app.post('/api/pay-card', (req, res) => {
    const { userId, amount } = req.body;
    
    if (!userId || !amount || amount <= 0) {
        return res.status(400).json({ success: false, message: 'Monto inválido' });
    }

    db.serialize(() => {
        db.get("SELECT balance, credit_used FROM users WHERE id = ?", [userId], (err, row) => {
            if (err || !row) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
            
            const creditUsed = row.credit_used || 7500.00; // default fallback if null
            
            if (row.balance < amount) return res.status(400).json({ success: false, message: 'Fondos insuficientes en el patrimonio' });
            if (amount > creditUsed) return res.status(400).json({ success: false, message: 'El monto supera el saldo deudor de la tarjeta' });

            const newBalance = row.balance - amount;
            const newCreditUsed = creditUsed - amount;
            
            db.run("UPDATE users SET balance = ?, credit_used = ? WHERE id = ?", [newBalance, newCreditUsed, userId], (err) => {
                if (err) return res.status(500).json({ success: false, message: 'Error actualizando saldos' });
                
                const stmt = db.prepare("INSERT INTO transactions (user_id, type, amount, category, date, description) VALUES (?, ?, ?, ?, ?, ?)");
                stmt.run(userId, 'expense', amount, 'Pago Tarjeta', new Date().toISOString(), 'Pago a Tarjeta de Crédito');
                stmt.finalize();

                res.json({ success: true, message: 'Pago aplicado correctamente a la Tarjeta de Crédito', newBalance, newCreditUsed });
            });
        });
    });
});

// Profile Config Endpoints
app.post('/api/update-profile', (req, res) => {
    const { userId, name } = req.body;
    if (!userId || !name) return res.status(400).json({ success: false, message: 'Faltan datos' });

    db.run("UPDATE users SET name = ? WHERE id = ?", [name, userId], (err) => {
        if (err) return res.status(500).json({ success: false, message: 'Error actualizando perfil' });
        res.json({ success: true, message: 'Perfil actualizado exitosamente' });
    });
});

app.post('/api/change-password', (req, res) => {
    const { userId, currentPassword, newPassword } = req.body;
    if (!userId || !currentPassword || !newPassword) return res.status(400).json({ success: false, message: 'Faltan datos' });

    db.get("SELECT password FROM users WHERE id = ?", [userId], (err, row) => {
        if (err || !row) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
        if (row.password !== currentPassword) return res.status(400).json({ success: false, message: 'La contraseña actual es incorrecta' });

        db.run("UPDATE users SET password = ? WHERE id = ?", [newPassword, userId], (err) => {
            if (err) return res.status(500).json({ success: false, message: 'Error actualizando contraseña' });
            res.json({ success: true, message: 'Contraseña actualizada correctamente' });
        });
    });
});

app.post('/api/toggle-card', (req, res) => {
    const { userId, cardType } = req.body; // 'debit' or 'credit'
    if (!userId || !['debit', 'credit'].includes(cardType)) return res.status(400).json({ success: false, message: 'Datos inválidos' });

    const column = cardType === 'debit' ? 'debit_locked' : 'credit_locked';

    db.get(`SELECT ${column} FROM users WHERE id = ?`, [userId], (err, row) => {
        if (err || !row) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
        
        const newState = row[column] === 1 ? 0 : 1;
        
        db.run(`UPDATE users SET ${column} = ? WHERE id = ?`, [newState, userId], (err) => {
            if (err) return res.status(500).json({ success: false, message: 'Error al cambiar estado de la tarjeta' });
            res.json({ success: true, isLocked: newState === 1 });
        });
    });
});

// Add External Card
app.post('/api/add-external-card', (req, res) => {
    const { userId, bankName, cardType, cardNumber, balance, debt } = req.body;
    
    if (!userId || !bankName || !cardType || !cardNumber) {
        return res.status(400).json({ success: false, message: 'Faltan datos de la tarjeta' });
    }
    
    const lastFour = cardNumber.slice(-4);

    db.run("INSERT INTO external_cards (user_id, bank_name, card_type, last_four, balance, debt, card_number) VALUES (?, ?, ?, ?, ?, ?, ?)", [userId, bankName, cardType, lastFour, balance || 0, debt || 0, cardNumber], function(err) {
        if (err) return res.status(500).json({ success: false, message: 'Error al guardar la tarjeta' });
        res.json({ success: true, message: 'Tarjeta agregada exitosamente' });
    });
});

// Remove External Card
app.delete('/api/remove-external-card/:id', (req, res) => {
    const cardId = req.params.id;
    
    db.run("DELETE FROM external_cards WHERE id = ?", [cardId], function(err) {
        if (err) return res.status(500).json({ success: false, message: 'Error al eliminar la tarjeta' });
        res.json({ success: true, message: 'Tarjeta eliminada exitosamente' });
    });
});

// Transfer Savings
app.post('/api/transfer-savings', (req, res) => {
    const { userId, amount, direction } = req.body;
    
    if (!userId || !amount || amount <= 0 || !['to_savings', 'to_main'].includes(direction)) {
        return res.status(400).json({ success: false, message: 'Datos inválidos' });
    }

    db.get("SELECT balance, savings_balance FROM users WHERE id = ?", [userId], (err, row) => {
        if (err || !row) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
        
        let newBalance = row.balance;
        let newSavings = row.savings_balance || 0;
        
        if (direction === 'to_savings') {
            if (newBalance < amount) return res.status(400).json({ success: false, message: 'Fondos insuficientes en la cuenta principal' });
            newBalance -= amount;
            newSavings += amount;
        } else {
            if (newSavings < amount) return res.status(400).json({ success: false, message: 'Fondos insuficientes en la cuenta de ahorros' });
            newSavings -= amount;
            newBalance += amount;
        }

        db.run("UPDATE users SET balance = ?, savings_balance = ? WHERE id = ?", [newBalance, newSavings, userId], (err) => {
            if (err) return res.status(500).json({ success: false, message: 'Error en la transacción' });
            
            const date = new Date().toISOString();
            const desc = direction === 'to_savings' ? 'Transferencia a Ahorros' : 'Transferencia desde Ahorros';
            const type = direction === 'to_savings' ? 'transfer_out' : 'income';
            
            db.run("INSERT INTO transactions (user_id, type, amount, category, date, description) VALUES (?, ?, ?, ?, ?, ?)", [userId, type, amount, 'Ahorros', date, desc], (err) => {
                res.json({ success: true, message: 'Transferencia realizada con éxito', newBalance, newSavings });
            });
        });
    });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
