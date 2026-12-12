import { Request, Response } from 'express';
import mongoose from 'mongoose';
import {
  StoreCategory,
  DEFAULT_STORE_CATEGORIES,
  StoreCategorySection,
} from '../models/storeCategory.model';
import { Product } from '../models/product.model';
import { sendSuccess, sendError } from '../utils/apiResponse';

function slugifyCategory(input: string): string {
  const cleaned = String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || `category_${Date.now()}`;
}

function prettifySlug(slug: string): string {
  return String(slug || '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function inferStoreTypeFromSlug(slug: string): StoreCategorySection {
  if (/rudraksha|bracelet|crystal|gemstone|yantra|book|idol|mala/i.test(slug)) {
    return 'spiritual_store';
  }
  return 'puja_samagri';
}

export async function ensureStoreCategoriesSeeded(): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;
  try {
    const count = await StoreCategory.countDocuments();
    if (count === 0) {
      await StoreCategory.insertMany(DEFAULT_STORE_CATEGORIES, { ordered: false }).catch(() => {});
    }

    // Also register any product.category values already in DB that don't yet have a StoreCategory doc
    const existingCats = await StoreCategory.find({}, { slug: 1 }).lean();
    const existingSlugs = new Set(existingCats.map((c: any) => String(c.slug).toLowerCase()));
    const productCats = await Product.distinct('category').catch(() => []);
    const missingDocs: any[] = [];
    let nextOrder = existingCats.length + 1;

    for (const rawCat of productCats || []) {
      const rawStr = String(rawCat || '').trim();
      if (!rawStr) continue;
      const slug = slugifyCategory(rawStr);
      if (existingSlugs.has(slug) || existingSlugs.has(rawStr.toLowerCase())) continue;
      existingSlugs.add(slug);
      missingDocs.push({
        name: prettifySlug(rawStr),
        slug,
        imageUrl: '/assets/shop/brass_thali.jpg',
        storeType: inferStoreTypeFromSlug(slug),
        sortOrder: nextOrder++,
        active: true,
        showInApp: true,
      });
    }
    if (missingDocs.length > 0) {
      await StoreCategory.insertMany(missingDocs, { ordered: false }).catch(() => {});
    }
  } catch {
    // Non-fatal seed sync
  }
}

export async function getPublicStoreCategories(req: Request, res: Response): Promise<void> {
  try {
    await ensureStoreCategoriesSeeded();
    const includeHidden = req.query.includeHidden === 'true';
    const storeTypeParam = String(req.query.storeType || '').trim();

    let categories: any[] = [];
    let products: any[] = [];
    if (mongoose.connection.readyState === 1) {
      const query: any = includeHidden ? {} : { active: true, showInApp: { $ne: false } };
      if (storeTypeParam === 'puja_samagri' || storeTypeParam === 'spiritual_store') {
        query.storeType = { $in: [storeTypeParam, 'both'] };
      }
      [categories, products] = await Promise.all([
        StoreCategory.find(query).sort({ sortOrder: 1, name: 1 }).lean(),
        Product.find({}, { category: 1, imageUrl: 1, storeType: 1 }).lean(),
      ]);
    } else {
      categories = DEFAULT_STORE_CATEGORIES.filter((c) => {
        if (!includeHidden && (!c.active || !c.showInApp)) return false;
        if (
          (storeTypeParam === 'puja_samagri' || storeTypeParam === 'spiritual_store') &&
          c.storeType !== storeTypeParam &&
          c.storeType !== 'both'
        ) {
          return false;
        }
        return true;
      });
    }

    const countBySlug = new Map<string, number>();
    const fallbackImgBySlug = new Map<string, string>();
    for (const prod of products) {
      const slug = slugifyCategory(prod.category);
      countBySlug.set(slug, (countBySlug.get(slug) || 0) + 1);
      if (!fallbackImgBySlug.has(slug) && prod.imageUrl) {
        fallbackImgBySlug.set(slug, prod.imageUrl);
      }
    }

    const enriched = categories.map((c: any) => ({
      ...c,
      productCount: countBySlug.get(String(c.slug).toLowerCase()) || 0,
      imageUrl: c.imageUrl || fallbackImgBySlug.get(String(c.slug).toLowerCase()) || '/assets/shop/brass_thali.jpg',
    }));

    sendSuccess(res, 200, 'Store categories retrieved', enriched);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to load store categories');
  }
}

