import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAll, getById, create } from './storage.js';
import { validateSong, cleanSong } from './validator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

const STATIC_ROUTES = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/style.css': 'style.css',
  '/app.js': 'app.js',
};

export function sendJson(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

function sendError(res, status, message, extraHeaders = {}) {
  sendJson(res, status, { error: message }, extraHeaders);
}

function sendMethodNotAllowed(res, allowedMethods) {
  sendError(res, 405, 'Method Not Allowed', { Allow: allowedMethods.join(', ') });
}

async function sendStaticFile(res, fileName) {
  const filePath = path.join(PUBLIC_DIR, fileName);
  const content = await readFile(filePath);
  res.writeHead(200, { 'Content-Type': MIME_TYPES[path.extname(fileName)] });
  res.end(content);
}

function sendNotFound(res, pathname) {
  if (pathname.startsWith('/api')) {
    sendError(res, 404, `Path ${pathname} not found`);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h1>404 Not Found</h1>');
  }
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export async function handleRequest(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const { pathname } = url;
  const method = req.method;

 
  if (method === 'GET' && STATIC_ROUTES[pathname]) {
    return sendStaticFile(res, STATIC_ROUTES[pathname]);
  }

   if (pathname === '/api/songs') {
    if (method === 'GET') {
      let songs = await getAll();
      const artist = url.searchParams.get('artist');
      if (artist) {
        songs = songs.filter(
          (song) => song.artist.toLowerCase() === artist.toLowerCase()
        );
      }
      return sendJson(res, 200, songs);
    }

    if (method === 'POST') {
      const body = await readBody(req);

      let data;
      try {
        data = JSON.parse(body);
      } catch {
        return sendError(res, 400, 'Request body is not valid JSON');
      }

      const problem = validateSong(data);
      if (problem) {
        return sendError(res, 400, problem);
      }

      const created = await create(cleanSong(data));
      return sendJson(res, 201, created);
    }

    return sendMethodNotAllowed(res, ['GET', 'POST']);
  }

  if (pathname.startsWith('/api/songs/')) {
    const id = decodeURIComponent(pathname.slice('/api/songs/'.length));
    if (id && !id.includes('/')) {
      if (method === 'GET') {
        const song = await getById(id);
        if (!song) {
          return sendError(res, 404, `Song with id ${id} not found`);
        }
        return sendJson(res, 200, song);
      }
      return sendMethodNotAllowed(res, ['GET']);
    }
  }

  sendNotFound(res, pathname);
}