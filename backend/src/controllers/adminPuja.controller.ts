import { Request, Response } from 'express';
import { PujaConfig, IPujaConfig } from '../models/pujaConfig.model';
import { PujaPackage } from '../models/pujaCatalog.model';
import { classifyPackageTier, extractObjectIds } from './pujaCatalog.controller';
import { PujaBooking } from '../models/pujaBooking.model';
import { Astrologer } from '../models/astrologer.model';
import { AstrologerAccount } from '../models/astrologerAccount.model';
import { Cart } from '../models/cart.model';
import { Product } from '../models/product.model';
import { Order } from '../models/order.model';
import UserProfile from '../models/userProfile.model';
import { AiChatSession } from '../models/aiChatSession.model';
import { PalmReading } from '../models/palmReading.model';
import { Kundli } from '../models/kundli.model';
import { Rashifal } from '../models/rashifal.model';
import { Pandit } from '../models/pandit.model';
import { ConsultationSession } from '../models/consultationChat.model';
import { WalletTransaction } from '../models/walletTransaction.model';
import PaymentTransaction from '../models/paymentTransaction.model';
import AstrologerPayout from '../models/astrologerPayout.model';
import CashfreeService from '../services/cashfree.service';
import Notification from '../models/notification.model';
import { HomepageSection, Coupon } from '../models/campaign.model';
import sseService from '../services/sseService';
import PushService from '../services/pushService';
import { buildDateFieldFilter, parseDateRangeQuery, toLocalYmd } from '../utils/dateQuery';
import mongoose from 'mongoose';
import { sendSuccess, sendError } from '../utils/apiResponse';

// ================= SCREEN 03: ONLINE PUJA CATALOGUE =================
export async function getAdminPujaCatalogue(req: Request, res: Response): Promise<void> {
  try {
    let configs: any[] = [];
    try {
      const requestedModule = req.query.moduleType === 'chadhava' ? 'chadhava' : 'puja';
      const filter =
        requestedModule === 'chadhava'
          ? { moduleType: 'chadhava' }
          : { $or: [{ moduleType: 'puja' }, { moduleType: { $exists: false } }] };
      configs = await PujaConfig.find(filter).sort({ updatedAt: -1, createdAt: -1 }).lean();
    } catch {
      configs = [];
    }

    const mappedConfigs = configs.map((c, idx) => {
      const rawStatus = (c.publishing?.listingStatus || (c as any).visibility || 'Published').trim().toLowerCase();
      let visibility = 'Published';
      let visibilityClass = 'status-ready';

      if (rawStatus.includes('draft') || rawStatus === 'ready to publish') {
        visibility = 'Draft';
        visibilityClass = 'status-review';
      } else if (rawStatus.includes('scheduled')) {
        visibility = 'Scheduled';
        visibilityClass = 'status-scheduled';
      } else if (rawStatus === 'featured') {
        visibility = 'Featured';
        visibilityClass = 'status-featured';
      } else {
        visibility = 'Published';
        visibilityClass = 'status-ready';
      }

      const isFeatured = Boolean(c.publishing?.showInFeatured || rawStatus === 'featured');

      const activeTiers = (c.priceTiers || []).filter((p: any) => p.enabled !== false);
      const devoteeTypes = activeTiers.length > 0
        ? activeTiers.map((p: any) => p.name).join(' • ')
        : (c.devoteeTypes || 'Single • Couple • Family');

      const startsFrom = activeTiers[0]?.offerPrice || activeTiers[0]?.basePrice || c.startsFrom || 499;
      const nextSlot = c.slots?.[0] ? `${c.slots[0].date} • ${c.slots[0].time}` : (c.nextSlot || 'Scheduled');

      return {
        id: c.pujaId || `PUJ-${1050 + idx}`,
        rawId: c._id ? c._id.toString() : undefined,
        title: c.title,
        category: c.category || 'Sacred ritual',
        cover: c.cover || (Array.isArray(c.images) && c.images.length > 0 ? c.images[0] : null) || '/pujas/maa_tara.jpg',
        images: Array.isArray(c.images) ? c.images : [],
        devoteeTypes,
        startsFrom,
        nextSlot,
        bookings: c.bookings || 0,
        visibility,
        visibilityClass,
        isFeatured,
      };
    });

    const allPujas = mappedConfigs;
    allPujas.sort(
      (a: any, b: any) =>
        new Date(b.createdAt || b.updatedAt || 0).getTime() -
        new Date(a.createdAt || a.updatedAt || 0).getTime()
    );

    const catalogueData = {
      metrics: {
        totalPujas: allPujas.length,
        published: allPujas.filter((p: any) => p.visibility === 'Published' || p.visibility === 'Featured' || p.isFeatured).length,
        scheduled: allPujas.filter((p: any) => p.visibility === 'Scheduled').length,
        drafts: allPujas.filter((p: any) => p.visibility === 'Draft').length,
      },
      pujas: allPujas,
    };

    sendSuccess(res, 200, 'Online Puja catalogue retrieved', catalogueData);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch catalogue');
  }
}

export async function createAdminPuja(req: Request, res: Response): Promise<void> {
  try {
    const data = req.body;
    const pujaId = data.pujaId || 'PUJ-' + Math.floor(1000 + Math.random() * 9000);
    const rawListingStatus = (data.publishing?.listingStatus || data.visibility || 'Draft').toLowerCase();
    let visibility = 'Draft';
    if (rawListingStatus.includes('published') || rawListingStatus === 'ready' || rawListingStatus === 'live') {
      visibility = 'Published';
    } else if (rawListingStatus.includes('scheduled')) {
      visibility = 'Scheduled';
    } else if (rawListingStatus === 'featured' || data.publishing?.showInFeatured) {
      visibility = 'Featured';
    }

    const activeTiers = (Array.isArray(data.priceTiers) ? data.priceTiers : []).filter((p: any) => p.enabled !== false);
    const startsFrom = activeTiers[0]?.offerPrice || activeTiers[0]?.basePrice || data.startsFrom || 0;

    const created = await PujaConfig.create({
      ...data,
      pujaId,
      title: data.title || 'New Online Puja',
      subtitle: data.subtitle || data.description || '',
      priceTiers: Array.isArray(data.priceTiers) ? data.priceTiers : [],
      startsFrom,
      slots: data.slots || [],
      addOns: Array.isArray(data.addOns) ? data.addOns : [],
      publishing: data.publishing || {
        showInFeatured: false,
        acceptBookings: visibility !== 'Draft',
        listingStatus: visibility,
      },
      visibility,
    });
    sendSuccess(res, 201, 'Puja listing created successfully', created);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to create puja');
  }
}

// ================= SCREEN 05: PUJA PRICING, SLOTS & ADD-ONS =================
export async function getAdminPujaConfig(req: Request, res: Response): Promise<void> {
  try {
    const queryId = (req.query.id || req.query.pujaId) as string;
    let config: any = null;
    if (queryId) {
      config = await PujaConfig.findOne({
        $or: [{ pujaId: queryId }, { title: new RegExp(queryId, 'i') }],
      }).lean();
      if (!config) {
        sendError(res, 404, 'Puja configuration not found in database');
        return;
      }
    } else {
      config = await PujaConfig.findOne().sort({ updatedAt: -1, createdAt: -1 }).lean();
    }
    sendSuccess(
      res,
      200,
      'Admin Puja pricing and slots retrieved',
      config || {
        pujaId: '',
        title: '',
        subtitle: '',
        priceTiers: [],
        slots: [],
        addOns: [],
        publishing: {
          showInFeatured: false,
          acceptBookings: false,
          listingStatus: 'Draft',
        },
      }
    );
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch puja configuration');
  }
}

