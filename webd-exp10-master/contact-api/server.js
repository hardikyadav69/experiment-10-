require('dotenv').config();
const express   = require('express');
const cors      = require('cors');
const mongoose  = require('mongoose');
const Contact   = require('./models/Contact');

const app  = express();
const PORT = process.env.PORT || 4000;

// ─── CORS ───────────────────────────────────────────────────────────────────
// Allow any Netlify domain + localhost in development
const allowedOrigins = [
  /^https:\/\/.*\.netlify\.app$/,
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/
];
if (process.env.FRONTEND_URL) allowedOrigins.push(process.env.FRONTEND_URL);

app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    const ok = allowedOrigins.some(p => p instanceof RegExp ? p.test(origin) : p === origin);
    ok ? cb(null, true) : cb(new Error(`CORS: ${origin} not allowed`));
  },
  credentials: true
}));
app.use(express.json());

// ─── MongoDB ─────────────────────────────────────────────────────────────────
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => { console.error('❌ MongoDB error:', err.message); process.exit(1); });

// ─── Health Check ────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

// ─── POST /api/contact — Submit a new message ────────────────────────────────
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    // Basic email format check
    const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRx.test(email)) {
      return res.status(400).json({ message: 'Invalid email address.' });
    }

    const contact = new Contact({ name: name.trim(), email: email.toLowerCase().trim(), subject: subject.trim(), message: message.trim() });
    await contact.save();

    console.log(`📨 New contact from ${email} — "${subject}"`);
    res.status(201).json({ message: 'Message received! We\'ll reply within 24 hours.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
});

// ─── GET /api/contacts — Admin: view all messages (API-key protected) ─────────
app.get('/api/contacts', (req, res, next) => {
  const key = req.headers['x-admin-key'];
  if (!key || key !== process.env.ADMIN_API_KEY) {
    return res.status(401).json({ message: 'Unauthorized.' });
  }
  next();
}, async (req, res) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    res.json({ total: contacts.length, contacts });
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

// ─── Start ───────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 NexaCore Contact API on http://localhost:${PORT}`);
});
