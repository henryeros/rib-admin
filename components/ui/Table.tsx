import React from "react";

interface TableColumn<T> {
    header: string;
    accessor: keyof T | ((row: T) => React.ReactNode);
    className?: string;
}

interface TableProps<T> {
    columns: TableColumn<T>[];
    data: T[];
    onRowClick?: (row: T) => void;
    emptyMessage?: string;
}

export function Table<T>({ columns, data, onRowClick, emptyMessage = "No data available" }: TableProps<T>) {
    return (
        <div className="w-full overflow-x-auto rounded-[8px] border border-[#E3E8EF]">
            <table className="w-full border-collapse min-w-[1000px]">
                <thead>
                    <tr className="bg-[#F8FAFC] text-left">
                        {columns.map((col, index) => (
                            <th
                                key={index}
                                className={`py-4 px-6 text-base font-medium text-[#101828] border-b border-[#E3E8EF] ${col.className || ""}`}
                            >
                                {col.header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {data.length > 0 ? (
                        data.map((row, rowIndex) => (
                            <tr
                                key={rowIndex}
                                onClick={() => onRowClick && onRowClick(row)}
                                className={`border-b border-[#E3E8EF] last:border-b-0 hover:bg-gray-50 transition-colors ${onRowClick ? "cursor-pointer" : ""}`}
                            >
                                {columns.map((col, colIndex) => (
                                    <td
                                        key={colIndex}
                                        className={`py-6 px-6 text-base font-normal text-[#101828] whitespace-nowrap ${col.className || ""}`}
                                    >
                                        {typeof col.accessor === "function"
                                            ? col.accessor(row)
                                            : (row[col.accessor] as React.ReactNode)}
                                    </td>
                                ))}
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan={columns.length} className="py-20 text-center text-[#667085] text-lg font-medium">
                                {emptyMessage}
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}
