"use client";

import { useMemo } from "react";
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable, type ColumnDef as TColumnDef, type RowSelectionState } from "@tanstack/react-table";
import clsx from "clsx";
import type { ColumnDef, Row } from "@/lib/list/types";
import { formatCell } from "@/lib/format";

type Props = {
  columns: ColumnDef[];
  rows: Row[];
  checkable: boolean;
  sort: string;
  onSort: (sort: string) => void;
  selection: RowSelectionState;
  onSelection: (s: RowSelectionState) => void;
  onOpen?: (row: Row) => void;
  rowTone?: (row: Row) => "red" | undefined;
  rowNumberStart?: number;
  loading?: boolean;
};

const TONE: Record<string, string> = {
  red: "bg-red-600 text-white",
  green: "bg-green-600 text-white",
  blue: "bg-brand text-white",
  gray: "bg-gray-400 text-white",
};

const helper = createColumnHelper<Row>();

export default function DataGrid({ columns, rows, checkable, sort, onSort, selection, onSelection, onOpen, rowTone, rowNumberStart, loading }: Props) {
  const [sortKey, sortDir] = sort.split(",");

  const defs = useMemo(() => {
    const list: TColumnDef<Row, unknown>[] = [];
    if (checkable) {
      list.push(
        helper.display({
          id: "_select",
          header: ({ table }) => (
            <input type="checkbox" aria-label="전체 선택" checked={table.getIsAllRowsSelected()} onChange={table.getToggleAllRowsSelectedHandler()} />
          ),
          cell: ({ row }) => <input type="checkbox" aria-label="행 선택" checked={row.getIsSelected()} onChange={row.getToggleSelectedHandler()} />,
          size: 40,
        }) as TColumnDef<Row, unknown>,
      );
    }
    if (rowNumberStart !== undefined) {
      list.push(helper.display({ id: "_no", header: "No", cell: ({ row }) => rowNumberStart - row.index, size: 60 }) as TColumnDef<Row, unknown>);
    }
    for (const c of columns) {
      list.push(
        helper.accessor((r) => r[c.key], {
          id: c.key,
          header: c.header,
          size: c.width ?? Math.max(90, c.header.length * 16 + 30),
          cell: ({ row, getValue }) => {
            const text = formatCell(getValue(), c.format);
            const b = c.badge;
            const showBadge = b && (b.equals !== undefined ? row.original[b.whenKey] === b.equals : !!row.original[b.whenKey]);
            const content = (
              <>
                {showBadge && <span className={clsx("badge mr-1.5", TONE[b!.tone])}>{b!.text}</span>}
                {text}
              </>
            );
            return c.link && onOpen ? (
              <button type="button" className="text-left hover:text-brand hover:underline" onClick={() => onOpen(row.original)}>
                {content}
              </button>
            ) : (
              content
            );
          },
        }) as TColumnDef<Row, unknown>,
      );
    }
    return list;
  }, [columns, checkable, onOpen, rowNumberStart]);

  const table = useReactTable({
    data: rows,
    columns: defs,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (r) => String(r.id),
    manualSorting: true,
    manualPagination: true,
    state: { rowSelection: selection },
    onRowSelectionChange: (u) => onSelection(typeof u === "function" ? u(selection) : u),
    enableRowSelection: checkable,
  });

  const colAlign = (id: string) => columns.find((c) => c.key === id);

  return (
    <div className="overflow-x-auto rounded border border-line">
      <table aria-busy={!!loading} className="w-full min-w-max border-collapse text-[13px]">
        <thead className="bg-label text-gray-700">
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((h) => {
                const c = colAlign(h.column.id);
                const sortable = !!c?.sortable;
                const active = sortKey === h.column.id;
                return (
                  <th
                    key={h.id}
                    style={{ minWidth: h.getSize() }}
                    aria-sort={active ? (sortDir === "desc" ? "descending" : "ascending") : undefined}
                    className={clsx("h-10 border-b border-line px-2 text-center font-semibold whitespace-nowrap", sortable && "cursor-pointer select-none hover:bg-gray-200")}
                    onClick={sortable ? () => onSort(`${h.column.id},${active && sortDir === "asc" ? "desc" : "asc"}`) : undefined}
                  >
                    {flexRender(h.column.columnDef.header, h.getContext())}
                    {sortable && <span className={clsx("ml-1 text-[11px]", active ? "text-brand" : "text-gray-400")}>{active ? (sortDir === "desc" ? "↓" : "↑") : "⇅"}</span>}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={defs.length} className="h-32 text-center text-gray-500">
                {loading ? "불러오는 중…" : "검색결과가 없습니다."}
              </td>
            </tr>
          ) : (
            table.getRowModel().rows.map((r) => (
              <tr key={r.id} className={clsx("border-b border-line last:border-b-0 hover:bg-blue-50/50", r.getIsSelected() && "bg-blue-50", rowTone?.(r.original) === "red" && "font-medium text-red-600")}>
                {r.getVisibleCells().map((cell) => {
                  const c = colAlign(cell.column.id);
                  return (
                    <td key={cell.id} className={clsx("h-10 px-2 whitespace-nowrap", c?.align === "left" ? "text-left" : c?.align === "right" || c?.format === "money" ? "text-right" : "text-center")}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
