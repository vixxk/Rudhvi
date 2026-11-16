import { Router } from 'express';
import {
  getAdminUsers,
  updateUserStatus,
  adjustUserWallet,
  getUserActivity,
  deleteUser,
} from '../controllers/adminUser.controller';

const router = Router();

router.get('/', getAdminUsers);
router.put('/:id/status', updateUserStatus);
router.post('/:id/wallet-adjust', adjustUserWallet);
router.get('/:id/activity', getUserActivity);
router.delete('/:id', deleteUser);

export default router;

