import { forwardRef, InputHTMLAttributes, SelectHTMLAttributes } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface FilterGroupProps {
  label: string;
  children: React.ReactNode;
  className?: string;
}

export const FilterGroup = forwardRef<HTMLDivElement, FilterGroupProps>(
  ({ label, children, className, ...props }, ref) => (
    <div ref={ref} className={cn('flex flex-col gap-1.5', className)} {...props}>
      <label className="text-xs font-medium text-gray-600 uppercase tracking-wider">
        {label}
      </label>
      <div className="relative">{children}</div>
    </div>
  )
);
FilterGroup.displayName = 'FilterGroup';

interface SearchInputProps extends InputHTMLAttributes<HTMLInputElement> {
  placeholder?: string;
  onClear?: () => void;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ placeholder = 'Search...', onClear, className, value, onChange, ...props }, ref) => (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
      <input
        ref={ref}
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className={cn(
          'w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg',
          'bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500',
          'text-sm placeholder:text-gray-400 transition-colors',
          className
        )}
        {...props}
      />
      {onClear && value && (
        <button
          type="button"
          onClick={onClear}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
          aria-label="Clear search"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
);
SearchInput.displayName = 'SearchInput';

interface SelectFilterProps extends SelectHTMLAttributes<HTMLSelectElement> {
  placeholder?: string;
  options: { value: string; label: string }[];
}

export const SelectFilter = forwardRef<HTMLSelectElement, SelectFilterProps>(
  ({ placeholder, options, className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'w-full px-4 py-2 border border-gray-300 rounded-lg',
        'bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500',
        'text-sm transition-colors cursor-pointer',
        className
      )}
      {...props}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  )
);
SelectFilter.displayName = 'SelectFilter';

interface DateRangeFilterProps {
  startDate: string;
  endDate: string;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
  onClear?: () => void;
  className?: string;
}

export function DateRangeFilter({
  startDate,
  endDate,
  onStartChange,
  onEndChange,
  onClear,
  className,
}: DateRangeFilterProps) {
  return (
    <div className={cn('grid grid-cols-2 gap-2', className)}>
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-gray-600 uppercase tracking-wider">Start Date</label>
        <input
          type="date"
          value={startDate}
          onChange={(e) => onStartChange(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm transition-colors"
          placeholder="Start Date"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-gray-600 uppercase tracking-wider">End Date</label>
        <input
          type="date"
          value={endDate}
          onChange={(e) => onEndChange(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm transition-colors"
          placeholder="End Date"
        />
      </div>
      {(startDate || endDate) && onClear && (
        <button
          type="button"
          onClick={onClear}
          className="flex items-center justify-center h-10 px-3 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg transition-colors self-end"
          aria-label="Clear date range"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export interface FilterBarProps {
  children: React.ReactNode;
  className?: string;
  onClearAll?: () => void;
  hasActiveFilters?: boolean;
}

export function FilterBar({ children, className, onClearAll, hasActiveFilters }: FilterBarProps) {
  return (
    <div className={cn('bg-white p-4 rounded-xl shadow-sm border border-gray-100', className)}>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 w-full">
          {children}
        </div>
        {hasActiveFilters && onClearAll && (
          <button
            type="button"
            onClick={onClearAll}
            className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors whitespace-nowrap"
          >
            <X className="h-3.5 w-3.5" />
            Clear all filters
          </button>
        )}
      </div>
    </div>
  );
}