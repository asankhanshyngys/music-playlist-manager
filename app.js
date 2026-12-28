import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import songsRouter from './routes/songs.routes.js';
import genresRouter from './routes/genres.routes.js';
import externalRouter from './routes/external.routes.js';
import { requestId } from './middleware/requestId.js';
import { logger } from './middleware/logger.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');

const app = express();

// 1. Give every request an id and log it
app.use(requestId);
app.use(logger);

// 2. Parse JSON request bodies into req.body
app.use(express.json());

// 3. Front-end: the main page and static files (style.css, app.js)
app.get('/', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});
app.use(express.static(PUBLIC_DIR));

// 4. API routes
app.use('/api/songs', songsRouter);
app.use('/api/genres', genresRouter);
app.use('/api/external', externalRouter);

// 5. Unknown routes and errors (must be last)
app.use(notFound);
app.use(errorHandler);

export default app;
