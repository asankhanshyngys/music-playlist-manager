import { Router } from 'express';
import * as controller from '../controllers/external.controller.js';
import { methodNotAllowed } from '../middleware/methodNotAllowed.js';

const router = Router();

router
  .route('/')
  .get(controller.getExternal)
  .all(methodNotAllowed(['GET']));

export default router;
