import { useEffect, useState } from 'react';
import { apiHelpers } from '../services/api';
import { SalesInvoice, Customer } from '@shopstock/shared/types';
import { formatCurrency, formatDate } from '@shopstock/shared/utils';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Eye,
  CreditCard,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { FilterBar, FilterGroup, SearchInput, SelectFilter, DateRangeFilter } from '../components/ui/filter-group';
import { SaleForm } from '../components/SaleForm';
import { cn } from '../utils/cn';

interface SalesResponse {
  invoices: SalesInvoice[];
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
    PENDING: 'badge-warning',
    COMPLETED: 'badge-success',
    FINALIZED: 'badge-primary',
    CANCELLED: 'badge-danger',
    REFUNDED: 'badge-accent',
    RETURNED: 'badge-accent',
  };
  return badges[status] || 'badge-gray';
};

const getPaymentStatusBadge = (status: string) => {
  const badges: Record<string, string> = {
    UNPAID: 'badge-danger',
    PARTIALLY_PAID: 'badge-warning',
    PAID: 'badge-success',
    REFUNDED: 'badge-accent',
  };
  return badges[status] || 'badge-gray';
};

export function Sales() {
  const [invoices, setInvoices] = useState<SalesInvoice[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [meta, setMeta] = useState<SalesResponse['meta'] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingSale, setEditingSale] = useState<SalesInvoice | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchCustomers();
    fetchSales();
  }, [page, search, customerId, startDate, endDate, paymentStatus]);

  const fetchCustomers = async () => {
    try {
      const response = await apiHelpers.getCustomers({ limit: 100, isActive: true });
      setCustomers(response.data.data.customers || []);
    } catch (error) {
      console.error('Failed to fetch customers:', error);
    }
  };

  const fetchSales = async () => {
    try {
      setLoading(true);
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (customerId) params.customerId = customerId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (paymentStatus) params.paymentStatus = paymentStatus;

      const response = await apiHelpers.getSales(params);
      const data = response.data.data;
      setInvoices(data.invoices || []);
      setMeta(data.meta || null);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch sales');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const params: any = {};
      if (search) params.search = search;
      if (customerId) params.customerId = customerId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (paymentStatus) params.paymentStatus = paymentStatus;

      const response = await apiHelpers.exportSales(params);
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sales-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Export completed');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Export failed');
    }
  };

  const handleCreate = () => {
    setEditingSale(null);
    setShowForm(true);
  };

  const handleEdit = (sale: SalesInvoice) => {
    setEditingSale(sale);
    setShowForm(true);
  };

  const handleSubmit = async (data: any) => {
    setFormLoading(true);
    try {
      if (editingSale) {
        await apiHelpers.updateSale(editingSale.id, data);
        toast.success('Sale updated successfully');
      } else {
        await apiHelpers.createSale(data);
        toast.success('Sale created successfully');
      }
      setShowForm(false);
      fetchSales();
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || 'Failed to save sale');
    } finally {
      setFormLoading(false);
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingSale(null);
  };

  return (
    <div className="space-y-6 animate-in stagger-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Sales</h1>
          <p className="text-muted-foreground mt-1">Manage sales invoices and customer orders</p>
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
            <span>New Sale</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card">
        <FilterBar
          hasActiveFilters={!!(search || customerId || startDate || endDate || paymentStatus)}
          onClearAll={() => {
            setSearch('');
            setCustomerId('');
            setStartDate('');
            setEndDate('');
            setPaymentStatus('');
          }}
        >
          <FilterGroup label="Search">
            <SearchInput
              placeholder="Search invoice #, customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
            />
          </FilterGroup>
          <FilterGroup label="Customer">
            <SelectFilter
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              placeholder="All Customers"
              options={customers.map(c => ({ value: c.id, label: c.businessName }))}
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
                { value: 'REFUNDED', label: 'Refunded' },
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
        ) : invoices.length === 0 ? (
          <div className="text-center py-16">
            <div className="p-4 rounded-full bg-primary/10 text-primary mx-auto mb-4 w-fit">
              <CreditCard className="h-10 w-10" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">No sales found</h3>
            <p className="text-muted-foreground mb-4">Get started by creating a new sales invoice.</p>
            <button
              onClick={handleCreate}
              className="btn-primary"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Sale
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
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Items</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Payment</th>
                    <th className="px-5 py-4 text-right">Total</th>
                    <th className="px-5 py-4 text-right">Balance</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 dark:divide-slate-700/30">
                  {invoices.map(invoice => (
                    <tr key={invoice.id} className="transition-all duration-150 hover:bg-white/5 dark:hover:bg-slate-800/50">
                      <td className="px-5 py-4">
                        <a href={`/sales/${invoice.id}`} className="font-mono text-sm font-medium text-primary hover:underline">
                          {invoice.invoiceNumber}
                        </a>
                      </td>
                      <td className="px-5 py-4 text-sm text-foreground">{formatDate(invoice.invoiceDate)}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <CreditCard className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm text-foreground">{invoice.customer?.businessName || 'Walk-in'}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-foreground">{invoice._count?.items || 0}</td>
                      <td className="px-5 py-4">
                        <span className={cn('badge', getStatusBadge(invoice.status))}>
                          {invoice.status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={cn('badge', getPaymentStatusBadge(invoice.paymentStatus))}>
                          {invoice.paymentStatus.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right text-sm font-medium text-foreground">{formatCurrency(invoice.grandTotal)}</td>
                      <td className="px-5 py-4 text-right text-sm font-medium text-foreground">{formatCurrency(invoice.balanceDue)}</td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleEdit(invoice)}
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

      {/* Sale Form Modal */}
      {showForm && (
        <SaleForm
          sale={editingSale}
          customers={customers.map(c => ({ id: c.id, name: c.businessName }))}
          onClose={handleCloseForm}
          onSubmit={handleSubmit}
          isLoading={formLoading}
        />
      )}
    </div>
  );
}

export default Sales;