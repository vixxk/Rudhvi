import { Request, Response } from 'express';
import { Order } from '../models/order.model';
import { Product } from '../models/product.model';
import { Cart } from '../models/cart.model';
import { evaluateCoupon, recordCouponRedemption } from '../services/couponEngine.service';
import Notification from '../models/notification.model';
import PushService from '../services/pushService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export const inMemoryOrders = new Map<string, any>();

export async function createOrder(req: Request, res: Response): Promise<void> {
  try {
    const data = req.body;
    const orderId = 'RPR-' + Math.floor(100000 + Math.random() * 900000);

    const items = Array.isArray(data.items) ? data.items : [];
    const subtotal = Number(data.subtotal) || items.reduce((acc: number, it: any) => acc + (it.price * it.quantity), 0);
    let deliveryFee = data.deliveryFee !== undefined ? Number(data.deliveryFee) : (subtotal >= 499 ? 0 : 49);
    let discount = Number(data.discount) || 0;
    const couponCode = String(data.couponCode || '').trim().toUpperCase();
    const orderItems = [...items];

    if (couponCode) {
      const couponEval = await evaluateCoupon({
        code: couponCode,
        contextType: 'store',
        items: items.map((it: any) => ({
          id: String(it.productId || it.id || ''),
          title: it.title,
          category: it.category,
          price: Number(it.price || 0),
          quantity: Number(it.quantity || 1),
        })),
        subtotal,
        shippingFee: deliveryFee,
        userId: data.userId,
        userPhone: data.customerPhone,
      });

      if (!couponEval.valid) {
        sendError(res, 400, couponEval.reasonMessage || 'Coupon is invalid');
        return;
      }

      if (couponEval.freeShipping) {
        deliveryFee = 0;
        discount = 0;
      } else {
        discount = couponEval.discountAmount;
      }

      if (couponEval.freeItems && couponEval.freeItems.length > 0) {
        couponEval.freeItems.forEach((fi) => {
          orderItems.push({
            productId: fi.productId,
            title: fi.title,
            price: 0,
            quantity: fi.quantity,
            imageUrl: fi.imageUrl || '',
            isFreeGift: true,
          });
        });
      }
    }

    const totalAmount = Math.max(0, subtotal + deliveryFee - discount);

    const orderPayload = {
      orderId,
      userId: data.userId || 'default_user',
      customerName: data.customerName || 'Devotee Customer',
      customerPhone: data.customerPhone || '+91 98765 43210',
      customerEmail: data.customerEmail || '',
      shippingAddress: data.shippingAddress || {
        city: 'Varanasi',
        state: 'Uttar Pradesh',
        pincode: '221001',
        country: 'India',
      },
      items: orderItems,
      subtotal,
      discount,
      couponCode,
      deliveryFee,
      totalAmount,
      paymentStatus: data.paymentStatus || 'Paid',
      paymentMethod: data.paymentMethod || 'UPI',
      fulfilmentStatus: 'Packing',
      awbTracking: data.awbTracking || '',
      courierPartner: data.courierPartner || '',
      notes: data.notes || 'Items energized with Vedic mantras prior to dispatch.',
    };

    let saved: any = null;
    try {
      saved = await Order.create(orderPayload);

      // Deduct stock for each purchased product
      for (const item of items) {
        if (item.productId) {
          await Product.findByIdAndUpdate(item.productId, {
            $inc: { stockCount: -item.quantity },
          }).catch(() => null);
        }
      }

      // Mark user's unconverted cart(s) as converted to order
      if (orderPayload.userId) {
        const rawPhone = String(orderPayload.customerPhone || '').replace(/\D/g, '');
        const last10 = rawPhone.length >= 10 ? rawPhone.slice(-10) : '';
        const cartMatchOr: any[] = [{ userId: orderPayload.userId }];
        if (last10) {
          cartMatchOr.push({ customerPhone: new RegExp(`${last10}$`) });
        }
        await Cart.updateMany(
          { $or: cartMatchOr, convertedToOrder: false },
          {
            $set: {
              convertedToOrder: true,
              convertedOrderId: orderId,
              status: 'converted',
              abandonedAt: null,
              updatedAt: new Date(),
            },
          }
        ).catch(() => null);
      }
    } catch {
      saved = {
        _id: 'mock_order_' + Date.now(),
        ...orderPayload,
        createdAt: new Date(),
      };
    }

    inMemoryOrders.set(orderId, saved);

    if (couponCode) {
      await recordCouponRedemption({
        code: couponCode,
        userId: orderPayload.userId,
        userPhone: orderPayload.customerPhone,
        orderId,
      });
    }

    if (orderPayload.userId && orderPayload.userId !== 'default_user') {
      const orderTitle = 'Sacred Order Placed! 🙏';
      const orderMsg = `Your order #${orderId} (₹${totalAmount}) has been confirmed and is being prepared.`;
      await Notification.create({
        notificationId: `NOTIF_ORDER_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        userId: orderPayload.userId,
        title: orderTitle,
        message: orderMsg,
        type: 'order',
        isRead: false,
        actionRoute: 'my_orders',
        actionParams: {
          orderId,
          rawOrderId: (saved as any)?._id?.toString(),
        },
        iconName: 'bag-check-outline',
        iconColor: '#EA580C',
      }).catch(() => null);

      PushService.sendPushNotification(orderPayload.userId, {
        title: orderTitle,
        body: orderMsg,
        data: {
          type: 'order_created',
          actionRoute: 'my_orders',
          orderId,
          rawOrderId: (saved as any)?._id?.toString(),
        },
      }).catch(() => null);
    }

    sendSuccess(res, 201, 'Sacred order placed successfully', saved);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to create order');
  }
}

export async function getUserOrders(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    const rawPhone = typeof req.query.phone === 'string' ? req.query.phone.replace(/\D/g, '') : '';
    const last10Phone = rawPhone.length >= 10 ? rawPhone.slice(-10) : rawPhone;
    let orders: any[] = [];

    try {
      const orConditions: any[] = [{ userId }];
      if (last10Phone) {
        orConditions.push({ customerPhone: new RegExp(`${last10Phone}$`) });
      }
      orders = await Order.find({ $or: orConditions }).sort({ createdAt: -1 }).lean();
    } catch {
      orders = Array.from(inMemoryOrders.values())
        .filter((o) => o.userId === userId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    sendSuccess(res, 200, 'Orders retrieved successfully', orders);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch user orders');
  }
}

export async function getOrderById(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    let order: any = null;

    try {
      order = await Order.findOne({ $or: [{ orderId: id }, { _id: id }] }).lean();
    } catch {
      order = null;
    }

    if (!order) {
      sendError(res, 404, 'Order not found');
      return;
    }

    sendSuccess(res, 200, 'Order retrieved successfully', order);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch order');
  }
}

export async function updateOrderStatus(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { fulfilmentStatus, paymentStatus, awbTracking, courierPartner } = req.body;

    const updates: any = {};
    if (fulfilmentStatus) updates.fulfilmentStatus = fulfilmentStatus;
    if (paymentStatus) updates.paymentStatus = paymentStatus;
    if (awbTracking) updates.awbTracking = awbTracking;
    if (courierPartner) updates.courierPartner = courierPartner;

    let updated: any = null;
    try {
      updated = await Order.findOneAndUpdate(
        { $or: [{ orderId: id }, { _id: id }] },
        { $set: updates },
        { new: true }
      ).lean();
    } catch {}

    sendSuccess(res, 200, 'Order status updated successfully', updated || { id, ...updates });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update order status');
  }
}

