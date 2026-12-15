import { Router } from 'express';
import {
  cancelPayment,
  getPaymentConfig,
  getPaymentStatus,
  getUserPaymentHistory,
  handleCashfreeWebhook,
  handlePaymentCallback,
  initiatePayment,
  renderCashfreeCheckoutPage,
  requestUserRefundOrCancel,
  verifyPayment,
} from '../controllers/payment.controller';

const router = Router();

router.get('/config', getPaymentConfig);
router.post('/initiate', initiatePayment);
router.get('/checkout/:paymentOrderId', renderCashfreeCheckoutPage);
router.get('/callback', handlePaymentCallback);
router.post('/webhook', handleCashfreeWebhook);
router.post('/verify', verifyPayment);
router.get('/status/:paymentOrderId', getPaymentStatus);
router.post('/cancel/:paymentOrderId', cancelPayment);
router.get('/user-history', getUserPaymentHistory);
router.post('/refund-request', requestUserRefundOrCancel);

export default router;

