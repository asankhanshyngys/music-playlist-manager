import { Router } from 'express';
import * as controller from '../controllers/songs.controller.js';
import { validateSong } from '../middleware/validateSong.js';
import { methodNotAllowed } from '../middleware/methodNotAllowed.js';

const router = Router();

router
  .route('/')
  .get(controller.getSongs)
  .post(validateSong('create'), controller.createSong)
  .all(methodNotAllowed(['GET', 'POST']));

// Must come before '/:id', otherwise "stats" would be treated as an id
router
  .route('/stats')
  .get(controller.getStats)
  .all(methodNotAllowed(['GET']));

router
  .route('/:id')
  .get(controller.getSong)
  .put(validateSong('replace'), controller.replaceSong)
  .patch(validateSong('update'), controller.updateSong)
  .delete(controller.deleteSong)
  .all(methodNotAllowed(['GET', 'PUT', 'PATCH', 'DELETE']));

export default router;
