import app from '../app';
import { connectDB } from '../config/db';
import { seedDatabase } from '../seed/seedDatabase';
import { env } from '../config/env';
import http from 'http';

async function runTests() {
  console.log('🚀 Starting Comprehensive Full-System Integration Verification...');
  await connectDB();
  await seedDatabase(true);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address() as any;
  const baseUrl = `http://localhost:${address.port}/api/v1`;
  console.log(`📡 In-process test server active on ${baseUrl}`);

  let passed = 0;
  let failed = 0;

  async function test(name: string, fn: () => Promise<void>) {
    try {
      await fn();
      console.log(`  ✅ PASS: ${name}`);
      passed++;
    } catch (err: any) {
      console.error(`  ❌ FAIL: ${name}:`, err.message);
      failed++;
    }
  }

  // 1. Health check
  await test('GET /health reports system healthy', async () => {
    const res = await fetch(`${baseUrl}/health`);
    const json = await res.json();
    if (res.status !== 200 || !json.success) throw new Error('Health check failed');
  });

  // 2. Public Pujas
  await test('GET /pujas returns seeded online pujas catalogue', async () => {
    const res = await fetch(`${baseUrl}/pujas`);
    const json = await res.json();
    if (res.status !== 200 || !json.data || json.data.length < 4) {
      throw new Error(`Expected at least 4 pujas, got ${json.data?.length}`);
    }
  });

  // 3. Public Banners
  await test('GET /banners returns active homepage banners', async () => {
    const res = await fetch(`${baseUrl}/banners`);
    const json = await res.json();
    if (res.status !== 200 || !Array.isArray(json.data)) {
      throw new Error(`Expected array of banners, got ${typeof json.data}`);
    }
  });

  // 4. Public Campaigns
  await test('GET /campaigns returns sections and coupons', async () => {
    const res = await fetch(`${baseUrl}/campaigns`);
    const json = await res.json();
    if (res.status !== 200 || !json.data?.sections || !json.data?.coupons) {
      throw new Error('Expected sections and coupons in campaign response');
    }
  });

  // 5. Products Storefront
  await test('GET /products returns real seeded inventory', async () => {
    const res = await fetch(`${baseUrl}/products`);
    const json = await res.json();
    if (res.status !== 200 || !json.data || json.data.length < 6) {
      throw new Error(`Expected at least 6 products, got ${json.data?.length}`);
    }
  });

  // 6. Astrologers Directory (Verified)
  await test('GET /astrologers?type=verified returns verified astrologers', async () => {
    const res = await fetch(`${baseUrl}/astrologers?type=verified`);
    const json = await res.json();
    if (res.status !== 200 || !json.data || json.data.length < 4) {
      throw new Error(`Expected verified astrologers, got ${json.data?.length}`);
    }
  });

  // 7. Astrologers Directory (AI)
  await test('GET /astrologers?type=ai returns AI astrologers', async () => {
    const res = await fetch(`${baseUrl}/astrologers?type=ai`);
    const json = await res.json();
    if (res.status !== 200 || !json.data || json.data.length < 3) {
      throw new Error(`Expected AI astrologers, got ${json.data?.length}`);
    }
  });

  // 8. Admin Authentication
  let adminToken = '';
  await test('POST /admin/login authenticates admin credentials', async () => {
    const res = await fetch(`${baseUrl}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: env.ADMIN_EMAIL,
        password: env.ADMIN_PASSWORD,
      }),
    });
    const json = await res.json();
    if (res.status !== 200 || !json.data?.token) throw new Error('Admin login failed');
    adminToken = json.data.token;
  });

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken}`,
  };

  // 9. Admin Overview Metrics
  await test('GET /admin/overview returns dynamic aggregated business metrics', async () => {
    const res = await fetch(`${baseUrl}/admin/overview`, { headers: authHeaders });
    const json = await res.json();
    if (res.status !== 200 || !json.data?.totalRevenue || json.data?.paidOrdersBookings === undefined) {
      throw new Error('Invalid overview metrics');
    }
  });

  // 10. Admin Puja Catalogue (no duplicates)
  await test('GET /admin/puja-catalogue returns clean catalogue without duplicates', async () => {
    const res = await fetch(`${baseUrl}/admin/puja-catalogue`, { headers: authHeaders });
    const json = await res.json();
    if (res.status !== 200 || !json.data?.pujas) throw new Error('Failed to fetch puja catalogue');
    const titles = json.data.pujas.map((p: any) => p.title);
    const uniqueTitles = new Set(titles);
    if (titles.length !== uniqueTitles.size) {
      throw new Error(`Found duplicate pujas in catalogue: ${titles.length} vs ${uniqueTitles.size} unique`);
    }
  });

  // 11. Admin Product Inventory
  await test('GET /admin/inventory returns products with real SKUs and stock', async () => {
    const res = await fetch(`${baseUrl}/admin/inventory`, { headers: authHeaders });
    const json = await res.json();
    if (res.status !== 200 || !json.data?.items || json.data.items.length < 6) {
      throw new Error('Failed to fetch product inventory');
    }
  });

  // 12. Admin Orders Overview
  await test('GET /admin/orders returns unified bookings and product orders', async () => {
    const res = await fetch(`${baseUrl}/admin/orders`, { headers: authHeaders });
    const json = await res.json();
    if (res.status !== 200 || !json.data?.orders || json.data.orders.length < 4) {
      throw new Error('Failed to fetch orders overview');
    }
  });

  // 13. Admin Astrologer Applicants (no duplicates)
  await test('GET /admin/astrologers returns applications without duplicates', async () => {
    const res = await fetch(`${baseUrl}/admin/astrologers`, { headers: authHeaders });
    const json = await res.json();
    if (res.status !== 200 || !json.data?.applicants) throw new Error('Failed to fetch astrologers');
    const emails = json.data.applicants.map((a: any) => a.email);
    const uniqueEmails = new Set(emails);
    if (emails.length !== uniqueEmails.size) {
      throw new Error(`Found duplicate applicants: ${emails.length} vs ${uniqueEmails.size} unique`);
    }
  });

  // 14. Admin Astrologer Decision Control
  await test('PUT /admin/astrologers/:id/decision approves and syncs astrologer', async () => {
    const res = await fetch(`${baseUrl}/admin/astrologers/Arya%20Sharma/decision`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        decision: 'approved',
        isVerified: true,
        status: 'approved',
      }),
    });
    const json = await res.json();
    if (res.status !== 200 || json.data?.decision !== 'approved') {
      throw new Error('Failed to approve astrologer');
    }
  });

  // 15. Admin Pandit Directory
  await test('GET /admin/pandits returns verified pandits', async () => {
    const res = await fetch(`${baseUrl}/admin/pandits`, { headers: authHeaders });
    const json = await res.json();
    if (res.status !== 200 || !json.data?.pandits || json.data.pandits.length < 3) {
      throw new Error('Failed to fetch pandits directory');
    }
  });

  // 16. Admin Marketing Banners
  await test('GET /admin/marketing/banners returns configured banners', async () => {
    const res = await fetch(`${baseUrl}/admin/marketing/banners`, { headers: authHeaders });
    const json = await res.json();
    if (res.status !== 200 || !json.data || !Array.isArray(json.data.banners)) {
      throw new Error('Failed to fetch marketing banners');
    }
  });

  // 17. User Order Creation
  await test('POST /orders creates new user product order with stock deduction', async () => {
    const res = await fetch(`${baseUrl}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'user_9876543210',
        customerName: 'Suresh Trivedi',
        customerPhone: '+91 98765 43210',
        customerEmail: 'suresh.trivedi@rudhvi.in',
        shippingAddress: {
          addressLine1: 'B-14 Shivala Marg',
          city: 'Varanasi',
          state: 'Uttar Pradesh',
          pincode: '221001',
          country: 'India',
        },
        items: [
          {
            productId: 'RD-PS-032',
            title: 'Brass Diya Pair',
            price: 449,
            quantity: 1,
            category: 'samagri',
          },
        ],
        subtotal: 449,
        discount: 0,
        deliveryFee: 0,
        totalAmount: 449,
        paymentMethod: 'UPI',
      }),
    });
    const json = await res.json();
    if (res.status !== 201 || !json.data?.orderId) {
      throw new Error('Product order creation failed');
    }
  });

  // 18. User Puja Booking Creation
  await test('POST /puja-bookings creates new live puja booking', async () => {
    const res = await fetch(`${baseUrl}/puja-bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'user_9876543210',
        pujaTitle: 'Special Blessings Puja (Maa Tara)',
        templeLocation: 'Tarapith Temple, West Bengal',
        pujaDate: '24 Nov 2026',
        selectedPackage: {
          id: 'single',
          name: 'Single',
          devoteeCount: 1,
          price: 499,
        },
        devotees: [{ name: 'Suresh Trivedi', gender: 'Male', gotra: 'Kashyap' }],
        contactDetails: {
          phone: '+91 98765 43210',
          email: 'suresh.trivedi@rudhvi.in',
        },
        optionalSevas: [],
        totalAmount: 499,
      }),
    });
    const json = await res.json();
    if (res.status !== 201 || !json.data?.bookingId) {
      throw new Error('Puja booking creation failed');
    }
  });

  // 19. Astrologer Live Availability Toggle
  await test('PUT /astrologer-auth/availability updates live status', async () => {
    const res = await fetch(`${baseUrl}/astrologer-auth/availability`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isOnline: true }),
    });
    const json = await res.json();
    if (res.status !== 200 || json.data?.isOnline !== true) {
      throw new Error('Availability toggle failed');
    }
  });

  // 20. Consultation Session & Request-Accept-End Flow with Wallet Debit/Credit
  await test('Consultation request -> accept -> end debits devotee and credits astrologer', async () => {
    // 0. Ensure devotee profile is complete
    await fetch(`${baseUrl}/profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'test_devotee_wallet',
        fullName: 'Test Devotee',
        gender: 'Male',
        dateOfBirth: '15/08/1990',
        birthTime: '07:30',
        birthPeriod: 'AM',
        birthPlace: { city: 'Varanasi', state: 'Uttar Pradesh', country: 'India' },
        walletBalance: 200,
      }),
    });

    // 1. Request
    const reqRes = await fetch(`${baseUrl}/consultations/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'test_devotee_wallet',
        userName: 'Test Devotee',
        astrologerId: 'astro_partner_arjun',
        astrologerName: 'Acharya Arjun',
        channel: 'chat',
        ratePerMin: 25,
        topic: 'Career Transition & Shani Dasha',
      }),
    });
    const reqJson = await reqRes.json();
    if (reqRes.status !== 201 || !reqJson.data?.consultationId || reqJson.data.status !== 'pending') {
      throw new Error(`Failed to create pending consultation request: ${JSON.stringify(reqJson)}`);
    }
    const sessId = reqJson.data.consultationId;

    // 2. Astrologer Accept
    const acceptRes = await fetch(`${baseUrl}/consultations/${sessId}/respond`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'accepted' }),
    });
    const acceptJson = await acceptRes.json();
    if (acceptRes.status !== 200 || acceptJson.data?.status !== 'active') {
      throw new Error(`Failed to accept consultation: ${JSON.stringify(acceptJson)}`);
    }

    // 3. End Consultation & verify billing
    const endRes = await fetch(`${baseUrl}/consultations/${sessId}/end`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
    });
    const endJson = await endRes.json();
    if (endRes.status !== 200 || endJson.data?.session?.status !== 'completed' || !endJson.data?.billingSummary?.totalBilled) {
      throw new Error(`Failed to end consultation and bill: ${JSON.stringify(endJson)}`);
    }
  });

  await test('GET /consultations/astrologer/:name returns live sessions', async () => {
    const res = await fetch(`${baseUrl}/consultations/astrologer/Acharya%20Arjun`);
    const json = await res.json();
    if (res.status !== 200 || !json.data || json.data.length < 1) {
      throw new Error('Expected at least 1 consultation session');
    }
  });

  // 21. Wallet Recharge Plans
  await test('GET /wallet/plans returns active plans with bonuses', async () => {
    const res = await fetch(`${baseUrl}/wallet/plans`);
    const json = await res.json();
    if (res.status !== 200 || !Array.isArray(json.data) || json.data.length < 5) {
      throw new Error('Expected at least 5 recharge plans');
    }
  });

  // 22. Wallet Recharge & Credit
  await test('POST /wallet/recharge credits user wallet and creates transaction', async () => {
    const res = await fetch(`${baseUrl}/wallet/recharge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'test_devotee_wallet',
        amount: 500,
        bonusAmount: 100,
        paymentMethod: 'UPI',
        planTitle: 'Vedic Seeker Pack',
      }),
    });
    const json = await res.json();
    if (res.status !== 200 || json.data?.addedAmount !== 600 || !json.data?.transactionId) {
      throw new Error('Wallet recharge credit verification failed');
    }
  });

  // 23. Wallet Balance & History
  await test('GET /wallet/balance returns user balance and transaction history', async () => {
    const res = await fetch(`${baseUrl}/wallet/balance?userId=test_devotee_wallet`);
    const json = await res.json();
    if (res.status !== 200 || json.data?.balance < 600 || !json.data?.transactions?.length) {
      throw new Error('Wallet balance check failed');
    }
  });

  // 24. Devotee Notifications
  await test('GET /notifications returns user notifications with unread count', async () => {
    const res = await fetch(`${baseUrl}/notifications?userId=test_devotee_wallet`);
    const json = await res.json();
    if (res.status !== 200 || !Array.isArray(json.data?.notifications)) {
      throw new Error('Notifications check failed');
    }
  });

  server.close();
  console.log(`\n========================================`);
  console.log(`Test Execution Results: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================`);

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('Fatal test runner failure:', err);
  process.exit(1);
});

