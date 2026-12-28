import { Router } from 'express';
import * as controller from '../controllers/genres.controller.js';
import { methodNotAllowed } from '../middleware/methodNotAllowed.js';

const router = Router();

router
  .route('/')
  .get(controller.getGenres)
  .all(methodNotAllowed(['GET']));

export default router;
