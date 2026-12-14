import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { getS3ImageUrl } from '../utils/s3';
import {
  createAdminProduct,
  updateAdminProduct,
  getAdminProductById,
  getProducts,
  getStoreCategoriesApi,
  createAdminStoreCategoryApi,
  IStoreCategoryRecord,
} from '../api/client';
import { RichTextEditor } from './common/RichTextEditor';
import { uploadAdminMedia, reorderArrayItem } from './pujaModule/mediaHelper';
import { FormViewSkeleton } from './common/Skeleton';
import { useUnsavedChangesReporter } from './common/UnsavedChangesContext';
import { AdminVideoPreviewModal } from './common/AdminVideoPreview';

interface AddProductDetailsViewProps {
  storeType?: 'puja_samagri' | 'spiritual_store';
  onBack?: () => void;
  onSave?: (product: any) => void;
}

export const AddProductDetailsView: React.FC<AddProductDetailsViewProps> = ({
  storeType = 'spiritual_store',
  onBack,
  onSave,
}) => {
  const location = useLocation();
  const { id: routeProductId } = useParams<{ id?: string }>();
  const stateProduct = (location.state as any)?.product || null;
  const editProductId = routeProductId || stateProduct?._id || stateProduct?.id || null;
  const isEditMode = Boolean(editProductId);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [previewReviewVideo, setPreviewReviewVideo] = useState<{ url: string; title?: string } | null>(null);
  const isSamagri = storeType === 'puja_samagri';

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoReviewInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const generateSKU = (catName?: string, isSam?: boolean) => {
    const prefix = isSam ? 'RD-PS' : 'RD-SS';
    const catCode =
      (catName || '')
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 3) || 'ITM';
    const randomNum = Math.floor(100 + Math.random() * 900);
    return `${prefix}-${catCode}-${randomNum}`;
  };

  // Core Form States
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState(isSamagri ? 'samagri' : 'rudraksha');
  const [storeCategories, setStoreCategories] = useState<IStoreCategoryRecord[]>([]);
  const [showNewCategoryBox, setShowNewCategoryBox] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryImageUrl, setNewCategoryImageUrl] = useState('');
  const [uploadingNewCatImage, setUploadingNewCatImage] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [sku, setSku] = useState(() =>
    generateSKU(isSamagri ? 'samagri' : 'rudraksha', isSamagri)
  );
  const [brand, setBrand] = useState('Rudhvi Originals');
  const [description, setDescription] = useState('');
  const [productDetails, setProductDetails] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [compareAtPrice, setCompareAtPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('');
  const [availability, setAvailability] = useState('In Stock');
  const [shippingInfo, setShippingInfo] = useState('');
  const [returnWarranty, setReturnWarranty] = useState('');
  const [showOnStorefront, setShowOnStorefront] = useState(true);

  // Gallery images (used for Banner image slider #10 + thumbnail)
  const [images, setImages] = useState<
    Array<{ id: string; src: string; s3Key?: string; label: string; isPrimary: boolean }>
  >([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadingVariantIdx, setUploadingVariantIdx] = useState<number | null>(null);
  const [uploadingAddOnIdx, setUploadingAddOnIdx] = useState<number | null>(null);

  const normalizeGalleryImages = (
    list: Array<{ id: string; src: string; s3Key?: string; label: string; isPrimary: boolean }>
  ) =>
    list.map((img, idx) => ({
      ...img,
      label: idx === 0 ? 'Main - Front' : `Gallery Image ${idx + 1}`,
      isPrimary: idx === 0,
    }));

  // Extended PDP sections (Spec 3.1)
  const [allStoreProducts, setAllStoreProducts] = useState<any[]>([]);
  const [variants, setVariants] = useState<any[]>([]);
  const [addOnOffers, setAddOnOffers] = useState<any[]>([]);
  const [recommendedProductIds, setRecommendedProductIds] = useState<string[]>([]);
  const [recCategoryFilter, setRecCategoryFilter] = useState<string>('all');
  const [recSearchQuery, setRecSearchQuery] = useState<string>('');
  const [imageUrlInput, setImageUrlInput] = useState<string>('');
  const [reviews, setReviews] = useState<any[]>([]);
  const [faqs, setFaqs] = useState<any[]>([]);

  // Modal / submit states
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingVideoRev, setUploadingVideoRev] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        setIsLoading(true);
        const [allProdsRes, catsRes, detailRes] = await Promise.all([
          getProducts().catch(() => ({ data: [] })),
          getStoreCategoriesApi(true).catch(() => ({ data: [] })),
          editProductId ? getAdminProductById(editProductId).catch(() => null) : Promise.resolve(null),
        ]);
        if (!active) return;

        const allProds = Array.isArray(allProdsRes?.data) ? allProdsRes.data : [];
        setAllStoreProducts(allProds.filter((p: any) => String(p._id) !== String(editProductId)));

        const loadedCats: IStoreCategoryRecord[] = Array.isArray(catsRes?.data) ? catsRes.data : [];
        setStoreCategories(loadedCats);

        const data = detailRes?.data || stateProduct;
        if (data && isEditMode) {
          setProductName(data.title || data.name || '');
          const rawCat = String(data.category || '').trim();
          const matchedCat = loadedCats.find(
            (c) =>
              c.slug.toLowerCase() === rawCat.toLowerCase() ||
              c.name.toLowerCase() === rawCat.toLowerCase()
          );
          setCategory(matchedCat?.slug || rawCat || (isSamagri ? 'samagri' : 'rudraksha'));
          setSku(data.sku || generateSKU(data.category, isSamagri));
          setBrand(data.brand || 'Rudhvi Originals');
          setDescription(data.subtitle || '');
          setProductDetails(data.productDetails || '');
          setSellingPrice(data.price !== undefined && data.price !== null ? String(data.price) : '');
          setCompareAtPrice(
            data.originalPrice !== undefined && data.originalPrice !== null
              ? String(data.originalPrice)
              : ''
          );
          setQuantity(
            data.stockCount !== undefined && data.stockCount !== null
              ? String(data.stockCount)
              : data.stock !== undefined && data.stock !== null
              ? String(data.stock)
              : '50'
          );
          setAvailability(data.inStock === false ? 'Out of Stock' : 'In Stock');
          setShippingInfo(data.shippingInfo || '');
          setReturnWarranty(data.returnWarranty || '');
          setShowOnStorefront(data.isBestSeller !== false);
          setVariants(
            Array.isArray(data.variants)
              ? data.variants.map((v: any, idx: number) => ({
                  ...v,
                  id: v.id || `var-${idx}-${Date.now()}`,
                }))
              : []
          );
          setAddOnOffers(
            Array.isArray(data.addOnOffers)
              ? data.addOnOffers.map((ao: any, idx: number) => ({
                  ...ao,
                  id: ao.id || `ao-${idx}-${Date.now()}`,
                }))
              : []
          );
          setRecommendedProductIds(
            Array.isArray(data.recommendedProductIds) ? data.recommendedProductIds.map(String) : []
          );
          setReviews(Array.isArray(data.reviews) ? data.reviews : []);
          setFaqs(Array.isArray(data.faqs) ? data.faqs : []);

          const rawImgs: string[] =
            Array.isArray(data.images) && data.images.length > 0
              ? data.images.filter(Boolean)
              : data.imageUrl || data.image
              ? [data.imageUrl || data.image]
              : [];
          setImages(
            normalizeGalleryImages(
              rawImgs.map((src, idx) => ({
                id: `img-${idx}-${Date.now()}`,
                src,
                label: idx === 0 ? 'Main - Front' : `Gallery Image ${idx + 1}`,
                isPrimary: idx === 0,
              }))
            )
          );
        } else if (loadedCats.length > 0) {
          const matchingDefault = loadedCats.find(
            (c) => c.storeType === storeType || c.storeType === 'both'
          );
          if (matchingDefault) {
            setCategory(matchingDefault.slug);
          }
        }
      } catch (err) {
        console.warn('Product editor init error:', err);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [editProductId, storeType]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|heic)$/i.test(f.name)
    );
    if (imageFiles.length === 0) {
      showToast('Please select valid image files (JPG, PNG, WebP).');
      return;
    }

    try {
      setUploadingImages(true);
      const uploaded: Array<{
        id: string;
        src: string;
        s3Key?: string;
        label: string;
        isPrimary: boolean;
      }> = [];
      for (let i = 0; i < imageFiles.length; i++) {
        const res = await uploadAdminMedia(imageFiles[i], 'products');
        uploaded.push({
          id: `prod-img-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          src: res.url,
          s3Key: res.key,
          label: `Gallery Image ${i + 1}`,
          isPrimary: false,
        });
      }
      setImages((prev) => normalizeGalleryImages([...prev, ...uploaded]));
      showToast(`${uploaded.length} product image(s) uploaded.`);
    } catch (err: any) {
      showToast(err?.message || 'Image upload failed');
    } finally {
      setUploadingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleUploadVariantImage = async (idx: number, file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|gif|heic)$/i.test(file.name)) {
      showToast('Please select a valid image file for the variant.');
      return;
    }
    try {
      setUploadingVariantIdx(idx);
      const res = await uploadAdminMedia(file, 'products');
      setVariants((prev) => {
        const next = [...prev];
        if (next[idx]) {
          next[idx] = { ...next[idx], imageUrl: res.url };
        }
        return next;
      });
      showToast('Variant image uploaded');
    } catch (err: any) {
      showToast(err?.message || 'Variant image upload failed');
    } finally {
      setUploadingVariantIdx(null);
    }
  };

  const handleUploadAddOnImage = async (idx: number, file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|gif|heic)$/i.test(file.name)) {
      showToast('Please select a valid image file for the add-on.');
      return;
    }
    try {
      setUploadingAddOnIdx(idx);
      const res = await uploadAdminMedia(file, 'products');
      setAddOnOffers((prev) => {
        const next = [...prev];
        if (next[idx]) {
          next[idx] = { ...next[idx], imageUrl: res.url };
        }
        return next;
      });
      showToast('Add-on image uploaded');
    } catch (err: any) {
      showToast(err?.message || 'Add-on image upload failed');
    } finally {
      setUploadingAddOnIdx(null);
    }
  };

  const handleUploadVideoReview = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingVideoRev(true);
      const res = await uploadAdminMedia(file, 'product-reviews');
      setReviews((prev) => [
        {
          id: `rev-${Date.now()}`,
          userName: 'Verified Buyer',
          rating: 5,
          type: 'video',
          text: '',
          mediaUrl: res.url,
        },
        ...prev,
      ]);
      showToast('Video review uploaded');
    } catch (err: any) {
      showToast(err?.message || 'Video upload failed');
    } finally {
      setUploadingVideoRev(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleCreateInlineCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      showToast('Enter a category name.');
      return;
    }
    try {
      setCreatingCategory(true);
      const res = await createAdminStoreCategoryApi({
        name: trimmed,
        imageUrl: newCategoryImageUrl.trim() || '/assets/shop/brass_thali.jpg',
        storeType,
        sortOrder: storeCategories.length + 1,
        active: true,
        showInApp: true,
      });
      const created: IStoreCategoryRecord = res?.data;
      if (created) {
        setStoreCategories((prev) =>
          prev.some((c) => c.slug === created.slug) ? prev : [...prev, created]
        );
        setCategory(created.slug);
        setNewCategoryName('');
        setNewCategoryImageUrl('');
        setShowNewCategoryBox(false);
        showToast(`Category "${created.name}" created and selected.`);
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to create category');
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleUploadNewCategoryImage = async (file?: File | null) => {
    if (!file) return;
    try {
      setUploadingNewCatImage(true);
      const res = await uploadAdminMedia(file, 'store-categories');
      setNewCategoryImageUrl(res.url);
      showToast('Category image uploaded.');
    } catch (err: any) {
      showToast(err?.message || 'Category image upload failed');
    } finally {
      setUploadingNewCatImage(false);
    }
  };

  const buildPayload = (isDraft: boolean) => {
    const orderedUrls = images.map((i) => i.src).filter(Boolean);
    const primaryCover = orderedUrls[0] || '/assets/shop/brass_thali.jpg';
    const priceNum = parseFloat(sellingPrice.replace(/,/g, '')) || 0;
    const origNum = parseFloat(compareAtPrice.replace(/,/g, '')) || priceNum;
    const parsedStock = parseInt(quantity, 10);

    return {
      title: productName.trim() || 'Untitled Product',
      subtitle: description.trim(),
      brand: brand.trim() || 'Rudhvi Originals',
      category: category.trim().toLowerCase().replace(/\s+/g, '_') || 'samagri',
      storeType,
      sku: sku.trim(),
      price: priceNum,
      originalPrice: origNum,
      discountPercentage:
        origNum > priceNum && origNum > 0
          ? Math.round(((origNum - priceNum) / origNum) * 100)
          : 0,
      stockCount: Number.isNaN(parsedStock) ? 50 : Math.max(0, parsedStock),
      inStock: availability !== 'Out of Stock',
      imageUrl: primaryCover,
      images: orderedUrls,
      productDetails,
      variants,
      addOnOffers,
      shippingInfo: shippingInfo.trim(),
      returnWarranty: returnWarranty.trim(),
      recommendedProductIds,
      reviews,
      faqs,
      badge: isDraft ? '' : 'Popular',
      isBestSeller: !isDraft && showOnStorefront,
    };
  };

  const formSnapshot = useMemo(
    () => ({
      productName,
      category,
      sku,
      brand,
      description,
      productDetails,
      sellingPrice,
      compareAtPrice,
      quantity,
      lowStockThreshold,
      availability,
      shippingInfo,
      returnWarranty,
      showOnStorefront,
      images: images.map((i) => ({ src: i.src, label: i.label, isPrimary: i.isPrimary })),
      variants,
      addOnOffers,
      recommendedProductIds,
      reviews,
      faqs,
    }),
    [
      productName,
      category,
      sku,
      brand,
      description,
      productDetails,
      sellingPrice,
      compareAtPrice,
      quantity,
      lowStockThreshold,
      availability,
      shippingInfo,
      returnWarranty,
      showOnStorefront,
      images,
      variants,
      addOnOffers,
      recommendedProductIds,
      reviews,
      faqs,
    ]
  );

  const submitProduct = async (isDraft: boolean) => {
    try {
      setIsSubmitting(true);
      const payload = buildPayload(isDraft);
      if (isEditMode && editProductId) {
        await updateAdminProduct(editProductId, payload);
        showToast(`"${payload.title}" updated successfully!`);
      } else {
        await createAdminProduct(payload);
        showToast(
          isDraft
            ? 'Product draft saved to catalog.'
            : `"${payload.title}" published to storefront!`
        );
      }
      markSaved(formSnapshot);
      setIsPublishModalOpen(false);
      if (onSave) onSave(payload);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save product');
    } finally {
      setIsSubmitting(false);
    }
  };

  const { markSaved } = useUnsavedChangesReporter({
    id: `product-editor:${editProductId || storeType}`,
    ready: !isLoading,
    snapshot: formSnapshot,
    resetKey: `${storeType}:${editProductId || 'new'}`,
    saveLabel: isEditMode ? 'Save Changes' : 'Save & Publish',
    isSaving: isSubmitting,
    onSave: () => {
      if (!productName.trim() || !sellingPrice.trim() || images.length === 0) {
        showToast('Please provide Product Name, Selling Price, and at least 1 image.');
        return;
      }
      return submitProduct(false);
    },
    onDiscard: (b) => {
      setProductName(b.productName);
      setCategory(b.category);
      setSku(b.sku);
      setBrand(b.brand);
      setDescription(b.description);
      setProductDetails(b.productDetails);
      setSellingPrice(b.sellingPrice);
      setCompareAtPrice(b.compareAtPrice);
      setQuantity(b.quantity);
      setLowStockThreshold(b.lowStockThreshold);
      setAvailability(b.availability);
      setShippingInfo(b.shippingInfo);
      setReturnWarranty(b.returnWarranty);
      setShowOnStorefront(b.showOnStorefront);
      setImages(
        normalizeGalleryImages(
          (b.images || []).map((img: any, idx: number) => ({
            id: `disc-${idx}-${Date.now()}`,
            src: img.src,
            label: img.label,
            isPrimary: img.isPrimary,
          }))
        )
      );
      setVariants(b.variants);
      setAddOnOffers(b.addOnOffers);
      setRecommendedProductIds(b.recommendedProductIds);
      setReviews(b.reviews);
      setFaqs(b.faqs);
    },
  });

  if (isLoading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <FormViewSkeleton sections={3} />
      </div>
    );
  }

  return (
    <div className="online-puja-view-container">
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => handleFiles(e.target.files)}
        accept="image/*"
        multiple
        style={{ display: 'none' }}
      />
      <input
        type="file"
        ref={videoReviewInputRef}
        onChange={handleUploadVideoReview}
        accept="video/*"
        style={{ display: 'none' }}
      />

      {toastMessage && (
        <div className="admin-toast-banner">
          <span className="toast-text">{toastMessage.replace(/^[✓✕✔✖⚠️]\s*/, '')}</span>
        </div>
      )}

      <div className="view-title-header" style={{ marginBottom: '1.5rem' }}>
        <div className="title-left">
          <h1 className="view-main-title">
            {isEditMode
              ? `Edit Product: ${productName}`
              : isSamagri
              ? 'Add Puja Samagri — Details & Media'
              : 'Add Spiritual Item — Details & Media'}
          </h1>
          <p className="view-main-subtitle">
            Manage pricing, variants, add-on offers, rich details, banner slider, reviews (text/video), and FAQs.
          </p>
        </div>

        <div className="title-actions">
          {onBack && (
            <button type="button" className="secondary-outline-btn" onClick={onBack}>
              ← Back
            </button>
          )}
          <button type="button" className="secondary-outline-btn" onClick={() => submitProduct(true)} disabled={isSubmitting}>
            Save Draft
          </button>
          <button
            type="button"
            className="primary-publish-btn"
            disabled={isSubmitting}
            onClick={() => {
              if (!productName.trim() || !sellingPrice.trim() || images.length === 0) {
                showToast('Please provide Product Name, Selling Price, and at least 1 image.');
                return;
              }
              setIsPublishModalOpen(true);
            }}
          >
            {isEditMode ? 'Save Changes' : 'Save & Publish'}
          </button>
        </div>
      </div>

      <div className="puja-two-column-grid">
        {/* LEFT COLUMN */}
        <div className="grid-column" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Core Product Card */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Core Listing & Pricing</h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginTop: '0.75rem' }}>
              <div className="form-field-group">
                <label className="form-field-label">Product Name *</label>
                <input
                  className="admin-text-input"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="Natural 5 Mukhi Rudraksha Mala"
                />
              </div>

              <div className="form-field-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="form-field-label">Category *</label>
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', color: '#9E1B22', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
                    onClick={() => setShowNewCategoryBox((p) => !p)}
                  >
                    {showNewCategoryBox ? 'Cancel' : '+ New Category'}
                  </button>
                </div>
                {showNewCategoryBox ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', padding: '0.55rem', borderRadius: '8px', border: '1px solid #E2E8F0', backgroundColor: '#FAF8F5' }}>
                    <input
                      className="admin-text-input"
                      placeholder="New category name (e.g. Brass Idols)"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                      {newCategoryImageUrl && (
                        <img
                          src={getS3ImageUrl(newCategoryImageUrl)}
                          alt="New category"
                          style={{ width: '32px', height: '32px', borderRadius: '6px', objectFit: 'cover' }}
                        />
                      )}
                      <label className="secondary-outline-btn" style={{ padding: '0.24rem 0.55rem', fontSize: '0.74rem', cursor: 'pointer', marginBottom: 0 }}>
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            handleUploadNewCategoryImage(e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                        {uploadingNewCatImage ? 'Uploading...' : newCategoryImageUrl ? 'Change Img' : '+ Category Image'}
                      </label>
                      <button
                        type="button"
                        className="primary-publish-btn"
                        style={{ padding: '0.3rem 0.75rem', fontSize: '0.76rem', marginLeft: 'auto' }}
                        disabled={creatingCategory}
                        onClick={handleCreateInlineCategory}
                      >
                        {creatingCategory ? 'Adding...' : 'Create & Select'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <select
                    className="admin-select-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {storeCategories.length > 0 ? (
                      <>
                        {storeCategories.map((cat) => (
                          <option key={cat._id || cat.slug} value={cat.slug}>
                            {cat.name}
                          </option>
                        ))}
                        {category && !storeCategories.some((c) => c.slug === category) && (
                          <option value={category}>{category}</option>
                        )}
                      </>
                    ) : (
                      <>
                        <option value="puja_kits">Puja Kits</option>
                        <option value="samagri">Puja Samagri</option>
                        <option value="gangajal">Gangajal</option>
                        <option value="havan">Havan Samagri</option>
                        <option value="diyas">Brass &amp; Diyas</option>
                        <option value="rudraksha">Rudraksha</option>
                        <option value="bracelets">Bracelets</option>
                        <option value="crystals">Crystals</option>
                        <option value="gemstones">Gemstones</option>
                        <option value="yantra">Yantra</option>
                        <option value="spiritual_books">Spiritual Books</option>
                      </>
                    )}
                  </select>
                )}
              </div>

              <div className="form-field-group">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <label className="form-field-label">SKU *</label>
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', color: '#9E1B22', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
                    onClick={() => setSku(generateSKU(category, isSamagri))}
                  >
                    ⚡ Auto-generate
                  </button>
                </div>
                <input className="admin-text-input" value={sku} onChange={(e) => setSku(e.target.value)} />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Brand / Collection</label>
                <input className="admin-text-input" value={brand} onChange={(e) => setBrand(e.target.value)} />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Selling Price (₹) *</label>
                <input className="admin-text-input" value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} placeholder="799" />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">MRP / Compare-at Price (₹)</label>
                <input className="admin-text-input" value={compareAtPrice} onChange={(e) => setCompareAtPrice(e.target.value)} placeholder="999" />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Stock Quantity</label>
                <input className="admin-text-input" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="50" />
              </div>

              <div className="form-field-group">
                <label className="form-field-label">Availability</label>
                <select className="admin-select-input" value={availability} onChange={(e) => setAvailability(e.target.value)}>
                  <option value="In Stock">In Stock</option>
                  <option value="Low Stock">Low Stock</option>
                  <option value="Out of Stock">Out of Stock</option>
                </select>
              </div>
            </div>

            <div className="form-field-group" style={{ marginTop: '0.85rem' }}>
              <label className="form-field-label">Short Subtitle</label>
              <input
                className="admin-text-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="108-bead Nepal Rudraksha mala energized with mantras"
              />
            </div>

            <div className="form-field-group" style={{ marginTop: '0.85rem' }}>
              <label className="form-field-label">Product Details (Rich Text — PDP #11)</label>
              <RichTextEditor value={productDetails} onChange={setProductDetails} />
            </div>

            <div className="form-field-group" style={{ marginTop: '0.85rem' }}>
              <label className="form-field-label">Shipping Info (PDP #12 — overrides global default if filled)</label>
              <textarea
                rows={2}
                className="admin-textarea"
                value={shippingInfo}
                onChange={(e) => setShippingInfo(e.target.value)}
                placeholder="Dispatched within 24 hours..."
              />
            </div>

            <div className="form-field-group" style={{ marginTop: '0.85rem' }}>
              <label className="form-field-label">Return / Warranty (PDP #13 Accordion — overrides global default if filled)</label>
              <textarea
                rows={2}
                className="admin-textarea"
                value={returnWarranty}
                onChange={(e) => setReturnWarranty(e.target.value)}
                placeholder="7-day easy replacement..."
              />
            </div>
          </div>

          {/* Variants Editor (PDP #4) */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Product Variants (PDP #4 — Size / Weight)</h2>
              <button
                type="button"
                className="secondary-outline-btn"
                style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }}
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      id: `var-${Date.now()}`,
                      label: '',
                      size: '',
                      weight: '',
                      price: Number(sellingPrice) || 499,
                      originalPrice: Number(compareAtPrice) || 0,
                      sku: `${sku}-V${prev.length + 1}`,
                      inStock: true,
                    },
                  ])
                }
              >
                + Add Variant
              </button>
            </div>
            {variants.length === 0 ? (
              <p className="text-muted" style={{ fontSize: '0.82rem' }}>No variants added. Base price will be shown.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.75rem' }}>
                {variants.map((v, idx) => (
                  <div
                    key={v.id || idx}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.45rem',
                      padding: '0.55rem',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                    }}
                  >
                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr auto', gap: '0.45rem', alignItems: 'center' }}>
                      <input
                        className="admin-text-input"
                        placeholder="Label (e.g. 500g / 8mm)"
                        value={v.label}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setVariants(next);
                        }}
                      />
                      <input
                        type="number"
                        className="admin-text-input"
                        placeholder="Price ₹"
                        value={v.price}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx] = { ...next[idx], price: Number(e.target.value) };
                          setVariants(next);
                        }}
                      />
                      <input
                        type="number"
                        className="admin-text-input"
                        placeholder="MRP ₹"
                        value={v.originalPrice || ''}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx] = { ...next[idx], originalPrice: Number(e.target.value) };
                          setVariants(next);
                        }}
                      />
                      <input
                        className="admin-text-input"
                        placeholder="Variant SKU"
                        value={v.sku || ''}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx] = { ...next[idx], sku: e.target.value };
                          setVariants(next);
                        }}
                      />
                      <button
                        type="button"
                        className="secondary-outline-btn"
                        style={{ padding: '0.28rem 0.5rem', color: '#DC2626' }}
                        onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        ✕
                      </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.8fr 0.8fr 1fr', gap: '0.45rem', alignItems: 'center' }}>
                      <input
                        className="admin-text-input"
                        placeholder="Size (e.g. 8mm / 3 in)"
                        value={v.size || ''}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx] = { ...next[idx], size: e.target.value };
                          setVariants(next);
                        }}
                      />
                      <input
                        className="admin-text-input"
                        placeholder="Weight (e.g. 250g)"
                        value={v.weight || ''}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx] = { ...next[idx], weight: e.target.value };
                          setVariants(next);
                        }}
                      />
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        <input
                          type="checkbox"
                          checked={v.inStock !== false}
                          onChange={(e) => {
                            const next = [...variants];
                            next[idx] = { ...next[idx], inStock: e.target.checked };
                            setVariants(next);
                          }}
                        />
                        In Stock
                      </label>
                      <div />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                      {v.imageUrl ? (
                        <img
                          src={getS3ImageUrl(v.imageUrl)}
                          alt={v.label || `Variant ${idx + 1}`}
                          style={{ width: '36px', height: '36px', borderRadius: '6px', objectFit: 'cover', border: '1px solid #E2E8F0' }}
                        />
                      ) : null}
                      <label
                        className="secondary-outline-btn"
                        style={{ padding: '0.24rem 0.65rem', fontSize: '0.75rem', cursor: 'pointer', marginBottom: 0 }}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            handleUploadVariantImage(idx, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                        {uploadingVariantIdx === idx
                          ? 'Uploading...'
                          : v.imageUrl
                          ? 'Replace Variant Image'
                          : '+ Upload Variant Image'}
                      </label>
                      {v.imageUrl ? (
                        <button
                          type="button"
                          className="secondary-outline-btn"
                          style={{ padding: '0.22rem 0.55rem', fontSize: '0.74rem', color: '#DC2626' }}
                          onClick={() => {
                            const next = [...variants];
                            next[idx] = { ...next[idx], imageUrl: '' };
                            setVariants(next);
                          }}
                        >
                          Remove Image
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add-On Offers (PDP #5) */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Add-On Offers (PDP #5 — Discounted or Free)</h2>
              <button
                type="button"
                className="secondary-outline-btn"
                style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem' }}
                onClick={() =>
                  setAddOnOffers((prev) => [
                    ...prev,
                    { id: `ao-${Date.now()}`, productId: '', title: '', imageUrl: '', originalPrice: 0, offerPrice: 0, isFree: false },
                  ])
                }
              >
                + Add Offer
              </button>
            </div>
            {addOnOffers.length === 0 ? (
              <p className="text-muted" style={{ fontSize: '0.82rem' }}>No add-on offers configured for this product.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.75rem' }}>
                {addOnOffers.map((ao, idx) => (
                  <div key={ao.id || idx} style={{ padding: '0.65rem', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr auto auto', gap: '0.5rem', alignItems: 'center' }}>
                      <select
                        className="admin-select-input"
                        value={ao.productId || ''}
                        onChange={(e) => {
                          const prod = allStoreProducts.find((p) => String(p._id) === e.target.value);
                          const next = [...addOnOffers];
                          next[idx] = {
                            ...next[idx],
                            productId: e.target.value,
                            title: prod?.title || next[idx].title,
                            imageUrl: prod?.imageUrl || next[idx].imageUrl,
                            originalPrice: Number(prod?.price || next[idx].originalPrice || 0),
                          };
                          setAddOnOffers(next);
                        }}
                      >
                        <option value="">Pick store product (or enter custom below)...</option>
                        {allStoreProducts.map((p) => (
                          <option key={p._id} value={String(p._id)}>
                            {p.title} (₹{p.price})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        className="admin-text-input"
                        placeholder="Offer ₹"
                        disabled={ao.isFree}
                        value={ao.isFree ? 0 : ao.offerPrice}
                        onChange={(e) => {
                          const next = [...addOnOffers];
                          next[idx] = { ...next[idx], offerPrice: Number(e.target.value) };
                          setAddOnOffers(next);
                        }}
                      />
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(ao.isFree)}
                          onChange={(e) => {
                            const next = [...addOnOffers];
                            next[idx] = {
                              ...next[idx],
                              isFree: e.target.checked,
                              offerPrice: e.target.checked ? 0 : next[idx].offerPrice,
                            };
                            setAddOnOffers(next);
                          }}
                        />
                        Free Gift
                      </label>
                      <button
                        type="button"
                        className="secondary-outline-btn"
                        style={{ padding: '0.28rem 0.5rem', color: '#DC2626' }}
                        onClick={() => setAddOnOffers((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        ✕
                      </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr auto', gap: '0.45rem', marginTop: '0.45rem', alignItems: 'center' }}>
                      <input
                        className="admin-text-input"
                        placeholder="Custom Add-on Title"
                        value={ao.title || ''}
                        onChange={(e) => {
                          const next = [...addOnOffers];
                          next[idx] = { ...next[idx], title: e.target.value };
                          setAddOnOffers(next);
                        }}
                      />
                      <input
                        type="number"
                        className="admin-text-input"
                        placeholder="Original MRP ₹"
                        value={ao.originalPrice || ''}
                        onChange={(e) => {
                          const next = [...addOnOffers];
                          next[idx] = { ...next[idx], originalPrice: Number(e.target.value) };
                          setAddOnOffers(next);
                        }}
                      />
                      <label
                        className="secondary-outline-btn"
                        style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem', cursor: 'pointer', marginBottom: 0, whiteSpace: 'nowrap' }}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            handleUploadAddOnImage(idx, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                        {uploadingAddOnIdx === idx ? 'Uploading...' : ao.imageUrl ? 'Replace Img' : '+ Img'}
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Images Slider, Recommended Products, Reviews & FAQs */}
        <div className="grid-column" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Images Banner Slider */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <div>
                <h2 className="card-heading">Product Images &amp; Gallery Slider ({images.length})</h2>
                <p style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.15rem' }}>
                  Upload multiple product photos. Image #1 is used as the primary card cover; all images appear in the swipeable zoom gallery.
                </p>
              </div>
              <button
                type="button"
                className="secondary-outline-btn"
                style={{ padding: '0.32rem 0.78rem', fontSize: '0.78rem', whiteSpace: 'nowrap' }}
                disabled={uploadingImages}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadingImages ? 'Uploading...' : '+ Upload Multiple Images'}
              </button>
            </div>

            <div
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (!uploadingImages) handleFiles(e.dataTransfer.files);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              style={{
                marginTop: '0.75rem',
                padding: '1.1rem',
                border: `2px dashed ${isDragging ? '#EA580C' : '#E5D5C5'}`,
                borderRadius: '10px',
                textAlign: 'center',
                backgroundColor: isDragging ? '#FFF7ED' : '#FAF8F5',
                cursor: uploadingImages ? 'wait' : 'pointer',
              }}
              onClick={() => !uploadingImages && fileInputRef.current?.click()}
            >
              <div style={{ fontWeight: 700, color: '#1E293B' }}>
                {uploadingImages ? 'Uploading selected images...' : 'Click or Drag & Drop Multiple Images'}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.2rem' }}>
                Select one or many PNG/JPG/WebP images at once, or click again to add more.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.65rem' }}>
              <input
                type="url"
                className="admin-text-input"
                placeholder="Or paste image URL (https://...) and click Add"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
              />
              <button
                type="button"
                className="secondary-outline-btn"
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem', whiteSpace: 'nowrap' }}
                onClick={() => {
                  const trimmed = imageUrlInput.trim();
                  if (!trimmed) return;
                  setImages((prev) =>
                    normalizeGalleryImages([
                      ...prev,
                      {
                        id: `prod-url-${Date.now()}`,
                        src: trimmed,
                        label: `Gallery Image ${prev.length + 1}`,
                        isPrimary: prev.length === 0,
                      },
                    ])
                  );
                  setImageUrlInput('');
                  showToast('Image URL added.');
                }}
              >
                + Add URL
              </button>
            </div>

            {images.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.85rem' }}>
                {images.map((img, idx) => (
                  <div
                    key={img.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.5rem',
                      border: `1px solid ${idx === 0 ? '#EA580C' : '#E2E8F0'}`,
                      backgroundColor: idx === 0 ? '#FFFBF7' : '#FFFFFF',
                      borderRadius: '8px',
                    }}
                  >
                    <img
                      src={getS3ImageUrl(img.src)}
                      alt={img.label}
                      style={{ width: '58px', height: '46px', borderRadius: '6px', objectFit: 'cover', flexShrink: 0 }}
                    />
                    <span style={{ flex: 1, fontSize: '0.8rem', fontWeight: 600, color: idx === 0 ? '#9E1B22' : '#334155' }}>
                      {idx === 0 ? '★ Primary Cover' : `Gallery Image #${idx + 1}`}
                    </span>
                    {idx > 0 && (
                      <button
                        type="button"
                        className="secondary-outline-btn"
                        style={{ padding: '0.2rem 0.5rem', fontSize: '0.74rem' }}
                        onClick={() =>
                          setImages((prev) => normalizeGalleryImages(reorderArrayItem(prev, idx, 0)))
                        }
                        title="Make Primary Cover"
                      >
                        Set Cover
                      </button>
                    )}
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.2rem 0.5rem' }}
                      disabled={idx === 0}
                      onClick={() =>
                        setImages((prev) => normalizeGalleryImages(reorderArrayItem(prev, idx, idx - 1)))
                      }
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.2rem 0.5rem' }}
                      disabled={idx === images.length - 1}
                      onClick={() =>
                        setImages((prev) => normalizeGalleryImages(reorderArrayItem(prev, idx, idx + 1)))
                      }
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.2rem 0.5rem', color: '#DC2626' }}
                      onClick={() =>
                        setImages((prev) => normalizeGalleryImages(prev.filter((_, i) => i !== idx)))
                      }
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recommended Products (PDP #15) with Category Selection */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <div>
                <h2 className="card-heading">
                  Recommended Products (PDP #15) ({recommendedProductIds.length} selected)
                </h2>
                <p style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.15rem' }}>
                  Filter products by category or search to pick recommended items.
                </p>
              </div>
            </div>

            {(() => {
              const recCategories = Array.from(
                new Set([
                  ...storeCategories.map((c) => c.slug),
                  ...allStoreProducts.map((p) => String(p.category || '').trim()).filter(Boolean),
                ])
              );
              const filteredRecProducts = allStoreProducts.filter((p) => {
                const matchesCat =
                  recCategoryFilter === 'all' ||
                  String(p.category || '').toLowerCase() === recCategoryFilter.toLowerCase();
                const q = recSearchQuery.trim().toLowerCase();
                const matchesSearch =
                  !q ||
                  String(p.title || '').toLowerCase().includes(q) ||
                  String(p.sku || '').toLowerCase().includes(q);
                return matchesCat && matchesSearch;
              });

              return (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '0.5rem', marginTop: '0.65rem', alignItems: 'center' }}>
                    <select
                      className="admin-select-input"
                      value={recCategoryFilter}
                      onChange={(e) => setRecCategoryFilter(e.target.value)}
                      aria-label="Filter recommended products by category"
                    >
                      <option value="all">All Categories ({allStoreProducts.length})</option>
                      {recCategories.map((slug) => {
                        const catMeta = storeCategories.find(
                          (c) => c.slug.toLowerCase() === slug.toLowerCase()
                        );
                        const label = catMeta?.name || slug.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
                        const count = allStoreProducts.filter(
                          (p) => String(p.category || '').toLowerCase() === slug.toLowerCase()
                        ).length;
                        return (
                          <option key={slug} value={slug}>
                            {label} ({count})
                          </option>
                        );
                      })}
                    </select>

                    <input
                      className="admin-text-input"
                      placeholder="Search product..."
                      value={recSearchQuery}
                      onChange={(e) => setRecSearchQuery(e.target.value)}
                    />

                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem', whiteSpace: 'nowrap' }}
                      onClick={() => {
                        const visibleIds = filteredRecProducts.map((p) => String(p._id));
                        if (visibleIds.length === 0) return;
                        const allSelected = visibleIds.every((id) => recommendedProductIds.includes(id));
                        if (allSelected) {
                          setRecommendedProductIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
                        } else {
                          setRecommendedProductIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
                        }
                      }}
                    >
                      {filteredRecProducts.length > 0 &&
                      filteredRecProducts.every((p) => recommendedProductIds.includes(String(p._id)))
                        ? 'Unselect Visible'
                        : 'Select Visible'}
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.7rem', maxHeight: '180px', overflowY: 'auto' }}>
                    {filteredRecProducts.length === 0 ? (
                      <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                        No products match the selected category filter.
                      </span>
                    ) : (
                      filteredRecProducts.map((p) => {
                        const pid = String(p._id);
                        const checked = recommendedProductIds.includes(pid);
                        return (
                          <label
                            key={pid}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              padding: '0.35rem 0.65rem',
                              borderRadius: '999px',
                              border: `1px solid ${checked ? '#EA580C' : '#CBD5E1'}`,
                              backgroundColor: checked ? '#FFF7ED' : '#FFFFFF',
                              fontSize: '0.78rem',
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setRecommendedProductIds((prev) =>
                                  prev.includes(pid) ? prev.filter((x) => x !== pid) : [...prev, pid]
                                )
                              }
                            />
                            <span>{p.title}</span>
                            <span style={{ fontSize: '0.7rem', color: '#64748B' }}>({p.category})</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </>
              );
            })()}
          </div>

          {/* Reviews (Text or Video — PDP #16) */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Reviews (Text & Video — PDP #16)</h2>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button
                  type="button"
                  className="secondary-outline-btn"
                  style={{ padding: '0.28rem 0.65rem', fontSize: '0.76rem' }}
                  onClick={() =>
                    setReviews((prev) => [
                      ...prev,
                      { id: `rev-${Date.now()}`, userName: '', rating: 5, type: 'text', text: '', mediaUrl: '' },
                    ])
                  }
                >
                  + Text Review
                </button>
                <button
                  type="button"
                  className="secondary-outline-btn"
                  style={{ padding: '0.28rem 0.65rem', fontSize: '0.76rem' }}
                  disabled={uploadingVideoRev}
                  onClick={() => videoReviewInputRef.current?.click()}
                >
                  {uploadingVideoRev ? 'Uploading...' : '+ Video Review'}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.75rem' }}>
              {reviews.map((rev, idx) => (
                <div key={rev.id || idx} style={{ padding: '0.65rem', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 90px auto', gap: '0.4rem', marginBottom: '0.4rem' }}>
                    <input
                      className="admin-text-input"
                      placeholder="Reviewer Name"
                      value={rev.userName}
                      onChange={(e) => {
                        const next = [...reviews];
                        next[idx] = { ...next[idx], userName: e.target.value };
                        setReviews(next);
                      }}
                    />
                    <input
                      type="number"
                      min="1"
                      max="5"
                      className="admin-text-input"
                      value={rev.rating ?? 5}
                      onChange={(e) => {
                        const next = [...reviews];
                        next[idx] = { ...next[idx], rating: Number(e.target.value) };
                        setReviews(next);
                      }}
                    />
                    <select
                      className="admin-select-input"
                      value={rev.type || 'text'}
                      onChange={(e) => {
                        const next = [...reviews];
                        next[idx] = { ...next[idx], type: e.target.value };
                        setReviews(next);
                      }}
                    >
                      <option value="text">Text</option>
                      <option value="video">Video</option>
                    </select>
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.25rem 0.5rem', color: '#DC2626' }}
                      onClick={() => setReviews((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      ✕
                    </button>
                  </div>
                  {rev.type === 'video' ? (
                    <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                      <input
                        className="admin-text-input"
                        style={{ flex: 1 }}
                        placeholder="Video URL"
                        value={rev.mediaUrl || ''}
                        onChange={(e) => {
                          const next = [...reviews];
                          next[idx] = { ...next[idx], mediaUrl: e.target.value };
                          setReviews(next);
                        }}
                      />
                      {rev.mediaUrl && (
                        <button
                          type="button"
                          className="secondary-outline-btn"
                          style={{ padding: '0.32rem 0.6rem', whiteSpace: 'nowrap' }}
                          onClick={() =>
                            setPreviewReviewVideo({
                              url: rev.mediaUrl,
                              title: rev.userName ? `Review by ${rev.userName}` : 'Product Video Review',
                            })
                          }
                        >
                          ▶ Play
                        </button>
                      )}
                    </div>
                  ) : (
                    <textarea
                      rows={2}
                      className="admin-textarea"
                      placeholder="Review text..."
                      value={rev.text || ''}
                      onChange={(e) => {
                        const next = [...reviews];
                        next[idx] = { ...next[idx], text: e.target.value };
                        setReviews(next);
                      }}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Product FAQs (PDP #17) */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Product FAQs (PDP #17)</h2>
              <button
                type="button"
                className="secondary-outline-btn"
                style={{ padding: '0.28rem 0.65rem', fontSize: '0.76rem' }}
                onClick={() =>
                  setFaqs((prev) => [...prev, { id: `pfaq-${Date.now()}`, question: '', answer: '' }])
                }
              >
                + Add FAQ
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.75rem' }}>
              {faqs.map((f, idx) => (
                <div key={f.id || idx} style={{ padding: '0.65rem', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.4rem' }}>
                    <input
                      className="admin-text-input"
                      placeholder="Question"
                      value={f.question}
                      onChange={(e) => {
                        const next = [...faqs];
                        next[idx] = { ...next[idx], question: e.target.value };
                        setFaqs(next);
                      }}
                    />
                    <button
                      type="button"
                      className="secondary-outline-btn"
                      style={{ padding: '0.25rem 0.5rem', color: '#DC2626' }}
                      onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      ✕
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    className="admin-textarea"
                    placeholder="Answer"
                    value={f.answer}
                    onChange={(e) => {
                      const next = [...faqs];
                      next[idx] = { ...next[idx], answer: e.target.value };
                      setFaqs(next);
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {isPublishModalOpen && (
        <div
          className="admin-modal-backdrop"
          onClick={() => !isSubmitting && setIsPublishModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '460px',
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              padding: '1.5rem',
            }}
          >
            <h3 style={{ margin: '0 0 0.6rem', fontWeight: 700, color: '#0F172A' }}>
              {isEditMode ? 'Confirm Product Update' : 'Publish to Storefront'}
            </h3>
            <p style={{ margin: '0 0 1.25rem', fontSize: '0.9rem', color: '#475569' }}>
              {isEditMode
                ? `Save all edits to "${productName}"?`
                : `Publish "${productName}" (SKU: ${sku}) to the live Rudhvi Store?`}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                className="secondary-outline-btn"
                onClick={() => setIsPublishModalOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-publish-btn"
                onClick={() => submitProduct(false)}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Saving...' : isEditMode ? 'Update Product' : 'Publish Item'}
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminVideoPreviewModal
        video={previewReviewVideo}
        onClose={() => setPreviewReviewVideo(null)}
      />
    </div>
  );
};

export default AddProductDetailsView;
