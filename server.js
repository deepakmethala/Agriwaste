// server.js
const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const path = require('path');
const app = express();

app.use(bodyParser.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Serve index.html at root
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ---------------- MYSQL CONNECTION ----------------
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',        // your MySQL username
    password: 'Deepak@4200', // your MySQL password
    database: 'agriwaste'
});

db.connect(err => {
    if(err){
        console.error("DB connection error:", err);
    } else {
        console.log("Connected to DB");
    }
});
// buyers registration
app.post('/api/buyers', (req, res) => {
    const { name, email } = req.body;
    if (!name || !email) return res.json({ error: 'Name and email are required' });

    const sql = 'INSERT INTO buyers (name, email) VALUES (?, ?)';
    db.query(sql, [name, email], (err, result) => {
        if (err) return res.json({ error: err.message });
        res.json({ message: 'Buyer registered', buyerId: result.insertId });
    });
});

// ---------------- API ENDPOINTS ----------------

// GET all farmers
app.get('/api/farmers', (req, res) => {
    db.query('SELECT * FROM farmers', (err, results) => {
        if(err) return res.json({error: err.message});
        res.json(results);
    });
});

// GET all buyers
app.get('/api/buyers', (req, res) => {
    db.query('SELECT * FROM buyers', (err, results) => {
        if(err) return res.json({error: err.message});
        res.json(results);
    });
});

// DELETE farmer by ID
app.delete('/api/farmers/:id', (req, res) => {
    const id = req.params.id;
    db.query('DELETE FROM farmers WHERE id = ?', [id], (err, result) => {
        if(err) return res.json({error: err.message});
        res.json({success:true});
    });
});

// DELETE buyer by ID
app.delete('/api/buyers/:id', (req, res) => {
    const id = req.params.id;
    db.query('DELETE FROM buyers WHERE id = ?', [id], (err, result) => {
        if(err) return res.json({error: err.message});
        res.json({success:true});
    });
});

// ---------------- LOGIN ROUTES ----------------

// Buyer login
app.post('/api/buyer-login', (req, res) => {
    const {email} = req.body;
    if(!email) return res.json({error: "Email required"});

    db.query('SELECT * FROM buyers WHERE email = ?', [email], (err, results) => {
        if(err) return res.json({error: err.message});
        if(results.length === 0) return res.json({error: "Buyer not found"});

        const buyer = results[0];
        db.query('SELECT o.id, f.waste_type, o.qty, o.total, o.status FROM orders o JOIN farmers f ON o.farmer_id = f.id WHERE o.buyer_id = ?', 
                 [buyer.id], (err2, orders) => {
            if(err2) return res.json({error: err2.message});
            res.json({buyer, orders});
        });
    });
});

// Seller login
// Seller login using farmers table
app.post('/api/seller-login', (req, res) => {
    const { token } = req.body;
    if(!token) return res.json({error:"Token required"});

    // Look for seller_token in the farmers table
    db.query('SELECT * FROM farmers WHERE seller_token = ? LIMIT 1', [token], (err, results) => {
        if(err) return res.json({error: err.message});
        if(results.length === 0) return res.json({error: "Seller not found"});
        res.json({seller: results[0]});
    });
});


// Admin login
app.post('/api/admin-login', (req, res) => {
    const {username, password} = req.body;
    if(!username || !password) return res.json({error:"Username and password required"});

    db.query('SELECT * FROM admin WHERE username = ? AND password = ?', [username, password], (err, results) => {
        if(err) return res.json({error: err.message});
        if(results.length === 0) return res.json({error: "Invalid admin credentials"});
        res.json({admin: results[0]});
    });
});

// ---------------- FARMER REGISTRATION ----------------
// ---------------- FARMER REGISTRATION ----------------
app.post('/api/farmers', (req, res) => {
    const { 
        seller_token, 
        name, 
        location, 
        city, 
        district, 
        state, 
        waste_type, 
        waste_qty, 
        waste_price, 
        market_rate, 
        seller_display_name, 
        photo 
    } = req.body;

    // Validate required fields
    if (!seller_token || !name || !waste_type || !waste_qty || !waste_price) {
        return res.json({ error: 'Missing required fields: seller_token, name, waste_type, waste_qty, waste_price' });
    }

    const sql = `
        INSERT INTO farmers 
        (seller_token, name, location, city, district, state, waste_type, waste_qty, waste_price, market_rate, seller_display_name, photo) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        seller_token,
        name,
        location || null,
        city || null,
        district || null,
        state || null,
        waste_type,
        parseFloat(waste_qty) || 0,
        parseFloat(waste_price) || 0,
        parseFloat(market_rate) || 0,
        seller_display_name || name,
        photo || '/images/default.jpeg'
    ];

db.query(sql, values, (err, result) => {
    if (err) {
        console.error("DB Error inserting farmer:", err);
        return res.json({ error: err.message });
    }
    // Return seller_token along with farmerId
    res.json({ 
        message: 'Farmer registered successfully', 
        farmerId: result.insertId,
        seller_token // <-- include this
    });
});



});
// orders
// ---------------- PLACE ORDER ----------------
app.post('/api/orders', (req, res) => {
    const { buyer_email, farmer_token, quantity } = req.body;

    // ✅ Validate input
    if (!buyer_email || !farmer_token || !quantity) {
        return res.json({ error: "Missing required fields" });
    }

    // ---------------- STEP 1: Find the Buyer ----------------
    db.query('SELECT * FROM buyers WHERE email = ?', [buyer_email], (err, buyers) => {
        if (err) return res.json({ error: err.message });
        if (buyers.length === 0) return res.json({ error: "Buyer not found" });

        const buyer = buyers[0];

        // ---------------- STEP 2: Find the Farmer by seller_token ----------------
        db.query('SELECT * FROM farmers WHERE seller_token = ?', [farmer_token], (err2, farmers) => {
            if (err2) return res.json({ error: err2.message });
            if (farmers.length === 0) return res.json({ error: "Farmer not found" });

            const farmer = farmers[0];

            // Check if farmer has enough quantity
            if (farmer.waste_qty < quantity) {
                return res.json({ error: `Only ${farmer.waste_qty} units available` });
            }

            const totalPrice = quantity * parseFloat(farmer.waste_price || 0);

            // ---------------- STEP 3: Insert Order ----------------
            const insertSql = `
                INSERT INTO orders 
                (buyer_id, buyer_email, item_id, farmer_id, seller_id, seller_name, waste_type, qty, unit_price, total, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'placed')
            `;
            const values = [
                buyer.id,
                buyer.email,
                farmer.id,           // item_id = farmer.id
                farmer.id,           // farmer_id
                farmer.id,           // seller_id (same as farmer for now)
                farmer.seller_display_name,
                farmer.waste_type,
                quantity,
                farmer.waste_price,
                totalPrice
            ];

            db.query(insertSql, values, (err3, result) => {
                if (err3) return res.json({ error: err3.message });

                // ---------------- STEP 4: Update Farmer Quantity ----------------
                const newQty = farmer.waste_qty - quantity;
                db.query('UPDATE farmers SET waste_qty = ? WHERE id = ?', [newQty, farmer.id], (err4) => {
                    if (err4) console.error("Failed to update farmer quantity:", err4);

                    // Respond with success and updated quantity
                    res.json({ 
                        message: "Order placed successfully", 
                        orderId: result.insertId, 
                        remainingQty: newQty 
                    });
                });
            });
        });
    });
});




// ---------------- START SERVER ----------------
const PORT = 3000;
app.listen(PORT, ()=> console.log(`Server running on port ${PORT}`));




