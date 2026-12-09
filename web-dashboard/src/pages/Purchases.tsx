import { useEffect, useState } from 'react';
import { apiHelpers } from '../services/api';
import { Purchase, Supplier } from '@shopstock/shared/types';
import { formatCurrency, formatDate } from '@shopstock/shared/utils';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Truck,
  Eye,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { FilterBar, FilterGroup, SearchInput, SelectFilter, DateRangeFilter } from '../components/ui/filter-group';
import { PurchaseForm } from '../components/PurchaseForm';
import { cn } from '../utils/cn';

interface PurchasesResponse {
  purchases: Purchase[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

const getStatusBadge = (status: string) => {
  const badges: Record<string, string> = {
    DRAFT: 'badge-gray',
    FINALIZED: 'badge-primary',
    CANCELLED: 'badge-danger',
  };
  return badges[status] || 'badge-gray';
};

const getPaymentStatusBadge = (status: string) => {
  const badges: Record<string, string> = {
    UNPAID: 'badge-danger',
    PARTIALLY_PAID: 'badge-warning',
    PAID: 'badge-success',
  };
  return badges[status] || 'badge-gray';
};

export function Purchases() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [meta, setMeta] = useState<PurchasesResponse['meta'] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchSuppliers();
    fetchPurchases();
  }, [page, search, supplierId, startDate, endDate, paymentStatus]);

  const fetchSuppliers = async () => {
    try {
      const response = await apiHelpers.getSuppliers({ limit: 100, isActive: true });
      setSuppliers(response.data.data.suppliers || []);
    } catch (error) {
      console.error('Failed to fetch suppliers:', error);
    }
  };

  const fetchPurchases = async () => {
    try {
      setLoading(true);
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (supplierId) params.supplierId = supplierId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (paymentStatus) params.paymentStatus = paymentStatus;

      const response = await apiHelpers.getPurchases(params);
      const data = response.data.data;
      setPurchases(data.purchases || []);
      setMeta(data.meta || null);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch purchases');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const params: any = {};
      if (search) params.search = search;
      if (supplierId) params.supplierId = supplierId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (paymentStatus) params.paymentStatus = paymentStatus;

      const response = await apiHelpers.exportPurchases(params);
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `purchases-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Export completed');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Export failed');
    }
  };

  const handleCreate = () => {
    setEditingPurchase(null);
    setShowForm(true);
  };

  const handleEdit = (purchase: Purchase) => {
    setEditingPurchase(purchase);
    setShowForm(true);
  };

  const handleSubmit = async (data: any) => {
    setFormLoading(true);
    try {
      if (editingPurchase) {
        await apiHelpers.updatePurchase(editingPurchase.id, data);
        toast.success('Purchase updated successfully');
      } else {
        await apiHelpers.createPurchase(data);
        toast.success('Purchase created successfully');
      }
      setShowForm(false);
      fetchPurchases();
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || 'Failed to save purchase');
    } finally {
      setFormLoading(false);
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingPurchase(null);
  };

  return (
    <div className="space-y-6 animate-in stagger-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Purchases</h1>
          <p className="text-muted-foreground mt-1">Manage purchase orders and supplier invoices</p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={handleExport}
            className="btn-glass flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleCreate}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>New Purchase</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card">
        <FilterBar
          hasActiveFilters={!!(search || supplierId || startDate || endDate || paymentStatus)}
          onClearAll={() => {
            setSearch('');
            setSupplierId('');
            setStartDate('');
            setEndDate('');
            setPaymentStatus('');
          }}
        >
          <FilterGroup label="Search">
            <SearchInput
              placeholder="Search invoice #, supplier..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
            />
          </FilterGroup>
          <FilterGroup label="Supplier">
            <SelectFilter
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              placeholder="All Suppliers"
              options={suppliers.map(s => ({ value: s.id, label: s.name }))}
            />
          </FilterGroup>
          <DateRangeFilter
            startDate={startDate}
            endDate={endDate}
            onStartChange={setStartDate}
            onEndChange={setEndDate}
            onClear={() => { setStartDate(''); setEndDate(''); }}
          />
          <FilterGroup label="Payment Status">
            <SelectFilter
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
              placeholder="All Status"
              options={[
                { value: 'UNPAID', label: 'Unpaid' },
                { value: 'PARTIALLY_PAID', label: 'Partially Paid' },
                { value: 'PAID', label: 'Paid' },
              ]}
            />
          </FilterGroup>
        </FilterBar>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary-500" />
          </div>
        ) : purchases.length === 0 ? (
          <div className="text-center py-16">
            <div className="p-4 rounded-full bg-primary/10 text-primary mx-auto mb-4 w-fit">
              <Truck className="h-10 w-10" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">No purchases found</h3>
            <p className="text-muted-foreground mb-4">Get started by creating a new purchase order.</p>
            <button
              onClick={handleCreate}
              className="btn-primary"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Purchase
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="table w-full">
                <thead>
                  <tr>
                    <th className="px-5 py-4">Invoice #</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Supplier</th>
                    <th className="px-5 py-4">Items</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Payment</th>
                    <th className="px-5 py-4 text-right">Total</th>
                    <th className="px-5 py-4 text-right">Balance</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 dark:divide-slate-700/30">
                  {purchases.map(purchase => (
                    <tr key={purchase.id} className="transition-all duration-150 hover:bg-white/5 dark:hover:bg-slate-800/50">
                      <td className="px-5 py-4">
                        <a href={`/purchases/${purchase.id}`} className="font-mono text-sm font-medium text-primary hover:underline">
                          {purchase.invoiceNumber}
                        </a>
                      </td>
                      <td className="px-5 py-4 text-sm text-foreground">{formatDate(purchase.purchaseDate)}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <Truck className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm text-foreground">{purchase.supplier?.name || '—'}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-foreground">{purchase._count?.items || 0}</td>
                      <td className="px-5 py-4">
                        <span className={cn('badge', getStatusBadge(purchase.status))}>
                          {purchase.status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={cn('badge', getPaymentStatusBadge(purchase.paymentStatus))}>
                          {purchase.paymentStatus.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right text-sm font-medium text-foreground">{formatCurrency(purchase.grandTotal)}</td>
                      <td className="px-5 py-4 text-right text-sm font-medium text-foreground">{formatCurrency(purchase.balanceDue)}</td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleEdit(purchase)}
                            className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-xl transition-colors"
                            title="Edit"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {meta && meta.totalPages > 1 && (
              <div className="px-5 py-4 border-t border-white/10 dark:border-slate-700/30 flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  Showing page {meta.page} of {meta.totalPages} ({meta.total} total)
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={!meta.hasPrev}
                    className="btn-glass px-3 py-1.5 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setPage(p => Math.min(meta.totalPages, p + 1))}
                    disabled={!meta.hasNext}
                    className="btn-glass px-3 py-1.5 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Purchase Form Modal */}
      {showForm && (
        <PurchaseForm
          purchase={editingPurchase}
          suppliers={suppliers}
          onClose={handleCloseForm}
          onSubmit={handleSubmit}
          isLoading={formLoading}
        />
      )}
    </div>
  );
}

export default Purchases;