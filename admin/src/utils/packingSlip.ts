export interface PackingSlipItem {
  title: string;
  sku: string;
  variantLabel: string;
  quantity: number;
  unitPriceText: string;
  totalPriceText: string;
  tag?: string;
}

export interface PackingSlipOrderData {
  orderId: string;
  status: string;
  orderDate: string;
  customer: string;
  contact: string;
  customerEmail: string;
  address: string;
  courier: string;
  awb: string;
  trackingLink: string;
  paymentStatus: string;
  paymentMethod: string;
  couponCode: string;
  items: PackingSlipItem[];
  payments: {
    subtotal: string;
    discount: string;
    shipping: string;
    totalPaid: string;
  };
}

export interface PackingSlipOverrides {
  courier?: string;
  awb?: string;
  trackingLink?: string;
}

function parseNumericPrice(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[₹,\s]/g, '');
    const parsed = Number(cleaned);
    if (cleaned !== '' && Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

function formatOrderDate(input: unknown): string {
  if (!input) {
    return new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  const dt = new Date(String(input));
  if (Number.isNaN(dt.getTime())) return String(input);
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function normalizePackingSlipOrder(
  productOrder: any,
  overrides?: PackingSlipOverrides
): PackingSlipOrderData {
  const orderId = String(productOrder?.orderId || 'ORDER').trim();
  const customer =
    typeof productOrder?.customer === 'string'
      ? productOrder.customer
      : productOrder?.customer?.name || productOrder?.customerDetails?.name || 'Devotee';
  const contact =
    typeof productOrder?.contact === 'string'
      ? productOrder.contact
      : productOrder?.customer?.contact || productOrder?.customerDetails?.contact || '—';
  const address =
    typeof productOrder?.address === 'string'
      ? productOrder.address
      : productOrder?.customer?.shippingAddress || productOrder?.customerDetails?.shippingAddress || '—';

  const courier = (overrides?.courier ?? productOrder?.courier ?? productOrder?.customerDetails?.courierPartner ?? '').trim();
  const awb = (overrides?.awb ?? productOrder?.awb ?? productOrder?.customerDetails?.awbTracking ?? '').trim();
  const trackingLink = (
    overrides?.trackingLink ??
    productOrder?.trackingLink ??
    productOrder?.customerDetails?.trackingLink ??
    ''
  ).trim();

  const rawItems = Array.isArray(productOrder?.items) && productOrder.items.length > 0 ? productOrder.items : null;

  const items: PackingSlipItem[] = rawItems
    ? rawItems.map((it: any) => {
        const qty = Math.max(1, Number(it?.quantity || it?.qty || 1));
        const numPrice = parseNumericPrice(it?.price);
        const unitPriceText = numPrice !== null ? formatInr(numPrice) : String(it?.price || '₹0');
        const totalPriceText =
          numPrice !== null ? formatInr(numPrice * qty) : String(it?.price || '₹0');
        const tag = it?.isFreeGift ? 'Free Gift' : it?.isAddOn ? 'Add-on' : '';
        return {
          title: String(it?.title || it?.name || 'Store Item'),
          sku: String(it?.productId || it?.sku || ''),
          variantLabel: String(it?.variantLabel || ''),
          quantity: qty,
          unitPriceText,
          totalPriceText,
          tag,
        };
      })
    : [
        (() => {
          const prod = productOrder?.product || {};
          const qty = Math.max(1, Number(prod?.qty || prod?.quantity || 1));
          const numPrice = parseNumericPrice(prod?.price);
          const unitPriceText = numPrice !== null ? formatInr(numPrice) : String(prod?.price || '₹0');
          const totalPriceText =
            numPrice !== null ? formatInr(numPrice * qty) : String(prod?.price || '₹0');
          return {
            title: String(prod?.name || 'Store Order'),
            sku: String(prod?.sku || ''),
            variantLabel: '',
            quantity: qty,
            unitPriceText,
            totalPriceText,
          };
        })(),
      ];

  return {
    orderId,
    status: String(productOrder?.status || 'Paid • Packing'),
    orderDate: formatOrderDate(productOrder?.createdAt),
    customer: String(customer || 'Devotee'),
    contact: String(contact || '—'),
    customerEmail: String(productOrder?.customerEmail || ''),
    address: String(address || '—'),
    courier: courier || 'Pending assignment',
    awb: awb || 'Pending assignment',
    trackingLink,
    paymentStatus: String(productOrder?.paymentStatus || 'Paid'),
    paymentMethod: String(productOrder?.paymentMethod || 'UPI'),
    couponCode: String(productOrder?.couponCode || ''),
    items,
    payments: {
      subtotal: String(productOrder?.payments?.subtotal || productOrder?.payments?.orderSubtotal || '₹0'),
      discount: String(productOrder?.payments?.discount || productOrder?.payments?.shippingDiscount || '- ₹0'),
      shipping: String(productOrder?.payments?.shipping || '₹0'),
      totalPaid: String(productOrder?.payments?.totalPaid || '₹0'),
    },
  };
}

function escapeHtml(text: string): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildPackingSlipHtml(data: PackingSlipOrderData): string {
  const itemRowsHtml = data.items
    .map(
      (item, idx) => `
      <tr>
        <td style="text-align: center; color: #64748b;">${idx + 1}</td>
        <td>
          <div style="font-weight: 600; color: #0f172a;">${escapeHtml(item.title)}</div>
          ${item.tag ? `<span class="item-tag">${escapeHtml(item.tag)}</span>` : ''}
        </td>
        <td style="color: #475569; font-size: 11px;">
          ${escapeHtml([item.sku ? `SKU: ${item.sku}` : '', item.variantLabel].filter(Boolean).join(' • ') || '—')}
        </td>
        <td style="text-align: center; font-weight: 600;">${item.quantity}</td>
        <td style="text-align: right; font-weight: 600; color: #0f172a;">${escapeHtml(item.totalPriceText)}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Packing Slip - ${escapeHtml(data.orderId)}</title>
  <style>
    @page { size: A4 portrait; margin: 1.2cm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 24px;
      color: #1e293b;
      background: #ffffff;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #ea580c;
      padding-bottom: 14px;
      margin-bottom: 18px;
    }
    .brand {
      font-size: 20px;
      font-weight: 800;
      color: #ea580c;
      letter-spacing: 0.4px;
    }
    .doc-title {
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
      margin-top: 3px;
      letter-spacing: 0.04em;
    }
    .meta-right {
      text-align: right;
      font-size: 12px;
      color: #475569;
      line-height: 1.55;
    }
    .order-badge {
      display: inline-block;
      background: #fff7ed;
      color: #c2410c;
      border: 1px solid #fed7aa;
      padding: 2px 10px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 12px;
      margin-bottom: 4px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      margin-bottom: 18px;
    }
    .info-box {
      background: #faf8f5;
      border: 1px solid #eae5dc;
      border-radius: 8px;
      padding: 12px 14px;
      font-size: 12px;
      line-height: 1.5;
    }
    .info-heading {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #9a3412;
      margin-bottom: 6px;
    }
    .customer-name {
      font-size: 14px;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 2px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      margin-bottom: 16px;
    }
    th {
      background-color: #f1f5f9;
      color: #334155;
      text-align: left;
      padding: 9px 10px;
      border-bottom: 1px solid #cbd5e1;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    td {
      padding: 10px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
    }
    .item-tag {
      display: inline-block;
      margin-top: 3px;
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 600;
      background: #fef3c7;
      color: #92400e;
    }
    .bottom-grid {
      display: flex;
      justify-content: flex-end;
    }
    .summary-box {
      width: 270px;
      max-width: 100%;
      background: #fffbf5;
      border: 1px solid #f0e4d2;
      border-radius: 8px;
      padding: 10px 14px;
      font-size: 12px;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      color: #475569;
    }
    .summary-total {
      border-top: 1px solid #cbd5e1;
      margin-top: 6px;
      padding-top: 8px;
      font-weight: 800;
      font-size: 14px;
      color: #0f172a;
    }
    .footer {
      margin-top: 24px;
      padding-top: 10px;
      border-top: 1px solid #e2e8f0;
      font-size: 11px;
      color: #94a3b8;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Rudhvi Sacred Store</div>
      <div class="doc-title">PACKING SLIP</div>
    </div>
    <div class="meta-right">
      <div class="order-badge">Order ${escapeHtml(data.orderId)}</div>
      <div><strong>Order Date:</strong> ${escapeHtml(data.orderDate)}</div>
      <div><strong>Status:</strong> ${escapeHtml(data.status)}</div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-box">
      <div class="info-heading">Deliver To</div>
      <div class="customer-name">${escapeHtml(data.customer)}</div>
      <div><strong>Phone:</strong> ${escapeHtml(data.contact)}</div>
      ${data.customerEmail ? `<div><strong>Email:</strong> ${escapeHtml(data.customerEmail)}</div>` : ''}
      <div style="margin-top: 4px;"><strong>Address:</strong> ${escapeHtml(data.address)}</div>
    </div>
    <div class="info-box">
      <div class="info-heading">Shipping &amp; Payment</div>
      <div><strong>Courier Partner:</strong> ${escapeHtml(data.courier)}</div>
      <div><strong>AWB / Tracking ID:</strong> ${escapeHtml(data.awb)}</div>
      <div><strong>Payment:</strong> ${escapeHtml(data.paymentStatus)} (${escapeHtml(data.paymentMethod)})</div>
      ${data.trackingLink ? `<div style="word-break: break-all;"><strong>Track:</strong> ${escapeHtml(data.trackingLink)}</div>` : ''}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width: 36px; text-align: center;">#</th>
        <th>Item Description</th>
        <th>SKU / Variant</th>
        <th style="width: 55px; text-align: center;">Qty</th>
        <th style="width: 100px; text-align: right;">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${itemRowsHtml}
    </tbody>
  </table>

  <div class="bottom-grid">
    <div class="summary-box">
      <div class="summary-row">
        <span>Order Subtotal</span>
        <span>${escapeHtml(data.payments.subtotal)}</span>
      </div>
      <div class="summary-row">
        <span>Discount${data.couponCode ? ` (${escapeHtml(data.couponCode)})` : ''}</span>
        <span>${escapeHtml(data.payments.discount)}</span>
      </div>
      <div class="summary-row">
        <span>Shipping</span>
        <span>${escapeHtml(data.payments.shipping)}</span>
      </div>
      <div class="summary-row summary-total">
        <span>Total Paid</span>
        <span>${escapeHtml(data.payments.totalPaid)}</span>
      </div>
    </div>
  </div>

  <div class="footer">
    <span>Rudhvi Operations Console — Sacred Fulfilment Slip</span>
    <span>Printed on ${escapeHtml(new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }))}</span>
  </div>
</body>
</html>`;
}

export function printPackingSlip(
  productOrder: any,
  overrides?: PackingSlipOverrides
): void {
  const data = normalizePackingSlipOrder(productOrder, overrides);
  const html = buildPackingSlipHtml(data);

  const printWindow = window.open('', '_blank', 'width=900,height=720');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 250);
    return;
  }

  // Popup blocker fallback: print via hidden iframe so only the packing slip prints
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    window.print();
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  };

  iframe.contentWindow.addEventListener('afterprint', cleanup, { once: true });
  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  }, 250);
  setTimeout(cleanup, 60000);
}

