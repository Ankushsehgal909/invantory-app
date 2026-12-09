import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { X, Loader2, Plus } from 'lucide-react';
import { api } from '../services/api';
import { Product, UnitOfMeasure, ExpiryMode, ProductStatus } from '@shopstock/shared/types';
import toast from 'react-hot-toast';
import { cn } from '../utils/cn';

interface ProductFormProps {
  product: Product | null;
  onClose: () => void;
  onSubmit: (data: any) => void;
  isLoading: boolean;
}

export function ProductForm({ product, onClose, onSubmit, isLoading }: ProductFormProps) {
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm({
    defaultValues: {
      name: '',
      sku: '',
      barcode: '',
      categoryId: '',
      brand: '',
      description: '',
      unit: UnitOfMeasure.PIECE,
      purchaseCost: 0,
      sellingPrice: 0,
      taxRate: 0,
      reorderLevel: 0,
      openingStock: 0,
      expiryMode: ExpiryMode.NONE,
      status: ProductStatus.ACTIVE,
      imageUrl: '',
      ...product,
    },
  });

  useEffect(() => {
    if (product) {
      reset({
        name: product.name,
        sku: product.sku,
        barcode: product.barcode || '',
        categoryId: product.categoryId || '',
        brand: product.brand || '',
        description: product.description || '',
        unit: product.unit,
        purchaseCost: product.purchaseCost / 100,
        sellingPrice: product.sellingPrice / 100,
        taxRate: product.taxRate || 0,
        reorderLevel: product.reorderLevel,
        openingStock: product.openingStock,
        expiryMode: product.expiryMode,
        status: product.status,
        imageUrl: product.imageUrl || '',
      });
    } else {
      reset({
        name: '',
        sku: '',
        barcode: '',
        categoryId: '',
        brand: '',
        description: '',
        unit: UnitOfMeasure.PIECE,
        purchaseCost: 0,
        sellingPrice: 0,
        taxRate: 0,
        reorderLevel: 0,
        openingStock: 0,
        expiryMode: ExpiryMode.NONE,
        status: ProductStatus.ACTIVE,
        imageUrl: '',
      });
    }
  }, [product, reset]);

  useEffect(() => {
    api.get('/categories', { params: { limit: 1000, isActive: true } })
      .then(res => setCategories(res.data.data.categories))
      .catch(() => toast.error('Failed to load categories'));
  }, []);

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) {
      toast.error('Category name is required');
      return;
    }
    setCreatingCategory(true);
    try {
      const res = await api.post('/categories', { name: newCategoryName.trim() });
      const newCategory = res.data.data.category;
      setCategories(prev => [...prev, { id: newCategory.id, name: newCategory.name }]);
      setNewCategoryName('');
      setShowCategoryModal(false);
      toast.success('Category created successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || 'Failed to create category');
    } finally {
      setCreatingCategory(false);
    }
  };

  const onSubmitForm = async (data: any) => {
    setIsSubmitting(true);
    try {
      // Convert currency to minor units
      const submitData = {
        ...data,
        purchaseCost: Math.round(data.purchaseCost * 100),
        sellingPrice: Math.round(data.sellingPrice * 100),
      };
      onSubmit(product ? { id: product.id, data: submitData } : submitData);
    } catch (error) {
      toast.error('Invalid input');
    } finally {
      setIsSubmitting(false);
    }
  };

  const watchedValues = watch();

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto animate-fade-in">
        <div className="flex min-h-full items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />
          <div className="relative glass-strong rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-scale-in">
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-white/10 dark:border-slate-700/30">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                  {product ? (
                    <span className="text-lg">✏️</span>
                  ) : (
                    <span className="text-lg">➕</span>
                  )}
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    {product ? 'Edit Product' : 'Add New Product'}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {product ? 'Update product details' : 'Create a new product for your inventory'}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-muted-foreground hover:text-foreground rounded-xl hover:bg-white/10 dark:hover:bg-slate-800/50 transition-colors glass-morphism-subtle"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmitForm)} className="flex-1 overflow-y-auto p-5 space-y-6" id="product-form">
              {/* Basic Info */}
              <div className="space-y-5">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                    <span className="text-base">📦</span>
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">Basic Information</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="label">Name *</label>
                    <input
                      {...register('name', { required: 'Name is required' })}
                      className={cn('input-glass', errors.name && 'input-error')}
                      disabled={isSubmitting || isLoading}
                    />
                    {errors.name && <p className="text-xs text-rose-500">{errors.name.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">SKU *</label>
                    <input
                      {...register('sku', { required: 'SKU is required', pattern: /^[A-Z0-9\-_]{1,50}$/ })}
                      className={cn('input-glass', errors.sku && 'input-error')}
                      disabled={isSubmitting || isLoading}
                      placeholder="PRD-001"
                    />
                    {errors.sku && <p className="text-xs text-rose-500">{errors.sku.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">Barcode</label>
                    <input
                      {...register('barcode', { pattern: /^[0-9]{8,14}$/ })}
                      className={cn('input-glass', errors.barcode && 'input-error')}
                      disabled={isSubmitting || isLoading}
                      placeholder="1234567890123"
                    />
                    {errors.barcode && <p className="text-xs text-rose-500">{errors.barcode.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">Category</label>
                    <div className="flex gap-2">
                      <select
                        {...register('categoryId')}
                        className="flex-1 input-glass"
                        disabled={isSubmitting || isLoading}
                      >
                        <option value="">Select category</option>
                        {categories.map(cat => (
                          <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setShowCategoryModal(true)}
                        className="px-4 py-3 bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 hover:border-primary/30 rounded-xl text-sm font-medium transition-colors flex items-center gap-1 glass-morphism"
                        disabled={isSubmitting || isLoading}
                        title="Create new category"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">Brand</label>
                    <input
                      {...register('brand')}
                      className="input-glass"
                      disabled={isSubmitting || isLoading}
                      placeholder="Nike, Apple, etc."
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="label">Description</label>
                  <textarea
                    {...register('description')}
                    rows={3}
                    className="input-glass resize-none"
                    disabled={isSubmitting || isLoading}
                    placeholder="Product description, features, specifications..."
                  />
                </div>
              </div>

              {/* Inventory & Pricing */}
              <div className="space-y-5 border-t border-white/10 dark:border-slate-700/30 pt-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                    <span className="text-base">💰</span>
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">Inventory & Pricing</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-1.5">
                    <label className="label">Unit *</label>
                    <select
                      {...register('unit')}
                      className="input-glass"
                      disabled={isSubmitting || isLoading}
                    >
                      {Object.values(UnitOfMeasure).map(u => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">Purchase Cost *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      {...register('purchaseCost', { required: 'Required', min: 0 })}
                      className={cn('input-glass', errors.purchaseCost && 'input-error')}
                      disabled={isSubmitting || isLoading}
                    />
                    {errors.purchaseCost && <p className="text-xs text-rose-500">{errors.purchaseCost.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">Selling Price *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      {...register('sellingPrice', { required: 'Required', min: 0 })}
                      className={cn('input-glass', errors.sellingPrice && 'input-error')}
                      disabled={isSubmitting || isLoading}
                    />
                    {errors.sellingPrice && <p className="text-xs text-rose-500">{errors.sellingPrice.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">Tax Rate %</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      {...register('taxRate')}
                      className="input-glass"
                      disabled={isSubmitting || isLoading}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">Reorder Level</label>
                    <input
                      type="number"
                      min="0"
                      {...register('reorderLevel')}
                      className="input-glass"
                      disabled={isSubmitting || isLoading}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">Opening Stock</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      {...register('openingStock')}
                      className="input-glass"
                      disabled={isSubmitting || isLoading}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">Expiry Mode</label>
                    <select
                      {...register('expiryMode')}
                      className="input-glass"
                      disabled={isSubmitting || isLoading}
                    >
                      {Object.values(ExpiryMode).map(e => (
                        <option key={e} value={e}>{e.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">Status</label>
                    <select
                      {...register('status')}
                      className="input-glass"
                      disabled={isSubmitting || isLoading}
                    >
                      {Object.values(ProductStatus).map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="lg:col-span-2 space-y-1.5">
                    <label className="label">Image URL</label>
                    <input
                      {...register('imageUrl')}
                      type="url"
                      placeholder="https://example.com/image.jpg"
                      className="input-glass"
                      disabled={isSubmitting || isLoading}
                    />
                  </div>
                </div>
              </div>

              {/* Live Preview */}
              <div className="glass-morphism rounded-2xl p-4 border border-white/20 dark:border-slate-700/30">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-3">
                  <span className="w-2 h-2 rounded-full bg-primary" />
                  Live Preview
                </div>
                <div className="flex items-center gap-4 p-3 bg-white/50 dark:bg-slate-900/50 rounded-xl">
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                    <span className="text-2xl">📦</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {watchedValues.name || 'Product Name'}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      SKU: {watchedValues.sku || 'PRD-001'}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="badge-glass text-xs">
                        {watchedValues.categoryId
                          ? categories.find(c => c.id === watchedValues.categoryId)?.name
                          : 'No Category'}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {watchedValues.unit || UnitOfMeasure.PIECE}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-foreground">
                      ₹{(watchedValues.sellingPrice || 0).toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Cost: ₹{(watchedValues.purchaseCost || 0).toFixed(2)}
                    </p>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                      Margin: {watchedValues.sellingPrice && watchedValues.purchaseCost
                        ? (((watchedValues.sellingPrice - watchedValues.purchaseCost) / watchedValues.sellingPrice) * 100).toFixed(1)
                        : '0'}%
                    </p>
                  </div>
                </div>
              </div>
            </form>

            {/* Footer */}
            <div className="p-5 border-t border-white/10 dark:border-slate-700/30 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting || isLoading}
                className="px-5 py-2.5 border border-white/20 dark:border-slate-700/50 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-white/10 dark:hover:bg-slate-800/50 transition-colors glass-morphism"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="product-form"
                disabled={isSubmitting || isLoading}
                className="btn-glass-primary px-6"
              >
                {isSubmitting || isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  product ? 'Update Product' : 'Create Product'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Create Category Modal */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto animate-fade-in" onClick={() => { setShowCategoryModal(false); setNewCategoryName(''); }}>
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => { setShowCategoryModal(false); setNewCategoryName(''); }} />
            <div className="relative glass-strong rounded-2xl w-full max-w-md animate-scale-in" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between p-5 border-b border-white/10 dark:border-slate-700/30">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-primary/10 text-primary">
                    <Plus className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">Create Category</h3>
                </div>
                <button
                  onClick={() => { setShowCategoryModal(false); setNewCategoryName(''); }}
                  className="p-2 text-muted-foreground hover:text-foreground rounded-xl hover:bg-white/10 dark:hover:bg-slate-800/50 transition-colors glass-morphism-subtle"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="label">Category Name *</label>
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleCreateCategory()}
                    className="input-glass"
                    disabled={creatingCategory}
                    autoFocus
                    placeholder="Enter category name"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => { setShowCategoryModal(false); setNewCategoryName(''); }}
                    disabled={creatingCategory}
                    className="px-4 py-2.5 border border-white/20 dark:border-slate-700/50 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-white/10 dark:hover:bg-slate-800/50 transition-colors glass-morphism"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateCategory}
                    disabled={creatingCategory || !newCategoryName.trim()}
                    className="btn-glass-primary px-5"
                  >
                    {creatingCategory ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      'Create Category'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}