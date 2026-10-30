import { Router } from 'express';
import healthRoutes from './health.routes';
import userProfileRoutes from './userProfile.routes';
import astrologerRoutes from './astrologer.routes';
import productRoutes from './product.routes';
import aiChatRoutes from './aiChat.routes';
import pujaBookingRoutes from './pujaBooking.routes';
import kundliRoutes from './kundli.routes';
import rashifalRoutes from './rashifal.routes';
import astrologerAuthRoutes from './astrologerAuth.routes';
import adminRoutes from './adminPuja.routes';
import userAuthRoutes from './userAuth.routes';
import orderRoutes from './order.routes';
import consultationRoutes from './consultationChat.routes';
import publicPujaRoutes from './publicPuja.routes';
import bannerRoutes from './banner.routes';
import campaignRoutes from './campaign.routes';
import walletRoutes from './wallet.routes';
import notificationRoutes from './notification.routes';

const router = Router();

// Mount sub-routers
router.use('/', healthRoutes);
router.use('/auth/user', userAuthRoutes);
router.use('/profile', userProfileRoutes);
router.use('/wallet', walletRoutes);
router.use('/notifications', notificationRoutes);
router.use('/astrologers', astrologerRoutes);
router.use('/products', productRoutes);
router.use('/orders', orderRoutes);
router.use('/consultations', consultationRoutes);
router.use('/ai-chat', aiChatRoutes);
router.use('/puja-bookings', pujaBookingRoutes);
router.use('/pujas', publicPujaRoutes);
router.use('/banners', bannerRoutes);
router.use('/campaigns', campaignRoutes);
router.use('/kundli', kundliRoutes);
router.use('/rashifal', rashifalRoutes);
router.use('/astrologer-auth', astrologerAuthRoutes);
router.use('/admin', adminRoutes);

export default router;
