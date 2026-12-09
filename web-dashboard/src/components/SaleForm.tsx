import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { X, Loader2, Plus, Trash2 } from 'lucide-react';
import { SalesInvoice, InvoiceStatus, PaymentStatus, UnitOfMeasure } from '@shopstock/shared/types';
import toast from 'react-hot-toast';
import { formatCurrency } from '@shopstock/shared/utils';
import { cn } from '../utils/cn';

interface SaleFormProps {
  sale: SalesInvoice | null;
  customers: Array<{ id: string; name: string }>;
  onClose: () => void;
  onSubmit: (data: any) => void;
  isLoading: boolean;
}

export function SaleForm({ sale, customers, onClose, onSubmit, isLoading }: SaleFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [items, setItems] = useState<Array<{
    id?: string;
    productId: string;
    productName: string;
    quantity: number;
    unit: UnitOfMeasure;
    unitPrice: number;
    tax: number;
    discount: number;
  }>>([]);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    defaultValues: {
      customerId: '',
      invoiceNumber: '',
      invoiceDate: new Date().toISOString().split('T')[0],
      dueDate: '',
      status: InvoiceStatus.DRAFT,
      paymentStatus: PaymentStatus.UNPAID,
      notes: '',
      items: [],
      ...sale,
    },
  });

  useEffect(() => {
    if (sale) {
      reset({
        customerId: sale.customerId || '',
        invoiceNumber: sale.invoiceNumber || '',
        invoiceDate: sale.invoiceDate ? new Date(sale.invoiceDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        dueDate: sale.dueDate ? new Date(sale.dueDate).toISOString().split('T')[0] : '',
        status: sale.status || InvoiceStatus.DRAFT,
        paymentStatus: sale.paymentStatus || PaymentStatus.UNPAID,
        notes: sale.notes || '',
      });
      setItems(sale.items?.map(item => ({
        id: item.id,
        productId: item.productId,
        productName: item.productNameSnapshot,
        quantity: item.quantity,
        unit: item.unit,
        unitPrice: item.unitPrice / 100,
        tax: item.tax / 100,
        discount: item.discount / 100,
      })) || []);
    } else {
      reset({
        customerId: '',
        invoiceNumber: '',
        invoiceDate: new Date().toISOString().split('T')[0],
        dueDate: '',
        status: InvoiceStatus.DRAFT,
        paymentStatus: PaymentStatus.UNPAID,
        notes: '',
      });
      setItems([{ productId: '', productName: '', quantity: 1, unit: UnitOfMeasure.PIECE, unitPrice: 0, tax: 0, discount: 0 }]);
    }
  }, [sale, reset]);

  const addItem = () => {
    setItems(prev => [...prev, { productId: '', productName: '', quantity: 1, unit: UnitOfMeasure.PIECE, unitPrice: 0, tax: 0, discount: 0 }]);
  };

  const removeItem = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: string, value: any) => {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  };

  const calculateTotals = () => {
    const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    const taxTotal = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice * item.tax / 100), 0);
    const discountTotal = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice * item.discount / 100), 0);
    return { subtotal, taxTotal, discountTotal, grandTotal: subtotal + taxTotal - discountTotal };
  };

  const onSubmitForm = async (data: any) => {
    if (items.length === 0 || items.some(i => !i.productId)) {
      toast.error('Please add at least one valid item');
      return;
    }
    setIsSubmitting(true);
    try {
      const submitData = {
        ...data,
        items: items.map(item => ({
          ...item,
          unitPrice: Math.round(item.unitPrice * 100),
          tax: Math.round(item.tax * 100),
          discount: Math.round(item.discount * 100),
        })),
      };
      onSubmit(sale ? { id: sale.id, data: submitData } : submitData);
    } catch (error) {
      toast.error('Invalid input');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totals = calculateTotals();

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto animate-fade-in">
        <div className="flex min-h-full items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />
          <div className="relative glass-strong rounded-3xl max-w-4xl w-full max-h-[95vh] overflow-hidden flex flex-col animate-scale-in">
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-white/10 dark:border-slate-700/30">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                  <span className="text-lg">🧾</span>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    {sale ? 'Edit Sale' : 'New Sale Invoice'}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {sale ? 'Update sales invoice details' : 'Create a new sales invoice'}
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
            <form onSubmit={handleSubmit(onSubmitForm)} className="flex-1 overflow-y-auto p-5 space-y-6" id="sale-form">
              {/* Customer & Basic Info */}
              <div className="space-y-5">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
                    <span className="text-base">👤</span>
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">Customer & Basic Info</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-1.5">
                    <label className="label">Customer *</label>
                    <select
                      {...register('customerId', { required: 'Customer is required' })}
                      className={cn('input-glass', errors.customerId && 'input-error')}
                      disabled={isSubmitting || isLoading}
                    >
                      <option value="">Select customer</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                    {errors.customerId && <p className="text-xs text-rose-500">{errors.customerId.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">Invoice Number</label>
                    <input
                      {...register('invoiceNumber')}
                      className="input-glass"
                      disabled={isSubmitting || isLoading}
                      placeholder="Auto-generated if empty"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">Invoice Date *</label>
                    <input
                      type="date"
                      {...register('invoiceDate', { required: 'Required' })}
                      className={cn('input-glass', errors.invoiceDate && 'input-error')}
                      disabled={isSubmitting || isLoading}
                    />
                    {errors.invoiceDate && <p className="text-xs text-rose-500">{errors.invoiceDate.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">Due Date</label>
                    <input
                      type="date"
                      {...register('dueDate')}
                      className="input-glass"
                      disabled={isSubmitting || isLoading}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">Status</label>
                    <select
                      {...register('status')}
                      className="input-glass"
                      disabled={isSubmitting || isLoading}
                    >
                      {Object.values(InvoiceStatus).map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="label">Payment Status</label>
                    <select
                      {...register('paymentStatus')}
                      className="input-glass"
                      disabled={isSubmitting || isLoading}
                    >
                      {Object.values(PaymentStatus).map(s => (
                        <option key={s} value={s}>{s.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="lg:col-span-2 space-y-1.5">
                    <label className="label">Notes</label>
                    <textarea
                      {...register('notes')}
                      rows={2}
                      className="input-glass resize-none"
                      disabled={isSubmitting || isLoading}
                      placeholder="Additional notes..."
                    />
                  </div>
                </div>
              </div>

              {/* Items */}
              <div className="space-y-5 border-t border-white/10 dark:border-slate-700/30 pt-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                      <span className="text-base">📦</span>
                    </div>
                    <h3 className="text-sm font-semibold text-foreground">Items</h3>
                  </div>
                  <button
                    type="button"
                    onClick={addItem}
                    className="px-3 py-2 bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 hover:border-primary/30 rounded-xl text-sm font-medium transition-colors flex items-center gap-1 glass-morphism"
                    disabled={isSubmitting || isLoading}
                  >
                    <Plus className="w-4 h-4" />
                    Add Item
                  </button>
                </div>

                <div className="space-y-3">
                  {items.map((item, index) => (
                    <div key={index} className="glass-morphism rounded-xl p-4 space-y-3 animate-slide-in-top">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-muted-foreground">Item {index + 1}</span>
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="p-1.5 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                        <div className="space-y-1.5 lg:col-span-2">
                          <label className="label">Product *</label>
                          <input
                            type="text"
                            value={item.productName}
                            onChange={(e) => updateItem(index, 'productName', e.target.value)}
                            className="input-glass"
                            disabled={isSubmitting || isLoading}
                            placeholder="Product name"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="label">Qty *</label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={item.quantity}
                            onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value) || 0)}
                            className="input-glass"
                            disabled={isSubmitting || isLoading}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="label">Unit</label>
                          <select
                            value={item.unit}
                            onChange={(e) => updateItem(index, 'unit', e.target.value as UnitOfMeasure)}
                            className="input-glass"
                            disabled={isSubmitting || isLoading}
                          >
                            {Object.values(UnitOfMeasure).map(u => (
                              <option key={u} value={u}>{u}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="label">Unit Price *</label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={item.unitPrice}
                            onChange={(e) => updateItem(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                            className="input-glass"
                            disabled={isSubmitting || isLoading}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="label">Tax %</label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            value={item.tax}
                            onChange={(e) => updateItem(index, 'tax', parseFloat(e.target.value) || 0)}
                            className="input-glass"
                            disabled={isSubmitting || isLoading}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="label">Discount %</label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            value={item.discount}
                            onChange={(e) => updateItem(index, 'discount', parseFloat(e.target.value) || 0)}
                            className="input-glass"
                            disabled={isSubmitting || isLoading}
                          />
                        </div>
                      </div>

                      <div className="glass-morphism-subtle rounded-lg p-3 text-right">
                        <p className="text-sm font-medium text-foreground">
                          Line Total: {formatCurrency(item.quantity * item.unitPrice * (1 + item.tax / 100) * (1 - item.discount / 100))}
                        </p>
                      </div>
                    </div>
                  ))}

                  {items.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>No items added yet</p>
                      <button
                        type="button"
                        onClick={addItem}
                        className="mt-2 btn-glass-primary"
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Add First Item
                      </button>
                    </div>
                  )}
                </div>

                {/* Totals */}
                <div className="glass-morphism rounded-xl p-4 border border-white/20 dark:border-slate-700/30">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground">Subtotal</p>
                      <p className="text-lg font-bold text-foreground">{formatCurrency(totals.subtotal)}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground">Tax</p>
                      <p className="text-lg font-bold text-foreground">{formatCurrency(totals.taxTotal)}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground">Discount</p>
                      <p className="text-lg font-bold text-foreground">{formatCurrency(totals.discountTotal)}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground">Grand Total</p>
                      <p className="text-xl font-bold text-primary">{formatCurrency(totals.grandTotal)}</p>
                    </div>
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
                form="sale-form"
                disabled={isSubmitting || isLoading}
                className="btn-glass-primary px-6"
              >
                {isSubmitting || isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  sale ? 'Update Sale' : 'Create Sale'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}