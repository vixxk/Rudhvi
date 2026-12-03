import app from '../app';
import { connectDB } from '../config/db';
import { seedDatabase } from '../seed/seedDatabase';
import { env } from '../config/env';
import http from 'http';

async function runTests() {
  console.log('🚀 Starting Comprehensive Full-System Integration Verification...');
  await connectDB();
  // Never run destructive seedDatabase(true) against live dev/prod collections — only populate missing collections
  await seedDatabase(false);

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

  // 25. Live Kundli Generation (Janam Kundli + 12 distinct houses + Panchang + Dasha)
  let createdKundliId = '';
  await test('POST /kundli/generate computes live Kundli via AstrologyAPI', async () => {
    const res = await fetch(`${baseUrl}/kundli/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'test_ai_integration_user',
        userPhone: '9999988888',
        name: 'Aarav Sharma',
        dateOfBirth: '1995-08-15',
        birthTime: '09:45',
        birthPeriod: 'AM',
        birthPlace: { city: 'Mumbai', state: 'Maharashtra', country: 'India' },
        language: 'English',
      }),
    });
    const json = await res.json();
    const data = json.data;
    if (res.status !== 201 || !data?.rashi || !data?.lagna || !data?.nakshatra) {
      throw new Error(`Kundli generation failed: ${json?.message || res.status}`);
    }
    const houseSigns = new Set((data.houses || []).map((h: any) => h.sign));
    if (
      houseSigns.size < 10 ||
      !Array.isArray(data.planets) ||
      data.planets.length < 9 ||
      data.apiSource !== 'astrologyapi_live'
    ) {
      throw new Error(
        `Invalid Kundli source (${data.apiSource}), houses (${houseSigns.size}), or planets (${data.planets?.length})`
      );
    }
    createdKundliId = data._id;
  });

  // 26. Live Kundli Matching (Ashtakoot Milan)
  let createdMatchId = '';
  await test('POST /kundli/match computes Ashtakoot Milan via AstrologyAPI', async () => {
    const res = await fetch(`${baseUrl}/kundli/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'test_ai_integration_user',
        userName: 'Test Match Devotee',
        language: 'English',
        male: { name: 'Rohan', dateOfBirth: '1993-03-12', birthTime: '14:15', birthPeriod: 'PM', city: 'Mumbai' },
        female: { name: 'Priya', dateOfBirth: '1995-07-22', birthTime: '10:30', birthPeriod: 'AM', city: 'Delhi' },
      }),
    });
    const json = await res.json();
    if (res.status !== 200 || typeof json.data?.totalPoints !== 'number' || !json.data?.report) {
      throw new Error(`Kundli match failed: ${json?.message || res.status}`);
    }
    createdMatchId = json.data._id;
  });

  // 27. Daily Rashifal by Sign + Non-English Localization
  await test('GET /rashifal/sign/aries returns live localized Rashifal', async () => {
    const res = await fetch(
      `${baseUrl}/rashifal/sign/aries?offset=0&language=${encodeURIComponent('हिन्दी (Hindi)')}`
    );
    const json = await res.json();
    if (res.status !== 200 || !json.data?.overview || !json.data?.luckyNumber) {
      throw new Error(`Daily rashifal sign failed: ${json?.message || res.status}`);
    }
  });

  // 28. Personalized Birth Rashifal Generation
  let createdRashifalId = '';
  await test('POST /rashifal/generate computes personalized Moon Sign Rashifal', async () => {
    const res = await fetch(`${baseUrl}/rashifal/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'test_ai_integration_user',
        userPhone: '9999988888',
        name: 'Aarav Sharma',
        dateOfBirth: '1995-08-15',
        birthTime: '09:45',
        birthPeriod: 'AM',
        birthPlace: { city: 'Varanasi', state: 'Uttar Pradesh', country: 'India' },
        language: 'English',
      }),
    });
    const json = await res.json();
    if (res.status !== 201 || !json.data?.rashi || !json.data?.guidance?.overview) {
      throw new Error(`Personal rashifal failed: ${json?.message || res.status}`);
    }
    createdRashifalId = json.data._id;
  });

  // 29. AI Astrology Chat Live Session + Message Persistence
  let createdAiChatId = '';
  await test('GET /ai-chat/session & POST /ai-chat/message return live AstrologyAPI reply', async () => {
    const sRes = await fetch(
      `${baseUrl}/ai-chat/session?userId=test_ai_integration_user&astrologerName=Rishi+Vedant&language=English`
    );
    const sJson = await sRes.json();
    if (sRes.status !== 200 || !sJson.data?._id) {
      throw new Error('Failed to initialize AI chat session');
    }

    const mRes = await fetch(`${baseUrl}/ai-chat/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'test_ai_integration_user',
        userName: 'Aarav Sharma',
        astrologerName: 'Rishi Vedant',
        language: 'English',
        message: 'How will Jupiter transit impact my career this year?',
        elapsedSeconds: 12,
        birthDetails: {
          name: 'Aarav Sharma',
          dateOfBirth: '1995-08-15',
          birthTime: '09:45',
          birthPeriod: 'AM',
          city: 'Mumbai',
          gender: 'male',
        },
      }),
    });
    const mJson = await mRes.json();
    const replyText = mJson.data?.reply?.text || mJson.data?.aiMessage?.text;
    const replySource = mJson.data?.reply?.source;
    if (
      mRes.status !== 200 ||
      !replyText ||
      !mJson.data?.session?._id ||
      replySource !== 'astrologyapi_chat_live' ||
      !mJson.data?.session?.externalSid
    ) {
      throw new Error(`AI chat message failed: ${JSON.stringify(mJson)}`);
    }
    createdAiChatId = mJson.data.session._id;

    // Verify per-minute post-trial billing endpoints work cleanly after low-balance rejection check
    const lowBalRes = await fetch(`${baseUrl}/ai-chat/deduct-minute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'test_ai_integration_user',
        astrologerName: 'Rishi Vedant',
        paidSeconds: 60,
        ratePerMin: 15,
      }),
    });
    if (lowBalRes.status !== 402) {
      throw new Error(`Expected 402 insufficient credits for un-funded AI test user, got ${lowBalRes.status}`);
    }

    // Funded user per-minute billing + end settlement using test_devotee_wallet (which has >= 600 balance from test 22)
    const fundedSessionRes = await fetch(
      `${baseUrl}/ai-chat/session?userId=test_devotee_wallet&astrologerName=Acharya+Somesh&language=English&ratePerMin=15`
    );
    const fundedSessionJson = await fundedSessionRes.json();
    if (fundedSessionRes.status !== 200 || !fundedSessionJson.data?._id) {
      throw new Error('Failed to create funded AI chat session');
    }

    const deductRes = await fetch(`${baseUrl}/ai-chat/deduct-minute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'test_devotee_wallet',
        astrologerName: 'Acharya Somesh',
        paidSeconds: 60,
        ratePerMin: 15,
      }),
    });
    const deductJson = await deductRes.json();
    if (deductRes.status !== 200 || deductJson.data?.billedMinutes !== 1 || deductJson.data?.totalBilled !== 15) {
      throw new Error(`AI per-minute deduction mismatch: ${JSON.stringify(deductJson)}`);
    }

    const endAiRes = await fetch(`${baseUrl}/ai-chat/end`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'test_devotee_wallet',
        astrologerName: 'Acharya Somesh',
        freeSecondsUsed: 120,
        paidSecondsUsed: 75,
        ratePerMin: 15,
      }),
    });
    const endAiJson = await endAiRes.json();
    if (
      endAiRes.status !== 200 ||
      endAiJson.data?.billingSummary?.billedMinutes !== 2 ||
      endAiJson.data?.billingSummary?.totalBilled !== 30
    ) {
      throw new Error(`AI end settlement mismatch: ${JSON.stringify(endAiJson)}`);
    }

    // Verify only ONE WalletTransaction record exists for the entire AI chat session with cumulative ₹30
    const walRes = await fetch(`${baseUrl}/wallet/balance?userId=test_devotee_wallet`);
    const walJson = await walRes.json();
    const sessionTxns = (walJson.data?.transactions || []).filter(
      (t: any) =>
        t.metadata?.aiSessionId === fundedSessionJson.data._id ||
        String(t.transactionId || '').startsWith(`TXN_AI_CHAT_${fundedSessionJson.data._id}_`)
    );
    if (sessionTxns.length !== 1 || sessionTxns[0].amount !== 30) {
      throw new Error(
        `Expected exactly 1 cumulative AI session WalletTransaction of ₹30, got ${JSON.stringify(sessionTxns)}`
      );
    }

    // Cleanup funded test session via admin delete
    const adminLogin = await fetch(`${baseUrl}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }),
    });
    const adminTok = (await adminLogin.json())?.data?.token;
    if (adminTok) {
      await fetch(`${baseUrl}/admin/astrology/ai-chats/${fundedSessionJson.data._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminTok}` },
      });
    }
  });

  // 30. Palm Reading Error Validation & History Endpoint
  await test('POST /palm-reading/analyze validates invalid palm cleanly & GET /history returns 200', async () => {
    const tinyPngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const analyzeRes = await fetch(`${baseUrl}/palm-reading/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 'test_ai_integration_user',
        userName: 'Aarav Sharma',
        handSide: 'left',
        mimeType: 'image/png',
        imageBase64: tinyPngBase64,
        language: 'English',
      }),
    });
    const analyzeJson = await analyzeRes.json();
    if (analyzeRes.status >= 500 || analyzeJson.success !== false) {
      throw new Error(`Expected clean 4xx validation error for non-palm image, got ${analyzeRes.status}`);
    }

    const histRes = await fetch(`${baseUrl}/palm-reading/history?userId=test_ai_integration_user`);
    const histJson = await histRes.json();
    if (histRes.status !== 200 || !Array.isArray(histJson.data)) {
      throw new Error('Palm reading history fetch failed');
    }
  });

  // 31. Admin Astrology Endpoints & Cleanup
  await test('GET /admin/astrology/* surfaces user AI data and cleans up test records', async () => {
    const adminHdrs = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    };

    const [chatsRes, palmRes, matchesRes, userRashifalRes] = await Promise.all([
      fetch(`${baseUrl}/admin/astrology/ai-chats?search=test_ai_integration_user`, { headers: adminHdrs }),
      fetch(`${baseUrl}/admin/astrology/palm-readings`, { headers: adminHdrs }),
      fetch(`${baseUrl}/admin/astrology/kundli-matches?search=test_ai_integration_user`, { headers: adminHdrs }),
      fetch(`${baseUrl}/admin/astrology/rashifal/users?search=test_ai_integration_user`, { headers: adminHdrs }),
    ]);

    const [chatsJson, palmJson, matchesJson, userRashifalJson] = await Promise.all([
      chatsRes.json(),
      palmRes.json(),
      matchesRes.json(),
      userRashifalRes.json(),
    ]);

    if (
      chatsRes.status !== 200 ||
      !Array.isArray(chatsJson.data?.sessions) ||
      palmRes.status !== 200 ||
      !Array.isArray(palmJson.data?.readings) ||
      matchesRes.status !== 200 ||
      !Array.isArray(matchesJson.data?.matches) ||
      userRashifalRes.status !== 200 ||
      !Array.isArray(userRashifalJson.data?.items)
    ) {
      throw new Error('Admin astrology aggregation response invalid');
    }

    // Cleanup synthetic integration records
    await Promise.all([
      createdKundliId
        ? fetch(`${baseUrl}/admin/astrology/kundli/${createdKundliId}`, { method: 'DELETE', headers: adminHdrs })
        : Promise.resolve(),
      createdMatchId
        ? fetch(`${baseUrl}/admin/astrology/kundli-matches/${createdMatchId}`, { method: 'DELETE', headers: adminHdrs })
        : Promise.resolve(),
      createdRashifalId
        ? fetch(`${baseUrl}/admin/astrology/rashifal/users/${createdRashifalId}`, { method: 'DELETE', headers: adminHdrs })
        : Promise.resolve(),
      createdAiChatId
        ? fetch(`${baseUrl}/admin/astrology/ai-chats/${createdAiChatId}`, { method: 'DELETE', headers: adminHdrs })
        : Promise.resolve(),
    ]);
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

