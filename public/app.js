// ---------- elements ----------
const form = document.querySelector('#song-form');
const formTitle = document.querySelector('#form-title');
const submitButton = document.querySelector('#submit-button');
const cancelEditButton = document.querySelector('#cancel-edit');

const successBox = document.querySelector('#success');
const errorBox = document.querySelector('#error');
const errorText = document.querySelector('#error-text');
const errorDetails = document.querySelector('#error-details');

const searchInput = document.querySelector('#search');
const artistFilter = document.querySelector('#artist-filter');
const sortSelect = document.querySelector('#sort');
const orderSelect = document.querySelector('#order');
const limitSelect = document.querySelector('#limit');

const list = document.querySelector('#song-list');
const listStatus = document.querySelector('#list-status');
const prevButton = document.querySelector('#prev-page');
const nextButton = document.querySelector('#next-page');
const pageInfo = document.querySelector('#page-info');

const details = document.querySelector('#details');
const detailsList = document.querySelector('#details-list');

let currentPage = 1;
let editingId = null; // id of the song in the form, or null when adding

form.elements.releaseDate.max = new Date().toISOString().slice(0, 10);

// ---------- helpers ----------

function formatDuration(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = String(seconds % 60).padStart(2, '0');
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}`
    : `${minutes}:${rest}`;
}

// Calls the API. Returns the JSON body, or null for 204.
// If the response is an error, throws it so the caller can show it.
async function api(url, options = {}) {
  const response = await fetch(url, options);
  if (response.status === 204) {
    return null;
  }
  const data = await response.json();
  if (!response.ok) {
    throw data;
  }
  return data;
}

function showSuccess(text) {
  clearMessages();
  successBox.textContent = text;
  successBox.hidden = false;
}

function showError(error) {
  clearMessages();
  // error is the JSON from the server, or a network error
  errorText.textContent = error.message || 'Could not reach the server';
  for (const detail of error.details || []) {
    const item = document.createElement('li');
    item.textContent = detail.message;
    errorDetails.appendChild(item);
  }
  errorBox.hidden = false;
}

function clearMessages() {
  successBox.hidden = true;
  errorBox.hidden = true;
  errorDetails.replaceChildren();
}

function makeButton(text, className, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.className = className;
  button.addEventListener('click', onClick);
  return button;
}

// ---------- genres ----------

// Fills the dropdown in the form from the genres table
async function loadGenres() {
  try {
    const genres = await api('/api/genres');
    for (const genre of genres) {
      form.elements.genreId.appendChild(new Option(genre.name, genre.id));
    }
  } catch (error) {
    showError(error);
  }
}

// ---------- statistics ----------

async function loadStats() {
  try {
    const stats = await api('/api/songs/stats');
    document.querySelector('#stat-total').textContent = stats.totalSongs;
    document.querySelector('#stat-duration').textContent = formatDuration(stats.totalDurationSec);
    document.querySelector('#stat-average').textContent = formatDuration(stats.averageDurationSec);
    document.querySelector('#stat-explicit').textContent = stats.explicitSongs;

    const genres = Object.entries(stats.songsByGenre)
      .sort((a, b) => b[1] - a[1])
      .map(([genre, count]) => `${genre}: ${count}`);
    document.querySelector('#stat-genres').textContent =
      genres.length ? `By genre — ${genres.join(' · ')}` : '';

    // Fill the artist filter with every artist, keeping the current choice
    const selected = artistFilter.value;
    artistFilter.replaceChildren(new Option('All artists', ''));
    for (const artist of Object.keys(stats.songsByArtist).sort()) {
      artistFilter.appendChild(new Option(`${artist} (${stats.songsByArtist[artist]})`, artist));
    }
    artistFilter.value = stats.songsByArtist[selected] ? selected : '';
  } catch (error) {
    showError(error);
  }
}

// ---------- song list ----------

function buildQuery() {
  const params = new URLSearchParams();
  if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
  if (artistFilter.value) params.set('artist', artistFilter.value);
  if (sortSelect.value) {
    params.set('sort', sortSelect.value);
    params.set('order', orderSelect.value);
  }
  params.set('page', currentPage);
  params.set('limit', limitSelect.value);
  return params.toString();
}

function renderSongs(songs) {
  list.replaceChildren();

  for (const song of songs) {
    const row = document.createElement('tr');
    const cells = [
      song.title,
      song.artist,
      song.album,
      song.genre,
      formatDuration(song.durationSec),
      song.releaseDate,
      song.explicit ? 'Yes' : 'No',
    ];
    for (const value of cells) {
      const cell = document.createElement('td');
      cell.textContent = value; // textContent keeps user text safe
      row.appendChild(cell);
    }

    const actions = document.createElement('td');
    actions.className = 'actions';
    actions.append(
      makeButton('View', 'small secondary', () => showDetails(song.id)),
      makeButton('Edit', 'small secondary', () => startEdit(song.id)),
      makeButton('Delete', 'small danger', () => deleteSong(song))
    );
    row.appendChild(actions);
    list.appendChild(row);
  }
}

async function loadSongs() {
  listStatus.textContent = 'Loading…';
  listStatus.hidden = false;

  try {
    const { data, pagination } = await api(`/api/songs?${buildQuery()}`);

    // e.g. the last song on the last page was deleted
    if (data.length === 0 && pagination.totalPages > 0 && currentPage > pagination.totalPages) {
      currentPage = pagination.totalPages;
      return loadSongs();
    }

    renderSongs(data);
    listStatus.textContent = 'No songs found.';
    listStatus.hidden = data.length > 0;

    const totalPages = Math.max(pagination.totalPages, 1);
    pageInfo.textContent = `Page ${pagination.page} of ${totalPages} (${pagination.totalItems} songs)`;
    prevButton.disabled = pagination.page <= 1;
    nextButton.disabled = pagination.page >= totalPages;
  } catch (error) {
    list.replaceChildren();
    listStatus.textContent = 'Could not load songs.';
    showError(error);
  }
}

async function refresh() {
  await Promise.all([loadStats(), loadSongs()]);
}

// ---------- details ----------

async function showDetails(id) {
  try {
    const song = await api(`/api/songs/${encodeURIComponent(id)}`);
    const rows = [
      ['ID', song.id],
      ['Title', song.title],
      ['Artist', song.artist],
      ['Album', song.album],
      ['Genre', song.genre],
      ['Duration', `${formatDuration(song.durationSec)} (${song.durationSec} s)`],
      ['Release date', song.releaseDate],
      ['Explicit', song.explicit ? 'Yes' : 'No'],
    ];
    detailsList.replaceChildren();
    for (const [label, value] of rows) {
      const term = document.createElement('dt');
      term.textContent = label;
      const description = document.createElement('dd');
      description.textContent = value;
      detailsList.append(term, description);
    }
    details.hidden = false;
    details.scrollIntoView({ behavior: 'smooth' });
  } catch (error) {
    showError(error);
  }
}

document.querySelector('#close-details').addEventListener('click', () => {
  details.hidden = true;
});

// ---------- create / edit ----------

async function startEdit(id) {
  try {
    const song = await api(`/api/songs/${encodeURIComponent(id)}`);
    editingId = song.id;
    form.elements.title.value = song.title;
    form.elements.artist.value = song.artist;
    form.elements.album.value = song.album;
    form.elements.genreId.value = song.genreId;
    form.elements.durationSec.value = song.durationSec;
    form.elements.releaseDate.value = song.releaseDate;
    form.elements.explicit.checked = song.explicit;

    formTitle.textContent = `Edit "${song.title}"`;
    submitButton.textContent = 'Save changes';
    cancelEditButton.hidden = false;
    clearMessages();
    form.scrollIntoView({ behavior: 'smooth' });
  } catch (error) {
    showError(error);
  }
}

function stopEdit() {
  editingId = null;
  form.reset();
  formTitle.textContent = 'Add a song';
  submitButton.textContent = 'Add song';
  cancelEditButton.hidden = true;
}

cancelEditButton.addEventListener('click', () => {
  stopEdit();
  clearMessages();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const fields = form.elements;
  const song = {
    title: fields.title.value,
    artist: fields.artist.value,
    album: fields.album.value,
    genreId: Number(fields.genreId.value),
    durationSec: Number(fields.durationSec.value),
    explicit: fields.explicit.checked,
    releaseDate: fields.releaseDate.value,
  };

  const isEdit = editingId !== null;
  const url = isEdit ? `/api/songs/${encodeURIComponent(editingId)}` : '/api/songs';

  submitButton.disabled = true;
  try {
    const saved = await api(url, {
      method: isEdit ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(song),
    });
    stopEdit();
    showSuccess(isEdit ? `"${saved.title}" was updated.` : `"${saved.title}" was added.`);
    await refresh();
  } catch (error) {
    showError(error);
  } finally {
    submitButton.disabled = false;
  }
});

// ---------- delete ----------

async function deleteSong(song) {
  if (!confirm(`Delete "${song.title}" by ${song.artist}?`)) {
    return;
  }
  try {
    await api(`/api/songs/${encodeURIComponent(song.id)}`, { method: 'DELETE' });
    if (editingId === song.id) stopEdit();
    details.hidden = true;
    showSuccess(`"${song.title}" was deleted.`);
    await refresh();
  } catch (error) {
    showError(error);
  }
}

// ---------- search, filter, sort, pagination ----------

let searchTimer;
searchInput.addEventListener('input', () => {
  // wait until the user stops typing for 300 ms
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    currentPage = 1;
    loadSongs();
  }, 300);
});

for (const control of [artistFilter, sortSelect, orderSelect, limitSelect]) {
  control.addEventListener('change', () => {
    currentPage = 1;
    loadSongs();
  });
}

prevButton.addEventListener('click', () => {
  currentPage -= 1;
  loadSongs();
});

nextButton.addEventListener('click', () => {
  currentPage += 1;
  loadSongs();
});

// ---------- external API ----------

const externalForm = document.querySelector('#external-form');
const externalQuery = document.querySelector('#external-query');
const externalButton = document.querySelector('#external-button');
const externalStatus = document.querySelector('#external-status');
const externalList = document.querySelector('#external-list');

function showExternalStatus(text, isError) {
  externalStatus.textContent = text;
  externalStatus.className = isError ? 'message error' : 'muted';
  externalStatus.hidden = false;
}

externalForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  externalList.replaceChildren();
  showExternalStatus('Loading…', false);
  externalButton.disabled = true;

  try {
    const params = new URLSearchParams({ query: externalQuery.value.trim() });
    const songs = await api(`/api/external?${params}`);
    for (const song of songs) {
      const item = document.createElement('li');
      item.textContent = [`${song.title} — ${song.artist}`, song.album, song.releaseDate]
        .filter(Boolean)
        .join(' · ');
      externalList.appendChild(item);
    }
    externalStatus.hidden = true;
  } catch (error) {
    // For example 400 (empty query), 404 (no results) or 502 (iTunes is unavailable)
    showExternalStatus(error.requestId ? error.message : 'Could not reach the server', true);
  } finally {
    externalButton.disabled = false;
  }
});

loadGenres();
refresh();
