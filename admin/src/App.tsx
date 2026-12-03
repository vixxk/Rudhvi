import React from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import './App.css';
import Sidebar from './components/Sidebar';
import TopHeader from './components/TopHeader';

// Screen 03, Screen 04 & Screen 05
import OnlinePujaCatalogueView from './components/OnlinePujaCatalogueView';
import CreateOnlinePujaDetailsView from './components/CreateOnlinePujaDetailsView';
import OnlinePujaView from './components/OnlinePujaView';

// Screen 07, Screen 08 & Screen 09
import ProductInventoryView from './components/ProductInventoryView';
import AddProductDetailsView from './components/AddProductDetailsView';
import ProductDiscountsView from './components/ProductDiscountsView';

// Screen 14, Screen 06 & Screen 15
import OrdersBookingsOverviewView from './components/OrdersBookingsOverviewView';
import OrdersWorkflowView from './components/OrdersWorkflowView';

// Screen 18 & Screen 19
import HomepageBannersManagerView from './components/HomepageBannersManagerView';
import HomepageSectionsCouponsView from './components/HomepageSectionsCouponsView';

// Astrologers & Overview
import AstrologersView from './components/AstrologersView';
import AstrologerKycDecisionView from './components/AstrologerKycDecisionView';
import { ConsultationsView } from './components/ConsultationsView';
import AdminRashifalCronView from './components/AdminRashifalCronView';
import AdminKundliView from './components/AdminKundliView';
import AdminAiChatsView from './components/AdminAiChatsView';
import AdminPalmReadingsView from './components/AdminPalmReadingsView';
import OverviewView from './components/OverviewView';
import GenericSectionView from './components/GenericSectionView';
import DailyTransactionsView from './components/DailyTransactionsView';
import AbandonedCartsView from './components/AbandonedCartsView';
import UserManagementView from './components/UserManagementView';
import AdminFeedbackView from './components/AdminFeedbackView';
import AdminLoginView from './components/AdminLoginView';
import { getAdminToken, logoutAdminApi, getAdminAstrologers, verifyAdminAstrologer } from './api/client';

// Route wrapper for Astrologer KYC & Decision Screen 11
const AstrologerKycRoute: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const passedApplicant = (location.state as any)?.applicant;
  const [applicant, setApplicant] = React.useState<any>(passedApplicant || null);
  const [notFound, setNotFound] = React.useState<boolean>(false);

  React.useEffect(() => {
    let isMounted = true;
    async function fetchApplicant() {
      try {
        const res = await getAdminAstrologers();
        if (res?.data?.applicants && isMounted) {
          const found = res.data.applicants.find(
            (a: any) =>
              String(a.id).toLowerCase() === String(id).toLowerCase() ||
              String(a.rawId).toLowerCase() === String(id).toLowerCase() ||
              String(a.name).toLowerCase() === String(id).toLowerCase()
          );
          if (found) {
            setApplicant(found);
          } else if (!passedApplicant) {
            setNotFound(true);
          }
        }
      } catch (err) {
        console.warn('Applicant fetch error:', err);
        if (!passedApplicant && isMounted) {
          setNotFound(true);
        }
      }
    }
    fetchApplicant();
    return () => {
      isMounted = false;
    };
  }, [id, passedApplicant]);

  if (notFound && !applicant) {
    return (
      <div className="online-puja-view-container" style={{ padding: '2rem', textAlign: 'center' }}>
        <div className="dashboard-card" style={{ padding: '2.5rem' }}>
          <h2 className="card-heading">Astrologer record not found in database</h2>
          <p className="text-muted" style={{ marginBottom: '1rem' }}>
            The requested astrologer ({id}) was not found.
          </p>
          <button className="primary-publish-btn" onClick={() => navigate('/astrologers')}>
            ← Back to Astrologers
          </button>
        </div>
      </div>
    );
  }

  const handleDecision = async (applicantId: string, decision: 'approved' | 'rejected') => {
    try {
      const targetIdentifier = applicant?.rawId || applicant?.name || applicantId;
      await verifyAdminAstrologer(targetIdentifier, {
        decision,
        isVerified: decision === 'approved',
        status: decision === 'approved' ? 'approved' : 'rejected',
      });
    } catch (err) {
      console.warn('Verify astrologer decision error:', err);
    }
  };

  return (
    <AstrologerKycDecisionView
      applicant={applicant}
      onBack={() => navigate('/astrologers')}
      onDecision={handleDecision}
    />
  );
};

