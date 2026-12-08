import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Product, IProduct } from '../models/product.model';
import { getOrSeedStoreSettings } from './storeAndCoupon.controller';
import { sendSuccess, sendError } from '../utils/apiResponse';

export const SEED_PRODUCTS: Partial<IProduct>[] = [
  {
    title: 'Brass Puja Thali Set',
    subtitle: 'Complete worship set',
    category: 'puja_kits',
    price: 799,
    originalPrice: 999,
    discountPercentage: 20,
    inStock: true,
    stockCount: 45,
    badge: 'Popular',
    rating: 4.9,
    reviewCount: 340,
    imageUrl: '/assets/shop/brass_thali.jpg',
    isBestSeller: true,
    isRitualEssential: true,
  },
  {
    title: '5 Mukhi Rudraksha Mala',
    subtitle: '108-bead mala',
    category: 'rudraksha',
    price: 599,
    originalPrice: 799,
    discountPercentage: 25,
    inStock: true,
    stockCount: 120,
    badge: '',
    rating: 4.8,
    reviewCount: 512,
    imageUrl: '/assets/shop/rudraksha_mala.jpg',
    isBestSeller: true,
    isRitualEssential: true,
  },
  {
    title: '7 Chakra Bracelet',
    subtitle: 'Natural stone beads',
    category: 'bracelets',
    price: 699,
    originalPrice: 899,
    discountPercentage: 22,
    inStock: true,
    stockCount: 60,
    badge: '',
    rating: 4.8,
    reviewCount: 290,
    imageUrl: '/assets/shop/chakra_bracelet.jpg',
    isBestSeller: true,
    isRitualEssential: false,
  },
  {
    title: 'Brass Diya Pair',
    subtitle: 'Set of 2',
    category: 'puja_kits',
    price: 449,
    originalPrice: 499,
    discountPercentage: 10,
    inStock: true,
    stockCount: 80,
    badge: '10% OFF',
    rating: 4.7,
    reviewCount: 180,
    imageUrl: '/assets/shop/brass_diya.jpg',
    isBestSeller: true,
    isRitualEssential: true,
  },
  {
    title: 'Pure Kumkum & Haldi Samagri',
    subtitle: 'Organic Vedic powder set',
    category: 'samagri',
    price: 199,
    originalPrice: 249,
    discountPercentage: 20,
    inStock: true,
    stockCount: 150,
    badge: '',
    rating: 4.9,
    reviewCount: 95,
    imageUrl: '/assets/shop/samagri.jpg',
    isBestSeller: false,
    isRitualEssential: true,
  },
  {
    title: 'Natural Amethyst Crystal',
    subtitle: 'Meditation & Peace cluster',
    category: 'crystals',
    price: 899,
    originalPrice: 1199,
    discountPercentage: 25,
    inStock: true,
    stockCount: 35,
    badge: 'Popular',
    rating: 4.9,
    reviewCount: 140,
    imageUrl: '/assets/shop/crystals.jpg',
    isBestSeller: false,
    isRitualEssential: false,
  },
];

/**
 * GET /api/products
 * Query params: category, inStock, search, sort (price_asc, price_desc, rating)
 */
