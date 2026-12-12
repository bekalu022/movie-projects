
/* 1. TMDB API CONFIGURATION */

const API_TOKEN = import.meta.env.VITE_TMDB_TOKEN;

const BASE_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p/w500";


/* 2. GET HTML ELEMENTS */

const movieContainer = document.getElementById("movieContainer");
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const genreFilter = document.getElementById("genreFilter");
const message = document.getElementById("message");

const homeBtn = document.getElementById("homeBtn");
const watchlistBtn = document.getElementById("watchlistBtn");
const watchlistCount = document.getElementById("watchlistCount");

const movieModal = document.getElementById("movieModal");
const movieDetails = document.getElementById("movieDetails");
const closeModal = document.getElementById("closeModal");
const sectionTitle = document.getElementById("sectionTitle");


/* 3. APP DATA */

let currentMovies = [];
let genres = [];

let watchlist = JSON.parse(
  localStorage.getItem("movieWatchlist")
) || [];

let currentPage = "home";


/* 4. API REQUEST FUNCTION */

async function fetchFromTMDB(endpoint) {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${API_TOKEN}`,
      accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error("Unable to load movie data. Check your API token.");
  }

  return await response.json();
}


/* 5. LOAD POPULAR MOVIES */

async function loadPopularMovies() {
  currentPage = "home";
  sectionTitle.textContent = "Popular Movies";

  showMessage("Loading popular movies...");

  try {
    const data = await fetchFromTMDB("/movie/popular?language=en-US&page=1");

    currentMovies = data.results;

    displayMovies(currentMovies);
  } catch (error) {
    showMessage(error.message);
  }
}


/* 6. DISPLAY MOVIES */

function displayMovies(movies) {
  movieContainer.innerHTML = "";

  if (movies.length === 0) {
    showMessage("No movies found.");
    return;
  }

  showMessage("");

  movies.forEach((movie) => {
    const poster = movie.poster_path
      ? IMAGE_URL + movie.poster_path
      : "";

    const isAdded = watchlist.some(
      (item) => item.id === movie.id
    );

    const card = document.createElement("article");
    card.className = "movie-card";

    card.innerHTML = `
      <img
        class="movie-poster"
        src="${poster}"
        alt="${movie.title}"
        onerror="this.style.visibility='hidden'"
      >

      <div class="movie-info">
        <h3>${movie.title}</h3>

        <p>📅 ${movie.release_date || "Unknown date"}</p>

        <p>⭐ ${movie.vote_average?.toFixed(1) || "N/A"}</p>

        <div class="movie-actions">
          <button class="details-btn" data-details="${movie.id}">
            View Details
          </button>

          <button class="watchlist-btn" data-watchlist="${movie.id}">
            ${isAdded ? "Remove from Watchlist" : "Add to Watchlist"}
          </button>
        </div>
      </div>
    `;

    movieContainer.appendChild(card);
  });
}


/* 7. SEARCH MOVIES */

async function searchMovies(query) {
  if (!query.trim()) {
    loadPopularMovies();
    return;
  }

  currentPage = "search";
  sectionTitle.textContent = "Search Results";

  showMessage("Searching movies...");

  try {
    const endpoint = `/search/movie?query=${encodeURIComponent(query)}&language=en-US&page=1`;

    const data = await fetchFromTMDB(endpoint);

    currentMovies = data.results;

    displayMovies(currentMovies);
  } catch (error) {
    showMessage(error.message);
  }
}


/* 8. LOAD MOVIE GENRES */

async function loadGenres() {
  try {
    const data = await fetchFromTMDB("/genre/movie/list?language=en");

    genres = data.genres;

    genres.forEach((genre) => {
      const option = document.createElement("option");

      option.value = genre.id;
      option.textContent = genre.name;

      genreFilter.appendChild(option);
    });
  } catch (error) {
    console.error("Could not load genres:", error);
  }
}


/* 9. FILTER MOVIES */

function filterMovies() {
  const selectedGenre = Number(genreFilter.value);

  if (!selectedGenre) {
    displayMovies(currentMovies);
    return;
  }

  const filteredMovies = currentMovies.filter((movie) =>
    movie.genre_ids?.includes(selectedGenre)
  );

  displayMovies(filteredMovies);
}


/* 10. MOVIE DETAILS */

async function showMovieDetails(movieId) {
  movieModal.classList.remove("hidden");
  movieDetails.innerHTML = "<p>Loading movie details...</p>";

  try {
    const movie = await fetchFromTMDB(`/movie/${movieId}?language=en-US`);

    const poster = movie.poster_path
      ? IMAGE_URL + movie.poster_path
      : "";

    const genreNames = movie.genres
      .map((genre) => genre.name)
      .join(", ");

    movieDetails.innerHTML = `
      <div class="details-layout">
        <img src="${poster}" alt="${movie.title}">

        <div class="details-text">
          <h2>${movie.title}</h2>

          <p>⭐ Rating: ${movie.vote_average.toFixed(1)}</p>

          <p>📅 Release date: ${movie.release_date || "Unknown"}</p>

          <p>🎭 Genres: ${genreNames}</p>

          <p>⏱ Runtime: ${movie.runtime || "Unknown"} minutes</p>

          <p>${movie.overview || "No description available."}</p>
        </div>
      </div>
    `;
  } catch (error) {
    movieDetails.textContent = error.message;
  }
}


/* 11. ADD AND REMOVE WATCHLIST */

function toggleWatchlist(movieId) {
  const existingMovie = watchlist.find(
    (movie) => movie.id === movieId
  );

  if (existingMovie) {
    watchlist = watchlist.filter(
      (movie) => movie.id !== movieId
    );
  } else {
    const movie = currentMovies.find(
      (item) => item.id === movieId
    );

    if (movie) {
      watchlist.push(movie);
    }
  }

  saveWatchlist();

  if (currentPage === "watchlist") {
    displayMovies(watchlist);
  } else {
    displayMovies(currentMovies);
  }
}


/* 12. SAVE WATCHLIST */

function saveWatchlist() {
  localStorage.setItem(
    "movieWatchlist",
    JSON.stringify(watchlist)
  );

  watchlistCount.textContent = watchlist.length;
}


/* 13. SHOW WATCHLIST */

function showWatchlist() {
  currentPage = "watchlist";

  sectionTitle.textContent = "My Watchlist";

  genreFilter.value = "";

  displayMovies(watchlist);
}


/* 14. SHOW MESSAGE */

function showMessage(text) {
  message.textContent = text;
}


/* 15. EVENT LISTENERS */

// Search form
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();

  searchMovies(searchInput.value);
});

// Genre filter
genreFilter.addEventListener("change", filterMovies);

// Home button
homeBtn.addEventListener("click", () => {
  homeBtn.classList.add("active");
  watchlistBtn.classList.remove("active");

  searchInput.value = "";
  genreFilter.value = "";

  loadPopularMovies();
});

// Watchlist button
watchlistBtn.addEventListener("click", () => {
  watchlistBtn.classList.add("active");
  homeBtn.classList.remove("active");

  showWatchlist();
});

// Movie card buttons
movieContainer.addEventListener("click", (event) => {
  const detailsId = event.target.dataset.details;
  const watchlistId = event.target.dataset.watchlist;

  if (detailsId) {
    showMovieDetails(Number(detailsId));
  }

  if (watchlistId) {
    toggleWatchlist(Number(watchlistId));
  }
});

// Close modal
closeModal.addEventListener("click", () => {
  movieModal.classList.add("hidden");
});

// Close modal by clicking outside
movieModal.addEventListener("click", (event) => {
  if (event.target === movieModal) {
    movieModal.classList.add("hidden");
  }
});


/* 16. START THE APPLICATION */

async function initializeApp() {
  saveWatchlist();

  if (API_TOKEN === "PASTE_YOUR_TMDB_READ_ACCESS_TOKEN") {
    showMessage("Please add your TMDB API Read Access Token in script.js");
    return;
  }

  await loadGenres();
  await loadPopularMovies();
}

initializeApp();
