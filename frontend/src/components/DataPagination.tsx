import React from 'react';

interface DataPaginationProps {
  page: number;
  pageSize: number;
  totalCount: number;
  visibleCount: number;
  onPageChange: (nextPage: number) => void;
}

export const DataPagination: React.FC<DataPaginationProps> = ({
  page,
  pageSize,
  totalCount,
  visibleCount,
  onPageChange,
}) => (
  <div className="flex items-center justify-between border-t border-[#DCDAD0] px-4 py-3 text-xs text-[#8A928C]">
    <span>
      Showing {visibleCount} of {totalCount} records
    </span>
    <div className="flex gap-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="border border-[#DCDAD0] px-3 py-1 disabled:opacity-40"
      >
        Previous
      </button>
      <button
        type="button"
        disabled={page * pageSize >= totalCount}
        onClick={() => onPageChange(page + 1)}
        className="border border-[#DCDAD0] px-3 py-1 disabled:opacity-40"
      >
        Next
      </button>
    </div>
  </div>
);
