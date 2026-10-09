import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, ChevronsUpDown, ArrowUp, ArrowDown, Search } from "lucide-react";
import { Input, Button, EmptyState, Skeleton } from "../ui";
import { cn } from "../../utils";

/**
 * Reusable DataTable with sorting, pagination and search.
 *
 * @param {Object} props
 * @param {Array} props.columns - [{key, header, sortable, render, className}]
 * @param {Array} props.data
 * @param {boolean} props.loading
 * @param {Object} props.pagination - { total, page, limit, totalPages, hasNext, hasPrev }
 * @param {Function} props.onPageChange
 * @param {string} [props.searchPlaceholder]
 * @param {Function} [props.onSearch]
 * @param {React.ReactNode} [props.toolbar]
 * @param {React.ReactNode} [props.emptyState]
 */
export function DataTable({
  columns,
  data = [],
  loading = false,
  pagination,
  onPageChange,
  searchPlaceholder = "Search...",
  onSearch,
  toolbar,
  emptyState,
  rowKey = "_id",
  onRowClick,
  selectable = false,
  selectedIds = [],
  onSelectionChange,
}) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("asc");
  const [search, setSearch] = useState("");
  const [localPage, setLocalPage] = useState(1);

  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    const sorted = [...data].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === "number" && typeof bv === "number") return av - bv;
      return String(av).localeCompare(String(bv));
    });
    return sortDir === "asc" ? sorted : sorted.reverse();
  }, [data, sortKey, sortDir]);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const handleSearch = (e) => {
    setSearch(e.target.value);
    if (onSearch) onSearch(e.target.value);
  };

  const page = pagination?.page || localPage;
  const limit = pagination?.limit || 10;
  const total = pagination?.total ?? data.length;
  const totalPages = pagination?.totalPages ?? Math.ceil(total / limit);
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  const allSelected = selectable && data.length > 0 && selectedIds.length === data.length;
  const toggleAll = () => {
    if (allSelected) onSelectionChange?.([]);
    else onSelectionChange?.(data.map((r) => r[rowKey]));
  };
  const toggleOne = (id) => {
    if (selectedIds.includes(id)) onSelectionChange?.(selectedIds.filter((x) => x !== id));
    else onSelectionChange?.([...selectedIds, id]);
  };

  return (
    <div className="space-y-3">
      {(onSearch || toolbar) && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
          {onSearch ? (
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={handleSearch}
                placeholder={searchPlaceholder}
                className="pl-9"
              />
            </div>
          ) : (
            <div />
          )}
          {toolbar}
        </div>
      )}

      <div className="rounded-xl border border-border overflow-hidden bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-accent/40">
              <tr>
                {selectable && (
                  <th className="px-3 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      className="h-4 w-4 rounded border-border accent-primary"
                    />
                  </th>
                )}
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={cn(
                      "px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap",
                      col.headerClassName
                    )}
                  >
                    {col.sortable ? (
                      <button
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                      >
                        {col.header}
                        {sortKey === col.key ? (
                          sortDir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                        ) : (
                          <ChevronsUpDown className="h-3 w-3 opacity-50" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-t border-border">
                    {selectable && <td className="px-3"><Skeleton className="h-4 w-4" /></td>}
                    {columns.map((c, j) => (
                      <td key={j} className="px-4 py-3">
                        <Skeleton className="h-4 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : sortedData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + (selectable ? 1 : 0)} className="px-4 py-8">
                    {emptyState || (
                      <EmptyState
                        icon={Search}
                        title="No records found"
                        description="Try adjusting your search or filters."
                      />
                    )}
                  </td>
                </tr>
              ) : (
                sortedData.map((row, idx) => (
                  <tr
                    key={row[rowKey] || idx}
                    onClick={() => onRowClick?.(row)}
                    className={cn(
                      "border-t border-border table-row-hover",
                      onRowClick && "cursor-pointer",
                      selectable && selectedIds.includes(row[rowKey]) && "bg-primary/5"
                    )}
                  >
                    {selectable && (
                      <td className="px-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(row[rowKey])}
                          onChange={() => toggleOne(row[rowKey])}
                          className="h-4 w-4 rounded border-border accent-primary"
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td key={col.key} className={cn("px-4 py-3 align-middle", col.className)}>
                        {col.render ? col.render(row) : row[col.key]}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-border px-4 py-3 text-sm">
            <p className="text-muted-foreground">
              Showing <span className="font-medium text-foreground">{from}</span>–
              <span className="font-medium text-foreground">{to}</span> of{" "}
              <span className="font-medium text-foreground">{total}</span>
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={!pagination.hasPrev}
                onClick={() => (onPageChange ? onPageChange(page - 1) : setLocalPage((p) => p - 1))}
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </Button>
              <span className="px-2 text-muted-foreground">
                Page {page} / {totalPages || 1}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!pagination.hasNext}
                onClick={() => (onPageChange ? onPageChange(page + 1) : setLocalPage((p) => p + 1))}
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DataTable;