export async function updateAdminPujaConfig(req: Request, res: Response): Promise<void> {
  try {
    const data = req.body;
    const pujaId = data.pujaId || data.id || 'PUJ-' + Math.floor(1000 + Math.random() * 9000);
    const rawListingStatus = (data.publishing?.listingStatus || data.visibility || 'Published').toLowerCase();
    let visibility = 'Published';
    if (rawListingStatus.includes('draft') || rawListingStatus === 'ready to publish') {
      visibility = 'Draft';
    } else if (rawListingStatus.includes('scheduled')) {
      visibility = 'Scheduled';
    } else if (rawListingStatus === 'featured' || data.publishing?.showInFeatured) {
      visibility = data.publishing?.showInFeatured ? 'Featured' : 'Published';
    }

    const activeTiers = (data.priceTiers || []).filter((p: any) => p.enabled !== false);
    const calculatedStartsFrom =
      activeTiers.length > 0
        ? Math.min(...activeTiers.map((p: any) => p.offerPrice || p.basePrice || 499))
        : data.startsFrom;

    const updatePayload: any = {
      ...data,
      pujaId,
      visibility,
      updatedAt: new Date(),
    };
    if (calculatedStartsFrom !== undefined) {
      updatePayload.startsFrom = calculatedStartsFrom;
    }
    // Remove _id from set payload to prevent immutable field errors
    delete updatePayload._id;

    let query: any = { pujaId };
    const rawId = data.rawId || data._id || data.id;
    if (rawId && mongoose.isValidObjectId(rawId)) {
      query = { $or: [{ pujaId }, { _id: rawId }] };
    }

    // Sync enabled/disabled priceTiers with modular packageIds if this puja already uses modular packages
    const existing = await PujaConfig.findOne(query).lean();
    if (
      existing &&
      Array.isArray(existing.packageIds) &&
      existing.packageIds.length > 0 &&
      Array.isArray(data.priceTiers) &&
      data.priceTiers.length > 0
    ) {
      const allPujaPkgs = await PujaPackage.find({
        $or: [{ moduleType: 'puja' }, { moduleType: { $exists: false } }],
      })
        .sort({ sortOrder: 1, price: 1 })
        .lean();
      const pkgById = new Map(allPujaPkgs.map((p: any) => [String(p._id), p]));
      let nextPkgIds = extractObjectIds(existing.packageIds);

      for (const tier of data.priceTiers) {
        const tierKind = classifyPackageTier(`${tier.id || ''} ${tier.name || ''}`);
        if (!tierKind) continue;

        const hasKindInAttached = nextPkgIds.some((id) => {
          const pkg = pkgById.get(id);
          return pkg && classifyPackageTier(pkg.packageName, pkg.devoteeCount) === tierKind;
        });

        if (tier.enabled !== false) {
          if (!hasKindInAttached) {
            let candidate = allPujaPkgs.find(
              (p: any) =>
                p.active !== false && classifyPackageTier(p.packageName, p.devoteeCount) === tierKind
            );
            if (!candidate) {
              const fallbackDevoteeCount = tierKind === 'family' ? 4 : tierKind === 'couple' ? 2 : 1;
              const fallbackPrice = Number(
                tier.offerPrice || tier.basePrice || (tierKind === 'family' ? 1599 : tierKind === 'couple' ? 999 : 499)
              );
              const createdPkg = await PujaPackage.create({
                moduleType: 'puja',
                packageName: String(tier.name || `${tierKind[0].toUpperCase()}${tierKind.slice(1)} Package`).trim(),
                price: fallbackPrice,
                image: `/pujas/${tierKind}_pkg.jpg`,
                packageDescription: `<p>Includes personalized Sankalp and temple blessing for ${fallbackDevoteeCount} devotee${fallbackDevoteeCount > 1 ? 's' : ''}.</p>`,
                devoteeCount: fallbackDevoteeCount,
                oneTimeEnabled: true,
                oneTimePrice: fallbackPrice,
                subscriptionEnabled: false,
                active: true,
                sortOrder: tierKind === 'single' ? 1 : tierKind === 'couple' ? 2 : 3,
              });
              candidate = createdPkg.toObject ? createdPkg.toObject() : createdPkg;
              pkgById.set(String(candidate._id), candidate);
              allPujaPkgs.push(candidate);
            }
            if (candidate?._id) {
              nextPkgIds.push(String(candidate._id));
            }
          }
        } else if (hasKindInAttached) {
          const remaining = nextPkgIds.filter((id) => {
            const pkg = pkgById.get(id);
            return !pkg || classifyPackageTier(pkg.packageName, pkg.devoteeCount) !== tierKind;
          });
          if (remaining.length > 0) {
            nextPkgIds = remaining;
          }
        }
      }

      updatePayload.packageIds = Array.from(new Set(nextPkgIds));
    }

    if (activeTiers.length > 0) {
      updatePayload.devoteeTypes = activeTiers.map((p: any) => p.name).join(' • ');
    }

    const updated = await PujaConfig.findOneAndUpdate(
      query,
      { $set: updatePayload },
      { upsert: true, new: true }
    ).lean();
    sendSuccess(res, 200, 'Puja pricing and slot configuration updated successfully', updated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update puja configuration');
  }
}

// ================= SCREEN 06: OPERATIONAL PUJA BOOKING =================
export async function getOperationalPujaBooking(req: Request, res: Response): Promise<void> {
  try {
    const bookingParam = (req.query.id || req.query.bookingId) as string;
    const requestedModule = req.query.moduleType === 'chadhava' ? 'chadhava' : req.query.moduleType === 'puja' ? 'puja' : '';
    let latestBooking: any = null;
    try {
      if (bookingParam) {
        const cleanId = bookingParam.replace(/^#?R?(PUJ?|CHD)-?/i, '').trim();
        const isObjectId = /^[0-9a-fA-F]{24}$/.test(cleanId);
        if (isObjectId) {
          latestBooking = await PujaBooking.findById(cleanId).lean();
        } else if (/^[0-9a-fA-F]{6}$/.test(cleanId)) {
          const candidates = await PujaBooking.find(
            requestedModule ? { moduleType: requestedModule === 'chadhava' ? 'chadhava' : { $ne: 'chadhava' } } : {}
          )
            .sort({ createdAt: -1 })
            .limit(200)
            .lean();
          latestBooking =
            candidates.find((c: any) => String(c._id || '').toLowerCase().endsWith(cleanId.toLowerCase())) || null;
        }
        if (!latestBooking) {
          latestBooking = await PujaBooking.findOne({
            $or: [
              { _id: isObjectId ? cleanId : null },
              { pujaTitle: new RegExp(cleanId, 'i') },
            ],
          }).lean();
        }
      }
      if (!latestBooking) {
        const moduleQuery =
          requestedModule === 'chadhava'
            ? { moduleType: 'chadhava' }
            : requestedModule === 'puja'
            ? { moduleType: { $ne: 'chadhava' } }
            : {};
        latestBooking = await PujaBooking.findOne(moduleQuery).sort({ createdAt: -1 }).lean();
      }
    } catch {}

    const isChadhava = latestBooking?.moduleType === 'chadhava';
    const pkgName = latestBooking?.selectedPackage?.name || (isChadhava ? 'Offering' : 'Single');
    const pkgPrice = latestBooking?.selectedPackage?.price ?? 0;
    const sevaItems = (latestBooking?.optionalSevas || []).map((s: any) => ({
      name: s.name,
      qty: Number(s.quantity || 1),
      value: `₹${(Number(s.price || 0) * Number(s.quantity || 1)).toLocaleString('en-IN')}`,
    }));

    const devoteeNames = (latestBooking?.devotees || [])
      .map((d: any) => {
        const parts = [d.name || 'Devotee'];
        if (d.gender) parts.push(d.gender);
        if (d.gotra) parts.push(`Gotra: ${d.gotra}`);
        return parts.length > 1 ? `${parts[0]} (${parts.slice(1).join(', ')})` : parts[0];
      })
      .join(' / ');

    const devoteeCount = latestBooking?.devotees?.length || latestBooking?.selectedPackage?.devoteeCount || 1;
    const devoteeType =
      latestBooking?.selectedPackage?.name ||
      (devoteeCount === 1 ? 'Single' : devoteeCount === 2 ? 'Couple' : 'Family');

    const selectedPackages: any[] = Array.isArray(latestBooking?.selectedPackages)
      ? latestBooking.selectedPackages
      : [];
    const billingItems =
      isChadhava && selectedPackages.length > 0
        ? [
            ...selectedPackages.map((line: any) => {
              const qty = Number(line.quantity || 1);
              const lineTotal = Number(line.price || 0) * qty;
              const cycleSuffix =
                line.purchaseType === 'subscription'
                  ? ` (${line.billingCycle || 'Monthly'} Sub)`
                  : ' (One-Time)';
              return {
                name: `${line.name || latestBooking?.pujaTitle || 'Chadhava'}${cycleSuffix}`,
                qty,
                value: `₹${lineTotal.toLocaleString('en-IN')}`,
              };
            }),
            ...sevaItems,
          ]
        : [
            { name: `${pkgName} devotee package`, qty: 1, value: `₹${pkgPrice.toLocaleString('en-IN')}` },
            ...sevaItems,
          ];
    if (Number(latestBooking?.discountAmount || 0) > 0) {
      billingItems.push({
        name: `Coupon (${latestBooking.couponCode || 'Applied'})`,
        qty: 1,
        value: `-₹${Number(latestBooking.discountAmount).toLocaleString('en-IN')}`,
      });
    }
    const grandTotal = `₹${Number(latestBooking?.totalAmount ?? pkgPrice).toLocaleString('en-IN')}`;

    const createdAtDate = latestBooking?.createdAt ? new Date(latestBooking.createdAt) : null;
    const formattedPaymentTime = createdAtDate
      ? createdAtDate.toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '—';

    const fulfilmentStatus =
      latestBooking?.fulfilmentStatus ||
      (latestBooking?.status === 'completed'
        ? 'Completed'
        : latestBooking?.status === 'pending'
        ? 'Pending'
        : 'Confirmed');
    const statusLabel = fulfilmentStatus;
    const chadhavaStepMap: Record<string, number> = {
      Confirmed: 1,
      'Sankalp Chanted': 2,
      'Seva Performed': 3,
      'Prasad Packing': 4,
      'Prasad Shipped': 5,
      Completed: 6,
    };
    const chadhavaCurrentStep = chadhavaStepMap[fulfilmentStatus] || 1;

    const deliveryAddrObj = latestBooking?.deliveryAddress;
    const deliveryAddressFormatted =
      deliveryAddrObj && deliveryAddrObj.addressLine1
        ? [
            deliveryAddrObj.fullName,
            deliveryAddrObj.addressLine1,
            deliveryAddrObj.addressLine2,
            deliveryAddrObj.city,
            deliveryAddrObj.state,
            deliveryAddrObj.pincode,
          ]
            .filter(Boolean)
            .join(', ')
        : '';

    const booking = {
      rawId: latestBooking?._id ? latestBooking._id.toString() : '',
      moduleType: isChadhava ? 'chadhava' : 'puja',
      bookingId: latestBooking
        ? `${isChadhava ? '#CHD' : '#PUJ'}-${latestBooking._id.toString().slice(-6)}`
        : '—',
      status: latestBooking ? `Paid • ${statusLabel}` : 'No booking found',
      fulfilmentStatus,
      currentStep: isChadhava ? chadhavaCurrentStep : latestBooking?.status === 'completed' ? 4 : 3,
      customer: latestBooking
        ? `${latestBooking?.devotees?.[0]?.name || 'Devotee'}${
            latestBooking?.contactDetails?.phone ? ` • ${latestBooking.contactDetails.phone}` : ''
          }`
        : '—',
      pujaAndSlot: latestBooking
        ? `${latestBooking.pujaTitle || (isChadhava ? 'Temple Chadhava' : 'Online Puja')}${
            latestBooking.pujaDate ? ` • ${String(latestBooking.pujaDate).slice(0, 10)}` : ''
          }${latestBooking.pujaSlot ? ` ${latestBooking.pujaSlot}` : ''}`
        : '—',
      pujaTitle: latestBooking?.pujaTitle || '',
      devoteeType,
      selectedPackages,
      panditAssignment: latestBooking?.panditName || 'Pending Assignment',
      sankalpDetails: devoteeNames
        ? `${devoteeNames}`
        : 'No devotee details provided.',
      billing: {
        items: billingItems,
        grandTotal,
      },
      payment: {
        gatewayRef:
          (latestBooking as any)?.cfPaymentId ||
          latestBooking?.gatewayRef ||
          (latestBooking as any)?.paymentOrderId ||
          (latestBooking ? `RUD-${latestBooking._id.toString().slice(-8).toUpperCase()}` : '—'),
        paymentStatus: (latestBooking as any)?.paymentStatus || 'Paid',
        paymentMethod: (latestBooking as any)?.paymentMethod || 'Online',
        paymentOrderId: (latestBooking as any)?.paymentOrderId || '',
        cfOrderId: (latestBooking as any)?.cfOrderId || '',
        cfPaymentId: (latestBooking as any)?.cfPaymentId || '',
        walletPaidAmount: Number((latestBooking as any)?.walletPaidAmount || 0),
        gatewayPaidAmount: Number((latestBooking as any)?.gatewayPaidAmount || 0),
        refundedAmount: Number((latestBooking as any)?.refundedAmount || 0),
        refundStatus: (latestBooking as any)?.refundStatus || 'NONE',
        paidAt: (latestBooking as any)?.paidAt || null,
        paymentTime: formattedPaymentTime,
        orderStatus: statusLabel,
        prasadShipping: latestBooking?.requiresShipping
          ? 'Physical Prasad Shipping'
          : sevaItems.length > 0
          ? 'Seva / Add-on Included'
          : isChadhava
          ? 'Digital Darshan & Proof'
          : 'No Add-ons',
      },
      pujaDetails: {
        title: latestBooking?.pujaTitle || '—',
        devoteePackage: `${pkgName} (${devoteeCount} Devotee${devoteeCount > 1 ? 's' : ''})`,
        date: latestBooking?.pujaDate || '—',
        slot: latestBooking?.pujaSlot || '—',
        templeLocation: latestBooking?.templeLocation || '—',
      },
      requiresShipping: Boolean(latestBooking?.requiresShipping),
      deliveryAddress: deliveryAddressFormatted,
      courierPartner: latestBooking?.courierPartner || '',
      awbTracking: latestBooking?.awbTracking || '',
      trackingLink: latestBooking?.trackingLink || '',
      statusNote: latestBooking?.statusNote || '',
      devotees: latestBooking?.devotees || [],
      contact: {
        phone: latestBooking?.contactDetails?.phone || '—',
        email: latestBooking?.contactDetails?.email || '—',
      },
      additions: latestBooking?.optionalSevas || [],
      proofVideoUrl: latestBooking?.proofVideoUrl || '',
      proofImageUrl: latestBooking?.proofImageUrl || '',
      proofMediaType: latestBooking?.proofMediaType || '',
      proofUploadedAt: latestBooking?.proofUploadedAt || null,
      sentOnWhatsapp: Boolean(latestBooking?.sentOnWhatsapp),
      sentOnWhatsappAt: latestBooking?.sentOnWhatsappAt || null,
      auditActivity: (latestBooking?.auditActivity || []).map((a: any) => ({
        title: a.action,
        time: a.timestamp
          ? new Date(a.timestamp).toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              hour12: true,
            })
          : '',
      })),
    };
    sendSuccess(res, 200, 'Operational puja booking retrieved', booking);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch operational puja booking');
  }
}

