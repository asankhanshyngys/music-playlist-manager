import * as genresService from '../services/genres.service.js';

export async function getGenres(req, res) {
  const genres = await genresService.listGenres();
  res.status(200).json(genres);
}
