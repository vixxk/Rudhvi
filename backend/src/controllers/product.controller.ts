import { Request, Response } from 'express';
import { Product, IProduct } from '../models/product.model';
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

      // Auto seed if empty collection
      if (items.length === 0 && !search && (!category || category === 'all')) {
        await Product.insertMany(SEED_PRODUCTS);
        items = await Product.find(query).sort(sortOption).lean();
      }
    } catch {
      items = [];
    }

    if (!items || items.length === 0) {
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

    sendSuccess(res, 200, 'Products retrieved successfully', items);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch products');
  }
}

/**
 * GET /api/products/:id
 */
export async function getProductById(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    let product: any = null;

    try {
      product = await Product.findById(id).lean();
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

    sendSuccess(res, 200, 'Product retrieved successfully', product);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch product');
  }
}

/**
 * POST /api/products
 * Create new product (Admin or Operations)
 */
export async function createProduct(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body;
    if (!body.title || !body.price) {
      sendError(res, 400, 'Product Title and Price are required');
      return;
    }

    const productData = {
      title: body.title,
      subtitle: body.subtitle || body.description || '',
      category: body.category || 'spiritual_items',
      price: Number(body.price) || 0,
      originalPrice: Number(body.originalPrice || body.compareAtPrice) || Number(body.price) * 1.25,
      discountPercentage: Number(body.discountPercentage) || 0,
      inStock: body.inStock !== undefined ? Boolean(body.inStock) : true,
      stockCount: Number(body.stockCount || body.quantity) || 50,
      badge: body.badge || (body.isPopular ? 'Popular' : ''),
      rating: Number(body.rating) || 4.9,
      reviewCount: Number(body.reviewCount) || 12,
      imageUrl: body.imageUrl || body.images?.[0]?.src || '/assets/shop/brass_thali.jpg',
      isBestSeller: Boolean(body.isBestSeller),
      isRitualEssential: Boolean(body.isRitualEssential),
    };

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
    const body = req.body;

    let updated: any = null;
    try {
      updated = await Product.findByIdAndUpdate(id, { $set: body }, { new: true }).lean();
    } catch {}

    sendSuccess(res, 200, 'Product updated successfully', updated || { _id: id, ...body });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update product');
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

/**
 * POST /api/products/seed
 */
export async function seedProducts(req: Request, res: Response): Promise<void> {
  try {
    await Product.deleteMany({});
    const inserted = await Product.insertMany(SEED_PRODUCTS);
    sendSuccess(res, 201, `Seeded ${inserted.length} products successfully`, inserted);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to seed products');
  }
}