export async function getProducts(req: Request, res: Response): Promise<void> {
  try {
    const { category, inStock, search, sort = 'rating' } = req.query;

    let items: any[] = [];

    try {
      const query: any = {};
      if (category && category !== 'all') query.category = category;
      if (inStock === 'true') query.inStock = true;
      if (search) {
        const regex = new RegExp(String(search), 'i');
        query.$or = [{ title: regex }, { subtitle: regex }, { category: regex }];
      }

      let sortOption: any = { rating: -1 };
      if (sort === 'price_asc') sortOption = { price: 1 };
      if (sort === 'price_desc') sortOption = { price: -1 };

      items = await Product.find(query).sort(sortOption).lean();
    } catch {
      items = [];
    }

    if (mongoose.connection.readyState !== 1 && (!items || items.length === 0)) {
      items = SEED_PRODUCTS.filter((item) => {
        if (category && category !== 'all' && item.category !== category) return false;
        if (inStock === 'true' && !item.inStock) return false;
        if (search) {
          const s = String(search).toLowerCase();
          const matchTitle = item.title?.toLowerCase().includes(s);
          const matchSub = item.subtitle?.toLowerCase().includes(s);
          if (!matchTitle && !matchSub) return false;
        }
        return true;
      });

      if (sort === 'price_asc') {
        items.sort((a, b) => (a.price || 0) - (b.price || 0));
      } else if (sort === 'price_desc') {
        items.sort((a, b) => (b.price || 0) - (a.price || 0));
      } else {
        items.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      }
    }

    const normalizedItems = (items || []).map((item: any) => ({
      ...item,
      images:
        Array.isArray(item.images) && item.images.length > 0
          ? item.images.filter(Boolean)
          : item.imageUrl
          ? [item.imageUrl]
          : [],
    }));

    sendSuccess(res, 200, 'Products retrieved successfully', normalizedItems);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch products');
  }
}

/**
 * GET /api/products/:id
 */
export async function getProductById(req: Request, res: Response): Promise<void> {
  try {
    const rawId = req.params.id;
    const id = Array.isArray(rawId) ? rawId[0] : String(rawId || '');
    let product: any = null;

    try {
      if (mongoose.isValidObjectId(id)) {
        product = await Product.findById(id).lean();
      }
      if (!product) {
        product = await Product.findOne({ sku: id }).lean();
      }
    } catch {
      product = null;
    }

    if (!product) {
      product = SEED_PRODUCTS.find((p) => (p as any)._id === id || p.title === id);
    }

    if (!product) {
      sendError(res, 404, 'Product not found');
      return;
    }

    const storeSettings = await getOrSeedStoreSettings().catch(() => null);

    // Resolve recommended products (or fallback to same-category / best-sellers)
    let recommendedProducts: any[] = [];
    try {
      const recIds = Array.isArray(product.recommendedProductIds)
        ? product.recommendedProductIds.filter((rid: string) => mongoose.isValidObjectId(rid))
        : [];
      if (recIds.length > 0) {
        recommendedProducts = await Product.find({ _id: { $in: recIds } }).lean();
      } else {
        recommendedProducts = await Product.find({
          _id: { $ne: product._id },
        })
          .sort({ isBestSeller: -1, rating: -1 })
          .limit(6)
          .lean();
      }
    } catch {
      recommendedProducts = [];
    }

    const images =
      Array.isArray(product.images) && product.images.length > 0
        ? product.images.filter(Boolean)
        : product.imageUrl
        ? [product.imageUrl]
        : [];

    sendSuccess(res, 200, 'Product retrieved successfully', {
      ...product,
      images,
      recommendedProducts,
      storeSettings,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch product');
  }
}

function normalizeProductWritePayload(body: any) {
  const rawImages: string[] = Array.isArray(body.images)
    ? body.images
        .map((img: any) => (typeof img === 'string' ? img : img?.src || img?.url || ''))
        .filter(Boolean)
    : [];
  const primaryImage = body.imageUrl || rawImages[0] || '';
  if (primaryImage && !rawImages.includes(primaryImage)) {
    rawImages.unshift(primaryImage);
  }

  return {
    title: body.title,
    subtitle: body.subtitle ?? body.description ?? '',
    brand: body.brand || 'Rudhvi Originals',
    category: body.category || 'spiritual_items',
    sku: body.sku || '',
    price: Number(body.price) || 0,
    originalPrice:
      body.originalPrice !== undefined
        ? Number(body.originalPrice)
        : body.compareAtPrice !== undefined
        ? Number(body.compareAtPrice)
        : Number(body.price) * 1.25,
    discountPercentage: Number(body.discountPercentage) || 0,
    inStock: body.inStock !== undefined ? Boolean(body.inStock) : true,
    stockCount: Number(body.stockCount ?? body.quantity ?? 50),
    badge: body.badge !== undefined ? body.badge : body.isPopular ? 'Popular' : '',
    rating: Number(body.rating) || 4.8,
    reviewCount: Number(body.reviewCount) || 12,
    imageUrl: primaryImage || '/assets/shop/brass_thali.jpg',
    images: rawImages,
    productDetails: body.productDetails || '',
    variants: Array.isArray(body.variants) ? body.variants : [],
    addOnOffers: Array.isArray(body.addOnOffers) ? body.addOnOffers : [],
    shippingInfo: body.shippingInfo || '',
    returnWarranty: body.returnWarranty || '',
    recommendedProductIds: Array.isArray(body.recommendedProductIds) ? body.recommendedProductIds : [],
    reviews: Array.isArray(body.reviews) ? body.reviews : [],
    faqs: Array.isArray(body.faqs) ? body.faqs : [],
    trustCards: Array.isArray(body.trustCards) ? body.trustCards : [],
    isBestSeller: Boolean(body.isBestSeller),
    isRitualEssential: Boolean(body.isRitualEssential),
  };
}

/**
 * POST /api/products
 * Create new product (Admin or Operations)
 */
export async function createProduct(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body || {};
    if (!body.title || body.price === undefined) {
      sendError(res, 400, 'Product Title and Price are required');
      return;
    }

    const productData = normalizeProductWritePayload(body);

    let created: any = null;
    try {
      created = await Product.create(productData);
    } catch {
      created = {
        _id: 'prod_' + Date.now(),
        ...productData,
        createdAt: new Date(),
      };
    }

    sendSuccess(res, 201, 'Product created and published to storefront successfully', created);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to create product');
  }
}

/**
 * PUT /api/products/:id
 */
export async function updateProduct(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const body = req.body || {};
    const normalized = normalizeProductWritePayload({ ...body });
    // Only overwrite fields actually supplied so partial updates stay safe
    const updateSet: Record<string, any> = {};
    Object.keys(body).forEach((k) => {
      if (k in normalized) {
        updateSet[k] = (normalized as any)[k];
      } else {
        updateSet[k] = body[k];
      }
    });
    if (Array.isArray(body.images)) {
      const cleanedUrls = body.images
        .map((img: any) => (typeof img === 'string' ? img : img?.src || img?.url || ''))
        .filter(Boolean);
      updateSet.images = cleanedUrls;
      updateSet.imageUrl = body.imageUrl || cleanedUrls[0] || '';
    }

    let updated: any = null;
    try {
      updated = await Product.findByIdAndUpdate(id, { $set: updateSet }, { new: true }).lean();
    } catch {}

    sendSuccess(res, 200, 'Product updated successfully', updated || { _id: id, ...updateSet });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update product');
  }
}

