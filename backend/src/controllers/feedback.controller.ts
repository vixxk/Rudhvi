import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Feedback, { IFeedback } from '../models/feedback.model';
import UserProfile from '../models/userProfile.model';
import AstrologerAccount from '../models/astrologerAccount.model';
import { sendSuccess, sendError } from '../utils/apiResponse';

export const inMemoryFeedbacks: Map<string, any> = new Map([
  [
    'fb_init_1',
    {
      _id: 'fb_init_1',
      id: 'fb_init_1',
      userId: 'user_101',
      userName: 'Aarav Sharma',
      userPhone: '+91 98765 11029',
      userEmail: 'aarav.sharma@example.com',
      type: 'suggestion',
      category: 'Puja Experience',
      rating: 5,
      message: 'It would be wonderful if we could receive high-definition recording download links for the Sankalp directly in the WhatsApp notifications.',
      status: 'New',
      adminNotes: '',
      createdAt: new Date(Date.now() - 35 * 60 * 1000), // 35 mins ago
      updatedAt: new Date(Date.now() - 35 * 60 * 1000),
    },
  ],
  [
    'fb_init_2',
    {
      _id: 'fb_init_2',
      id: 'fb_init_2',
      userId: 'user_102',
      userName: 'Pooja Iyer',
      userPhone: '+91 97654 88201',
      userEmail: 'pooja.iyer@example.com',
      type: 'feedback',
      category: 'Astrologer Consultation',
      rating: 5,
      message: 'Acharya Rajesh Sharma gave extremely accurate insights about my career transition and remedial Rudraksha guidance. Immensely grateful!',
      status: 'Reviewed',
      adminNotes: 'Passed positive appreciation to Acharya Rajesh Sharma.',
      createdAt: new Date(Date.now() - 3 * 3600 * 1000), // 3 hours ago
      updatedAt: new Date(Date.now() - 2 * 3600 * 1000),
    },
  ],
  [
    'fb_init_3',
    {
      _id: 'fb_init_3',
      id: 'fb_init_3',
      userId: 'user_103',
      userName: 'Vikramaditya Roy',
      userPhone: '+91 98112 34509',
      userEmail: 'vikram.roy@example.com',
      type: 'suggestion',
      category: 'Spiritual Store',
      rating: 4,
      message: 'Please add option for energizing copper puja thali sets with personal Gotra mantras prior to dispatch.',
      status: 'New',
      adminNotes: '',
      createdAt: new Date(Date.now() - 14 * 3600 * 1000), // 14 hours ago
      updatedAt: new Date(Date.now() - 14 * 3600 * 1000),
    },
  ],
  [
    'fb_init_4',
    {
      _id: 'fb_init_4',
      id: 'fb_init_4',
      userId: 'user_104',
      userName: 'Ananya Deshmukh',
      userPhone: '+91 99230 44910',
      userEmail: 'ananya.d@example.com',
      type: 'feedback',
      category: 'Prasad Delivery',
      rating: 5,
      message: 'Received the Kashi Vishwanath holy Gangajal and Vibhuti prasad in sacred packaging on time in Pune. Jai Bhole Nath!',
      status: 'Resolved',
      adminNotes: 'Fulfillment completed satisfactorily.',
      createdAt: new Date(Date.now() - 26 * 3600 * 1000), // 1 day ago
      updatedAt: new Date(Date.now() - 24 * 3600 * 1000),
    },
  ],
]);

/**
 * POST /api/v1/feedback
 * Devotee submits feedback or suggestion
 */
export async function submitFeedback(req: Request, res: Response): Promise<void> {
  try {
    const { userId, userName, userPhone, userEmail, userRole, type, category, rating, message } = req.body;

    if (!message || !message.trim()) {
      sendError(res, 400, 'Please write your feedback or suggestion before submitting');
      return;
    }

    const resolvedRole: 'devotee' | 'astrologer' = userRole === 'astrologer' ? 'astrologer' : 'devotee';
    let resolvedName = userName || (resolvedRole === 'astrologer' ? 'Astrologer Partner' : 'Devotee Customer');
    let resolvedPhone = userPhone || '';
    let resolvedEmail = userEmail || '';

    // Auto-resolve sender profile if logged in
    if (userId) {
      try {
        if (resolvedRole === 'astrologer' && (!resolvedPhone || !resolvedEmail || resolvedName === 'Astrologer Partner')) {
          const isObjId = /^[0-9a-fA-F]{24}$/.test(String(userId));
          const astro = await AstrologerAccount.findOne({
            $or: [
              ...(isObjId ? [{ _id: userId }] : []),
              { email: String(userId).toLowerCase() },
              ...(resolvedPhone ? [{ phone: resolvedPhone }] : []),
            ],
          }).lean();
          if (astro) {
            const a = astro as any;
            if ((a.displayName || a.name) && resolvedName === 'Astrologer Partner') {
              resolvedName = a.displayName || a.name;
            }
            if (a.phone && !resolvedPhone) resolvedPhone = a.phone;
            if (a.email && !resolvedEmail) resolvedEmail = a.email;
          }
        } else if (resolvedRole === 'devotee' && (!resolvedPhone || !userName || userName === 'Devotee Customer')) {
          const profile = await UserProfile.findOne({
            $or: [{ userId }, ...(resolvedPhone ? [{ mobileNumber: resolvedPhone }] : [])],
          }).lean();
          if (profile) {
            const p = profile as any;
            if (p.fullName && resolvedName === 'Devotee Customer') resolvedName = p.fullName;
            if (p.mobileNumber && !resolvedPhone) resolvedPhone = p.mobileNumber;
            if (p.email && !resolvedEmail) resolvedEmail = p.email;
          }
        }
      } catch {}
    }

    const payload = {
      userId: userId || 'anonymous',
      userName: resolvedName,
      userPhone: resolvedPhone,
      userEmail: resolvedEmail,
      userRole: resolvedRole,
      type: type === 'feedback' ? 'feedback' : 'suggestion',
      category: category || 'General Suggestion',
      rating: Number(rating) || 5,
      message: message.trim(),
      status: 'New',
      adminNotes: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    let saved: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        saved = await Feedback.create(payload);
      } catch (dbErr) {
        console.warn('MongoDB feedback save error, using in-memory:', dbErr);
      }
    }

    if (!saved) {
      const generatedId = 'fb_' + Date.now();
      saved = {
        _id: generatedId,
        id: generatedId,
        ...payload,
      };
    }

    const fid = String(saved._id || saved.id);
    inMemoryFeedbacks.set(fid, saved);

    sendSuccess(res, 201, 'Thank you! Your feedback & suggestion has been submitted successfully.', saved);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to submit feedback');
  }
}

