# Music Playlist Manager

A web application for managing a list of songs, built with **Node.js and Express** using a layered architecture. Data is stored in a JSON file (no database).

- **Main resource:** songs
- **Original filter field:** `artist`

## Requirements

- Node.js (current LTS or newer)
- npm

## Running

```bash
npm install    # installs Express
npm start      # start the server
npm run dev    # start with auto-restart on file changes
```

The server listens on `process.env.PORT`, or on port **3000** if it is not set:

```
Server is running on http://localhost:3000
```

Open http://localhost:3000 in a browser to use the dashboard.

## Architecture

```
music-playlist-manager/
├── server.js                        # starts the HTTP server (app.listen)
├── app.js                           # configures Express, middleware and routes
├── routes/songs.routes.js           # connects HTTP methods and paths to controllers
├── controllers/songs.controller.js  # reads req, calls the service, sends res
├── services/songs.service.js        # business logic: filtering, search, sort, pages, stats, rules
├── repositories/songs.repository.js # reads and writes data/songs.json (async)
├── middleware/
│   ├── requestId.js                 # gives every request a unique id
│   ├── logger.js                    # logs every request to the terminal and logs/requests.log
│   ├── validateSong.js              # reusable validation for POST, PUT and PATCH
│   ├── methodNotAllowed.js          # 405 with an Allow header
│   ├── notFound.js                  # 404 for unknown routes
│   └── errorHandler.js              # centralized error handling
├── utils/HttpError.js               # error class that carries an HTTP status
├── data/songs.json                  # song records
├── public/                          # front-end: index.html, style.css, app.js
└── logs/requests.log                # created automatically
```

A request flows like this:

```
request → requestId → logger → express.json() → router → validateSong → controller → service → repository → songs.json
                                                                                  ↓ (any error)
                                                                            errorHandler → JSON error response
```

Rules followed by the layers:

- Routes contain no business logic.
- Controllers never read or write the JSON file.
- Services never use `req` or `res`.
- Repositories never send HTTP responses.
- All file operations are asynchronous (`node:fs/promises`).

## API

| Method | Endpoint | Description | Status |
|---|---|---|---|
| GET | `/api/songs` | List songs (with filter, search, sort, pages) | 200, 400 |
| GET | `/api/songs/stats` | Statistics about all songs | 200 |
| GET | `/api/songs/:id` | Get one song | 200, 404 |
| POST | `/api/songs` | Create a song | 201, 400, 409 |
| PUT | `/api/songs/:id` | Replace all fields of a song | 200, 400, 404, 409 |
| PATCH | `/api/songs/:id` | Change some fields of a song | 200, 400, 404, 409 |
| DELETE | `/api/songs/:id` | Delete a song (empty body) | 204, 404 |

Other methods on these endpoints return **405** with an `Allow` header. Unknown `/api` routes return a JSON **404**; other unknown pages return an HTML 404 page.

### Query parameters for `GET /api/songs`

| Parameter | Purpose | Example |
|---|---|---|
| `artist` | Songs by this artist (exact, any case) | `?artist=Ed Sheeran` |
| `search` | Partial, case-insensitive search in title, artist and album | `?search=love` |
| `sort` | `title`, `artist`, `releaseDate` or `durationSec` | `?sort=releaseDate` |
| `order` | `asc` (default) or `desc` | `?order=desc` |
| `page` | Page number, starts at 1 (default 1) | `?page=2` |
| `limit` | Songs per page, 1–50 (default 10) | `?limit=5` |

All parameters work together, for example:

```
GET /api/songs?artist=Ed%20Sheeran&search=shiv&sort=releaseDate&order=desc&page=1&limit=5
```

```json
{
  "data": [
    { "id": "10", "title": "Shivers", "artist": "Ed Sheeran", "album": "=", "genre": "Pop",
      "durationSec": 207, "explicit": false, "releaseDate": "2021-09-10" }
  ],
  "pagination": { "page": 1, "limit": 5, "totalItems": 1, "totalPages": 1 }
}
```

Invalid values (for example `sort=year`, `order=up`, `page=0`, `limit=500`) return **400**. No matches return an empty `data` array.

### Song record

```json
{
  "id": "1",
  "title": "Blinding Lights",
  "artist": "The Weeknd",
  "album": "After Hours",
  "genre": "Pop",
  "durationSec": 200,
  "explicit": false,
  "releaseDate": "2019-11-29"
}
```

### Validation (POST, PUT, PATCH)

| Field | Rule |
|---|---|
| `title`, `artist`, `album` | non-empty string, at most 100 characters |
| `genre` | one of: Pop, Rock, Hip-Hop, R&B, Soul, Electronic, Indie, Jazz, Country, Classical, Metal, Latin |
| `durationSec` | whole number from 1 to 3600 |
| `explicit` | `true` or `false` |
| `releaseDate` | real date in `YYYY-MM-DD` format, not in the future, not before 1900 |
| `id` | protected: created by the server with `crypto.randomUUID()`, cannot be sent or changed |

- POST and PUT need every field. PATCH needs at least one field and checks only the fields it sends.
- Unknown fields are rejected.
- **Business rule:** the same song (same title and artist, any case) cannot exist twice. Breaking it returns **409 Conflict**.

Validation error example:

```json
{
  "error": "Validation failed",
  "message": "One or more fields are invalid",
  "requestId": "a12b34...",
  "details": [
    { "field": "durationSec", "message": "Duration must be between 1 and 3600 seconds" },
    { "field": "title", "message": "Title must not be empty" }
  ]
}
```

### Error responses

Every error has the same format:

```json
{ "error": "Not Found", "message": "Song with id 42 does not exist", "requestId": "a12b34..." }
```

| Status | When |
|---|---|
| 400 | Invalid JSON, invalid fields or invalid query parameters |
| 404 | Song or route does not exist |
| 405 | Unsupported method on a known endpoint |
| 409 | The song already exists |
| 500 | Unexpected error or invalid `data/songs.json` |

For 500 errors the details are printed only in the terminal (with the request id); the client gets a general message, and the server keeps running.

## Front-end dashboard

- Statistics: number of songs, total and average length, explicit songs, songs per genre
- Table of songs with **View**, **Edit** and **Delete** (with confirmation)
- Form for adding a song and editing an existing one
- Search, artist filter, sorting, order and page size, sent to the API as query parameters
- Pagination with Previous / Next
- Loading, empty, success and error messages, including validation details from the server
- All requests use `fetch()` without reloading the page; user text is inserted with `textContent`

## Storage

- `data/songs.json` is read and written with `node:fs/promises` (`async`/`await`), so changes stay after a restart.
- If the file does not exist, it is created with an empty array.
- If it contains invalid JSON, requests return **500** and the error is printed in the terminal.

## Logging

Every request is printed to the terminal and appended to `logs/requests.log`:

```
[2026-12-07T10:15:02.123Z] GET /api/songs?artist=Adele 200 4ms
```
