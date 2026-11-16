import { Router } from 'express';
import {
  // Screen 03
  getAdminPujaCatalogue,
  createAdminPuja,
  // Screen 05
  getAdminPujaConfig,
  updateAdminPujaConfig,
  // Screen 06
  getOperationalPujaBooking,
  updateOperationalPujaBookingStatus,
  // Screen 07
  getProductInventory,
  // Screen 09
  getProductDiscounts,
  updateProductDiscounts,
  // Screen 12
  getPanditsDirectory,
  // Screen 13
  getPanditDetails,
  updatePanditStatus,
  // Screen 14
  getAdminOrdersOverview,
  // Screen 15
  getProductOrderShipping,
  updateProductShippingStatus,
  // Screen 18
  getHomepageBanners,
  updateHomepageBanners,
  // Screen 19
  getHomepageCampaigns,
  updateHomepageCampaigns,
  // Astrologers & Overview
  getAdminAstrologers,
  verifyAdminAstrologer,
  deleteAdminAstrologer,
  getAdminOverviewMetrics,
  getDailyTransactions,
} from '../controllers/adminPuja.controller';
import { loginAdmin, getAdminSession } from '../controllers/adminAuth.controller';
import { requireAdminAuth } from '../middlewares/adminAuth.middleware';

const router = Router();

// Public Admin Authentication Endpoints (Authenticates against hardcoded env values)
router.post('/login', loginAdmin);
router.post('/auth/login', loginAdmin);

// All administrative management endpoints below require valid admin authentication
router.use(requireAdminAuth);

// Session verification
router.get('/me', getAdminSession);
router.get('/auth/me', getAdminSession);

// Screen 03: Online Puja Catalogue
router.get('/puja-catalogue', getAdminPujaCatalogue);
router.post('/puja-catalogue', createAdminPuja);

// Screen 05: Puja Pricing, Slots & Add-ons
router.get('/puja-config', getAdminPujaConfig);
router.put('/puja-config', updateAdminPujaConfig);

// Screen 06: Puja Booking Operational Workflow
router.get('/orders/puja-operational', getOperationalPujaBooking);
router.put('/orders/puja-operational/status', updateOperationalPujaBookingStatus);

// Screen 07: Physical Product Inventory
router.get('/inventory', getProductInventory);

// Screen 09: Product Discounts & Sharing
router.get('/products/discounts', getProductDiscounts);
router.put('/products/discounts', updateProductDiscounts);

// Screen 12: Pandit & Temple Management Directory
router.get('/pandits', getPanditsDirectory);

// Screen 13: Pandit Verification & Service Mapping
router.get('/pandits/default', getPanditDetails);
router.put('/pandits/default/status', updatePanditStatus);

// Screen 14: Unified Orders & Bookings Overview
router.get('/orders', getAdminOrdersOverview);

// Screen 15: Product Order & Shipping Workflow
router.get('/orders/product-shipping', getProductOrderShipping);
router.put('/orders/product-shipping/status', updateProductShippingStatus);

// Screen 18: Homepage Banners & Ribbon Manager
router.get('/marketing/banners', getHomepageBanners);
router.put('/marketing/banners', updateHomepageBanners);

// Screen 19: Homepage Sections, Offers & Coupons
router.get('/marketing/campaigns', getHomepageCampaigns);
router.put('/marketing/campaigns', updateHomepageCampaigns);

// Astrologer Approval & Verification
router.get('/astrologers', getAdminAstrologers);
router.put('/astrologers/:id/verify', verifyAdminAstrologer);
router.patch('/astrologers/:id/verify', verifyAdminAstrologer);
router.put('/astrologers/:id/decision', verifyAdminAstrologer);
router.patch('/astrologers/:id/decision', verifyAdminAstrologer);
router.delete('/astrologers/:id', deleteAdminAstrologer);

// System Overview
router.get('/overview', getAdminOverviewMetrics);
router.get('/transactions', getDailyTransactions);

export default router;