// Route wrapper for Product Discounts Screen 09
const ProductDiscountsRoute: React.FC<{ defaultStoreType?: 'puja_samagri' | 'spiritual_store' }> = ({
  defaultStoreType,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const locationState = location.state as any;
  const storeType = locationState?.storeType || defaultStoreType || 'spiritual_store';
  const product = locationState?.product || null;

  const backPath = storeType === 'puja_samagri' ? '/puja-samagri' : '/spiritual-store';

  return (
    <ProductDiscountsView
      product={product}
      storeType={storeType}
      onBackToInventory={() => navigate(backPath)}
    />
  );
};

// Route wrapper for Orders & Bookings Switcher (Screen 14 & Screen 15)
const OrdersRoute: React.FC<{ initialSubView: 'overview' | 'workflow' }> = ({ initialSubView }) => {
  const navigate = useNavigate();
  return (
    <div>
      {initialSubView === 'overview' ? (
        <OrdersBookingsOverviewView
          onSelectOrder={(selectedOrder) => navigate('/orders/workflow', { state: { order: selectedOrder } })}
        />
      ) : (
        <OrdersWorkflowView />
      )}
    </div>
  );
};

// Route wrapper for Homepage & Promotions Switcher (Screen 18 & Screen 19)
const PromotionsRoute: React.FC<{ initialSubView: 'banners' | 'sections_coupons' }> = ({ initialSubView }) => {
  return (
    <div>
      {initialSubView === 'banners' ? (
        <HomepageBannersManagerView />
      ) : (
        <HomepageSectionsCouponsView />
      )}
    </div>
  );
};

export function App(): React.JSX.Element {
  const location = useLocation();
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = React.useState<boolean>(Boolean(getAdminToken()));

  const handleLogout = () => {
    logoutAdminApi();
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return <AdminLoginView onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  const getSectionTitle = (pathname: string): string => {
    if (pathname.startsWith('/online-puja/create')) return 'Create Online Puja';
    if (pathname.startsWith('/online-puja/pricing')) return 'Puja Pricing & Setup';
    if (pathname.startsWith('/online-puja')) return 'Online Puja';
    if (pathname.startsWith('/puja-samagri/add')) return 'Add Puja Samagri';
    if (pathname.startsWith('/puja-samagri/discounts')) return 'Puja Samagri Pricing';
    if (pathname.startsWith('/puja-samagri')) return 'Puja Samagri';
    if (pathname.startsWith('/spiritual-store/add')) return 'Add Spiritual Store Item';
    if (pathname.startsWith('/spiritual-store/discounts')) return 'Spiritual Store Pricing';
    if (pathname.startsWith('/spiritual-store')) return 'Spiritual Store';
    if (pathname.startsWith('/products/add')) return 'Add Physical Product';
    if (pathname.startsWith('/products/discounts')) return 'Product Discounts';
    if (pathname.startsWith('/products')) return 'Physical Products';
    if (pathname.startsWith('/astrologers/')) return 'Astrologer KYC Decision';
    if (pathname.startsWith('/astrologers')) return 'Astrologers';
    if (pathname.startsWith('/chats')) return 'Chat Consultations';
    if (pathname.startsWith('/consultations')) return 'Call Consultations';
    if (pathname.startsWith('/ai-chats')) return 'AI Astrology Chats';
    if (pathname.startsWith('/palm-readings')) return 'Hastarekha Palm Readings';
    if (pathname.startsWith('/rashifal')) return 'Rashifal';
    if (pathname.startsWith('/kundlis')) return 'User Kundli Records';
    if (pathname.startsWith('/users')) return 'Devotees';
    if (pathname.startsWith('/orders/workflow')) return 'Fulfilment Workflow';
    if (pathname.startsWith('/orders')) return 'Orders & Bookings';
    if (pathname.startsWith('/transactions')) return 'Daily Transactions';
    if (pathname.startsWith('/abandoned-carts')) return 'Abandoned Carts';
    if (pathname.startsWith('/promotions/sections')) return 'Homepage Sections & Coupons';
    if (pathname.startsWith('/promotions')) return 'Promotional Banners';
    return 'Dashboard';
  };

  const handleGlobalNavigate = (tab: string, subView?: string) => {
    switch (tab) {
      case 'overview':
        navigate('/');
        break;
      case 'online_puja':
        if (subView === 'details' || subView === 'create') navigate('/online-puja/create');
        else if (subView === 'pricing' || subView === 'configure') navigate('/online-puja/pricing');
        else navigate('/online-puja');
        break;
      case 'puja_samagri':
        if (subView === 'add') navigate('/puja-samagri/add');
        else if (subView === 'discounts') navigate('/puja-samagri/discounts');
        else navigate('/puja-samagri');
        break;
      case 'spiritual_store':
        if (subView === 'add') navigate('/spiritual-store/add');
        else if (subView === 'discounts') navigate('/spiritual-store/discounts');
        else navigate('/spiritual-store');
        break;
      case 'products':
        if (subView === 'add') navigate('/puja-samagri/add');
        else if (subView === 'discounts') navigate('/puja-samagri/discounts');
        else navigate('/puja-samagri');
        break;
      case 'astrologers':
        if (subView && subView !== 'list') navigate(`/astrologers/${subView}`);
        else navigate('/astrologers');
        break;
      case 'consultations':
        navigate('/consultations');
        break;
      case 'chats':
        navigate('/chats');
        break;
      case 'ai_chats':
      case 'ai-chats':
        navigate('/ai-chats');
        break;
      case 'palm_readings':
      case 'palm-readings':
        navigate('/palm-readings');
        break;
      case 'rashifal_cron':
      case 'rashifal':
        navigate('/rashifal');
        break;
      case 'kundlis':
        navigate('/kundlis');
        break;
      case 'orders_bookings':
      case 'orders':
        if (subView === 'workflow') navigate('/orders/workflow');
        else navigate('/orders');
        break;
      case 'transactions':
        navigate('/transactions');
        break;
      case 'abandoned_carts':
      case 'abandoned-carts':
        navigate('/abandoned-carts');
        break;
      case 'promotions':
        if (subView === 'sections_coupons' || subView === 'sections') navigate('/promotions/sections');
        else navigate('/promotions');
        break;
      case 'users':
        navigate('/users');
        break;
      default:
        navigate('/');
    }
  };

  return (
    <div className="admin-layout-container">
      {/* Sidebar with route-based active highlighting */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="admin-main-wrapper">
        <TopHeader
          currentSection={getSectionTitle(location.pathname)}
          onNavigate={handleGlobalNavigate}
          onLogout={handleLogout}
        />

        {/* Tab & Sub-View Routes */}
        <main style={{ flex: 1 }}>
          <Routes>
            {/* Overview / Dashboard */}
            <Route path="/" element={<OverviewView onNavigate={handleGlobalNavigate} />} />
            <Route path="/overview" element={<Navigate to="/" replace />} />

            {/* Online Puja Routes (Screens 03, 04, 05) */}
            <Route
              path="/online-puja"
              element={
                <OnlinePujaCatalogueView
                  onConfigurePuja={(puja) => navigate('/online-puja/create', { state: { puja, isEdit: true } })}
                  onCreatePuja={() => navigate('/online-puja/create')}
                />
              }
            />
            <Route
              path="/online-puja/create"
              element={
                <CreateOnlinePujaDetailsView
                  onNextStep={(draft) => navigate('/online-puja/pricing', { state: { draft, isNew: Boolean(draft?.isNew), isEdit: Boolean(draft?.isEdit) } })}
                  onNavigateToPricing={(draft) => navigate('/online-puja/pricing', { state: { draft, isNew: Boolean(draft?.isNew), isEdit: Boolean(draft?.isEdit) } })}
                  onBackToCatalogue={() => navigate('/online-puja')}
                />
              }
            />
            <Route
              path="/online-puja/pricing"
              element={
                <OnlinePujaView
                  onBackToDetails={() => navigate('/online-puja/create')}
                  onBackToCatalogue={() => navigate('/online-puja')}
                />
              }
            />

            {/* Puja Samagri Dedicated Management Routes */}
            <Route
              path="/puja-samagri"
              element={
                <ProductInventoryView
                  storeType="puja_samagri"
                  onAddProduct={() => navigate('/puja-samagri/add')}
                  onSelectProductForDiscount={(prod) =>
                    navigate('/puja-samagri/discounts', {
                      state: { product: prod, storeType: 'puja_samagri' },
                    })
                  }
                />
              }
            />
            <Route
              path="/puja-samagri/add"
              element={
                <AddProductDetailsView
                  storeType="puja_samagri"
                  onBack={() => navigate('/puja-samagri')}
                  onSave={() => navigate('/puja-samagri')}
                />
              }
            />
            <Route
              path="/puja-samagri/discounts"
              element={<ProductDiscountsRoute defaultStoreType="puja_samagri" />}
            />

            {/* Spiritual Store Dedicated Management Routes */}
            <Route
              path="/spiritual-store"
              element={
                <ProductInventoryView
                  storeType="spiritual_store"
                  onAddProduct={() => navigate('/spiritual-store/add')}
                  onSelectProductForDiscount={(prod) =>
                    navigate('/spiritual-store/discounts', {
                      state: { product: prod, storeType: 'spiritual_store' },
                    })
                  }
                />
              }
            />
            <Route
              path="/spiritual-store/add"
              element={
                <AddProductDetailsView
                  storeType="spiritual_store"
                  onBack={() => navigate('/spiritual-store')}
                  onSave={() => navigate('/spiritual-store')}
                />
              }
            />
            <Route
              path="/spiritual-store/discounts"
              element={<ProductDiscountsRoute defaultStoreType="spiritual_store" />}
            />

            {/* General Products Backward Compatibility */}
            <Route
              path="/products"
              element={
                <ProductInventoryView
                  storeType="all"
                  onAddProduct={() => navigate('/spiritual-store/add')}
                  onSelectProductForDiscount={(prod) =>
                    navigate('/spiritual-store/discounts', { state: { product: prod } })
                  }
                />
              }
            />
            <Route
              path="/products/add"
              element={
                <AddProductDetailsView
                  storeType="spiritual_store"
                  onBack={() => navigate('/spiritual-store')}
                  onSave={() => navigate('/spiritual-store')}
                />
              }
            />
            <Route
              path="/products/discounts"
              element={<ProductDiscountsRoute defaultStoreType="spiritual_store" />}
            />

            {/* Astrologers Routes (Screens 10 & 11) */}
            <Route path="/astrologers" element={<AstrologersView />} />
            <Route path="/astrologers/:id" element={<AstrologerKycRoute />} />

            {/* Call & Chat Consultation Logs */}
            <Route path="/consultations" element={<ConsultationsView viewMode="calls" />} />
            <Route path="/chats" element={<ConsultationsView viewMode="chats" />} />

            {/* Daily Rashifal Cron & Predictions Engine */}
            <Route path="/rashifal" element={<AdminRashifalCronView />} />

            {/* User Kundli Records */}
            <Route path="/kundlis" element={<AdminKundliView />} />

            {/* AI Astrology Chats & Palm Readings */}
            <Route path="/ai-chats" element={<AdminAiChatsView />} />
            <Route path="/palm-readings" element={<AdminPalmReadingsView />} />

            {/* Redirect /pandits to dashboard */}
            <Route path="/pandits/*" element={<Navigate to="/" replace />} />
            <Route path="/pandits" element={<Navigate to="/" replace />} />

            {/* Orders & Bookings Routes (Screens 14 & 15) */}
            <Route path="/orders" element={<OrdersRoute initialSubView="overview" />} />
            <Route path="/orders/workflow" element={<OrdersRoute initialSubView="workflow" />} />

            {/* Homepage & Promotions Routes (Screens 18 & 19) */}
            <Route path="/promotions" element={<PromotionsRoute initialSubView="banners" />} />
            <Route
              path="/promotions/sections"
              element={<PromotionsRoute initialSubView="sections_coupons" />}
            />

            {/* Operational & Compliance Modules */}
            <Route
              path="/transactions"
              element={<DailyTransactionsView />}
            />

            <Route
              path="/abandoned-carts"
              element={<AbandonedCartsView />}
            />

            {/* Devotees & Non-Astrologer Users Management */}
            <Route
              path="/users"
              element={<UserManagementView />}
            />

            {/* Devotee Feedback & Feature Suggestions */}
            <Route
              path="/feedback"
              element={<AdminFeedbackView />}
            />

            {/* Fallback wildcard */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default App;
