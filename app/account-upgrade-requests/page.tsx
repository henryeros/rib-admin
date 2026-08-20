'use client'
import React, { useState, useEffect, useCallback } from 'react';
import AppLayout from "@/layouts/appLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { DatePicker } from "@/components/ui/DatePicker";
import { Table } from "@/components/ui/Table";
import { IoSearchOutline, IoChevronForward } from "react-icons/io5";
import { useRouter } from 'next/navigation';

import { apiRequest } from "@/utils/api";

// Base Status labels (will be overridden dynamically in component)
const getStatusEnum = (isApprover: boolean): Record<number, string> => ({
    1: 'Initiated',
    2: isApprover ? 'Reviewed' : 'Pending',
    3: 'Approved',
    4: 'Declined',
    5: 'FinacleApproved',
});

// Tier display map
function formatTier(tier: string): string {
    if (tier === 'Tier2') return 'Tier 2 Savings';
    if (tier === 'Tier3') return 'Tier 3 Savings';
    return tier ?? '—';
}

// API Response shape
interface ApiRequestItem {
    id: number;
    accountNumber: string;
    bankCustomerId: string;
    firstname: string;
    lastname: string;
    requestedTier: string;
    currentTier: string;
    requestedDate: string;
    status: number;
    modifiedBy: string | null;
    rejectionReason: string | null;
    additionalRejectionReason: string | null;
    modifiedDate: string;
}

// UI row shape
interface RequestData {
    id: number;
    requestDate: string;
    userName: string;
    firstName: string;
    lastName: string;
    accountNo: string;
    upgradeType: string;
    statusCode: number;
    status: string;
    raw: ApiRequestItem;
}

// Filter state
interface Filters {
    date: string;
    accountNumber: string;
    tier: string;
    status: string;
}

