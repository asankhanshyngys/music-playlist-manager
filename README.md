# Music Playlist Manager

A small web server for managing songs, built with **Node.js built-in modules only** (no Express or other framework). It serves a web page, returns songs as JSON, accepts new songs from the client and stores them in a JSON file.

- **Main resource:** songs
- **Filter field:** `artist`

## Requirements

- Node.js (current LTS or newer)
- npm

No dependencies need to be installed.

## Running

```bash
npm start      # start the server
npm run dev    # start with auto-restart on file changes
```

The server listens on `process.env.PORT`, or on port **3000** if it is not set:

```
Server is running on http://localhost:3000
```

Open http://localhost:3000 in a browser to use the page.

## Project structure

```
music-playlist-manager/
├── server.js            # creates the HTTP server and connects the modules
├── package.json
├── README.md
├── modules/
│   ├── storage.js       # async reading and writing of data/songs.json
│   ├── router.js        # manual routing, static files, JSON responses
│   ├── validator.js     # validation of new songs for POST
│   └── logger.js        # request logging to the terminal and logs/requests.log
├── data/
│   └── songs.json       # song records
├── public/
│   ├── index.html       # the page
│   ├── style.css        # styles
│   └── app.js           # frontend JavaScript (fetch, form, filter)
└── logs/
    └── requests.log     # created automatically
```

## API

| Method | Path | Response | Status |
|---|---|---|---|
| GET | `/` | HTML page | 200 |
| GET | `/style.css`, `/app.js` | Static file with correct `Content-Type` | 200 |
| GET | `/api/songs` | JSON array of all songs | 200 |
| GET | `/api/songs?artist=Ed%20Sheeran` | Songs by that artist (case-insensitive), `[]` if none | 200 |
| GET | `/api/songs/:id` | One song | 200 / 404 |
| POST | `/api/songs` | Creates a song from a JSON body and returns it | 201 / 400 |
| other method on `/api/songs` or `/api/songs/:id` | | JSON error with an `Allow` header | 405 |
| any | unknown `/api/...` path | JSON error | 404 |
| any | other unknown path | HTML "Not Found" page | 404 |

All JSON errors have the same format:

```json
{ "error": "Song with id 42 not found" }
```

Unexpected server errors return `500` with `{ "error": "Internal Server Error" }`; details are printed only in the terminal.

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

### POST validation rules

- `title`, `artist`, `album`, `genre` — required, non-empty strings
- `durationSec` — required number greater than 0
- `explicit` — required boolean
- `releaseDate` — required valid date in `YYYY-MM-DD` format
- `id` is always generated on the server with `crypto.randomUUID()`; an `id` sent by the client is ignored

Example:

```bash
curl -X POST http://localhost:3000/api/songs \
  -H "Content-Type: application/json" \
  -d '{"title":"Flowers","artist":"Miley Cyrus","album":"Endless Summer Vacation","genre":"Pop","durationSec":200,"explicit":false,"releaseDate":"2023-01-12"}'
```

## Storage

- Data is read and written with `node:fs/promises` using `async`/`await`.
- If `data/songs.json` does not exist, it is created with an empty array.
- If the file contains invalid JSON, the request fails with a `500` response.

## Logging

Every request is printed to the terminal and appended to `logs/requests.log`:

```
[2026-12-07T10:15:02.123Z] GET /api/songs?artist=Ed%20Sheeran 200 4ms
```
