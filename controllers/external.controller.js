import * as externalService from '../services/external.service.js';

export async function getExternal(req, res) {
  const songs = await externalService.searchExternal(req.query.query);
  res.status(200).json(songs);
}