export default function AccountUpgradeRequests() {
    const router = useRouter();
    const [userRole, setUserRole] = useState<string | null>(null);
    const [data, setData] = useState<RequestData[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchName, setSearchName] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalRecords, setTotalRecords] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [appliedFilters, setAppliedFilters] = useState<Filters>({
        date: '',
        accountNumber: '',
        tier: '',
        status: '2',
    });
    const [pendingFilters, setPendingFilters] = useState<Filters>({
        date: '',
        accountNumber: '',
        tier: '',
        status: '2',
    });

    useEffect(() => {
        const userStr = localStorage.getItem('user');
        if (userStr) {
            try {
                const user = JSON.parse(userStr);
                const role = user.roleType || '';
                setUserRole(role);

                // If not an approver, remove the default status filter from initial payload
                const isApprover = role !== 'Reviewer' && role !== 'Initiator';
                if (!isApprover) {
                    setAppliedFilters(prev => ({ ...prev, status: '' }));
                    setPendingFilters(prev => ({ ...prev, status: '' }));
                }
            } catch (e) {
                console.error("Failed to parse user", e);
                setUserRole('');
            }
        } else {
            setUserRole('');
        }
    }, []);

    const isApprover = userRole !== null && userRole !== 'Reviewer' && userRole !== 'Initiator';
    const statusEnum = getStatusEnum(isApprover);

    const fetchData = useCallback(async (filters: Filters, page: number, size: number) => {
        setIsLoading(true);
        try {
            const payload: Record<string, any> = {
                pageNumber: page,
                pageSize: size,
            };

            if (filters.date) payload.requestedDate = new Date(filters.date).toISOString();
            if (filters.accountNumber) payload.accountNumber = filters.accountNumber;
            if (filters.status) payload.status = parseInt(filters.status);
            if (filters.tier) payload.tier = parseInt(filters.tier);

            const response = await apiRequest('AccountUpgrade/requests', { payload });

            if (response?.isSuccessful && Array.isArray(response.data)) {
                const mapped: RequestData[] = response.data.map((item: ApiRequestItem) => ({
                    id: item.id,
                    requestDate: item.requestedDate
                        ? new Date(item.requestedDate).toLocaleString('en-GB', {
                            day: '2-digit', month: '2-digit', year: 'numeric',
                            hour: '2-digit', minute: '2-digit'
                        })
                        : '—',
                    userName: item.bankCustomerId || '—',
                    firstName: item.firstname || '—',
                    lastName: item.lastname || '—',
                    accountNo: item.accountNumber || '—',
                    upgradeType: formatTier(item.requestedTier),
                    statusCode: item.status,
                    status: statusEnum[item.status] ?? 'Unknown',
                    raw: item,
                }));
                setData(mapped);
                setTotalRecords(response.totalRecords || (response.data.length + (page > 1 ? (page - 1) * size : 0))); // Fallback if totalRecords missing
                setTotalPages(response.totalPages || Math.ceil((response.totalRecords || response.data.length) / size));
            } else {
                setData([]);
                setTotalRecords(0);
                setTotalPages(1);
            }
        } catch {
            setData([]);
            setTotalRecords(0);
            setTotalPages(1);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (userRole === null) return; // Wait for role to be determined
        fetchData(appliedFilters, currentPage, pageSize);
    }, [fetchData, appliedFilters, currentPage, pageSize, userRole]);

    const handleApply = () => {
        setCurrentPage(1);
        setAppliedFilters({ ...pendingFilters });
    };

    const handleReset = () => {
        const empty: Filters = { date: '', accountNumber: '', tier: '', status: '' };
        setPendingFilters(empty);
        setAppliedFilters(empty);
        setSearchName('');
        setPageSize(10);
        setCurrentPage(1);
    };

    // Client-side name filter
    const filteredData = searchName.trim()
        ? data.filter(row => {
            const q = searchName.toLowerCase();
            return (
                row.firstName.toLowerCase().includes(q) ||
                row.lastName.toLowerCase().includes(q) ||
                `${row.firstName} ${row.lastName}`.toLowerCase().includes(q) ||
                row.accountNo.toLowerCase().includes(q)
            );
        })
        : data;

    // Reset page when search changes
    const handleSearchChange = (value: string) => {
        setSearchName(value);
        setCurrentPage(1);
    };

    // Pagination derived values
    const paginatedData = filteredData;
    const startItem = filteredData.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
    const endItem = Math.min(currentPage * pageSize, totalRecords);

    const statusColorMap: Record<string, string> = {
        'Approved': 'bg-[#ECFDF3] text-[#079455]',
        'Declined': 'bg-[#FEF3F2] text-[#F04438]',
        'Reviewed': 'bg-[#FFFCF5] text-[#F79009]',
        'Pending': 'bg-[#FFFCF5] text-[#F79009]',
        'Initiated': 'bg-[#EEF2F6] text-[#697586]',
        'FinacleApproved': 'bg-[#EBF5FF] text-[#0088FF]',
    };

    const columns = [
        { header: "Request Date", accessor: "requestDate" as keyof RequestData },
        { header: "Bank Customer ID", accessor: "userName" as keyof RequestData },
        { header: "First Name", accessor: "firstName" as keyof RequestData },
        { header: "Last Name", accessor: "lastName" as keyof RequestData },
        { header: "Account No", accessor: "accountNo" as keyof RequestData },
        {
            header: "Upgrade Type",
            accessor: (row: RequestData) => (
                <span className={`px-2 py-1 rounded-[4px] text-[12px] font-medium ${row.upgradeType === 'Tier 2 Savings' ? 'bg-[#EBF5FF] text-[#0088FF]' :
                    row.upgradeType === 'Tier 3 Savings' ? 'bg-[#FBEDFC] text-[#CB30E0]' : 'bg-gray-100 text-gray-600'
                    }`}>
                    {row.upgradeType}
                </span>
            )
        },
        {
            header: "Status",
            accessor: (row: RequestData) => (
                <span className={`px-3 py-1 rounded-[16px] text-[14px] font-medium flex items-center justify-center w-fit ${statusColorMap[row.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {row.status}
                </span>
            )
        },
        {
            header: "",
            accessor: () => (
                <div className="text-[#697586] cursor-pointer hover:text-gray-900">
                    <IoChevronForward size={20} />
                </div>
            )
        }
    ];

    const handleRowClick = (row: RequestData) => {
        if (typeof window !== 'undefined') {
            sessionStorage.setItem('selectedAccountUpgradeRequest', JSON.stringify(row.raw));
        }
        router.push(`/account-upgrade-requests/details?id=${row.id}`);
    };

    return (
        <AppLayout>
            <div className="p-6 space-y-6">
                <AccountUpgradeRequestsHeader
                    isApprover={isApprover}
                    filters={pendingFilters}
                    onFilterChange={(key, value) =>
                        setPendingFilters(prev => ({ ...prev, [key]: value }))
                    }
                    onApply={handleApply}
                    onReset={handleReset}
                />

                <div className="space-y-4">
                    <div className="flex lg:flex-row flex-col items-center justify-between gap-4">
                        <p className="text-[#101828] font-medium text-[20px]">All Requests</p>
                        <div className="lg:w-1/3 w-full">
                            <Input
                                placeholder="Search by name or account no....."
                                leftIcon={<IoSearchOutline size={20} />}
                                value={searchName}
                                onChange={(e) => handleSearchChange(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="mt-6">
                        {isLoading ? (
                            <div className="flex justify-center items-center py-20">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                            </div>
                        ) : (
                            <>
                                <Table
                                    columns={columns}
                                    data={paginatedData}
                                    onRowClick={handleRowClick}
                                    emptyMessage="Sorry, no requests at this moment"
                                />

                                {/* Pagination bar */}
                                {filteredData.length > 0 && (
                                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6 px-1">
                                        {/* Count */}
                                        <div className="flex items-center gap-4">
                                            <p className="text-[#667085] text-sm whitespace-nowrap">
                                                Showing <span className="font-medium text-[#101828]">{startItem}–{endItem}</span> of{' '}
                                                <span className="font-medium text-[#101828]">{totalRecords}</span> requests
                                            </p>
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm text-[#667085] whitespace-nowrap">Rows per page:</span>
                                                <select
                                                    value={pageSize}
                                                    onChange={(e) => {
                                                        setPageSize(Number(e.target.value));
                                                        setCurrentPage(1);
                                                    }}
                                                    className="bg-transparent border border-[#D0D5DD] rounded-[8px] px-2 py-1 text-sm font-medium text-[#344054] outline-none cursor-pointer hover:bg-[#F9FAFB] transition-colors"
                                                >
                                                    {[10, 20, 30, 50].map(size => (
                                                        <option key={size} value={size}>{size}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>

                                        {/* Page buttons */}
                                        <div className="flex items-center gap-1">
                                            {/* Prev */}
                                            <button
                                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                                disabled={currentPage === 1}
                                                className="flex items-center gap-1 px-3 py-2 rounded-[8px] text-sm font-medium text-[#344054] border border-[#D0D5DD] hover:bg-[#F9FAFB] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                            >
                                                ← Prev
                                            </button>

                                            {/* Page numbers */}
                                            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                                                <button
                                                    key={page}
                                                    onClick={() => setCurrentPage(page)}
                                                    className={`w-9 h-9 rounded-[8px] text-sm font-medium transition-colors ${page === currentPage
                                                        ? 'bg-[#002244] text-white'
                                                        : 'text-[#344054] border border-[#D0D5DD] hover:bg-[#F9FAFB]'
                                                        }`}
                                                >
                                                    {page}
                                                </button>
                                            ))}

                                            {/* Next */}
                                            <button
                                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                                disabled={currentPage === totalPages}
                                                className="flex items-center gap-1 px-3 py-2 rounded-[8px] text-sm font-medium text-[#344054] border border-[#D0D5DD] hover:bg-[#F9FAFB] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                            >
                                                Next →
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    )
}

interface HeaderProps {
    isApprover: boolean;
    filters: Filters;
    onFilterChange: (key: keyof Filters, value: string) => void;
    onApply: () => void;
    onReset: () => void;
}

const AccountUpgradeRequestsHeader = ({ isApprover, filters, onFilterChange, onApply, onReset }: HeaderProps) => {
    const transparentInputStyle = "!bg-transparent border border-[#E3E8EF]";

    return (
        <div className="flex lg:flex-row flex-col items-end lg:items-center justify-between gap-4 w-full">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 w-full lg:w-3/4">
                <DatePicker
                    label="Filter by Date"
                    className={transparentInputStyle}
                    value={filters.date}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => onFilterChange('date', e.target.value)}
                />
                <Input
                    label="Account Number"
                    placeholder="Enter Account No"
                    className={transparentInputStyle}
                    value={filters.accountNumber}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => onFilterChange('accountNumber', e.target.value)}
                />
                <Select
                    label="Upgrade Type"
                    placeholder="Select upgrade type"
                    className={transparentInputStyle}
                    value={filters.tier}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => onFilterChange('tier', e.target.value)}
                    options={[
                        { value: "2", label: "Tier 2 Savings" },
                        { value: "3", label: "Tier 3 Savings" }
                    ]}
                />
                <Select
                    label="Status"
                    placeholder="Select status"
                    className={transparentInputStyle}
                    value={filters.status}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => onFilterChange('status', e.target.value)}
                    options={[
                        { value: "1", label: "Initiated" },
                        { value: "2", label: isApprover ? "Reviewed" : "Pending" },
                        { value: "3", label: "Approved" },
                        { value: "4", label: "Declined" },
                        { value: "5", label: "FinacleApproved" },
                    ]}
                />
            </div>
            <div className="flex items-center gap-4 w-full lg:w-auto mt-4 lg:mt-6">
                <Button onClick={onApply} className="w-full lg:w-auto px-8">Apply</Button>
                <button
                    onClick={onReset}
                    className="text-[#697586] font-medium text-sm hover:text-gray-900 transition-colors whitespace-nowrap"
                >
                    Reset Filter
                </button>
            </div>
        </div>
    );
};