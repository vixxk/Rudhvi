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
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listPackages,
  createPackage,
  updatePackage,
  deletePackage,
  listAddOns,
  createAddOn,
  updateAddOn,
  deleteAddOn,
  createAddOnGroup,
  updateAddOnGroup,
  deleteAddOnGroup,
  getModuleSettings,
  updateModuleSettings,
  listAdminItems,
  getAdminItemById,
  createAdminItem,
  updateAdminItem,
  deleteAdminItem,
  toggleItemFeatured,
} from '../controllers/pujaCatalog.controller';
import { listAdminSubscriptions } from '../controllers/chadhavaSubscription.controller';
import {
  getStoreSettingsEndpoint,
  updateStoreSettingsEndpoint,
  listAdminCoupons,
  createAdminCoupon,
  updateAdminCoupon,
  toggleAdminCoupon,
  deleteAdminCoupon,
  getRevisionSeedStatusEndpoint,
  runRevisionSeedOnceEndpoint,
} from '../controllers/storeAndCoupon.controller';
import {
  listAdminStoreCategories,
  createStoreCategory,
  updateStoreCategory,
  updateStoreCategoryProducts,
  deleteStoreCategory,
} from '../controllers/storeCategory.controller';
import { globalSearchAdmin } from '../controllers/adminSearch.controller';
import {
  getAdminPayments,
  getAdminPaymentDetail,
  reconcileAdminPayment,
  refundAdminPayment,
  syncAdminRefundStatus,
  getAdminPaymentSettings,
  updateAdminPaymentSettings,
  testCashfreeGateway,
  listAdminWalletPlans,
  createAdminWalletPlan,
  updateAdminWalletPlan,
  deleteAdminWalletPlan,
  listAdminPayouts,
  processAdminPayout,
} from '../controllers/adminPayment.controller';

const router = Router();

// Public Admin Authentication Endpoints (Authenticates against hardcoded env values)
router.post('/login', loginAdmin);
router.post('/auth/login', loginAdmin);

// All administrative management endpoints below require valid admin authentication
router.use(requireAdminAuth);

// Session verification
router.get('/me', getAdminSession);
router.get('/auth/me', getAdminSession);

// Global Admin Search (Unified ID, #ID, phone, email, SKU, name search across DB)
router.get('/global-search', globalSearchAdmin);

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

// Modular Online Puja & Chadhava Management (?moduleType=puja|chadhava)
router.get('/puja-module/categories', listCategories);
router.post('/puja-module/categories', createCategory);
router.put('/puja-module/categories/:id', updateCategory);
router.delete('/puja-module/categories/:id', deleteCategory);

router.get('/puja-module/packages', listPackages);
router.post('/puja-module/packages', createPackage);
router.put('/puja-module/packages/:id', updatePackage);
router.delete('/puja-module/packages/:id', deletePackage);

router.get('/puja-module/addons', listAddOns);
router.post('/puja-module/addons', createAddOn);
router.put('/puja-module/addons/:id', updateAddOn);
router.delete('/puja-module/addons/:id', deleteAddOn);

router.post('/puja-module/addon-groups', createAddOnGroup);
router.put('/puja-module/addon-groups/:id', updateAddOnGroup);
router.delete('/puja-module/addon-groups/:id', deleteAddOnGroup);

router.get('/puja-module/settings', getModuleSettings);
router.put('/puja-module/settings', updateModuleSettings);

router.get('/puja-module/items', listAdminItems);
router.get('/puja-module/items/:id', getAdminItemById);
router.post('/puja-module/items', createAdminItem);
router.put('/puja-module/items/:id', updateAdminItem);
router.delete('/puja-module/items/:id', deleteAdminItem);
router.patch('/puja-module/items/:id/featured', toggleItemFeatured);

router.get('/chadhava-subscriptions', listAdminSubscriptions);

// Store Global Settings (Trust Cards, Partner Logos, Pincode Rules)
router.get('/store-settings', getStoreSettingsEndpoint);
router.put('/store-settings', updateStoreSettingsEndpoint);

// Store Categories Management (Create, Edit, Image, Visibility in App, Edit Category Products)
router.get('/store-categories', listAdminStoreCategories);
router.post('/store-categories', createStoreCategory);
router.put('/store-categories/:id', updateStoreCategory);
router.put('/store-categories/:id/products', updateStoreCategoryProducts);
router.delete('/store-categories/:id', deleteStoreCategory);

// Coupons Management (Spec 3.2)
router.get('/coupons', listAdminCoupons);
router.post('/coupons', createAdminCoupon);
router.put('/coupons/:id', updateAdminCoupon);
router.patch('/coupons/:id/toggle', toggleAdminCoupon);
router.delete('/coupons/:id', deleteAdminCoupon);

// One-time Revision Spec Demo Seed (safe, idempotent)
router.get('/seed-revision-demo/status', getRevisionSeedStatusEndpoint);
router.post('/seed-revision-demo', runRevisionSeedOnceEndpoint);

// Payment Gateway, Reconciliation, Refunds, Settings, Wallet Plans & Astrologer Payouts
router.get('/payments/settings', getAdminPaymentSettings);
router.put('/payments/settings', updateAdminPaymentSettings);
router.post('/payments/test-gateway', testCashfreeGateway);
router.get('/payments', getAdminPayments);
router.get('/payments/:paymentOrderId', getAdminPaymentDetail);
router.post('/payments/:paymentOrderId/reconcile', reconcileAdminPayment);
router.post('/payments/:paymentOrderId/refund', refundAdminPayment);
router.post('/payments/:paymentOrderId/refunds/:refundId/sync', syncAdminRefundStatus);

router.get('/wallet-plans', listAdminWalletPlans);
router.post('/wallet-plans', createAdminWalletPlan);
router.put('/wallet-plans/:id', updateAdminWalletPlan);
router.delete('/wallet-plans/:id', deleteAdminWalletPlan);

router.get('/payouts', listAdminPayouts);
router.put('/payouts/:payoutId/process', processAdminPayout);

export default router;
