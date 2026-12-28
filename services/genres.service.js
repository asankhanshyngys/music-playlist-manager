import * as genresRepository from '../repositories/genres.repository.js';

export async function listGenres() {
  return genresRepository.findAll();
}
