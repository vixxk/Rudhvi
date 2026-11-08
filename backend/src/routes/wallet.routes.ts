import { Router } from 'express';
import {
  getWalletPlans,
  getWalletBalance,
  rechargeWallet,
  deductWallet,
} from '../controllers/wallet.controller';

const router = Router();

router.get('/plans', getWalletPlans);
router.get('/balance', getWalletBalance);
router.post('/recharge', rechargeWallet);
router.post('/deduct', deductWallet);

export default router;

