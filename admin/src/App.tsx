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

// Screen 12 & Screen 13
import PanditManagementView from './components/PanditManagementView';
import PanditsTemplesView from './components/PanditsTemplesView';

// Screen 14, Screen 06 & Screen 15
import OrdersBookingsOverviewView from './components/OrdersBookingsOverviewView';
import OrdersWorkflowView from './components/OrdersWorkflowView';

// Screen 18 & Screen 19
import HomepageBannersManagerView from './components/HomepageBannersManagerView';
import HomepageSectionsCouponsView from './components/HomepageSectionsCouponsView';

// Astrologers & Overview
import AstrologersView, { DEFAULT_APPLICANTS } from './components/AstrologersView';
import AstrologerKycDecisionView from './components/AstrologerKycDecisionView';
import OverviewView from './components/OverviewView';
import GenericSectionView from './components/GenericSectionView';
import AdminLoginView from './components/AdminLoginView';
import { getAdminToken, logoutAdminApi, getAdminAstrologers, verifyAdminAstrologer } from './api/client';

// Route wrapper for Astrologer KYC & Decision Screen 11
const AstrologerKycRoute: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [applicant, setApplicant] = React.useState<any>(
    (location.state as any)?.applicant || DEFAULT_APPLICANTS.find((a) => a.id === id) || DEFAULT_APPLICANTS[0]
  );

  React.useEffect(() => {
    async function fetchApplicant() {
      if ((location.state as any)?.applicant) return;
      try {
        const res = await getAdminAstrologers();
        if (res?.data?.applicants) {
          const found = res.data.applicants.find((a: any) => a.id === id || a.rawId === id || a.name === id);
          if (found) setApplicant(found);
        }
      } catch (err) {
        console.warn('Applicant fetch error:', err);
      }
    }
    fetchApplicant();
  }, [id, location.state]);

  const handleDecision = async (applicantId: string, decision: 'approved' | 'correction' | 'rejected') => {
    try {
      const targetIdentifier = applicant?.rawId || applicant?.name || applicantId;
      await verifyAdminAstrologer(targetIdentifier, {
        decision,
        isVerified: decision === 'approved',
        status: decision === 'approved' ? 'approved' : decision === 'correction' ? 'action_required' : 'suspended',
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
const ProductDiscountsRoute: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const product = (location.state as any)?.product || {
    id: 'prod-1',
    name: 'Natural Rudraksha Mala',
    subtitle: 'Certified listing',
    category: 'Rudraksha',
    sku: 'RD-RD-104',
    image: '/products/rudraksha_mala.jpg',
    price: 1499,
    stock: 84,
    discount: '10%',
    status: 'Live',
    action: 'Edit • Share',
  };

  return (
    <ProductDiscountsView
      product={product}
      onBackToInventory={() => navigate('/products')}
    />
  );
};

// Route wrapper for Pandits & Temples Switcher (Screen 12 & Screen 13)
const PanditsTemplesRoute: React.FC<{ initialSubView: 'directory' | 'verification' }> = ({ initialSubView }) => {
  const navigate = useNavigate();
  return (
    <div>
      <div
        className="workflow-tab-switcher"
        style={{
          display: 'flex',
          gap: '0.75rem',
          padding: '1rem 2rem 0 2rem',
        }}
      >
        <button
          className={`workflow-switch-btn ${initialSubView === 'directory' ? 'active' : ''}`}
          onClick={() => navigate('/pandits')}
        >
          Pandit Directory
        </button>
        <button
          className={`workflow-switch-btn ${initialSubView === 'verification' ? 'active' : ''}`}
          onClick={() => navigate('/pandits/verification')}
        >
          Verification & Service Mapping
        </button>
      </div>

      {initialSubView === 'directory' ? (
        <PanditManagementView
          onReviewPandit={() => navigate('/pandits/verification')}
        />
      ) : (
        <PanditsTemplesView />
      )}
    </div>
  );
};

// Route wrapper for Orders & Bookings Switcher (Screen 14 & Screen 15)
const OrdersRoute: React.FC<{ initialSubView: 'overview' | 'workflow' }> = ({ initialSubView }) => {
  const navigate = useNavigate();
  return (
    <div>
      <div
        className="workflow-tab-switcher"
        style={{
          display: 'flex',
          gap: '0.75rem',
          padding: '1rem 2rem 0 2rem',
        }}
      >
        <button
          className={`workflow-switch-btn ${initialSubView === 'overview' ? 'active' : ''}`}
          onClick={() => navigate('/orders')}
        >
          Unified Orders & Bookings
        </button>
        <button
          className={`workflow-switch-btn ${initialSubView === 'workflow' ? 'active' : ''}`}
          onClick={() => navigate('/orders/workflow')}
        >
          Fulfilment Workflows
        </button>
      </div>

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
  const navigate = useNavigate();
  return (
    <div>
      <div
        className="workflow-tab-switcher"
        style={{
          display: 'flex',
          gap: '0.75rem',
          padding: '1rem 2rem 0 2rem',
        }}
      >
        <button
          className={`workflow-switch-btn ${initialSubView === 'banners' ? 'active' : ''}`}
          onClick={() => navigate('/promotions')}
        >
          Hero Banners & Ribbon
        </button>
        <button
          className={`workflow-switch-btn ${initialSubView === 'sections_coupons' ? 'active' : ''}`}
          onClick={() => navigate('/promotions/sections')}
        >
          Sections, Offers & Coupons
        </button>
      </div>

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
    if (pathname.startsWith('/products/add')) return 'Add Physical Product';
    if (pathname.startsWith('/products/discounts')) return 'Product Discounts';
    if (pathname.startsWith('/products')) return 'Physical Products';
    if (pathname.startsWith('/astrologers/')) return 'Astrologer KYC Decision';
    if (pathname.startsWith('/astrologers')) return 'Astrologers';
    if (pathname.startsWith('/pandits/verification')) return 'Pandit Verification';
    if (pathname.startsWith('/pandits')) return 'Pandits & Temples';
    if (pathname.startsWith('/orders/workflow')) return 'Fulfilment Workflow';
    if (pathname.startsWith('/orders')) return 'Orders & Bookings';
    if (pathname.startsWith('/transactions')) return 'Daily Transactions';
    if (pathname.startsWith('/abandoned-carts')) return 'Abandoned Carts';
    if (pathname.startsWith('/promotions/sections')) return 'Homepage Sections & Coupons';
    if (pathname.startsWith('/promotions')) return 'Homepage & Promotions';
    if (pathname.startsWith('/access-audit')) return 'Access & Audit';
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
      case 'products':
        if (subView === 'add') navigate('/products/add');
        else if (subView === 'discounts') navigate('/products/discounts');
        else navigate('/products');
        break;
      case 'astrologers':
        if (subView && subView !== 'list') navigate(`/astrologers/${subView}`);
        else navigate('/astrologers');
        break;
      case 'pandits_temples':
      case 'pandits':
        if (subView === 'verification') navigate('/pandits/verification');
        else navigate('/pandits');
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
      case 'access_audit':
      case 'access-audit':
        navigate('/access-audit');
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
                  onConfigurePuja={() => navigate('/online-puja/pricing')}
                  onCreatePuja={() => navigate('/online-puja/create')}
                />
              }
            />
            <Route
              path="/online-puja/create"
              element={
                <CreateOnlinePujaDetailsView
                  onNextStep={() => navigate('/online-puja/pricing')}
                  onNavigateToPricing={() => navigate('/online-puja/pricing')}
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

            {/* Physical Products Routes (Screens 07, 08, 09) */}
            <Route
              path="/products"
              element={
                <ProductInventoryView
                  onAddProduct={() => navigate('/products/add')}
                  onSelectProductForDiscount={(prod) =>
                    navigate('/products/discounts', { state: { product: prod } })
                  }
                />
              }
            />
            <Route
              path="/products/add"
              element={
                <AddProductDetailsView
                  onBack={() => navigate('/products')}
                  onSave={() => navigate('/products')}
                />
              }
            />
            <Route path="/products/discounts" element={<ProductDiscountsRoute />} />

            {/* Astrologers Routes (Screens 10 & 11) */}
            <Route path="/astrologers" element={<AstrologersView />} />
            <Route path="/astrologers/:id" element={<AstrologerKycRoute />} />

            {/* Pandits & Temples Routes (Screens 12 & 13) */}
            <Route path="/pandits" element={<PanditsTemplesRoute initialSubView="directory" />} />
            <Route
              path="/pandits/verification"
              element={<PanditsTemplesRoute initialSubView="verification" />}
            />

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
              element={
                <GenericSectionView
                  title="Daily Financial Transactions"
                  subtitle="Escrow payouts, gateway reconciliations, and devotee receipt audits."
                  badge="Accounting Ledger"
                  icon="💳"
                  description="Monitor live Cashfree and UPI settlements, platform commissions, astrologer consultation disbursements, and customer refunds."
                />
              }
            />

            <Route
              path="/abandoned-carts"
              element={
                <GenericSectionView
                  title="Abandoned Cart Recovery"
                  subtitle="Devotees with incomplete puja bookings or unpurchased samagri."
                  badge="Conversion Funnel"
                  icon="🛒"
                  description="Automated WhatsApp reminder triggers, puja date lock hold times, and festive promotional recovery discounts."
                />
              }
            />

            <Route
              path="/access-audit"
              element={
                <GenericSectionView
                  title="Access Control & Security Audit"
                  subtitle="RBAC roles, Super Administrator privileges, and API audit logs."
                  badge="Security & Compliance"
                  icon="🛡️"
                  description="Detailed audit trail of all pricing changes, astrologer KYC verifications, customer data privacy, and admin session logs."
                />
              }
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