export async function updateOperationalPujaBookingStatus(req: Request, res: Response): Promise<void> {
  try {
    const {
      bookingId,
      status,
      fulfilmentStatus,
      currentStep,
      proofVideoUrl,
      proofImageUrl,
      sentOnWhatsapp,
      panditName,
      courierPartner,
      awbTracking,
      trackingLink,
      statusNote,
      isTrackingSave,
      isTrackingAlert,
    } = req.body || {};
    const updateFields: Record<string, any> = {};
    const now = new Date();
    const auditActions: string[] = [];

    if (typeof fulfilmentStatus === 'string' && fulfilmentStatus.trim()) {
      const cleanFulfilment = fulfilmentStatus.trim();
      updateFields.fulfilmentStatus = cleanFulfilment;
      updateFields.status = cleanFulfilment === 'Completed' ? 'completed' : 'confirmed';
      auditActions.push(`Status updated to ${cleanFulfilment}`);
    } else if (status === 'pending' || status === 'confirmed' || status === 'completed') {
      updateFields.status = status;
      updateFields.fulfilmentStatus =
        status === 'completed' ? 'Completed' : status === 'pending' ? 'Pending' : 'Confirmed';
      auditActions.push(status === 'completed' ? 'Marked completed' : `Marked ${updateFields.fulfilmentStatus}`);
    }

    const hasNewImage = typeof proofImageUrl === 'string' && Boolean(proofImageUrl.trim());
    const hasNewVideo = typeof proofVideoUrl === 'string' && Boolean(proofVideoUrl.trim());

    if (typeof proofImageUrl === 'string') {
      updateFields.proofImageUrl = proofImageUrl.trim();
      if (hasNewImage) {
        updateFields.proofUploadedAt = now;
        auditActions.push('Darshan proof image uploaded');
      }
    }
    if (typeof proofVideoUrl === 'string') {
      updateFields.proofVideoUrl = proofVideoUrl.trim();
      if (hasNewVideo) {
        updateFields.proofUploadedAt = now;
        auditActions.push('Darshan proof video uploaded');
      }
    }
    if (typeof sentOnWhatsapp === 'boolean') {
      updateFields.sentOnWhatsapp = sentOnWhatsapp;
      if (sentOnWhatsapp) {
        updateFields.sentOnWhatsappAt = now;
      }
      auditActions.push(sentOnWhatsapp ? 'Marked Sent on WhatsApp' : 'Unmarked Sent on WhatsApp');
    }
    if (typeof panditName === 'string') {
      updateFields.panditName = panditName.trim();
    }
    if (courierPartner !== undefined) updateFields.courierPartner = String(courierPartner).trim();
    if (awbTracking !== undefined) updateFields.awbTracking = String(awbTracking).trim();
    if (trackingLink !== undefined) updateFields.trackingLink = String(trackingLink).trim();
    if (statusNote !== undefined) updateFields.statusNote = String(statusNote).trim();
    if (isTrackingSave || isTrackingAlert) {
      auditActions.push(
        isTrackingAlert
          ? `Prasad tracking alert sent${awbTracking ? ` (AWB: ${awbTracking})` : ''}`
          : `Prasad tracking saved${courierPartner ? ` • ${courierPartner}` : ''}`
      );
    }

    const pushAuditEntries = auditActions.map((action) => ({
      action,
      actor: 'Admin',
      timestamp: now,
    }));

    const updateOp: Record<string, any> = {};
    if (Object.keys(updateFields).length > 0) updateOp.$set = updateFields;
    if (pushAuditEntries.length > 0) updateOp.$push = { auditActivity: { $each: pushAuditEntries } };

    let updated: any = null;
    if (bookingId && /^[0-9a-fA-F]{24}$/.test(String(bookingId))) {
      updated = await PujaBooking.findByIdAndUpdate(bookingId, updateOp, { new: true }).lean();
    } else {
      const latest = await PujaBooking.findOne().sort({ createdAt: -1 });
      if (latest) {
        Object.assign(latest, updateFields);
        if (pushAuditEntries.length > 0) {
          latest.auditActivity = [...(latest.auditActivity || []), ...pushAuditEntries];
        }
        updated = await latest.save();
      }
    }

    if (updated) {
      const isChadhava = updated.moduleType === 'chadhava';
      const shortCode = `${isChadhava ? '#CHD' : '#PUJ'}-${updated._id.toString().slice(-6).toUpperCase()}`;
      const effectiveFulfilment =
        updated.fulfilmentStatus ||
        (updated.status === 'completed' ? 'Completed' : updated.status === 'pending' ? 'Pending' : 'Confirmed');
      const targetUserIds = new Set<string>([updated.userId || 'default_user']);
      const rawPhone = String(updated.contactDetails?.phone || '').replace(/\D/g, '');
      const last10 = rawPhone.length >= 10 ? rawPhone.slice(-10) : rawPhone;
      if (last10) {
        const matchedProfile = await UserProfile.findOne({
          mobileNumber: new RegExp(`${last10}$`),
        })
          .select('userId')
          .lean()
          .catch(() => null);
        if (matchedProfile?.userId) {
          targetUserIds.add(matchedProfile.userId);
        }
      }
      const recipientList = Array.from(targetUserIds).filter((uid) => uid && uid !== 'default_user');
      const resolvedRecipients = recipientList.length > 0 ? recipientList : Array.from(targetUserIds);
      const ts = Date.now();
      const actionRoute = isChadhava ? 'my_offerings' : 'puja_booking';

      // Always push live SSE update to devotee app
      for (const uid of Array.from(targetUserIds)) {
        sseService
          .notifyUser(uid, {
            type: isChadhava ? 'chadhava_status_update' : 'puja_status_update',
            bookingId: updated._id?.toString(),
            moduleType: isChadhava ? 'chadhava' : 'puja',
            status: updated.status,
            fulfilmentStatus: effectiveFulfilment,
            proofImageUrl: updated.proofImageUrl || '',
            proofVideoUrl: updated.proofVideoUrl || '',
            courierPartner: updated.courierPartner || '',
            awbTracking: updated.awbTracking || '',
            trackingLink: updated.trackingLink || '',
          })
          .catch(() => null);
      }

      // Build notification when media proof uploaded OR status/tracking changed
      let notifTitle = '';
      let notifMsg = '';
      let notifIcon = isChadhava ? 'flower-outline' : 'sparkles-outline';
      let notifTypeTag = isChadhava ? 'chadhava_status_update' : 'puja_status_update';

      if (hasNewImage || hasNewVideo) {
        const uploadedKind =
          hasNewImage && hasNewVideo ? 'photo & video' : hasNewImage ? 'photo' : 'video';
        notifTitle = isChadhava
          ? hasNewImage && hasNewVideo
            ? 'Chadhava Darshan Media Ready 🪔'
            : hasNewImage
            ? 'Chadhava Darshan Photo Ready 📸'
            : 'Chadhava Darshan Video Ready 🎥'
          : hasNewImage && !hasNewVideo
          ? 'Sacred Pooja Photo Ready 📸'
          : 'Your Pooja Video is Ready 🎥';
        notifMsg = isChadhava
          ? `Your temple darshan ${uploadedKind} for ${updated.pujaTitle || 'Chadhava'} (${shortCode}) is ready! Tap to view or save it in My Chadhavas.`
          : `Your ${updated.pujaTitle || 'Online Puja'} sacred ${uploadedKind} (${shortCode}) has been shared by the priest. Tap to view or download.`;
        notifIcon = hasNewVideo ? 'videocam' : 'image';
        notifTypeTag = isChadhava ? 'chadhava_proof' : 'puja_proof';
      } else if (isTrackingAlert || isTrackingSave) {
        notifTitle = isChadhava ? 'Chadhava Prasad Tracking Update 🚚' : 'Puja Prasad Tracking Update 🚚';
        notifMsg = `Blessed Prasad tracking updated for ${updated.pujaTitle || (isChadhava ? 'Chadhava' : 'Puja')} (${shortCode})${updated.courierPartner ? ` via ${updated.courierPartner}` : ''}.${updated.awbTracking ? ` Tracking ID: ${updated.awbTracking}` : ''}`;
        notifIcon = 'locate';
      } else if (fulfilmentStatus || status) {
        if (isChadhava) {
          switch (effectiveFulfilment) {
            case 'Sankalp Chanted':
              notifTitle = 'Sacred Sankalp Chanted ✨';
              notifMsg = `Temple priests have solemnly chanted your Sankalp with your name & gotra for ${updated.pujaTitle || 'Chadhava'} (${shortCode}).`;
              break;
            case 'Seva Performed':
              notifTitle = 'Chadhava Seva Performed 🪷';
              notifMsg = `Your ${updated.pujaTitle || 'Chadhava'} offering (${shortCode}) has been devoutly presented at ${updated.templeLocation || 'the temple sanctum'}.`;
              break;
            case 'Prasad Packing':
              notifTitle = 'Blessed Prasad Being Packed 📦';
              notifMsg = `Sacred Prasad from your ${updated.pujaTitle || 'Chadhava'} seva (${shortCode}) is being lovingly packed for dispatch.`;
              notifIcon = 'cube-outline';
              break;
            case 'Prasad Shipped':
              notifTitle = 'Chadhava Prasad Dispatched 🚚';
              notifMsg = `Blessed Prasad for ${updated.pujaTitle || 'Chadhava'} (${shortCode}) is on its way${updated.courierPartner ? ` via ${updated.courierPartner}` : ''}.${updated.awbTracking ? ` AWB: ${updated.awbTracking}` : ''}`;
              notifIcon = 'cube-outline';
              break;
            case 'Completed':
              notifTitle = 'Chadhava Seva Completed 🙏';
              notifMsg = `Your ${updated.pujaTitle || 'Temple Chadhava'} seva (${shortCode}) is complete! May divine grace & peace bless your family.`;
              notifIcon = 'checkmark-circle';
              break;
            default:
              notifTitle = 'Chadhava Offering Confirmed 🙏';
              notifMsg = `Your ${updated.pujaTitle || 'Chadhava'} (${shortCode}) status is now ${effectiveFulfilment}.`;
              break;
          }
        } else {
          notifTitle =
            effectiveFulfilment === 'Completed'
              ? 'Online Puja Completed 🙏'
              : 'Puja Booking Update 🪔';
          notifMsg =
            effectiveFulfilment === 'Completed'
              ? `Your ${updated.pujaTitle || 'Online Puja'} (${shortCode}) has been completed with your Sankalp. View ritual proof in My Puja Bookings.`
              : `Your ${updated.pujaTitle || 'Online Puja'} (${shortCode}) status is now ${effectiveFulfilment}.`;
        }
      }

      if (notifTitle && notifMsg) {
        await Promise.all(
          resolvedRecipients.map((uid, idx) =>
            Notification.create({
              notificationId: `NOTIF_${isChadhava ? 'CHAD' : 'PUJA'}_UPD_${updated._id}_${ts}_${idx}`,
              userId: uid,
              title: notifTitle,
              message: notifMsg,
              type: 'puja',
              isRead: false,
              actionRoute,
              actionParams: {
                bookingId: updated._id?.toString(),
                moduleType: isChadhava ? 'chadhava' : 'puja',
                proofVideoUrl: updated.proofVideoUrl || '',
                proofImageUrl: updated.proofImageUrl || '',
                pujaTitle: updated.pujaTitle || '',
              },
              iconName: notifIcon,
              iconColor: '#9E1B22',
            }).catch(() => {})
          )
        );

        PushService.sendPushToMultiple(resolvedRecipients, {
          title: notifTitle,
          body: notifMsg,
          data: {
            type: notifTypeTag,
            actionRoute,
            bookingId: updated._id?.toString(),
            moduleType: isChadhava ? 'chadhava' : 'puja',
          },
        }).catch(() => null);
      }
    }

    sendSuccess(res, 200, 'Operational status updated', {
      bookingId: updated?._id?.toString() || bookingId,
      moduleType: updated?.moduleType || 'puja',
      status: updated?.status || status,
      fulfilmentStatus: updated?.fulfilmentStatus || fulfilmentStatus || 'Confirmed',
      currentStep,
      proofVideoUrl: updated?.proofVideoUrl ?? proofVideoUrl ?? '',
      proofImageUrl: updated?.proofImageUrl ?? proofImageUrl ?? '',
      proofUploadedAt: updated?.proofUploadedAt || null,
      courierPartner: updated?.courierPartner ?? '',
      awbTracking: updated?.awbTracking ?? '',
      trackingLink: updated?.trackingLink ?? '',
      sentOnWhatsapp: Boolean(updated?.sentOnWhatsapp),
      sentOnWhatsappAt: updated?.sentOnWhatsappAt || null,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update operational status');
  }
}

// ================= SCREEN 07: PHYSICAL PRODUCT INVENTORY =================
export async function getProductInventory(req: Request, res: Response): Promise<void> {
  try {
    const { type } = req.query;
    const SAMAGRI_REGEX = /samagri|havan|gangajal|thali|diya|dhoop|incense|kit/i;
    const SPIRITUAL_REGEX = /rudraksha|bracelet|crystal|gemstone|yantra|book|idol|mala/i;

    let dbProducts: any[] = [];
    try {
      const query: any = {};
      if (type === 'puja_samagri' || type === 'samagri') {
        query.$or = [
          { storeType: 'puja_samagri' },
          {
            storeType: { $nin: ['spiritual_store'] },
            category: { $regex: SAMAGRI_REGEX },
          },
        ];
      } else if (type === 'spiritual_store' || type === 'spiritual') {
        query.$or = [
          { storeType: 'spiritual_store' },
          {
            storeType: { $nin: ['puja_samagri'] },
            category: { $regex: SPIRITUAL_REGEX },
          },
        ];
      }
      dbProducts = await Product.find(query).sort({ createdAt: -1 }).lean();
    } catch {
      dbProducts = [];
    }

    const mappedDbProducts = dbProducts.map((p, idx) => {
      const imagesList =
        Array.isArray(p.images) && p.images.length > 0
          ? p.images.filter(Boolean)
          : p.imageUrl
          ? [p.imageUrl]
          : [];
      const primaryImg = p.imageUrl || imagesList[0] || '/products/brass_thali.jpg';
      return {
        id: p._id.toString(),
        _id: p._id.toString(),
        name: p.title,
        subtitle: p.subtitle || 'Storefront listing',
        category: p.category,
        storeType: p.storeType || (SAMAGRI_REGEX.test(String(p.category || '')) ? 'puja_samagri' : 'spiritual_store'),
        sku: p.sku || `RD-SKU-${100 + idx}`,
        image: primaryImg,
        imageUrl: primaryImg,
        images: imagesList,
        price: p.price,
        stock: p.stockCount !== undefined ? p.stockCount : 50,
        discount: p.discountPercentage ? `${p.discountPercentage}%` : '0%',
        status: (p.stockCount ?? 50) > 10 ? 'Live' : (p.stockCount ?? 50) > 0 ? 'Low stock' : 'Out of stock',
        action: 'Edit',
      };
    });

    const allItems = mappedDbProducts;

    const inventory = {
      metrics: {
        totalProducts: allItems.length,
        activeListings: allItems.filter((i) => i.status === 'Live').length,
        lowStockSkus: allItems.filter((i) => i.status === 'Low stock').length,
        discounted: allItems.filter((i) => i.discount !== '0%').length,
      },
      items: allItems,
    };

    sendSuccess(res, 200, 'Product inventory retrieved', inventory);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch inventory');
  }
}

// ================= SCREEN 09: PRODUCT DISCOUNTS & SHARING =================
export async function getProductDiscounts(req: Request, res: Response): Promise<void> {
  try {
    const sku = ((req.query.sku as string) || '').trim();
    const id = ((req.query.id as string) || '').trim();

    let prod: any = null;
    if (id && mongoose.isValidObjectId(id)) {
      prod = await Product.findById(id).lean();
    } else if (sku) {
      prod = await Product.findOne({ sku }).lean();
      if (!prod && mongoose.isValidObjectId(sku)) {
        prod = await Product.findById(sku).lean();
      }
    }
    if (!prod) {
      prod = await Product.findOne().sort({ createdAt: -1 }).lean();
    }

    if (!prod) {
      sendSuccess(res, 200, 'No product found in database', null);
      return;
    }

    const listPrice = Number(prod.originalPrice) > 0 ? Number(prod.originalPrice) : Number(prod.price) || 0;
    const salePrice = Number(prod.price) || 0;
    const discountValue =
      Number(prod.discountPercentage) ||
      (listPrice > salePrice && listPrice > 0 ? Math.round(((listPrice - salePrice) / listPrice) * 100) : 0);
    const resolvedSku = prod.sku || `RD-${String(prod._id).slice(-6).toUpperCase()}`;

    const discountData = {
      id: String(prod._id),
      sku: resolvedSku,
      productName: prod.title,
      category: prod.category || '',
      image: prod.imageUrl || '',
      listPrice,
      salePrice,
      discountType: 'Percentage (%)',
      discountValue,
      stockCount: prod.stockCount ?? 0,
      startDate: '',
      endDate: '',
      allowStacking: false,
      displayBadge: Boolean(prod.badge),
      deepLink: `https://rudhvi.in/products/${resolvedSku.toLowerCase()}`,
    };
    sendSuccess(res, 200, 'Product discount rules retrieved', discountData);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch discounts');
  }
}

export async function updateProductDiscounts(req: Request, res: Response): Promise<void> {
  try {
    const data = req.body;
    if (!data || (!data.sku && !data.id)) {
      sendError(res, 400, 'Product id or sku is required');
      return;
    }

    const filter: any =
      data.id && mongoose.isValidObjectId(data.id)
        ? { _id: data.id }
        : data.sku && mongoose.isValidObjectId(data.sku)
        ? { _id: data.sku }
        : { sku: data.sku };

    const updateFields: any = {};
    if (data.listPrice !== undefined) updateFields.originalPrice = Number(data.listPrice);
    if (data.salePrice !== undefined) updateFields.price = Number(data.salePrice);
    if (data.discountValue !== undefined) {
      updateFields.discountPercentage = Number(data.discountValue);
      updateFields.badge = Number(data.discountValue) > 0 ? `${Number(data.discountValue)}% OFF` : '';
    }
    if (data.displayBadge === false) {
      updateFields.badge = '';
    }
    if (data.image !== undefined) updateFields.imageUrl = data.image;

    const updated = await Product.findOneAndUpdate(filter, { $set: updateFields }, { new: true }).lean();
    if (!updated) {
      sendError(res, 404, 'Product not found in database');
      return;
    }

    sendSuccess(res, 200, 'Product pricing and image updated successfully', updated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to save discount campaign');
  }
}

// ================= SCREEN 12: PANDIT & TEMPLE MANAGEMENT =================
export async function getPanditsDirectory(req: Request, res: Response): Promise<void> {
  try {
    const dbPandits = await Pandit.find().sort({ createdAt: -1 }).lean();
    const mapped = dbPandits.map((p: any) => ({
      id: p.panditId || String(p._id),
      rawId: String(p._id),
      initials: p.initials || (p.name ? p.name.slice(0, 2).toUpperCase() : 'PD'),
      name: p.name,
      whatsapp: p.whatsapp || p.phone || '',
      linkedTemples: Array.isArray(p.linkedTemples) ? p.linkedTemples.join(', ') : '',
      activeServices: Array.isArray(p.activeServices) ? p.activeServices.join(', ') : '',
      temples: p.linkedTemples || [],
      services: p.activeServices || [],
      kycStatus: p.kycStatus || 'Pending KYC',
      kycStatusClass:
        p.kycStatus === 'Approved'
          ? 'status-ready'
          : p.kycStatus === 'Rejected'
          ? 'status-closed'
          : 'status-review',
      assignments: p.assignments || '0 this month',
      actionLabel: p.kycStatus === 'Approved' ? 'Manage →' : 'Review →',
      allowedToReceiveBooking: Boolean(p.allowedToReceiveBooking),
    }));

    const directory = {
      metrics: {
        registeredPandits: mapped.length,
        approved: mapped.filter((p) => p.kycStatus === 'Approved').length,
        pendingKyc: mapped.filter((p) => p.kycStatus === 'Pending KYC').length,
        needsAction: mapped.filter((p) => p.kycStatus === 'Correction' || !p.allowedToReceiveBooking).length,
      },
      pandits: mapped,
    };
    sendSuccess(res, 200, 'Pandits directory retrieved from database', directory);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch pandits directory');
  }
}

export async function getPanditDetails(req: Request, res: Response): Promise<void> {
  try {
    const idParam = String(req.query.id || req.params.id || '').trim();
    let doc: any = null;
    if (idParam && idParam !== 'default') {
      doc = await Pandit.findOne({
        $or: [
          { panditId: idParam },
          ...(mongoose.isValidObjectId(idParam) ? [{ _id: idParam }] : []),
        ],
      }).lean();
    } else {
      doc = await Pandit.findOne().sort({ createdAt: -1 }).lean();
    }

    if (!doc) {
      sendSuccess(res, 200, 'No pandits registered in database', null);
      return;
    }

    const pandit = {
      id: doc.panditId || String(doc._id),
      rawId: String(doc._id),
      panditId: doc.panditId || String(doc._id),
      fullName: doc.name,
      name: doc.name,
      mobile: doc.phone || '',
      whatsapp: doc.whatsapp || '',
      email: doc.email || '',
      experienceYears: doc.experienceYears || 0,
      temples: (doc.linkedTemples || []).map((t: string, idx: number) => ({
        id: `temple-${idx}`,
        name: t,
        address: t,
        status: 'Linked',
        services: doc.activeServices || [],
      })),
      services: doc.activeServices || [],
      kyc: {
        aadhaarVerified: Boolean(doc.aadhaarVerified),
        panVerified: Boolean(doc.panVerified),
        policeVerificationDone: Boolean(doc.policeVerificationDone),
        bankAccountVerified: Boolean(doc.bankAccountVerified),
      },
      identityStatus: doc.aadhaarVerified ? 'Verified' : 'Uploaded',
      bankDocumentStatus: doc.bankAccountVerified ? 'Verified' : 'Review Required',
      applicationStatus: doc.kycStatus || 'Pending KYC',
      allowedToReceiveBooking: Boolean(doc.allowedToReceiveBooking),
      status: doc.kycStatus || 'Pending KYC',
    };
    sendSuccess(res, 200, 'Pandit details retrieved from database', pandit);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch pandit details');
  }
}

export async function updatePanditStatus(req: Request, res: Response): Promise<void> {
  try {
    const { panditId, applicationStatus, allowedToReceiveBooking } = req.body;
    const idTarget = String(panditId || req.params.id || '').trim();
    const filter: any =
      idTarget && idTarget !== 'default'
        ? {
            $or: [
              { panditId: idTarget },
              ...(mongoose.isValidObjectId(idTarget) ? [{ _id: idTarget }] : []),
            ],
          }
        : {};

    const updateSet: Record<string, any> = {};
    if (applicationStatus) {
      const normalized = String(applicationStatus).toLowerCase();
      updateSet.kycStatus = normalized.includes('approve')
        ? 'Approved'
        : normalized.includes('reject')
        ? 'Rejected'
        : normalized.includes('correct')
        ? 'Correction'
        : 'Pending KYC';
      updateSet.kycStatusClass = updateSet.kycStatus === 'Approved' ? 'status-ready' : 'status-review';
    }
    if (typeof allowedToReceiveBooking === 'boolean') {
      updateSet.allowedToReceiveBooking = allowedToReceiveBooking;
    }

    const updated = await Pandit.findOneAndUpdate(
      filter,
      { $set: updateSet },
      { new: true, sort: { createdAt: -1 } }
    ).lean();

    if (!updated) {
      sendError(res, 404, 'Pandit not found in database');
      return;
    }

    sendSuccess(res, 200, 'Pandit status updated successfully', updated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update pandit status');
  }
}

// ================= SCREEN 14: ORDERS & BOOKINGS UNIFIED OVERVIEW =================
export async function getAdminOrdersOverview(req: Request, res: Response): Promise<void> {
  try {
    if (mongoose.connection.readyState !== 1) {
      sendError(res, 503, 'Database unavailable');
      return;
    }

    const dateRange = parseDateRangeQuery(req.query);
    const createdAtFilter = buildDateFieldFilter(dateRange);
    const baseQuery = createdAtFilter ? { createdAt: createdAtFilter } : {};

    const [pujaBookings, productOrders] = await Promise.all([
      PujaBooking.find(baseQuery).sort({ createdAt: -1 }).limit(100).lean(),
      Order.find(baseQuery).sort({ createdAt: -1 }).limit(100).lean(),
    ]);

    const todayDate = new Date().toDateString();
    let ordersTodayCount = 0;
    let paidValueTodayTotal = 0;
    let awaitingFulfilmentCount = 0;

    const mappedPujaOrders = pujaBookings.map((b) => {
      const isChadhava = b.moduleType === 'chadhava';
      const isToday = new Date(b.createdAt).toDateString() === todayDate;
      if (isToday) {
        ordersTodayCount++;
        paidValueTodayTotal += b.totalAmount || 0;
      }
      const effectiveFulfilment =
        (b as any).fulfilmentStatus ||
        (b.status === 'completed' ? 'Completed' : b.status === 'pending' ? 'Pending' : isChadhava ? 'Confirmed' : 'Scheduled');
      if (b.status === 'pending' || (b.status === 'confirmed' && effectiveFulfilment !== 'Completed')) {
        awaitingFulfilmentCount++;
      }

      let itemDesc = `${b.pujaTitle} • ${b.selectedPackage?.name || 'Standard'}`;
      if (isChadhava) {
        const lines = Array.isArray((b as any).selectedPackages) ? (b as any).selectedPackages : [];
        if (lines.length > 0) {
          const first = lines[0];
          const qty = Number(first.quantity || 1);
          const cycleTag = first.purchaseType === 'subscription' ? ` (${first.billingCycle || 'Monthly'})` : '';
          itemDesc = `${first.name || b.pujaTitle} × ${qty}${cycleTag}${lines.length > 1 ? ` +${lines.length - 1} more` : ''}`;
        } else {
          itemDesc = `${b.pujaTitle} • ${b.selectedPackage?.name || 'Offering'}`;
        }
      }

      const fulfilmentClass =
        effectiveFulfilment === 'Completed' || b.status === 'completed'
          ? 'status-ready'
          : effectiveFulfilment === 'Pending'
          ? 'status-review'
          : 'status-scheduled';

      const rawPayStatus = (b as any).paymentStatus || (b.status === 'cancelled' ? 'Cancelled' : 'Paid');
      const payStatusDisplay =
        (b as any).refundStatus === 'FULL' || rawPayStatus === 'Refunded'
          ? 'Refunded'
          : (b as any).refundStatus === 'PARTIAL' || rawPayStatus === 'Partially Refunded'
          ? 'Partially Refunded'
          : rawPayStatus;

      return {
        id: `${isChadhava ? 'CHD' : 'RPU'}-${b._id.toString().slice(-6)}`,
        rawId: b._id.toString(),
        customer: b.devotees?.[0]?.name || b.contactDetails?.phone || 'Devotee',
        orderType: isChadhava ? 'Chadhava' : 'Online Puja',
        itemService: itemDesc,
        payment: payStatusDisplay,
        paymentClass: payStatusDisplay === 'Paid' ? 'status-ready' : 'status-review',
        paymentMethod: (b as any).paymentMethod || 'Online',
        paymentOrderId: (b as any).paymentOrderId || '',
        gatewayRef: (b as any).cfPaymentId || (b as any).gatewayRef || '',
        refundedAmount: Number((b as any).refundedAmount || 0),
        fulfilment: effectiveFulfilment,
        fulfilmentClass,
        total: `₹${(b.totalAmount || 499).toLocaleString('en-IN')}`,
        action: 'View →',
        workflowType: isChadhava ? 'chadhava' : 'puja',
        raw: b,
      };
    });

    const mappedProductOrders = productOrders.map((o) => {
      const isToday = new Date(o.createdAt).toDateString() === todayDate;
      if (isToday) {
        ordersTodayCount++;
        paidValueTodayTotal += o.totalAmount || 0;
      }
      if (o.fulfilmentStatus === 'Packing' || o.fulfilmentStatus === 'Shipped') awaitingFulfilmentCount++;

      const itemsDesc = o.items?.length
        ? `${o.items[0].title}${o.items.length > 1 ? ` +${o.items.length - 1} more` : ` × ${o.items[0].quantity}`}`
        : 'Sacred Items';

      return {
        id: o.orderId,
        rawId: o._id?.toString(),
        customer: o.customerName || 'Devotee Customer',
        orderType: 'Product Order',
        itemService: itemsDesc,
        payment: o.paymentStatus || 'Paid',
        paymentClass: o.paymentStatus === 'Paid' ? 'status-ready' : 'status-review',
        fulfilment: o.fulfilmentStatus || 'Packing',
        fulfilmentClass: o.fulfilmentStatus === 'Completed' ? 'status-ready' : 'status-review',
        total: `₹${(o.totalAmount || 0).toLocaleString('en-IN')}`,
        action: o.fulfilmentStatus === 'Shipped' ? 'Track →' : 'View →',
        workflowType: 'product',
        raw: o,
      };
    });

    const activeShipmentsCount =
      (productOrders as any[]).filter(
        (o) =>
          o.fulfilmentStatus === 'Shipped' ||
          o.fulfilmentStatus === 'Out for Delivery' ||
          o.fulfilmentStatus === 'In Transit'
      ).length +
      (pujaBookings as any[]).filter(
        (b) => b.moduleType === 'chadhava' && b.fulfilmentStatus === 'Prasad Shipped'
      ).length;

    let unifiedOrders = [...mappedPujaOrders, ...mappedProductOrders];
    // Sort all results by time: latest first
    unifiedOrders.sort((a, b) => {
      const timeA = new Date(a.raw?.createdAt || a.raw?.updatedAt || 0).getTime();
      const timeB = new Date(b.raw?.createdAt || b.raw?.updatedAt || 0).getTime();
      return timeB - timeA;
    });

    const ordersData = {
      metrics: {
        ordersToday: ordersTodayCount,
        paidValueToday: paidValueTodayTotal > 100000
          ? `₹${(paidValueTodayTotal / 100000).toFixed(2)}L`
          : `₹${paidValueTodayTotal.toLocaleString('en-IN')}`,
        awaitingFulfilment: awaitingFulfilmentCount,
        activeShipments: activeShipmentsCount,
      },
      orders: unifiedOrders,
    };

    sendSuccess(res, 200, 'Admin orders and bookings overview retrieved', ordersData);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch orders overview');
  }
}

// ================= SCREEN 15: PRODUCT ORDER & SHIPPING =================
const formatAuditDateTime = (input?: Date | string): string => {
  const dt = input ? new Date(input) : new Date();
  if (isNaN(dt.getTime())) return '';
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

export async function getProductOrderShipping(req: Request, res: Response): Promise<void> {
  try {
    const orderParam = ((req.query.id || req.query.orderId) as string) || '';
    let orderDoc: any = null;

    if (orderParam) {
      const cleanId = orderParam.replace(/^#/, '');
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(cleanId);
      orderDoc = await Order.findOne({
        $or: [
          { orderId: orderParam },
          { orderId: cleanId },
          ...(isObjectId ? [{ _id: cleanId }] : []),
        ],
      }).lean();
    }
    if (!orderDoc && !orderParam) {
      orderDoc = await Order.findOne().sort({ createdAt: -1 }).lean();
    }

    if (!orderDoc) {
      sendSuccess(res, 200, 'No product order found in database', null);
      return;
    }

    const customerName = orderDoc.customerName || 'Devotee';
    const customerContact = orderDoc.customerPhone || '—';
    const customerAddress = orderDoc.shippingAddress
      ? typeof orderDoc.shippingAddress === 'string'
        ? orderDoc.shippingAddress
        : [
            orderDoc.shippingAddress.addressLine1,
            orderDoc.shippingAddress.addressLine2,
            orderDoc.shippingAddress.city,
            orderDoc.shippingAddress.state,
            orderDoc.shippingAddress.pincode,
          ]
            .filter(Boolean)
            .join(', ')
      : '—';
    const awb = orderDoc.awbTracking || '';
    const courier = orderDoc.courierPartner || '';
    const trackingLink = orderDoc.trackingLink || '';

    const currentFmtStatus = orderDoc.fulfilmentStatus || 'Packing';
    const currentStep =
      currentFmtStatus === 'Delivered' || currentFmtStatus === 'Completed'
        ? 5
        : currentFmtStatus === 'Shipped' || currentFmtStatus === 'Out for Delivery'
        ? 4
        : currentFmtStatus === 'Packed'
        ? 3
        : 2;

    const firstItem = Array.isArray(orderDoc.items) && orderDoc.items.length > 0 ? orderDoc.items[0] : null;
    const order = {
      orderId: orderDoc.orderId || String(orderDoc._id),
      status: `Paid • ${currentFmtStatus}`,
      currentStep,
      product: {
        name: firstItem?.title || 'Store Order',
        qty: firstItem?.quantity || 1,
        quantity: firstItem?.quantity || 1,
        sku: firstItem?.productId || '',
        image: firstItem?.imageUrl || '',
        inventoryStatus: 'Database verified',
        price: `₹${firstItem?.price ?? orderDoc.totalAmount ?? 0}`,
      },
      items: Array.isArray(orderDoc.items)
        ? orderDoc.items.map((item: any) => ({
            productId: item.productId || '',
            title: item.title || 'Store Item',
            variantLabel: item.variantLabel || '',
            quantity: item.quantity || 1,
            price: item.price ?? 0,
            isAddOn: Boolean(item.isAddOn),
            isFreeGift: Boolean(item.isFreeGift),
          }))
        : [],
      createdAt: orderDoc.createdAt || null,
      customerEmail: orderDoc.customerEmail || '',
      paymentStatus: orderDoc.paymentStatus || 'Paid',
      paymentMethod: orderDoc.paymentMethod || 'UPI',
      couponCode: orderDoc.couponCode || '',
      notes: orderDoc.notes || '',
      customer: customerName,
      contact: customerContact,
      address: customerAddress,
      courier,
      awb,
      trackingLink,
      payments: {
        verified: orderDoc.paymentStatus === 'Paid',
        gateway: orderDoc.paymentStatus || 'Paid',
        paymentStatus: orderDoc.paymentStatus || 'Paid',
        paymentMethod: orderDoc.paymentMethod || 'Online',
        gatewayRef:
          (orderDoc as any).cfPaymentId ||
          (orderDoc as any).gatewayRef ||
          (orderDoc as any).paymentOrderId ||
          orderDoc.orderId ||
          String(orderDoc._id),
        paymentOrderId: (orderDoc as any).paymentOrderId || '',
        cfOrderId: (orderDoc as any).cfOrderId || '',
        cfPaymentId: (orderDoc as any).cfPaymentId || '',
        walletPaidAmount: Number((orderDoc as any).walletPaidAmount || 0),
        gatewayPaidAmount: Number((orderDoc as any).gatewayPaidAmount || 0),
        refundedAmount: Number((orderDoc as any).refundedAmount || 0),
        refundStatus: (orderDoc as any).refundStatus || 'NONE',
        paidAt: (orderDoc as any).paidAt || null,
        subtotal: `₹${orderDoc.subtotal ?? orderDoc.totalAmount ?? 0}`,
        shippingDiscount: `- ₹${orderDoc.discount || 0}`,
        totalPaid: `₹${orderDoc.totalAmount ?? 0}`,
        orderSubtotal: `₹${orderDoc.subtotal ?? orderDoc.totalAmount ?? 0}`,
        discount: `- ₹${orderDoc.discount || 0}`,
        shipping: `₹${orderDoc.deliveryFee || 0}`,
      },
      customerDetails: {
        name: customerName,
        contact: customerContact,
        shippingAddress: customerAddress,
        courierPartner: courier,
        awbTracking: awb,
        trackingLink,
      },
      auditActivity: Array.isArray(orderDoc.auditActivity)
        ? orderDoc.auditActivity.map((entry: any) => ({
            title: entry.title,
            timestamp: entry.timestamp,
            time: formatAuditDateTime(entry.timestamp),
          }))
        : [],
    };
    sendSuccess(res, 200, 'Product shipping workflow retrieved', order);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch product order');
  }
}

export async function updateProductShippingStatus(req: Request, res: Response): Promise<void> {
  try {
    const { orderId, status, awbTracking, courierPartner, trackingLink, isTrackingAlert, isTrackingSave } = req.body;
    let updatedOrder: any = null;
    const cleanId = String(orderId || '').replace(/^#/, '');
    const now = new Date();
    const auditTitle = isTrackingSave
      ? `Tracking details saved${courierPartner ? ` • ${courierPartner}` : ''}${awbTracking ? ` (AWB: ${awbTracking})` : ''}`
      : isTrackingAlert
      ? `Tracking alert sent${awbTracking ? ` (AWB: ${awbTracking})` : ''}`
      : `Marked as ${status || 'Updated'}${courierPartner ? ` • ${courierPartner}` : ''}`;
    const auditEntry = { title: auditTitle, timestamp: now, actor: 'Admin' };

    if (mongoose.connection.readyState !== 1) {
      sendError(res, 503, 'Database unavailable');
      return;
    }

    const query: any = orderId
      ? {
          $or: [
            { orderId },
            { orderId: cleanId },
            ...(String(orderId).match(/^[0-9a-fA-F]{24}$/) ? [{ _id: orderId }] : []),
          ],
        }
      : {};

    const updateDoc: any = {};
    if (status && !isTrackingSave) updateDoc.fulfilmentStatus = status;
    if (awbTracking !== undefined) updateDoc.awbTracking = awbTracking;
    if (courierPartner !== undefined) updateDoc.courierPartner = courierPartner;
    if (trackingLink !== undefined) updateDoc.trackingLink = trackingLink;

    updatedOrder = await Order.findOneAndUpdate(
      query,
      {
        $set: updateDoc,
        $push: { auditActivity: auditEntry },
      },
      { new: true, sort: { createdAt: -1 } }
    );

    if (!updatedOrder) {
      sendError(res, 404, 'Order not found in database');
      return;
    }

    const devoteeUserId = updatedOrder?.userId || 'default_user';
    const itemTitle = updatedOrder?.items?.[0]?.title || 'Sacred Item';
    const displayOrderId = updatedOrder?.orderId || cleanId;
    let notifTitle = `Order Status: ${status} 📦`;
    let notifMessage = `Your sacred order #${displayOrderId} (${itemTitle}) status is now ${status}.`;

    if (isTrackingSave || isTrackingAlert) {
      notifTitle = 'Order Tracking Update 📲';
      notifMessage = `Tracking details updated for order #${displayOrderId}${courierPartner ? ` via ${courierPartner}` : ''}.${awbTracking ? ` Tracking ID: ${awbTracking}.` : ''}${trackingLink ? ` Track here: ${trackingLink}` : ''}`;
    } else if (status === 'Placed') {
      notifTitle = 'Order Placed Successfully ✨';
      notifMessage = `Your sacred order #${displayOrderId} (${itemTitle}) has been placed.`;
    } else if (status === 'Verified') {
      notifTitle = 'Order Payment Verified ✅';
      notifMessage = `Payment verified for your sacred order #${displayOrderId} (${itemTitle}).`;
    } else if (status === 'Packing') {
      notifTitle = 'Order Being Packed with Care 📦';
      notifMessage = `Your sacred items for order #${displayOrderId} are being energized and securely packed.`;
    } else if (status === 'Packed') {
      notifTitle = 'Order Packed & Ready for Dispatch 📦';
      notifMessage = `Your sacred items for order #${displayOrderId} are packed and ready for dispatch.`;
    } else if (status === 'Shipped') {
      notifTitle = 'Your Sacred Order has Shipped! 🚚';
      notifMessage = `Order #${displayOrderId} is on its way${courierPartner ? ` via ${courierPartner}` : ''}.${awbTracking ? ` Tracking ID: ${awbTracking}` : ''}`;
    } else if (status === 'Out for Delivery') {
      notifTitle = 'Out for Delivery Today! 🛵';
      notifMessage = `Your sacred order #${displayOrderId} is out for delivery today. Keep your phone handy!`;
    } else if (status === 'Delivered') {
      notifTitle = 'Order Delivered 🙏🪔';
      notifMessage = `Your sacred order #${displayOrderId} has been successfully delivered. May divine blessings be with you!`;
    }

    // 1. Create a Notification record in MongoDB for devotee
    await Notification.create({
      notificationId: `NOTIF_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      userId: devoteeUserId,
      title: notifTitle,
      message: notifMessage,
      type: 'order',
      actionRoute: 'my_orders',
      actionParams: {
        orderId: displayOrderId,
        rawOrderId: updatedOrder?._id?.toString(),
      },
      iconName: status === 'Delivered' ? 'gift' : isTrackingAlert ? 'locate' : 'cube',
      iconColor: '#EA580C',
      isRead: false,
      createdAt: now,
    }).catch((err) => {
      console.warn('Order notification create failed:', err?.message || err);
      return null;
    });

    // 2. Push real-time SSE event & on-device notification to devotee!
    sseService.notifyUser(devoteeUserId, {
      type: 'order_status_update',
      orderId: updatedOrder?.orderId || cleanId,
      status: updatedOrder?.fulfilmentStatus || status,
      awbTracking: awbTracking ?? updatedOrder?.awbTracking ?? '',
      courierPartner: courierPartner ?? updatedOrder?.courierPartner ?? '',
      trackingLink: trackingLink ?? updatedOrder?.trackingLink ?? '',
      title: notifTitle,
      message: notifMessage,
    }).catch(() => null);

    PushService.sendPushNotification(devoteeUserId, {
      title: notifTitle,
      body: notifMessage,
      data: {
        type: 'order_status_update',
        actionRoute: 'my_orders',
        orderId: updatedOrder?.orderId || cleanId,
        rawOrderId: updatedOrder?._id?.toString(),
        status: updatedOrder?.fulfilmentStatus || status,
      },
    }).catch(() => null);

    sendSuccess(res, 200, 'Product shipping status updated successfully', {
      orderId: updatedOrder?.orderId || cleanId || orderId,
      status: updatedOrder?.fulfilmentStatus || status,
      awbTracking: updatedOrder?.awbTracking ?? awbTracking,
      courierPartner: updatedOrder?.courierPartner ?? courierPartner,
      trackingLink: updatedOrder?.trackingLink ?? trackingLink,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update shipping status');
  }
}

// ================= SCREEN 18: PROMOTIONAL BANNERS MANAGER =================
export let activePromotionalBanners: any[] = [];

export async function getHomepageBanners(req: Request, res: Response): Promise<void> {
  try {
    let dbBanners: any[] = [];
    try {
      const { Banner } = await import('../models/banner.model');
      dbBanners = await Banner.find().sort({ sortOrder: 1 }).lean();
    } catch {}

    const banners = dbBanners;
    sendSuccess(res, 200, 'Promotional banners retrieved', { banners });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch banners');
  }
}

export async function updateHomepageBanners(req: Request, res: Response): Promise<void> {
  try {
    const incomingBanners = req.body?.banners || req.body;
    if (Array.isArray(incomingBanners)) {
      activePromotionalBanners = incomingBanners.map((b: any, idx: number) => ({
        id: b.id || `banner-${idx + 1}`,
        bannerId: b.bannerId || b.id || `banner-${idx + 1}`,
        title: b.title || `Promotional Ad ${idx + 1}`,
        image: b.image || '',
        headline: '',
        tag: '',
        cta: '',
        linksTo: b.linksTo || 'Online Puja Catalogue',
        enabled: b.enabled !== false,
        sortOrder: idx + 1,
      }));

      try {
        const { Banner } = await import('../models/banner.model');
        await Banner.deleteMany({});
        if (activePromotionalBanners.length > 0) {
          await Banner.insertMany(activePromotionalBanners);
        }
      } catch {}
    }

    sendSuccess(res, 200, 'Promotional banners updated successfully', { banners: activePromotionalBanners });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update banners');
  }
}

// ================= SCREEN 19: HOMEPAGE SECTIONS & COUPONS =================
export async function getHomepageCampaigns(req: Request, res: Response): Promise<void> {
  try {
    const [dbSections, dbCoupon] = await Promise.all([
      HomepageSection.find().sort({ sortOrder: 1, sectionId: 1 }).lean(),
      Coupon.findOne().sort({ updatedAt: -1 }).lean(),
    ]);

    const sections = dbSections.map((s: any) => ({
      id: s.sectionId,
      name: s.name,
      enabled: Boolean(s.enabled),
      sortOrder: s.sortOrder,
    }));

    const coupon = dbCoupon
      ? {
          code: dbCoupon.code,
          offerType: dbCoupon.offerType,
          discountValue: dbCoupon.discountValue,
          maxDiscount: dbCoupon.maxDiscount,
          minOrder: dbCoupon.minOrder,
          redemptionLimit: dbCoupon.redemptionLimit,
          validityDates: dbCoupon.validityDates,
          eligibleItems: dbCoupon.eligibleItems,
          campaignActive: Boolean(dbCoupon.campaignActive),
          allowOnDiscounted: Boolean(dbCoupon.allowOnDiscounted),
        }
      : null;

    sendSuccess(res, 200, 'Homepage sections and campaign data retrieved from database', {
      sections,
      coupon,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch campaigns');
  }
}

export async function updateHomepageCampaigns(req: Request, res: Response): Promise<void> {
  try {
    const { sections, coupon } = req.body || {};

    if (Array.isArray(sections)) {
      await Promise.all(
        sections.map((s: any, idx: number) =>
          HomepageSection.findOneAndUpdate(
            { sectionId: Number(s.id ?? s.sectionId) },
            {
              $set: {
                sectionId: Number(s.id ?? s.sectionId),
                name: s.name,
                enabled: Boolean(s.enabled),
                sortOrder: idx + 1,
              },
            },
            { upsert: true, new: true }
          )
        )
      );
    }

    let savedCoupon: any = null;
    if (coupon && coupon.code) {
      savedCoupon = await Coupon.findOneAndUpdate(
        { code: String(coupon.code).trim().toUpperCase() },
        {
          $set: {
            code: String(coupon.code).trim().toUpperCase(),
            offerType: coupon.offerType || 'Flat percentage',
            discountValue: String(coupon.discountValue || '0'),
            maxDiscount: Number(coupon.maxDiscount) || 0,
            minOrder: Number(coupon.minOrder) || 0,
            redemptionLimit: coupon.redemptionLimit || '1 per user',
            validityDates: coupon.validityDates || '',
            eligibleItems: coupon.eligibleItems || '',
            campaignActive: coupon.campaignActive !== false,
            allowOnDiscounted: Boolean(coupon.allowOnDiscounted),
          },
        },
        { upsert: true, new: true }
      ).lean();
    }

    sendSuccess(res, 200, 'Homepage campaign saved to database', { sections, coupon: savedCoupon || coupon });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update campaign');
  }
}

// ================= ASTROLOGER MANAGEMENT & VERIFICATION =================
export async function getAdminAstrologers(req: Request, res: Response): Promise<void> {
  try {
    if (mongoose.connection.readyState !== 1) {
      sendError(res, 503, 'Database unavailable');
      return;
    }
    const accounts: any[] = await AstrologerAccount.find().sort({ createdAt: -1 }).lean();

    const mappedAccounts = accounts.map((acc, idx) => {
      const nameParts = (acc.name || 'Acharya').trim().split(' ');
      const initials = (nameParts[0]?.[0] || 'A') + (nameParts[1]?.[0] || 'S');
      const cleanId = `AS-${1050 + idx}`;

      let appStatus = 'Submitted';
      let actLabel = 'Review →';
      if (acc.status === 'banned' || acc.isBanned === true) {
        appStatus = 'Banned';
        actLabel = 'Inspect →';
      } else if (acc.status === 'approved' || acc.status === 'active' || acc.isVerified === true) {
        appStatus = 'Approved';
        actLabel = 'Manage →';
      } else if (acc.status === 'suspended' || acc.status === 'rejected') {
        appStatus = 'Rejected';
        actLabel = 'Inspect →';
      }

      let resolvedAvatar = (acc.avatarUrl || acc.profilePhoto || '').trim();
      if (
        !resolvedAvatar ||
        resolvedAvatar.startsWith('file:///') ||
        resolvedAvatar.includes('mentor_hero') ||
        resolvedAvatar.includes('images.unsplash.com') ||
        resolvedAvatar.includes('verified_acharya') ||
        resolvedAvatar.includes('ai_guru')
      ) {
        resolvedAvatar = '';
      }

      let resolvedIdDoc = (acc.idDocumentUrl || acc.aadhaarFrontUrl || '').trim();
      if (
        !resolvedIdDoc ||
        resolvedIdDoc.startsWith('file:///') ||
        resolvedIdDoc.includes('sample_id') ||
        resolvedIdDoc.includes('ai_astrologer') ||
        resolvedIdDoc.includes('mentor_hero')
      ) {
        resolvedIdDoc = '';
      }

      let resolvedIdBack = (acc.idDocumentBackUrl || acc.aadhaarBackUrl || '').trim();
      if (
        !resolvedIdBack ||
        resolvedIdBack.startsWith('file:///') ||
        resolvedIdBack.includes('sample_id') ||
        resolvedIdBack.includes('mentor_hero')
      ) {
        resolvedIdBack = '';
      }

      let resolvedCert = (acc.certificateUrl || '').trim();
      if (
        !resolvedCert ||
        resolvedCert.startsWith('file:///') ||
        resolvedCert.includes('mentor_hero')
      ) {
        resolvedCert = '';
      }

      const cleanEmail = acc.email && !acc.email.startsWith('applicant_') ? acc.email : '';
      const bankAcc = acc.bankAccountNumber || '';
      const bankDetail = bankAcc ? `•••• ${bankAcc.slice(-4)}` : 'Not provided';

      return {
        id: cleanId,
        rawId: acc._id.toString(),
        name: acc.name,
        displayName: acc.displayName || acc.name,
        initials: initials.toUpperCase(),
        avatarUrl: resolvedAvatar,
        profilePhoto: resolvedAvatar,
        dob: acc.dob || '',
        gender: acc.gender || '',
        email: cleanEmail,
        mobile: acc.phone || '',
        whatsappNumber: acc.whatsappNumber || '',
        city: acc.city || '',
        district: acc.district || '',
        state: acc.state || '',
        country: acc.country || 'India',
        pincode: acc.pincode || '',
        specialisation: Array.isArray(acc.specializations) && acc.specializations.length
          ? acc.specializations.join(' • ')
          : (acc.primarySpecialization || 'Vedic Astrology'),
        specializationsList: Array.isArray(acc.specializations) ? acc.specializations : [],
        primarySpecialization: acc.primarySpecialization || (Array.isArray(acc.specializations) ? acc.specializations[0] : ''),
        experience: `${acc.experience || 0} years`,
        experienceYears: acc.experience || 0,
        languages: Array.isArray(acc.languages) && acc.languages.length
          ? acc.languages.join(', ')
          : (acc.primaryLanguage || 'Hindi'),
        languagesList: Array.isArray(acc.languages) ? acc.languages : [],
        primaryLanguage: acc.primaryLanguage || (Array.isArray(acc.languages) ? acc.languages[0] : ''),
        consultationCategories: Array.isArray(acc.consultationCategories) ? acc.consultationCategories : [],
        learningBackground: acc.learningBackground || '',
        guruInstitute: acc.guruInstitute || '',
        educationQualification: acc.educationQualification || '',
        workedOnOtherPlatform: Boolean(acc.workedOnOtherPlatform),
        platformName: acc.platformName || '',
        certificateName: acc.certificateName || '',
        certificateUrl: resolvedCert,
        idDocumentUrl: resolvedIdDoc,
        idDocumentName: acc.idDocumentName || 'Government_ID_Front.jpg',
        idDocumentBackUrl: resolvedIdBack,
        idDocumentBackName: acc.idDocumentBackName || 'Government_ID_Back.jpg',
        aadhaarFrontUrl: resolvedIdDoc,
        aadhaarBackUrl: resolvedIdBack,
        idProofUploaded: Boolean(acc.idProofUploaded),
        bio: acc.bio || '',
        selectedSlots: Array.isArray(acc.selectedSlots) ? acc.selectedSlots : [],
        maxHoursPerDay: acc.maxHoursPerDay || '',
        pricing: acc.pricing || { chatRate: 25, callRate: 35, videoRate: 50 },
        payoutUpiId: acc.payoutUpiId || acc.upiId || '',
        walletBalance: Number(acc.walletBalance || 0),
        totalEarnings: Number(acc.totalEarnings || 0),
        completedConsultations: Number(acc.completedConsultations || 0),
        isOnline: acc.isOnline !== false,
        isBusy: Boolean(acc.isBusy),
        kycStatus: acc.kycStatus || 'Uploaded',
        bankDetail,
        applicationStatus: appStatus,
        idType: acc.idType || 'Aadhaar Card',
        idNumber: acc.idNumber || '',
        pan: acc.idType === 'PAN Card' ? (acc.idNumber || '') : '',
        aadhaar: acc.idType === 'Aadhaar Card' ? (acc.idNumber || '') : '',
        accountHolder: acc.accountHolder || acc.name,
        bankAccount: bankAcc,
        ifsc: acc.bankIfscCode || '',
        verifiedIdentity: acc.isVerified ? 'Verified by Admin' : 'Pending manual check',
        actionLabel: actLabel,
      };
    });

    const allApplicants = mappedAccounts;
    allApplicants.sort(
      (a: any, b: any) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
    );

    const metrics = {
      submitted: allApplicants.filter((a) => {
        const s = (a.applicationStatus || '').toLowerCase();
        return s === 'submitted' || s === 'pending';
      }).length,
      approvedActive: allApplicants.filter((a) => {
        const s = (a.applicationStatus || '').toLowerCase();
        return s === 'approved' || s === 'active';
      }).length,
      suspended: allApplicants.filter((a) => {
        const s = (a.applicationStatus || '').toLowerCase();
        return s === 'rejected' || s === 'suspended';
      }).length,
      banned: allApplicants.filter((a) => {
        const s = (a.applicationStatus || '').toLowerCase();
        return s === 'banned';
      }).length,
    };

    sendSuccess(res, 200, 'Astrologers retrieved for admin review', {
      metrics,
      applicants: allApplicants,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch astrologers');
  }
}

export async function verifyAdminAstrologer(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const idStr = Array.isArray(id) ? id[0] : (id as string);
    const { isVerified, status, decision } = req.body;

    const normalizedDecision = String(decision || status || (isVerified ? 'approved' : 'rejected')).toLowerCase();

    let updateStatus = 'submitted';
    let kycStatus = 'Uploaded';
    let verifiedState = false;
    let onlineState = false;
    let isBanned = false;

    if (normalizedDecision === 'banned') {
      updateStatus = 'banned';
      kycStatus = 'Banned';
      verifiedState = false;
      onlineState = false;
      isBanned = true;
    } else if (normalizedDecision === 'approved' || isVerified === true) {
      updateStatus = 'approved';
      kycStatus = 'Verified';
      verifiedState = true;
      onlineState = true;
      isBanned = false;
    } else {
      updateStatus = 'rejected';
      kycStatus = 'Rejected';
      verifiedState = false;
      onlineState = false;
      isBanned = false;
    }

    try {
      const isObjectId = idStr && /^[0-9a-fA-F]{24}$/.test(idStr);
      let targetObjectId: any = isObjectId ? idStr : null;
      if (!targetObjectId && idStr.startsWith('AS-')) {
        const offset = parseInt(idStr.replace('AS-', ''), 10) - 1050;
        const allAccs = await AstrologerAccount.find().sort({ createdAt: -1 }).lean();
        if (allAccs[offset]) {
          targetObjectId = allAccs[offset]._id;
        }
      }

      const orConditions: any[] = [
        { name: new RegExp(`^${idStr}$`, 'i') },
        { displayName: new RegExp(`^${idStr}$`, 'i') },
        { email: String(idStr).toLowerCase() },
        { phone: idStr },
      ];
      if (targetObjectId) {
        orConditions.unshift({ _id: targetObjectId });
      }

      const acc = await AstrologerAccount.findOneAndUpdate(
        { $or: orConditions },
        {
          $set: {
            status: updateStatus,
            kycStatus,
            isVerified: verifiedState,
            isOnline: onlineState,
            isBanned,
          },
        },
        { new: true }
      );

      if (acc) {
        if (normalizedDecision === 'banned') {
          await Astrologer.findOneAndUpdate(
            { $or: [{ name: acc.name }, { name: acc.displayName }] },
            { $set: { isVerified: false, isOnline: false, isBanned: true } }
          );
        } else {
          await Astrologer.findOneAndUpdate(
            { $or: [{ name: acc.name }, { name: acc.displayName }] },
            {
              $set: {
                name: acc.displayName || acc.name,
                prefix: acc.gender === 'Female' ? 'Acharya' : 'Pandit',
                type: 'verified',
                avatarUrl: acc.profilePhoto || acc.avatarUrl || '',
                isVerified: verifiedState,
                isOnline: onlineState,
                isBanned: false,
                skills: acc.specializations?.length ? acc.specializations : ['Vedic Astrology'],
                categories: acc.consultationCategories?.length
                  ? ['all', ...acc.consultationCategories.map((c: string) => String(c).toLowerCase())]
                  : ['all', 'career', 'marriage', 'love'],
                languages: acc.languages?.length ? acc.languages : ['Hindi', 'English'],
                experienceYears: acc.experience || 5,
                pricePerMin: acc.pricing?.chatRate || 21,
                callEnabled: true,
                chatEnabled: true,
                bio: acc.bio || 'Verified Astrologer partner on Rudhvi council.',
              },
            },
            { upsert: true, new: true }
          );
        }
      }
    } catch {}

    if (normalizedDecision === 'approved') {
      PushService.sendAstrologerApprovalNotification(String(idStr)).catch(() => null);
    } else if (normalizedDecision === 'rejected' || normalizedDecision === 'banned') {
      PushService.sendAstrologerRejectionNotification(String(idStr)).catch(() => null);
    }

    sendSuccess(res, 200, `Astrologer decision marked as ${normalizedDecision}`, {
      id,
      decision: normalizedDecision,
      status: updateStatus,
      kycStatus,
      isVerified: verifiedState,
      isBanned,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to verify astrologer');
  }
}

export async function deleteAdminAstrologer(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const idStr = Array.isArray(id) ? id[0] : (id as string);
    const isObjectId = idStr && /^[0-9a-fA-F]{24}$/.test(idStr);
    let targetObjectId: any = isObjectId ? idStr : null;
    if (!targetObjectId && idStr.startsWith('AS-')) {
      const offset = parseInt(idStr.replace('AS-', ''), 10) - 1050;
      const allAccs = await AstrologerAccount.find().sort({ createdAt: -1 }).lean();
      if (allAccs[offset]) {
        targetObjectId = allAccs[offset]._id;
      }
    }

    const orConditions: any[] = [
      { name: new RegExp(`^${idStr}$`, 'i') },
      { displayName: new RegExp(`^${idStr}$`, 'i') },
      { email: String(idStr).toLowerCase() },
      { phone: idStr },
    ];
    if (targetObjectId) {
      orConditions.unshift({ _id: targetObjectId });
    }

    const query = { $or: orConditions };

    const deleted = await AstrologerAccount.findOneAndDelete(query);
    if (deleted) {
      await Astrologer.findOneAndDelete({
        $or: [
          { name: deleted.name },
          { displayName: deleted.displayName },
          { name: deleted.displayName },
        ],
      });
    } else {
      await Astrologer.findOneAndDelete({
        $or: [{ name: idStr }, { displayName: idStr }],
      });
    }

    sendSuccess(res, 200, 'Astrologer account permanently deleted');
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete astrologer');
  }
}

// ================= OVERVIEW METRICS =================
function formatCompactRupees(amount: number): string {
  return amount >= 100000
    ? `₹${(amount / 100000).toFixed(2)}L`
    : `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export async function getAdminOverviewMetrics(req: Request, res: Response): Promise<void> {
  try {
    if (mongoose.connection.readyState !== 1) {
      sendError(res, 503, 'Database unavailable');
      return;
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const last24hDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const dateRange = parseDateRangeQuery(req.query);
    const createdAtFilter = buildDateFieldFilter(dateRange);
    const txDateQuery = createdAtFilter ? { createdAt: createdAtFilter } : {};
    const cartDateQuery = createdAtFilter ? { lastActiveAt: createdAtFilter } : {};

    const [
      pujaBookings,
      productOrders,
      consultations,
      astrologersCount,
      pendingAstrologersCount,
      pendingPanditsCount,
      productsCount,
      lowStockProductsCount,
      usersCount,
      abandonedCartsCount,
      abandonedCartsLast24h,
      activeCouponsCount,
      pujaConfigs,
      unlockedAiSessions,
      totalAiChatsCount,
      palmReadingsCount,
      kundlisCount,
      personalRashifalsCount,
      gatewayTxns,
      pendingPayoutsCount,
    ] = await Promise.all([
      PujaBooking.find(txDateQuery, 'totalAmount status paymentStatus refundedAmount createdAt').lean(),
      Order.find(txDateQuery, 'totalAmount fulfilmentStatus paymentStatus refundedAmount createdAt').lean(),
      ConsultationSession.find(txDateQuery, 'totalBilled status channel createdAt').lean(),
      AstrologerAccount.countDocuments({ status: { $in: ['approved', 'active'] } }),
      AstrologerAccount.countDocuments({ status: { $in: ['submitted', 'pending', 'pending_verification'] } }),
      Pandit.countDocuments({ allowedToReceiveBooking: false }),
      Product.countDocuments(),
      Product.countDocuments({ stockCount: { $lte: 10 } }),
      UserProfile.countDocuments(txDateQuery),
      Cart.countDocuments({ convertedToOrder: false, itemCount: { $gt: 0 }, ...cartDateQuery }),
      Cart.countDocuments({ convertedToOrder: false, itemCount: { $gt: 0 }, lastActiveAt: { $gte: last24hDate } }),
      Coupon.countDocuments({ campaignActive: true }),
      PujaConfig.find({}, 'slots').lean(),
      AiChatSession.countDocuments({ isUnlocked: true, ...txDateQuery }),
      AiChatSession.countDocuments(txDateQuery),
      PalmReading.countDocuments(txDateQuery),
      Kundli.countDocuments(txDateQuery),
      Rashifal.countDocuments(txDateQuery),
      PaymentTransaction.find(
        txDateQuery,
        'status netPayableAmount refundedAmount gatewayAmount walletUsedAmount createdAt'
      ).lean(),
      AstrologerPayout.countDocuments({ status: { $in: ['REQUESTED', 'PROCESSING'] }, ...txDateQuery }),
    ]);

    const bookingsCount = pujaBookings.length;
    const ordersCount = productOrders.length;
    const consultationsCount = consultations.length;

    const pujaRev = pujaBookings.reduce((sum, b: any) => {
      if (b.status === 'cancelled' || b.paymentStatus === 'Failed' || b.paymentStatus === 'Cancelled') return sum;
      return sum + Math.max(0, (Number(b.totalAmount) || 0) - (Number(b.refundedAmount) || 0));
    }, 0);
    const prodRev = productOrders.reduce((sum, o: any) => {
      if (o.fulfilmentStatus === 'Cancelled' || o.paymentStatus === 'Failed' || o.paymentStatus === 'Cancelled') return sum;
      return sum + Math.max(0, (Number(o.totalAmount) || 0) - (Number(o.refundedAmount) || 0));
    }, 0);
    const consultRev = consultations.reduce((sum, c: any) => sum + (Number(c.totalBilled) || 0), 0);
    const aiRev = unlockedAiSessions * 19;
    const totalRevenue = pujaRev + prodRev + consultRev + aiRev;

    const paidGatewayCount = (gatewayTxns as any[]).filter((t) =>
      ['PAID', 'PARTIALLY_REFUNDED', 'REFUNDED'].includes(t.status)
    ).length;
    const pendingGatewayCount = (gatewayTxns as any[]).filter((t) => t.status === 'PENDING').length;
    const failedDroppedCount = (gatewayTxns as any[]).filter((t) =>
      ['FAILED', 'USER_DROPPED', 'CANCELLED', 'EXPIRED'].includes(t.status)
    ).length;
    const totalGatewayRefunded = (gatewayTxns as any[]).reduce(
      (sum, t) => sum + (Number(t.refundedAmount) || 0),
      0
    );
    const cashfreeSummary = CashfreeService.getConfigSummary();

    // Daily trend aggregation (default 7d, or spanning the active custom date/range up to 14 bars)
    const dayBuckets: Array<{ dateKey: string; day: string; count: number; amount: number }> = [];
    const endCal = dateRange.to
      ? new Date(dateRange.to.getFullYear(), dateRange.to.getMonth(), dateRange.to.getDate())
      : new Date(startOfToday);
    const defaultStartCal = new Date(endCal);
    defaultStartCal.setDate(endCal.getDate() - 6);
    const rawStartCal = dateRange.from
      ? new Date(dateRange.from.getFullYear(), dateRange.from.getMonth(), dateRange.from.getDate())
      : defaultStartCal;
    const totalDaySpan = Math.max(1, Math.round((endCal.getTime() - rawStartCal.getTime()) / 86400000) + 1);
    const clampedSpan = Math.min(14, totalDaySpan);
    const loopStartCal = new Date(endCal);
    loopStartCal.setDate(endCal.getDate() - (clampedSpan - 1));

    for (let i = 0; i < clampedSpan; i++) {
      const d = new Date(loopStartCal);
      d.setDate(loopStartCal.getDate() + i);
      const dateKey = toLocalYmd(d);
      const label =
        clampedSpan > 7
          ? `${d.getDate()}/${d.getMonth() + 1}`
          : clampedSpan === 1
          ? `${d.getDate()} ${d.toLocaleDateString('en-IN', { month: 'short' })}`
          : dayNames[d.getDay()];
      dayBuckets.push({ dateKey, day: label, count: 0, amount: 0 });
    }
    const bucketMap = new Map(dayBuckets.map((b) => [b.dateKey, b]));

    const addToBucket = (createdAt: any, amt: number) => {
      if (!createdAt) return;
      const d = new Date(createdAt);
      if (isNaN(d.getTime())) return;
      const key = toLocalYmd(d);
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.count += 1;
        bucket.amount += amt;
      }
    };

    for (const o of productOrders as any[]) {
      if (o.fulfilmentStatus === 'Cancelled' || o.paymentStatus === 'Failed' || o.paymentStatus === 'Cancelled') continue;
      addToBucket(o.createdAt, Math.max(0, (Number(o.totalAmount) || 0) - (Number(o.refundedAmount) || 0)));
    }
    for (const b of pujaBookings as any[]) {
      if (b.status === 'cancelled' || b.paymentStatus === 'Failed' || b.paymentStatus === 'Cancelled') continue;
      addToBucket(b.createdAt, Math.max(0, (Number(b.totalAmount) || 0) - (Number(b.refundedAmount) || 0)));
    }
    for (const c of consultations as any[]) addToBucket(c.createdAt, Number(c.totalBilled) || 0);

    const maxBucketCount = Math.max(1, ...dayBuckets.map((b) => b.count));
    const maxBucketAmount = Math.max(1, ...dayBuckets.map((b) => b.amount));
    const weeklyRevenueTotal = dateRange.hasFilter
      ? totalRevenue
      : dayBuckets.reduce((acc, b) => acc + b.amount, 0);
    const todayRevenueTotal = dayBuckets[dayBuckets.length - 1]?.amount || 0;

    const dailyTrendBars = dayBuckets.map((b) => ({
      day: b.day,
      h1: Math.round((b.count / maxBucketCount) * 100),
      h2: Math.round((b.amount / maxBucketAmount) * 100),
      count: b.count,
      amount: Math.round(b.amount),
    }));

    const shippedCount = (productOrders as any[]).filter(
      (o) => o.fulfilmentStatus === 'Shipped' || o.fulfilmentStatus === 'Out for Delivery'
    ).length;
    const deliveredOrders = (productOrders as any[]).filter(
      (o) => o.fulfilmentStatus === 'Delivered' || o.fulfilmentStatus === 'Completed'
    ).length;
    const unshippedOrders = ordersCount - deliveredOrders;

    const completedPujas = (pujaBookings as any[]).filter((b) => b.status === 'completed').length;
    const openPujas = bookingsCount - completedPujas;
    const pendingPujas = (pujaBookings as any[]).filter((b) => b.status === 'pending').length;

    const completedConsultations = (consultations as any[]).filter((c) => c.status === 'completed').length;
    const activeConsultations = (consultations as any[]).filter(
      (c) => c.status === 'active' || c.status === 'pending'
    ).length;

    const openPujaSlots = (pujaConfigs as any[]).reduce(
      (sum, cfg) => sum + (Array.isArray(cfg.slots) ? cfg.slots.filter((s: any) => s.state === 'Open').length : 0),
      0
    );

    const serviceActivities = [
      {
        service: 'Online puja',
        completed: completedPujas,
        open: openPujas,
        attention: pendingPujas > 0 ? `${pendingPujas} pending` : 'All tracked',
        pillClass: pendingPujas > 0 ? 'status-review' : 'status-ready',
        tab: 'orders_bookings',
        subView: 'workflow',
      },
      {
        service: 'Product orders',
        completed: deliveredOrders,
        open: unshippedOrders,
        attention: unshippedOrders > 0 ? `${unshippedOrders} unfulfilled` : 'All delivered',
        pillClass: unshippedOrders > 0 ? 'status-review' : 'status-ready',
        tab: 'orders_bookings',
        subView: 'workflow',
      },
      {
        service: 'Astrology sessions',
        completed: completedConsultations,
        open: activeConsultations,
        attention: activeConsultations > 0 ? `${activeConsultations} active` : 'All settled',
        pillClass: 'status-ready',
        tab: 'consultations',
      },
      {
        service: 'AI Astrologer chats',
        completed: unlockedAiSessions,
        open: Math.max(0, totalAiChatsCount - unlockedAiSessions),
        attention: `${totalAiChatsCount} sessions`,
        pillClass: 'status-ready',
        tab: 'ai_chats',
      },
      {
        service: 'AI Palm readings',
        completed: palmReadingsCount,
        open: 0,
        attention: `${palmReadingsCount} scans`,
        pillClass: 'status-ready',
        tab: 'palm_readings',
      },
      {
        service: 'Kundli & Personal Rashifal',
        completed: kundlisCount + personalRashifalsCount,
        open: 0,
        attention: `${kundlisCount} kundlis • ${personalRashifalsCount} rashifals`,
        pillClass: 'status-ready',
        tab: 'kundlis',
      },
    ];

    const dailyTransactions = bookingsCount + ordersCount + consultationsCount;

    const metrics = {
      totalBookings: bookingsCount,
      totalOrders: ordersCount,
      totalUsers: usersCount,
      activeAstrologers: astrologersCount,
      physicalProducts: productsCount,
      dailyTransactions,
      totalRevenue,
      grossPaymentsToday: formatCompactRupees(totalRevenue),
      grossPaymentsDelta: dateRange.hasFilter
        ? `${dailyTransactions} transactions in selected period`
        : `${formatCompactRupees(todayRevenueTotal)} recorded today`,
      paidOrdersBookings: dailyTransactions,
      ordersBreakdown: `${ordersCount} orders • ${bookingsCount} pujas • ${consultationsCount} consultations`,
      kycReviewsAwaiting: pendingAstrologersCount + pendingPanditsCount,
      kycBreakdown: `${pendingAstrologersCount} astrologers • ${pendingPanditsCount} pandits`,
      activeShipments: String(shippedCount + unshippedOrders),
      activeShipmentsBreakdown: `${shippedCount} shipped • ${unshippedOrders} open orders`,
      weeklyRevenue: formatCompactRupees(weeklyRevenueTotal),
      weeklyGrowth: dateRange.hasFilter
        ? `${dayBuckets.reduce((s, b) => s + b.count, 0)} sessions/orders (${clampedSpan}d view)`
        : `${dayBuckets.reduce((s, b) => s + b.count, 0)} sessions/orders (7d)`,
      consultationsCount,
      abandonedCartsCount,
      abandonedCartsLast24h,
      activeCouponsCount,
      lowStockProductsCount,
      openPujaSlots,
      dailyTrendBars,
      serviceActivities,
      paymentIntegrity: {
        configured: cashfreeSummary.configured,
        environment: cashfreeSummary.environment,
        paidGatewayCount,
        pendingGatewayCount,
        failedDroppedCount,
        totalGatewayRefunded,
        pendingPayoutsCount,
      },
      systemHealth: 'Optimal',
    };

    sendSuccess(res, 200, 'Admin overview metrics retrieved from database', metrics);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch overview metrics');
  }
}

export async function getDailyTransactions(req: Request, res: Response) {
  try {
    if (mongoose.connection.readyState !== 1) {
      sendError(res, 503, 'Database unavailable');
      return;
    }

    const isConnected = true;
    const [orders, pujas, walletTxns, consultations, paymentTxns, astrologerPayouts] = await Promise.all([
      Order.find().sort({ createdAt: -1 }).lean(),
      PujaBooking.find().sort({ createdAt: -1 }).lean(),
      WalletTransaction.find().sort({ createdAt: -1 }).lean(),
      ConsultationSession.find({ totalBilled: { $gt: 0 } })
        .sort({ createdAt: -1 })
        .lean(),
      PaymentTransaction.find().sort({ createdAt: -1 }).lean(),
      AstrologerPayout.find().sort({ createdAt: -1 }).lean(),
    ]);

    const unified: any[] = [];

    // Resolve human names for wallet transactions
    const userMap = new Map<string, { name: string; phone: string }>();
    const astroMap = new Map<string, { name: string; phone: string }>();
    if (isConnected) {
      try {
        const [allUsers, allAstros] = await Promise.all([
          UserProfile.find({}, 'userId fullName mobileNumber').lean(),
          AstrologerAccount.find({}, 'name displayName phone email').lean(),
        ]);
        for (const u of allUsers) {
          userMap.set(String(u.userId || u._id), {
            name: u.fullName || 'Devotee',
            phone: u.mobileNumber || '',
          });
        }
        for (const a of allAstros) {
          astroMap.set(String(a._id), {
            name: a.displayName || a.name || 'Astrologer',
            phone: a.phone || a.email || '',
          });
        }
      } catch {}
    }

    for (const o of orders) {
      const itemsCount = Array.isArray(o.items)
        ? o.items.reduce((sum: number, item: any) => sum + (Number(item.quantity) || 1), 0)
        : 0;
      const firstTitle =
        Array.isArray(o.items) && o.items.length > 0 ? o.items[0].title : 'Store Order';
      const titleSummary =
        Array.isArray(o.items) && o.items.length > 1
          ? `${firstTitle} +${o.items.length - 1} more`
          : firstTitle;

      const rawOrderPay = (o as any).paymentStatus || ((o as any).fulfilmentStatus === 'Cancelled' ? 'Cancelled' : 'Paid');
      const orderStatusLabel =
        rawOrderPay === 'Paid'
          ? 'Successful'
          : rawOrderPay === 'Refunded'
          ? 'Refunded'
          : rawOrderPay === 'Partially Refunded'
          ? 'Partially Refunded'
          : rawOrderPay === 'Failed' || rawOrderPay === 'Cancelled'
          ? 'Failed'
          : rawOrderPay;

      unified.push({
        id: o.orderId || String(o._id || ''),
        referenceId: (o as any).cfPaymentId || (o as any).gatewayRef || (o as any).paymentOrderId || o.orderId || String(o._id || ''),
        paymentOrderId: (o as any).paymentOrderId || '',
        category: 'Product Order',
        title: titleSummary,
        subtitle: itemsCount > 0 ? `${itemsCount} item(s)` : 'Spiritual Store / Samagri',
        customerName: o.customerName || 'Devotee',
        customerContact: o.customerPhone || o.userId || '',
        amount: Number(o.totalAmount) || 0,
        refundedAmount: Number((o as any).refundedAmount || 0),
        paymentMethod: o.paymentMethod || 'Online',
        status: orderStatusLabel,
        createdAt: o.createdAt ? new Date(o.createdAt).toISOString() : new Date().toISOString(),
      });
    }

    for (const p of pujas) {
      const devoteeName =
        Array.isArray(p.devotees) && p.devotees.length > 0 && p.devotees[0]?.name
          ? p.devotees[0].name
          : 'Devotee';
      const rawPujaPay = (p as any).paymentStatus || (p.status === 'cancelled' ? 'Cancelled' : 'Paid');
      const pujaPayLabel =
        rawPujaPay === 'Paid'
          ? 'Successful'
          : rawPujaPay === 'Refunded'
          ? 'Refunded'
          : rawPujaPay === 'Partially Refunded'
          ? 'Partially Refunded'
          : rawPujaPay === 'Failed' || rawPujaPay === 'Cancelled'
          ? 'Failed'
          : rawPujaPay;

      unified.push({
        id: String(p._id || ''),
        referenceId:
          (p as any).cfPaymentId ||
          (p as any).gatewayRef ||
          (p as any).paymentOrderId ||
          `PUJA-${String(p._id || '').slice(-6).toUpperCase()}`,
        paymentOrderId: (p as any).paymentOrderId || '',
        category: (p as any).moduleType === 'chadhava' ? 'Chadhava' : 'Online Puja',
        title: p.pujaTitle || 'Online Puja Booking',
        subtitle: [p.selectedPackage?.name, p.templeLocation].filter(Boolean).join(' • '),
        customerName: devoteeName,
        customerContact: p.contactDetails?.phone || p.contactDetails?.email || p.userId || '',
        amount: Number(p.totalAmount) || 0,
        refundedAmount: Number((p as any).refundedAmount || 0),
        paymentMethod: (p as any).paymentMethod || 'Online',
        status: pujaPayLabel,
        createdAt: p.createdAt ? new Date(p.createdAt).toISOString() : new Date().toISOString(),
      });
    }

    for (const w of walletTxns) {
      const ownerUser = userMap.get(String(w.userId || ''));
      const ownerAstro = astroMap.get(String(w.userId || ''));
      const resolvedOwnerName = ownerUser?.name || ownerAstro?.name || w.userId || 'User';
      const resolvedOwnerContact = ownerUser?.phone || ownerAstro?.phone || w.userId || '';
      unified.push({
        id: w.transactionId || String(w._id || ''),
        referenceId: (w as any).cfPaymentId || (w as any).gatewayRef || (w as any).paymentOrderId || w.transactionId || String(w._id || ''),
        paymentOrderId: (w as any).paymentOrderId || '',
        category: w.category === 'refund' ? 'Refund' : w.category === 'payout' ? 'Payout' : 'Wallet',
        title: w.title || (w.type === 'credit' ? 'Wallet Recharge' : 'Wallet Debit'),
        subtitle: w.description || w.category || w.type,
        customerName: resolvedOwnerName,
        customerContact: resolvedOwnerContact,
        amount: Number(w.amount) || 0,
        paymentMethod: w.paymentMethod || 'Wallet',
        status:
          w.status === 'failed'
            ? 'Failed'
            : w.status === 'pending'
            ? 'Pending'
            : w.category === 'refund'
            ? 'Refunded'
            : 'Successful',
        createdAt: w.createdAt ? new Date(w.createdAt).toISOString() : new Date().toISOString(),
      });
    }

    // Surface unfulfilled / pending / failed Cashfree gateway attempts that didn't produce an Order/PujaBooking yet
    for (const pt of paymentTxns as any[]) {
      if (pt.fulfilled && pt.status === 'PAID') continue;
      if (pt.status === 'PAID') continue;
      const ownerUser = userMap.get(String(pt.userId || ''));
      const itemDesc =
        pt.businessPayload?.planTitle ||
        pt.businessPayload?.pujaTitle ||
        (Array.isArray(pt.businessPayload?.items) && pt.businessPayload.items.length
          ? `${pt.businessPayload.items[0].title}${pt.businessPayload.items.length > 1 ? ` +${pt.businessPayload.items.length - 1}` : ''}`
          : '') ||
        pt.purpose;
      unified.push({
        id: pt.paymentOrderId,
        referenceId: pt.cfPaymentId || pt.cfOrderId || pt.paymentOrderId,
        paymentOrderId: pt.paymentOrderId,
        category: 'Gateway Attempt',
        title: itemDesc,
        subtitle: pt.failureReason || `Cashfree ${pt.status}`,
        customerName: ownerUser?.name || pt.customerName || pt.userId || 'Devotee',
        customerContact: ownerUser?.phone || pt.customerPhone || '',
        amount: Number(pt.netPayableAmount) || 0,
        paymentMethod: pt.paymentMethod || pt.paymentMode || 'Cashfree',
        status:
          pt.status === 'PENDING'
            ? 'Pending'
            : pt.status === 'REFUNDED'
            ? 'Refunded'
            : pt.status === 'PARTIALLY_REFUNDED'
            ? 'Partially Refunded'
            : 'Failed',
        createdAt: pt.createdAt ? new Date(pt.createdAt).toISOString() : new Date().toISOString(),
      });
    }

    for (const po of astrologerPayouts as any[]) {
      unified.push({
        id: po.payoutId,
        referenceId: po.utrReference || po.utrNumber || po.payoutId,
        category: 'Astrologer Payout',
        title: `Payout to ${po.astrologerName}`,
        subtitle: `${po.payoutMode} • Net ₹${po.netPayoutAmount}`,
        customerName: po.astrologerName || 'Astrologer',
        customerContact: po.payoutUpiId || po.bankAccountNumber || '',
        amount: Number(po.requestedAmount) || 0,
        paymentMethod: po.payoutMode || 'UPI',
        status:
          po.status === 'PAID'
            ? 'Successful'
            : po.status === 'REJECTED' || po.status === 'FAILED'
            ? 'Failed'
            : 'Pending',
        createdAt: po.createdAt ? new Date(po.createdAt).toISOString() : new Date().toISOString(),
      });
    }

    for (const c of consultations) {
      unified.push({
        id: c.consultationId || String(c._id || ''),
        referenceId: c.consultationId || String(c._id || ''),
        category: 'Consultation',
        title: `Consultation with ${c.astrologerName || 'Astrologer'}`,
        subtitle: `${c.channel || 'chat'} • ${c.totalMinutes || 0} min`,
        customerName: c.userName || 'Devotee',
        customerContact: c.userId || '',
        amount: Number(c.totalBilled) || 0,
        paymentMethod: 'Wallet',
        status: 'Successful',
        createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
      });
    }

    unified.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayTs = startOfToday.getTime();

    let totalRevenue = 0;
    let todayRevenue = 0;
    for (const tx of unified) {
      if (tx.status !== 'Successful' && tx.status !== 'Partially Refunded') continue;
      if (tx.category === 'Astrologer Payout' || tx.category === 'Refund') continue;
      const net = Math.max(0, tx.amount - (Number(tx.refundedAmount) || 0));
      totalRevenue += net;
      if (new Date(tx.createdAt).getTime() >= todayTs) {
        todayRevenue += net;
      }
    }

    sendSuccess(res, 200, 'Daily transactions retrieved', {
      summary: {
        totalRevenue,
        todayRevenue,
        totalCount: unified.length,
        ordersCount: orders.length,
        pujasCount: pujas.length,
        walletCount: walletTxns.length,
        consultationsCount: consultations.length,
        gatewayCount: paymentTxns.length,
        payoutsCount: astrologerPayouts.length,
      },
      transactions: unified,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch daily transactions');
  }
}
