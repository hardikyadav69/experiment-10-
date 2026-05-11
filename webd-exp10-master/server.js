require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');

const authRoutes = require('./routes/auth');
const authMiddleware = require('./middleware/auth');
const Movie = require('./models/Movie');

const app = express();
const PORT = process.env.PORT || 3000;

// ---------------------------------------------------------------------------
// CORS Configuration
// In production the frontend is hosted on Netlify. We allow:
//   - Any *.netlify.app subdomain
//   - The exact custom domain if set via FRONTEND_URL env var
//   - localhost for local development
// ---------------------------------------------------------------------------
const allowedOrigins = [
  /^https:\/\/.*\.netlify\.app$/,   // any Netlify preview / deploy URL
  /^http:\/\/localhost(:\d+)?$/,     // local development
  /^http:\/\/127\.0\.0\.1(:\d+)?$/  // local development (alt)
];

// Allow an explicit custom domain via environment variable (e.g. your production domain)
if (process.env.FRONTEND_URL) {
  allowedOrigins.push(process.env.FRONTEND_URL);
}

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g. mobile apps, Postman, server-to-server)
    if (!origin) return callback(null, true);

    const allowed = allowedOrigins.some(pattern =>
      pattern instanceof RegExp ? pattern.test(origin) : pattern === origin
    );

    if (allowed) {
      callback(null, true);
    } else {
      callback(new Error(`CORS: Origin '${origin}' not allowed`));
    }
  },
  credentials: true
}));

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------------------------------------------------------------------------
// Database Connection
// ---------------------------------------------------------------------------
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => {
    console.error('❌ Could not connect to MongoDB:', err.message);
    process.exit(1); // Exit so Render restarts the dyno automatically
  });

// ---------------------------------------------------------------------------
// Health Check — used by Render and uptime monitors
// ---------------------------------------------------------------------------
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString()
  });
});

// ---------------------------------------------------------------------------
// Auth Routes
// ---------------------------------------------------------------------------
app.use('/api/auth', authRoutes);

// ---------------------------------------------------------------------------
// Movie API Endpoints
// ---------------------------------------------------------------------------

// Get all movies (Public)
app.get('/api/movies', async (req, res) => {
  try {
    const movies = await Movie.find();
    res.json(movies);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching movies', error: error.message });
  }
});

// Get a single movie by ID (Public)
app.get('/api/movies/:id', async (req, res) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }
    res.json(movie);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching movie', error: error.message });
  }
});

// Protected Routes (Require Authentication)

// Add a new movie
app.post('/api/movies', authMiddleware, async (req, res) => {
  try {
    const { title, director, year, genre, rating } = req.body;
    if (!title || !director || !year || !genre || !rating) {
      return res.status(400).json({ message: 'Please provide title, director, year, genre, and rating' });
    }

    const newMovie = new Movie({
      title,
      director,
      year: parseInt(year, 10),
      genre,
      rating: parseFloat(rating)
    });

    await newMovie.save();
    res.status(201).json(newMovie);
  } catch (error) {
    res.status(500).json({ message: 'Error adding movie', error: error.message });
  }
});

// Update an existing movie
app.put('/api/movies/:id', authMiddleware, async (req, res) => {
  try {
    const { title, director, year, genre, rating } = req.body;

    const updatedMovie = await Movie.findByIdAndUpdate(
      req.params.id,
      {
        title,
        director,
        year: year ? parseInt(year, 10) : undefined,
        genre,
        rating: rating ? parseFloat(rating) : undefined
      },
      { new: true, runValidators: true }
    );

    if (!updatedMovie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    res.json(updatedMovie);
  } catch (error) {
    res.status(500).json({ message: 'Error updating movie', error: error.message });
  }
});

// Delete a movie
app.delete('/api/movies/:id', authMiddleware, async (req, res) => {
  try {
    const deletedMovie = await Movie.findByIdAndDelete(req.params.id);

    if (!deletedMovie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    res.json({ message: 'Movie deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting movie', error: error.message });
  }
});

// ---------------------------------------------------------------------------
// Fallback — serve index.html for unknown routes (SPA support)
// ---------------------------------------------------------------------------
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start the server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT} [${process.env.NODE_ENV || 'development'}]`);
});
