/**
Authors: [moamen jaber ID:322836354 ,mohamed nasser ID:211580634 ]
 * server.js (Using JSON instead of SQLite)
 * 
 * - Stores users and cart in a JSON file (users.json)
 * - User registration with hashed passwords (bcryptjs)
 * - Login with cookie-based session token
 * - Authentication middleware
 * - CRUD operations for the cart
 * - Logout functionality
 */

const express = require("express");
const bcrypt = require("bcryptjs");
const cookieParser = require("cookie-parser");
const bodyParser = require("body-parser");
const path = require("path");
const crypto = require("crypto");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "users.json");

// ---------- Helpers for JSON storage ----------
function initStore() {
  if (!fs.existsSync(DATA_FILE)) {
    const initial = { users: [], carts: [], _meta: { nextUserId: 1, nextCartId: 1 } };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2));
  }
}

function readStore() {
  initStore();
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function writeStore(store) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2));
}

// ---------- Middleware ----------
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

// ---------- Utility ----------
function generateToken() {
  return crypto.randomBytes(16).toString("hex");
}

function authMiddleware(req, res, next) {
  const token = req.cookies.session;
  if (!token) return res.status(401).json({ error: "Unauthorized" });
  const store = readStore();
  const user = store.users.find(u => u.sessionToken === token);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  req.user = user;
  next();
}

// ---------- Routes ----------

// Register
app.post("/register", (req, res) => {
  const { username, password } = req.body;
  const store = readStore();

  if (!username || !password) return res.status(400).json({ error: "Missing credentials" });
  if (store.users.find(u => u.username === username)) {
    return res.status(400).json({ error: "Username exists" });
  }

  const hashed = bcrypt.hashSync(password, 8);
  const newUser = {
    id: store._meta.nextUserId++,
    username,
    password: hashed,
    sessionToken: null,
  };
  store.users.push(newUser);
  writeStore(store);

  res.json({ success: true });
});

// Login
app.post("/login", (req, res) => {
  const { username, password } = req.body;
  const store = readStore();
  const user = store.users.find(u => u.username === username);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const token = generateToken();
  user.sessionToken = token;
  writeStore(store);

  res.cookie("session", token, { httpOnly: true, sameSite: "Lax" });
  res.json({ success: true });
});

// Main page
app.get("/main", authMiddleware, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "main.html"));
});

// Cart - Get all items
app.get("/cart", authMiddleware, (req, res) => {
  const store = readStore();
  const items = store.carts.filter(c => c.user_id === req.user.id);
  res.json(items);
});

// Cart - Add new item
app.post("/cart", authMiddleware, (req, res) => {
  const { product, quantity, price } = req.body;
  const store = readStore();
  const newItem = {
    id: store._meta.nextCartId++,
    user_id: req.user.id,
    product,
    quantity,
    price,
  };
  store.carts.push(newItem);
  writeStore(store);
  res.json(newItem);
});

// Cart - Update
app.put("/cart/:id", authMiddleware, (req, res) => {
  const { quantity } = req.body;
  const store = readStore();
  const item = store.carts.find(c => c.id == req.params.id && c.user_id === req.user.id);
  if (!item) return res.status(404).json({ error: "Item not found" });
  item.quantity = quantity;
  writeStore(store);
  res.json({ success: true });
});

// Cart - Delete
app.delete("/cart/:id", authMiddleware, (req, res) => {
  const store = readStore();
  store.carts = store.carts.filter(c => !(c.id == req.params.id && c.user_id === req.user.id));
  writeStore(store);
  res.json({ success: true });
});

// Logout
app.post("/logout", authMiddleware, (req, res) => {
  const store = readStore();
  const user = store.users.find(u => u.id === req.user.id);
  if (user) user.sessionToken = null;
  writeStore(store);
  res.clearCookie("session");
  res.json({ success: true });
});

// Fallback route for undefined endpoints
app.use((req, res) => {
  if (req.path.startsWith("/api")) {
    return res.status(404).json({ error: "Not found" });
  }
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Start server
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
