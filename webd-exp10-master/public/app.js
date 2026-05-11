// ---------------------------------------------------------------------------
// Dynamic API URL Resolution
// ---------------------------------------------------------------------------
const BASE_URL = (typeof window.RENDER_API_URL !== 'undefined' && window.RENDER_API_URL)
  ? window.RENDER_API_URL
  : '';

const API_URL  = `${BASE_URL}/api/movies`;
const AUTH_URL = `${BASE_URL}/api/auth`;

// DOM Elements
const movieForm = document.getElementById('movie-form');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const moviesGrid = document.getElementById('movies-grid');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const genreFilter = document.getElementById('genre-filter');

// Auth DOM Elements
const guestView = document.getElementById('guest-view');
const userView = document.getElementById('user-view');
const usernameDisplay = document.getElementById('username-display');
const showLoginBtn = document.getElementById('show-login-btn');
const showRegisterBtn = document.getElementById('show-register-btn');
const logoutBtn = document.getElementById('logout-btn');
const authModal = document.getElementById('auth-modal');
const authForm = document.getElementById('auth-form');
const authTitle = document.getElementById('auth-title');
const authUsernameInput = document.getElementById('auth-username');
const authPasswordInput = document.getElementById('auth-password');
const closeModal = document.getElementById('close-modal');
const formSection = document.querySelector('.form-section');

// Form Inputs
const idInput = document.getElementById('movie-id');
const titleInput = document.getElementById('title');
const directorInput = document.getElementById('director');
const yearInput = document.getElementById('year');
const genreInput = document.getElementById('genre');
const ratingInput = document.getElementById('rating');

// State
let isEditing = false;
let allMovies = [];
let currentUser = {
  token: localStorage.getItem('token'),
  username: localStorage.getItem('username')
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  updateAuthState();
  fetchMovies();
});

// Event Listeners
movieForm.addEventListener('submit', handleFormSubmit);
cancelBtn.addEventListener('click', resetForm);
searchInput.addEventListener('input', handleFilter);
genreFilter.addEventListener('change', handleFilter);

// Auth Event Listeners
showLoginBtn.addEventListener('click', () => openAuthModal('login'));
showRegisterBtn.addEventListener('click', () => openAuthModal('register'));
closeModal.addEventListener('click', () => authModal.classList.add('hidden'));
authForm.addEventListener('submit', handleAuthSubmit);
logoutBtn.addEventListener('click', logout);

// --- Auth Functions ---

function updateAuthState() {
  if (currentUser.token) {
    guestView.classList.add('hidden');
    userView.classList.remove('hidden');
    usernameDisplay.textContent = `Hi, ${currentUser.username}`;
    formSection.classList.remove('hidden');
  } else {
    guestView.classList.remove('hidden');
    userView.classList.add('hidden');
    formSection.classList.add('hidden');
  }
}

function openAuthModal(mode) {
  authTitle.textContent = mode === 'login' ? 'Login' : 'Register';
  authForm.dataset.mode = mode;
  authModal.classList.remove('hidden');
  authUsernameInput.focus();
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  const mode = authForm.dataset.mode;
  const username = authUsernameInput.value.trim();
  const password = authPasswordInput.value.trim();

  try {
    const response = await fetch(`${AUTH_URL}/${mode}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Authentication failed');

    if (mode === 'login') {
      currentUser.token = data.token;
      currentUser.username = data.username;
      localStorage.setItem('token', data.token);
      localStorage.setItem('username', data.username);
      showToast('Logged in successfully!');
      authModal.classList.add('hidden');
      updateAuthState();
      fetchMovies();
    } else {
      showToast('Registered successfully! You can now log in.');
      openAuthModal('login');
    }

    authForm.reset();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function logout() {
  currentUser.token = null;
  currentUser.username = null;
  localStorage.removeItem('token');
  localStorage.removeItem('username');
  showToast('Logged out');
  updateAuthState();
  fetchMovies();
}

// --- API Functions ---

async function fetchMovies() {
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error('Failed to fetch movies');
    allMovies = await response.json();
    handleFilter();
  } catch (error) {
    console.error('Error fetching movies:', error);
    showToast('Failed to load movies', 'error');
  }
}

function getFilteredMovies() {
  const query = searchInput.value.toLowerCase().trim();
  const genre = genreFilter.value;

  return allMovies.filter(movie => {
    const matchesSearch = !query ||
      movie.title.toLowerCase().includes(query) ||
      movie.director.toLowerCase().includes(query) ||
      movie.year.toString().includes(query);
    const matchesGenre = !genre || movie.genre === genre;
    return matchesSearch && matchesGenre;
  });
}

function handleFilter() {
  renderMovies(getFilteredMovies());
}

function renderMovies(moviesToRender) {
  moviesGrid.innerHTML = '';

  if (moviesToRender.length === 0) {
    emptyState.classList.remove('hidden');
  } else {
    emptyState.classList.add('hidden');

    moviesToRender.forEach((movie, index) => {
      const card = document.createElement('div');
      card.className = 'movie-card fade-in';
      card.style.animationDelay = `${index * 0.05}s`;

      const actionsHTML = currentUser.token ? `
        <div class="movie-actions">
          <button class="action-btn edit-btn" onclick="editMovie('${movie._id}')" title="Edit">
            <i class='bx bx-edit-alt'></i>
          </button>
          <button class="action-btn delete-btn" onclick="deleteMovie('${movie._id}')" title="Delete">
            <i class='bx bx-trash'></i>
          </button>
        </div>
      ` : '';

      card.innerHTML = `
        <div class="rating-badge"><i class='bx bxs-star'></i> ${movie.rating}</div>
        <div class="movie-info">
          <h3>${escapeHTML(movie.title)}</h3>
          <div class="movie-meta">
            <div class="meta-row"><i class='bx bx-user'></i> ${escapeHTML(movie.director)}</div>
            <div class="meta-row"><i class='bx bx-calendar'></i> ${movie.year}</div>
          </div>
          <div class="genre-badge">${escapeHTML(movie.genre)}</div>
        </div>
        ${actionsHTML}
      `;

      moviesGrid.appendChild(card);
    });
  }
}

// Handle Form Submit
async function handleFormSubmit(e) {
  e.preventDefault();

  const movieData = {
    title: titleInput.value.trim(),
    director: directorInput.value.trim(),
    year: parseInt(yearInput.value, 10),
    genre: genreInput.value,
    rating: parseFloat(ratingInput.value)
  };

  if (isEditing) {
    await updateMovie(idInput.value, movieData);
  } else {
    await addMovie(movieData);
  }
}

async function addMovie(movieData) {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${currentUser.token}`
      },
      body: JSON.stringify(movieData)
    });

    if (!response.ok) throw new Error('Failed to add movie');

    const newMovie = await response.json();
    allMovies.push(newMovie);
    handleFilter();
    resetForm();
    showToast('Movie added successfully!', 'success');
  } catch (error) {
    console.error('Error adding movie:', error);
    showToast('Failed to add movie', 'error');
  }
}

