import * as songsService from '../services/songs.service.js';

// Controllers only read the request and send the response.
// Errors thrown here (or in the service) are passed to the error handler by Express 5.

export async function getSongs(req, res) {
  const result = await songsService.listSongs(req.query);
  res.status(200).json(result);
}

export async function getStats(req, res) {
  const stats = await songsService.getStats();
  res.status(200).json(stats);
}

export async function getSong(req, res) {
  const song = await songsService.getSong(req.params.id);
  res.status(200).json(song);
}

export async function createSong(req, res) {
  const song = await songsService.createSong(req.body);
  res.status(201).json(song);
}

export async function replaceSong(req, res) {
  const song = await songsService.replaceSong(req.params.id, req.body);
  res.status(200).json(song);
}

export async function updateSong(req, res) {
  const song = await songsService.updateSong(req.params.id, req.body);
  res.status(200).json(song);
}

export async function deleteSong(req, res) {
  await songsService.deleteSong(req.params.id);
  res.status(204).end();
}