// ================= PURE TS PDF 1.4 GENERATOR =================

function sanitizePdfText(input: string): string {
  return String(input ?? '')
    .replace(/₹/g, 'Rs. ')
    .replace(/[•●]/g, '-')
    .replace(/[—–]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\r?\n/g, ' ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapePdfLiteral(text: string): string {
  return sanitizePdfText(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function estimateCharWidthFactor(ch: string): number {
  if ('iltfrj.,:;\'|!1 '.includes(ch)) return 0.28;
  if ('WMmw@%'.includes(ch)) return 0.78;
  if (ch >= 'A' && ch <= 'Z') return 0.65;
  if (ch >= '0' && ch <= '9') return 0.54;
  return 0.52;
}

function wrapPdfLines(rawText: string, maxWidthPt: number, fontSize: number): string[] {
  const text = sanitizePdfText(rawText);
  if (!text) return ['-'];
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  const measure = (s: string) => {
    let sum = 0;
    for (let i = 0; i < s.length; i++) {
      sum += estimateCharWidthFactor(s[i]) * fontSize;
    }
    return sum;
  };

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measure(candidate) <= maxWidthPt) {
      current = candidate;
    } else if (current) {
      lines.push(current);
      if (measure(word) <= maxWidthPt) {
        current = word;
      } else {
        // Hard-break a very long single token (e.g., long tracking URL)
        let chunk = '';
        for (const ch of word) {
          if (measure(chunk + ch) > maxWidthPt && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      }
    } else {
      let chunk = '';
      for (const ch of word) {
        if (measure(chunk + ch) > maxWidthPt && chunk) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      current = chunk;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : ['-'];
}

function estimateTextWidthPt(text: string, fontSize: number): number {
  const safe = sanitizePdfText(text);
  let sum = 0;
  for (let i = 0; i < safe.length; i++) {
    sum += estimateCharWidthFactor(safe[i]) * fontSize;
  }
  return sum;
}

export function buildPackingSlipPdfBytes(data: PackingSlipOrderData): Uint8Array {
  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN_X = 36;
  const CONTENT_W = PAGE_W - MARGIN_X * 2; // 523.28

  const pageStreams: string[] = [];
  let ops: string[] = [];
  let cursorY = PAGE_H - 42;

  const pushOp = (cmd: string) => {
    ops.push(cmd);
  };

  const drawRect = (
    x: number,
    yBottom: number,
    w: number,
    h: number,
    fillRgb?: [number, number, number],
    strokeRgb?: [number, number, number],
    lineWidth = 0.75
  ) => {
    if (fillRgb) {
      pushOp(`${fillRgb[0].toFixed(3)} ${fillRgb[1].toFixed(3)} ${fillRgb[2].toFixed(3)} rg`);
    }
    if (strokeRgb) {
      pushOp(`${lineWidth} w`);
      pushOp(`${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG`);
    }
    const op = fillRgb && strokeRgb ? 'B' : fillRgb ? 'f' : 'S';
    pushOp(`${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${op}`);
  };

  const drawLine = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    rgb: [number, number, number],
    width = 1
  ) => {
    pushOp(`${width} w`);
    pushOp(`${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG`);
    pushOp(`${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  };

  const drawText = (
    text: string,
    x: number,
    y: number,
    font: 'F1' | 'F2',
    size: number,
    rgb: [number, number, number] = [0.06, 0.09, 0.16]
  ) => {
    pushOp('BT');
    pushOp(`/${font} ${size} Tf`);
    pushOp(`${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg`);
    pushOp(`1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm`);
    pushOp(`(${escapePdfLiteral(text)}) Tj`);
    pushOp('ET');
  };

  const drawRightText = (
    text: string,
    rightX: number,
    y: number,
    font: 'F1' | 'F2',
    size: number,
    rgb: [number, number, number] = [0.06, 0.09, 0.16]
  ) => {
    const w = estimateTextWidthPt(text, size);
    drawText(text, Math.max(MARGIN_X, rightX - w), y, font, size, rgb);
  };

  const startNewPage = () => {
    if (ops.length > 0) {
      pageStreams.push(ops.join('\n'));
      ops = [];
    }
    cursorY = PAGE_H - 42;
  };

  const ORANGE: [number, number, number] = [0.918, 0.345, 0.047];
  const DARK: [number, number, number] = [0.059, 0.09, 0.165];
  const MUTED: [number, number, number] = [0.392, 0.455, 0.545];
  const BORDER: [number, number, number] = [0.886, 0.91, 0.941];
  const CREAM_BG: [number, number, number] = [0.98, 0.973, 0.961];
  const CREAM_BORDER: [number, number, number] = [0.918, 0.898, 0.863];
  const HEADER_BG: [number, number, number] = [0.945, 0.961, 0.976];

  // Header
  drawText('Rudhvi Sacred Store', MARGIN_X, cursorY, 'F2', 18, ORANGE);
  drawText('PACKING SLIP', MARGIN_X, cursorY - 18, 'F2', 12, DARK);

  drawRightText(`Order ID: ${data.orderId}`, PAGE_W - MARGIN_X, cursorY + 2, 'F2', 10.5, DARK);
  drawRightText(`Date: ${data.orderDate}`, PAGE_W - MARGIN_X, cursorY - 12, 'F1', 9.5, MUTED);
  drawRightText(`Status: ${data.status}`, PAGE_W - MARGIN_X, cursorY - 25, 'F1', 9.5, MUTED);

  cursorY -= 36;
  drawLine(MARGIN_X, cursorY, PAGE_W - MARGIN_X, cursorY, ORANGE, 1.8);
  cursorY -= 16;

  // Two-column Info Cards
  const colGap = 14;
  const colW = (CONTENT_W - colGap) / 2;
  const leftX = MARGIN_X;
  const rightX = MARGIN_X + colW + colGap;

  const addrLines = wrapPdfLines(`Address: ${data.address}`, colW - 20, 9);
  const leftCardLines = [
    { text: data.customer, font: 'F2' as const, size: 10.5, color: DARK },
    { text: `Phone: ${data.contact}`, font: 'F1' as const, size: 9, color: DARK },
    ...(data.customerEmail
      ? [{ text: `Email: ${data.customerEmail}`, font: 'F1' as const, size: 9, color: MUTED }]
      : []),
    ...addrLines.map((l) => ({ text: l, font: 'F1' as const, size: 9, color: DARK })),
  ];

  const trackLines = data.trackingLink
    ? wrapPdfLines(`Track: ${data.trackingLink}`, colW - 20, 8.5)
    : [];
  const rightCardLines = [
    { text: `Courier: ${data.courier}`, font: 'F1' as const, size: 9, color: DARK },
    { text: `AWB / Tracking: ${data.awb}`, font: 'F1' as const, size: 9, color: DARK },
    {
      text: `Payment: ${data.paymentStatus} (${data.paymentMethod})`,
      font: 'F1' as const,
      size: 9,
      color: DARK,
    },
    ...trackLines.map((l) => ({ text: l, font: 'F1' as const, size: 8.5, color: MUTED })),
  ];

  const maxInfoLines = Math.max(leftCardLines.length, rightCardLines.length);
  const cardH = 30 + maxInfoLines * 13 + 8;
  const cardBottomY = cursorY - cardH;

  drawRect(leftX, cardBottomY, colW, cardH, CREAM_BG, CREAM_BORDER, 0.8);
  drawRect(rightX, cardBottomY, colW, cardH, CREAM_BG, CREAM_BORDER, 0.8);

  drawText('DELIVER TO', leftX + 10, cursorY - 15, 'F2', 8.5, ORANGE);
  drawText('SHIPPING & PAYMENT', rightX + 10, cursorY - 15, 'F2', 8.5, ORANGE);

  leftCardLines.forEach((line, idx) => {
    drawText(line.text, leftX + 10, cursorY - 31 - idx * 13, line.font, line.size, line.color);
  });
  rightCardLines.forEach((line, idx) => {
    drawText(line.text, rightX + 10, cursorY - 31 - idx * 13, line.font, line.size, line.color);
  });

  cursorY = cardBottomY - 18;

  // Table Helper
  const colIdxX = MARGIN_X + 8;
  const colItemX = MARGIN_X + 34;
  const colSkuX = MARGIN_X + 275;
  const colQtyCenter = MARGIN_X + 412;
  const colAmtRight = PAGE_W - MARGIN_X - 8;

  const drawTableHeader = () => {
    const hdrH = 24;
    drawRect(MARGIN_X, cursorY - hdrH, CONTENT_W, hdrH, HEADER_BG, BORDER, 0.75);
    const ty = cursorY - 15.5;
    drawText('#', colIdxX, ty, 'F2', 8.5, MUTED);
    drawText('ITEM DESCRIPTION', colItemX, ty, 'F2', 8.5, MUTED);
    drawText('SKU / VARIANT', colSkuX, ty, 'F2', 8.5, MUTED);
    drawText('QTY', colQtyCenter - 8, ty, 'F2', 8.5, MUTED);
    drawRightText('AMOUNT', colAmtRight, ty, 'F2', 8.5, MUTED);
    cursorY -= hdrH;
  };

  drawTableHeader();

  data.items.forEach((item, idx) => {
    const titleWithTag = item.tag ? `${item.title} [${item.tag}]` : item.title;
    const itemLines = wrapPdfLines(titleWithTag, 228, 9.5);
    const skuText = [item.sku ? `SKU: ${item.sku}` : '', item.variantLabel].filter(Boolean).join(' - ') || '-';
    const skuLines = wrapPdfLines(skuText, 118, 8.5);
    const rowLines = Math.max(itemLines.length, skuLines.length);
    const rowH = Math.max(26, 12 + rowLines * 12);

    if (cursorY - rowH < 130) {
      startNewPage();
      drawTableHeader();
    }

    const rowBottom = cursorY - rowH;
    drawRect(MARGIN_X, rowBottom, CONTENT_W, rowH, undefined, BORDER, 0.5);

    const firstLineY = cursorY - 15;
    drawText(String(idx + 1), colIdxX, firstLineY, 'F1', 9, MUTED);
    itemLines.forEach((line, li) => {
      drawText(line, colItemX, firstLineY - li * 12, 'F2', 9.5, DARK);
    });
    skuLines.forEach((line, li) => {
      drawText(line, colSkuX, firstLineY - li * 11.5, 'F1', 8.5, MUTED);
    });
    drawText(String(item.quantity), colQtyCenter - 4, firstLineY, 'F2', 9.5, DARK);
    drawRightText(item.totalPriceText, colAmtRight, firstLineY, 'F2', 9.5, DARK);

    cursorY = rowBottom;
  });

  cursorY -= 16;

  // Ensure space for summary
  if (cursorY < 135) {
    startNewPage();
  }

  // Right-aligned Summary Card
  const summaryW = 230;
  const summaryX = MARGIN_X + CONTENT_W - summaryW;
  const bottomBoxH = 88;
  const bottomBoxY = cursorY - bottomBoxH;

  drawRect(summaryX, bottomBoxY, summaryW, bottomBoxH, CREAM_BG, CREAM_BORDER, 0.8);
  const sumRight = summaryX + summaryW - 10;
  drawText('Order Subtotal', summaryX + 10, cursorY - 18, 'F1', 9, MUTED);
  drawRightText(data.payments.subtotal, sumRight, cursorY - 18, 'F1', 9, DARK);

  const discLabel = data.couponCode ? `Discount (${data.couponCode})` : 'Discount';
  drawText(discLabel, summaryX + 10, cursorY - 34, 'F1', 9, MUTED);
  drawRightText(data.payments.discount, sumRight, cursorY - 34, 'F1', 9, DARK);

  drawText('Shipping', summaryX + 10, cursorY - 50, 'F1', 9, MUTED);
  drawRightText(data.payments.shipping, sumRight, cursorY - 50, 'F1', 9, DARK);

  drawLine(summaryX + 10, cursorY - 60, sumRight, cursorY - 60, BORDER, 0.8);

  drawText('Total Paid', summaryX + 10, cursorY - 76, 'F2', 10.5, DARK);
  drawRightText(data.payments.totalPaid, sumRight, cursorY - 76, 'F2', 10.5, DARK);

  // Footer
  drawLine(MARGIN_X, 52, PAGE_W - MARGIN_X, 52, BORDER, 0.75);
  drawText('Rudhvi Operations Console - Sacred Fulfilment Packing Slip', MARGIN_X, 38, 'F1', 8, MUTED);
  drawRightText(
    `Generated: ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`,
    PAGE_W - MARGIN_X,
    38,
    'F1',
    8,
    MUTED
  );

  pageStreams.push(ops.join('\n'));

  // Assemble PDF Objects
  const objects: string[] = [];
  const addObj = (body: string): number => {
    objects.push(body);
    return objects.length; // 1-based object number
  };

  // Obj 1: Catalog, Obj 2: Pages (placeholders filled after page objects exist)
  addObj(''); // 1
  addObj(''); // 2
  const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); // 3
  const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'); // 4

  const pageObjIds: number[] = [];
  for (const streamBody of pageStreams) {
    const contentId = addObj(
      `<< /Length ${streamBody.length} >>\nstream\n${streamBody}\nendstream`
    );
    const pageId = addObj(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageObjIds.push(pageId);
  }

  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[1] = `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjIds.length} >>`;

  // Serialize with exact byte offsets
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }
  return bytes;
}

export function downloadPackingSlipPdf(
  productOrder: any,
  overrides?: PackingSlipOverrides
): string {
  const data = normalizePackingSlipOrder(productOrder, overrides);
  const pdfBytes = buildPackingSlipPdfBytes(data);
  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);

  const safeOrderId = data.orderId.replace(/[^a-zA-Z0-9_-]/g, '_') || 'order';
  const filename = `packing-slip-${safeOrderId}.pdf`;

  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 5000);

  return filename;
}