export async function listAdminStoreCategories(_req: Request, res: Response): Promise<void> {
  try {
    await ensureStoreCategoriesSeeded();
    const [categories, products] = await Promise.all([
      StoreCategory.find().sort({ sortOrder: 1, name: 1 }).lean(),
      Product.find({}, { _id: 1, title: 1, sku: 1, price: 1, imageUrl: 1, category: 1, inStock: 1, stockCount: 1, storeType: 1 })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const productsBySlug = new Map<string, any[]>();
    for (const p of products) {
      const slug = slugifyCategory(p.category);
      const list = productsBySlug.get(slug) || [];
      list.push(p);
      productsBySlug.set(slug, list);
    }

    const result = categories.map((cat: any) => {
      const catProducts = productsBySlug.get(String(cat.slug).toLowerCase()) || [];
      return {
        ...cat,
        productCount: catProducts.length,
        products: catProducts,
      };
    });

    sendSuccess(res, 200, 'Admin store categories retrieved', {
      categories: result,
      allProducts: products,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch admin store categories');
  }
}

export async function createStoreCategory(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    if (!name) {
      sendError(res, 400, 'Category name is required');
      return;
    }

    const slug = slugifyCategory(body.slug || name);
    const existing = await StoreCategory.findOne({ slug }).lean();
    if (existing) {
      sendError(res, 409, `A category with slug "${slug}" already exists.`);
      return;
    }

    const storeType: StoreCategorySection =
      body.storeType === 'puja_samagri' || body.storeType === 'spiritual_store' || body.storeType === 'both'
        ? body.storeType
        : inferStoreTypeFromSlug(slug);

    const created = await StoreCategory.create({
      name,
      slug,
      imageUrl: String(body.imageUrl || '/assets/shop/brass_thali.jpg').trim(),
      storeType,
      sortOrder: Number(body.sortOrder ?? 0),
      active: body.active !== false,
      showInApp: body.showInApp !== false,
    });

    if (Array.isArray(body.productIds) && body.productIds.length > 0) {
      const validIds = body.productIds.filter((id: string) => mongoose.isValidObjectId(id));
      if (validIds.length > 0) {
        const productStoreUpdate =
          storeType === 'puja_samagri' || storeType === 'spiritual_store' ? { storeType } : {};
        await Product.updateMany(
          { _id: { $in: validIds } },
          { $set: { category: slug, ...productStoreUpdate } }
        );
      }
    }

    sendSuccess(res, 201, 'Category created successfully', created);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to create category');
  }
}

export async function updateStoreCategory(req: Request, res: Response): Promise<void> {
  try {
    const rawId = req.params.id;
    const id = Array.isArray(rawId) ? rawId[0] : String(rawId || '');
    const body = req.body || {};

    const existing = await StoreCategory.findById(id).lean();
    if (!existing) {
      sendError(res, 404, 'Category not found');
      return;
    }

    const updateSet: Record<string, any> = {};
    if (body.name !== undefined) {
      const trimmed = String(body.name || '').trim();
      if (!trimmed) {
        sendError(res, 400, 'Category name cannot be empty');
        return;
      }
      updateSet.name = trimmed;
    }
    if (body.imageUrl !== undefined) {
      updateSet.imageUrl = String(body.imageUrl || '').trim() || '/assets/shop/brass_thali.jpg';
    }
    if (
      body.storeType === 'puja_samagri' ||
      body.storeType === 'spiritual_store' ||
      body.storeType === 'both'
    ) {
      updateSet.storeType = body.storeType;
    }
    if (body.sortOrder !== undefined) {
      updateSet.sortOrder = Number(body.sortOrder) || 0;
    }
    if (body.active !== undefined) {
      updateSet.active = Boolean(body.active);
    }
    if (body.showInApp !== undefined) {
      updateSet.showInApp = Boolean(body.showInApp);
    }

    const updated = await StoreCategory.findByIdAndUpdate(
      id,
      { $set: updateSet },
      { new: true }
    ).lean();

    sendSuccess(res, 200, 'Category updated successfully', updated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update category');
  }
}

export async function updateStoreCategoryProducts(req: Request, res: Response): Promise<void> {
  try {
    const rawId = req.params.id;
    const id = Array.isArray(rawId) ? rawId[0] : String(rawId || '');
    const body = req.body || {};

    const categoryDoc = await StoreCategory.findById(id).lean();
    if (!categoryDoc) {
      sendError(res, 404, 'Category not found');
      return;
    }

    const selectedIds: string[] = Array.isArray(body.productIds)
      ? body.productIds.map(String).filter((pid: string) => mongoose.isValidObjectId(pid))
      : [];
    const fallbackSlug =
      String(body.fallbackCategory || '').trim() ||
      (categoryDoc.storeType === 'puja_samagri' ? 'samagri' : 'rudraksha');

    // Assign selected products to this category
    if (selectedIds.length > 0) {
      const storeTypePatch =
        categoryDoc.storeType === 'puja_samagri' || categoryDoc.storeType === 'spiritual_store'
          ? { storeType: categoryDoc.storeType }
          : {};
      await Product.updateMany(
        { _id: { $in: selectedIds } },
        { $set: { category: categoryDoc.slug, ...storeTypePatch } }
      );
    }

    // Move previously assigned products that were unchecked to fallbackSlug (if different)
    if (fallbackSlug !== categoryDoc.slug) {
      await Product.updateMany(
        {
          category: { $in: [categoryDoc.slug, categoryDoc.name] },
          ...(selectedIds.length > 0 ? { _id: { $nin: selectedIds } } : {}),
        },
        { $set: { category: fallbackSlug } }
      );
    }

    // Apply optional inline product updates (e.g., quick title/price/stock edits)
    if (Array.isArray(body.productUpdates)) {
      for (const pu of body.productUpdates) {
        const pid = String(pu?.id || pu?._id || '');
        if (!mongoose.isValidObjectId(pid)) continue;
        const patch: Record<string, any> = {};
        if (pu.title !== undefined && String(pu.title).trim()) patch.title = String(pu.title).trim();
        if (pu.price !== undefined && Number.isFinite(Number(pu.price))) patch.price = Number(pu.price);
        if (pu.inStock !== undefined) patch.inStock = Boolean(pu.inStock);
        if (pu.stockCount !== undefined && Number.isFinite(Number(pu.stockCount))) {
          patch.stockCount = Math.max(0, Number(pu.stockCount));
        }
        if (Object.keys(patch).length > 0) {
          await Product.findByIdAndUpdate(pid, { $set: patch });
        }
      }
    }

    const updatedProducts = await Product.find({ category: categoryDoc.slug }).lean();
    sendSuccess(res, 200, 'Category products updated successfully', {
      category: categoryDoc,
      products: updatedProducts,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update category products');
  }
}

export async function deleteStoreCategory(req: Request, res: Response): Promise<void> {
  try {
    const rawId = req.params.id;
    const id = Array.isArray(rawId) ? rawId[0] : String(rawId || '');

    const existing = await StoreCategory.findById(id).lean();
    if (!existing) {
      sendError(res, 404, 'Category not found');
      return;
    }

    const fallbackSlug = existing.storeType === 'puja_samagri' ? 'samagri' : 'rudraksha';
    if (fallbackSlug !== existing.slug) {
      await Product.updateMany(
        { category: existing.slug },
        { $set: { category: fallbackSlug } }
      ).catch(() => {});
    }

    await StoreCategory.findByIdAndDelete(id);
    sendSuccess(res, 200, 'Category deleted successfully', { id });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete category');
  }
}