/**
 * GET /api/v1/admin/feedback
 * Admin retrieves all feedbacks & suggestions (sorted newest first)
 */
export async function getAdminFeedbacks(req: Request, res: Response): Promise<void> {
  try {
    const { type, status, category, role, search } = req.query;
    let list: any[] = [];

    if (mongoose.connection.readyState === 1) {
      try {
        const query: any = {};
        if (type && type !== 'All') query.type = type;
        if (status && status !== 'All') query.status = status;
        if (category && category !== 'All') query.category = category;
        list = await Feedback.find(query).sort({ createdAt: -1 }).lean();
      } catch {
        list = [];
      }
    }

    // Merge in-memory submissions
    const memList = Array.from(inMemoryFeedbacks.values());
    for (const mem of memList) {
      const mId = String(mem._id || mem.id);
      if (!list.some((it) => String(it._id || it.id) === mId)) {
        list.push(mem);
      }
    }

    // Normalize userRole on legacy records
    list = list.map((it) => ({
      ...it,
      userRole: it.userRole === 'astrologer' ? 'astrologer' : 'devotee',
    }));

    // Apply query filters on merged list
    if (role && role !== 'All') {
      list = list.filter((it) => String(it.userRole).toLowerCase() === String(role).toLowerCase());
    }
    if (type && type !== 'All') {
      list = list.filter((it) => String(it.type).toLowerCase() === String(type).toLowerCase());
    }
    if (status && status !== 'All') {
      list = list.filter((it) => String(it.status).toLowerCase() === String(status).toLowerCase());
    }
    if (category && category !== 'All') {
      list = list.filter((it) => String(it.category).toLowerCase().includes(String(category).toLowerCase()));
    }
    if (search) {
      const q = String(search).trim().toLowerCase();
      list = list.filter(
        (it) =>
          (it.userName && it.userName.toLowerCase().includes(q)) ||
          (it.userPhone && it.userPhone.toLowerCase().includes(q)) ||
          (it.userEmail && it.userEmail.toLowerCase().includes(q)) ||
          (it.message && it.message.toLowerCase().includes(q)) ||
          (it.category && it.category.toLowerCase().includes(q))
      );
    }

    // Sort newest first by time
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const totalSubmissions = list.length;
    const suggestionsCount = list.filter((it) => it.type === 'suggestion').length;
    const feedbacksCount = list.filter((it) => it.type === 'feedback').length;
    const newCount = list.filter((it) => it.status === 'New').length;
    const reviewedCount = list.filter((it) => it.status === 'Reviewed').length;
    const resolvedCount = list.filter((it) => it.status === 'Resolved').length;

    const ratedItems = list.filter((it) => typeof it.rating === 'number' && it.rating > 0);
    const avgRating = ratedItems.length > 0
      ? (ratedItems.reduce((acc, it) => acc + it.rating, 0) / ratedItems.length).toFixed(1)
      : '5.0';

    const metrics = {
      totalSubmissions,
      suggestionsCount,
      feedbacksCount,
      newCount,
      reviewedCount,
      resolvedCount,
      averageRating: avgRating,
    };

    sendSuccess(res, 200, 'Feedback & suggestions retrieved successfully', {
      metrics,
      feedbacks: list,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch feedbacks');
  }
}

/**
 * PATCH /api/v1/admin/feedback/:id
 * Admin updates review/resolved status or notes
 */
export async function updateAdminFeedbackStatus(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const { status, adminNotes } = req.body;

    let updated: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);
        const query = isObjectId ? { _id: id } : { _id: id };
        const updateDoc: any = {};
        if (status) updateDoc.status = status;
        if (adminNotes !== undefined) updateDoc.adminNotes = adminNotes;

        updated = await Feedback.findOneAndUpdate(query, { $set: updateDoc }, { new: true });
      } catch (dbErr) {
        console.warn('Update feedback in MongoDB error:', dbErr);
      }
    }

    const mem = inMemoryFeedbacks.get(id);
    if (mem) {
      if (status) mem.status = status;
      if (adminNotes !== undefined) mem.adminNotes = adminNotes;
      mem.updatedAt = new Date();
      inMemoryFeedbacks.set(id, mem);
      if (!updated) updated = mem;
    }

    sendSuccess(res, 200, 'Feedback status updated', updated || { id, status, adminNotes });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update feedback status');
  }
}
