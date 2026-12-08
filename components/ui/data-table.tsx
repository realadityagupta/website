import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Column<Row> = {
  header: string;
  cell: (row: Row, index: number) => ReactNode;
  /** Applied to the header and body cell, e.g. "hidden md:table-cell". */
  className?: string;
};

/** Rounded header row over hairline-separated rows. */
export function DataTable<Row>({
  columns,
  rows,
  rowKey,
  caption,
  className,
}: {
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  caption: string;
  className?: string;
}) {
  return (
    <table className={cn("w-full border-separate border-spacing-0 text-caption", className)}>
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          {columns.map((column) => (
            <th
              key={column.header}
              scope="col"
              className={cn(
                "h-12 border-y border-input px-4 text-left font-normal first:rounded-l-table first:border-l last:rounded-r-table last:border-r md:px-6",
                column.className,
              )}
            >
              {column.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={rowKey(row)} className="transition-colors duration-200 hover:bg-glass">
            {columns.map((column) => (
              <td
                key={column.header}
                className={cn(
                  "h-16 border-b border-border px-4 md:px-6",
                  column.className,
                )}
              >
                {column.cell(row, index)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
