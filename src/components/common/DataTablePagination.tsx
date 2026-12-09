import type { Table as TanStackTable } from '@tanstack/react-table';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Button } from './Button';
import { Select } from './Select';

export interface DataTablePaginationProps<TData> {
  table: TanStackTable<TData>;
  pageSizes?: number[];
}

export function DataTablePagination<TData>({
  table,
  pageSizes = [5, 10, 20, 50],
}: DataTablePaginationProps<TData>) {
  const { pageIndex, pageSize } = table.getState().pagination;
  const pageCount = Math.max(1, table.getPageCount());

  const pageSizeOptions = pageSizes.map((size) => ({
    label: String(size),
    value: String(size),
  }));

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-text-muted">
      <div className="flex items-center gap-2">
        <span>Rows per page</span>
        <div className="w-20">
          <Select
            aria-label="Rows per page"
            size="sm"
            options={pageSizeOptions}
            value={String(pageSize)}
            onChange={(value) => table.setPageSize(Number(value))}
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span>
          Page {pageIndex + 1} of {pageCount}
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => table.firstPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="First page"
          >
            <ChevronsLeft size={14} />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="Previous page"
          >
            <ChevronLeft size={14} />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label="Next page"
          >
            <ChevronRight size={14} />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => table.lastPage()}
            disabled={!table.getCanNextPage()}
            aria-label="Last page"
          >
            <ChevronsRight size={14} />
          </Button>
        </div>
      </div>
    </div>
  );
}