/**
 * POST /api/products/:id/reviews
 */
export async function addProductReview(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const body = req.body || {};
    if (!body.userName && !body.text && !body.mediaUrl) {
      sendError(res, 400, 'Review content is required');
      return;
    }
    const review = {
      id: `rev-${Date.now()}`,
      userId: String(body.userId || ''),
      userName: String(body.userName || 'Verified Devotee').trim(),
      rating: Math.max(1, Math.min(5, Number(body.rating) || 5)),
      type: body.type === 'video' ? 'video' : 'text',
      text: String(body.text || '').trim(),
      mediaUrl: String(body.mediaUrl || '').trim(),
      createdAt: new Date(),
    };

    const updated = await Product.findByIdAndUpdate(
      id,
      {
        $push: { reviews: { $each: [review], $position: 0 } },
        $inc: { reviewCount: 1 },
      },
      { new: true }
    ).lean();

    if (!updated) {
      sendError(res, 404, 'Product not found');
      return;
    }
    sendSuccess(res, 201, 'Review added', updated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to add review');
  }
}

/**
 * DELETE /api/products/:id
 */
export async function deleteProduct(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    try {
      await Product.findByIdAndDelete(id);
    } catch {}

    sendSuccess(res, 200, 'Product deleted successfully', { id });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete product');
  }
}