async function updateMovie(id, movieData) {
  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${currentUser.token}`
      },
      body: JSON.stringify(movieData)
    });

    if (!response.ok) throw new Error('Failed to update movie');

    const updatedMovie = await response.json();
    const index = allMovies.findIndex(m => m._id === id);
    if (index !== -1) allMovies[index] = updatedMovie;

    handleFilter();
    resetForm();
    showToast('Movie updated successfully!', 'success');
  } catch (error) {
    console.error('Error updating movie:', error);
    showToast('Failed to update movie', 'error');
  }
}

async function deleteMovie(id) {
  if (!confirm('Are you sure you want to delete this movie?')) return;

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${currentUser.token}` }
    });

    if (!response.ok) throw new Error('Failed to delete movie');

    allMovies = allMovies.filter(m => m._id !== id);
    handleFilter();
    showToast('Movie deleted', 'success');

    if (isEditing && idInput.value === id) resetForm();
  } catch (error) {
    console.error('Error deleting movie:', error);
    showToast('Failed to delete movie', 'error');
  }
}

window.editMovie = function(id) {
  const movie = allMovies.find(m => m._id === id);
  if (!movie) return;

  isEditing = true;
  idInput.value = movie._id;
  titleInput.value = movie.title;
  directorInput.value = movie.director;
  yearInput.value = movie.year;
  genreInput.value = movie.genre;
  ratingInput.value = movie.rating;

  formTitle.textContent = 'Edit Movie';
  submitBtn.innerHTML = `<span>Update Movie</span><i class='bx bx-check'></i>`;
  cancelBtn.classList.remove('hidden');

  if (window.innerWidth < 992) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  titleInput.focus();
};

function resetForm() {
  isEditing = false;
  movieForm.reset();
  idInput.value = '';
  formTitle.textContent = 'Add New Movie';
  submitBtn.innerHTML = `<span>Add Movie</span><i class='bx bx-plus-circle'></i>`;
  cancelBtn.classList.add('hidden');
}

// Toast Notification
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.style.cssText = `
    position:fixed; bottom:20px; right:20px;
    padding:12px 24px; border-radius:8px;
    background:${type === 'success' ? '#10b981' : '#ef4444'};
    color:white; font-weight:500;
    box-shadow:0 4px 12px rgba(0,0,0,0.15);
    z-index:3000; animation:fadeInUp 0.3s ease-out;
  `;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'fadeOutDown 0.3s ease-in forwards';
    setTimeout(() => { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 300);
  }, 3000);
}

function escapeHTML(str) {
  const p = document.createElement('p');
  p.appendChild(document.createTextNode(str));
  return p.innerHTML;
}

// Animation keyframes
const style = document.createElement('style');
style.textContent = `
  @keyframes fadeInUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
  @keyframes fadeOutDown { from { opacity:1; transform:translateY(0); } to { opacity:0; transform:translateY(20px); } }
`;
document.head.appendChild(style);
