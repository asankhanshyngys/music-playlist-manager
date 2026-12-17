const form = document.querySelector('#song-form');
const errorBox = document.querySelector('#error');
const filter = document.querySelector('#artist-filter');
const list = document.querySelector('#song-list');
const emptyMessage = document.querySelector('#empty');

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${rest}`;
}

function renderSongs(songs) {
  list.innerHTML = '';
  emptyMessage.hidden = songs.length > 0;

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
      cell.textContent = value;
      row.appendChild(cell);
    }
    list.appendChild(row);
  }
}

async function loadSongs() {
  const artist = filter.value;
  const url = artist
    ? `/api/songs?artist=${encodeURIComponent(artist)}`
    : '/api/songs';

  const response = await fetch(url);
  const songs = await response.json();
  renderSongs(songs);
}

async function loadArtists() {
  const response = await fetch('/api/songs');
  const songs = await response.json();
  const artists = [...new Set(songs.map((song) => song.artist))].sort();
  const selected = filter.value;

  filter.innerHTML = '<option value="">All artists</option>';
  for (const artist of artists) {
    const option = document.createElement('option');
    option.value = artist;
    option.textContent = artist;
    filter.appendChild(option);
  }
  filter.value = selected;
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

function clearError() {
  errorBox.textContent = '';
  errorBox.hidden = true;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault(); 

  const fields = form.elements;
  const song = {
    title: fields.title.value,
    artist: fields.artist.value,
    album: fields.album.value,
    genre: fields.genre.value,
    durationSec: Number(fields.durationSec.value),
    explicit: fields.explicit.checked,
    releaseDate: fields.releaseDate.value,
  };

  try {
    const response = await fetch('/api/songs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(song),
    });
    const data = await response.json();

    if (!response.ok) {
      showError(data.error); 
      return;
    }

    clearError();
    form.reset();
    await loadArtists();
    await loadSongs();
  } catch (error) {
    showError('Could not reach the server');
  }
});

filter.addEventListener('change', loadSongs);

loadArtists();
loadSongs();