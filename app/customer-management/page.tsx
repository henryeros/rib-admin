'use client'
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import AppLayout from "@/layouts/appLayout";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Table } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import { Toast, ToastType } from "@/components/ui/Toast";
import { apiRequest } from "@/utils/api";
import { IoSearchOutline, IoEllipsisVertical, IoKeyOutline, IoLockClosedOutline, IoLockOpenOutline } from "react-icons/io5";

interface Customer {
    firstName: string;
    lastName: string;
    middleName: string | null;
    bankCustomerId: string;
    email: string;
    phoneNumber: string;
    dateCreated: string;
    status: string;
    accountNumbers: string[];
}

interface Filters {
    email: string;
    phoneNumber: string;
    status: string;
    accountNumber: string;
}

// ----------------------------------------------
//  ActionCell — dropdown rendered via React Portal
//  so it always escapes the table's overflow container
// ----------------------------------------------
interface ActionCellProps {
    row: Customer;
    activeDropdownRowId: string | null;
    dropdownPos: { top: number; right: number } | null;
    setActiveDropdownRowId: (id: string | null) => void;
    setDropdownPos: (pos: { top: number; right: number } | null) => void;
    setSelectedCustomer: (c: Customer | null) => void;
    setShowConfirmModal: (v: boolean) => void;
    setStatusCustomer: (c: Customer | null) => void;
    setShowStatusModal: (v: boolean) => void;
}

function ActionCell({
    row,
    activeDropdownRowId,
    dropdownPos,
    setActiveDropdownRowId,
    setDropdownPos,
    setSelectedCustomer,
    setShowConfirmModal,
    setStatusCustomer,
    setShowStatusModal,
}: ActionCellProps) {
    const btnRef = useRef<HTMLButtonElement>(null);
    const isOpen = activeDropdownRowId === row.bankCustomerId;

    const handleToggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isOpen) {
            setActiveDropdownRowId(null);
            setDropdownPos(null);
        } else {
            const rect = btnRef.current?.getBoundingClientRect();
            if (rect) {
                setDropdownPos({
                    top: rect.bottom + window.scrollY + 4,
                    right: window.innerWidth - rect.right,
                });
            }
            setActiveDropdownRowId(row.bankCustomerId);
        }
    };

    return (
        <div className="relative">
            <button
                ref={btnRef}
                onClick={handleToggle}
                className="actions-menu-btn p-2 hover:bg-gray-100 rounded-full transition-colors flex items-center justify-center cursor-pointer"
            >
                <IoEllipsisVertical size={18} className="text-[#667085]" />
            </button>

            {isOpen && dropdownPos && createPortal(
                <>
                    {/* Backdrop to close dropdown on outside click */}
                    <div
                        className="fixed inset-0 z-40 bg-transparent cursor-default"
                        onClick={(e) => {
                            e.stopPropagation();
                            setActiveDropdownRowId(null);
                            setDropdownPos(null);
                        }}
                    />
                    {/* Dropdown menu — rendered at body level, positioned via fixed coords */}
                    <div
                        style={{
                            position: 'fixed',
                            top: dropdownPos.top,
                            right: dropdownPos.right,
                        }}
                        className="w-48 bg-white border border-[#E3E8EF] rounded-[12px] shadow-xl p-1.5 z-50 font-normal"
                    >
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                setActiveDropdownRowId(null);
                                setDropdownPos(null);
                                setSelectedCustomer(row);
                                setShowConfirmModal(true);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-[#344054] hover:bg-[#F8FAFC] hover:text-[#101828] rounded-[8px] transition-colors cursor-pointer"
                        >
                            <IoKeyOutline size={18} className="text-[#667085]" />
                            <span>Reset Password</span>
                        </button>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                setActiveDropdownRowId(null);
                                setDropdownPos(null);
                                setStatusCustomer(row);
                                setShowStatusModal(true);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-[#344054] hover:bg-[#F8FAFC] hover:text-[#101828] rounded-[8px] transition-colors cursor-pointer"
                        >
                            {row.status === 'Active' ? (
                                <>
                                    <IoLockClosedOutline size={18} className="text-[#667085]" />
                                    <span>Lock Account</span>
                                </>
                            ) : (
                                <>
                                    <IoLockOpenOutline size={18} className="text-[#667085]" />
                                    <span>Unlock Account</span>
                                </>
                            )}
                        </button>
                    </div>
                </>,
                document.body
            )}
        </div>
    );
}

export default function CustomerManagementPage() {

    const [customers, setCustomers] = useState<Customer[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isResetting, setIsResetting] = useState(false);
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [showOnlyFirstCustomer, setShowOnlyFirstCustomer] = useState(true);

    // Dropdown & Status Toggle state
    const [activeDropdownRowId, setActiveDropdownRowId] = useState<string | null>(null);
    const [dropdownPos, setDropdownPos] = useState<{ top: number; right: number } | null>(null);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [statusCustomer, setStatusCustomer] = useState<Customer | null>(null);
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalRecords, setTotalRecords] = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    const [appliedFilters, setAppliedFilters] = useState<Filters>({
        email: '',
        phoneNumber: '',
        status: '',
        accountNumber: '',
    });

    const [pendingFilters, setPendingFilters] = useState<Filters>({
        email: '',
        phoneNumber: '',
        status: '',
        accountNumber: '',
    });

    const [toast, setToast] = useState<{ message: string; type: ToastType; isVisible: boolean }>({
        message: '', type: 'success', isVisible: false,
    });

    const showToast = (message: string, type: ToastType) => {
        setToast({ message, type, isVisible: true });
    };


    const handleToggleStatus = async () => {
        if (!statusCustomer) return;

        setIsUpdatingStatus(true);
        try {
            const response = await apiRequest('UserManagement/toggle-status', {
                payload: {
                    bankCustomerId: statusCustomer.bankCustomerId,
                    modifiedBy: null,
                    modifierIp: null
                }
            });

            if (response?.isSuccessful) {
                const newStatus = statusCustomer.status === 'Active' ? 'Inactive' : 'Active';
                showToast(response.description || `Customer status updated to ${newStatus} successfully`, 'success');

                // Update customer status locally in real-time
                setCustomers(prev => prev.map(c =>
                    c.bankCustomerId === statusCustomer.bankCustomerId
                        ? { ...c, status: newStatus }
                        : c
                ));
                setShowStatusModal(false);
                setStatusCustomer(null);
            } else {
                showToast(response?.description || 'Failed to update status', 'error');
            }
        } catch (error: any) {
            showToast(error?.response?.data?.description || 'An error occurred while updating status', 'error');
        } finally {
            setIsUpdatingStatus(false);
        }
    };

    const fetchCustomers = useCallback(async (filters: Filters, page: number, size: number) => {
        setIsLoading(true);
        try {
            const payload: any = {
                pageNumber: page,
                pageSize: size,
            };

            if (filters.email) payload.email = filters.email;
            if (filters.phoneNumber) payload.phoneNumber = filters.phoneNumber;
            if (filters.status) payload.status = filters.status;
            if (filters.accountNumber) payload.accountNumber = filters.accountNumber;

            const response = await apiRequest('UserManagement/customers', { payload });

            if (response?.isSuccessful && Array.isArray(response.data)) {
                setCustomers(response.data);
                setTotalRecords(response.totalRecords || response.data.length);
                setTotalPages(response.totalPages || 1);
            } else {
                setCustomers([]);
                setTotalRecords(0);
                setTotalPages(1);
            }
        } catch (error) {
            console.error("Failed to fetch customers:", error);
            showToast('Failed to load customers', 'error');
            setCustomers([]);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCustomers(appliedFilters, currentPage, pageSize);
    }, [fetchCustomers, appliedFilters, currentPage, pageSize]);

    const handleApply = () => {
        setCurrentPage(1);
        setAppliedFilters({ ...pendingFilters });
    };

    const handleReset = () => {
        const empty: Filters = { email: '', phoneNumber: '', status: '', accountNumber: '' };
        setPendingFilters(empty);
        setAppliedFilters(empty);
        setCurrentPage(1);
    };

    const handleResetPassword = async () => {
        if (!selectedCustomer) return;

        setIsResetting(true);
        try {
            const response = await apiRequest('Auth/reset-customer-password', {
                payload: {
                    bankCustomerId: selectedCustomer.bankCustomerId,
                    accountNumber: selectedCustomer.accountNumbers?.[0] || ""
                }
            });

            if (response?.isSuccessful) {
                showToast(response.description || 'Password reset successful', 'success');
                setShowConfirmModal(false);
                setSelectedCustomer(null);
            } else {
                showToast(response?.description || 'Reset failed', 'error');
            }
        } catch (error: any) {
            showToast(error?.response?.data?.description || 'An error occurred during password reset', 'error');
        } finally {
            setIsResetting(false);
        }
    };

    const columns = [
        {
            header: "Full Name",
            accessor: (row: Customer) => `${row.firstName} ${row.lastName}`
        },
        { header: "Customer ID", accessor: "bankCustomerId" as keyof Customer },
        {
            header: "Account Number(s)",
            accessor: (row: Customer) => (
                <div className="flex flex-wrap gap-1">
                    {row.accountNumbers && row.accountNumbers.length > 0
                        ? row.accountNumbers.map((acct, i) => (
                            <span
                                key={i}
                                className="px-2 py-0.5 rounded-[8px] text-sm font-medium bg-[#EFF8FF] text-[#1570EF] border border-[#B2DDFF]"
                            >
                                {acct}
                            </span>
                        ))
                        : <span className="text-[#667085]">—</span>
                    }
                </div>
            )
        },
        { header: "Email Address", accessor: "email" as keyof Customer },
        { header: "Phone Number", accessor: "phoneNumber" as keyof Customer },
        {
            header: "Status",
            accessor: (row: Customer) => (
                <span className={`px-3 py-1 rounded-[16px] text-sm font-medium ${row.status === 'Active' ? 'bg-[#ECFDF3] text-[#079455]' : 'bg-[#FEF3F2] text-[#F04438]'
                    }`}>
                    {row.status}
                </span>
            )
        },
        {
            header: "Actions",
            accessor: (row: Customer) => (
                <ActionCell
                    row={row}
                    activeDropdownRowId={activeDropdownRowId}
                    dropdownPos={dropdownPos}
                    setActiveDropdownRowId={setActiveDropdownRowId}
                    setDropdownPos={setDropdownPos}
                    setSelectedCustomer={setSelectedCustomer}
                    setShowConfirmModal={setShowConfirmModal}
                    setStatusCustomer={setStatusCustomer}
                    setShowStatusModal={setShowStatusModal}
                />
            )
        }
    ];

    // Calculate pagination range
    const startItem = customers.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
    const endItem = Math.min(currentPage * pageSize, totalRecords || (currentPage * pageSize));

    return (
        <AppLayout>
            <Toast
                message={toast.message}
                type={toast.type}
                isVisible={toast.isVisible}
                onClose={() => setToast(prev => ({ ...prev, isVisible: false }))}
            />

            <div className="p-6 space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-[#101828] text-2xl font-bold">Customer Management</h1>
                        <p className="text-[#667085] mt-1">Manage Customers to reset password and block/unblock accounts.</p>
                    </div>
                </div>

                {/* Filters */}
                <div className="bg-white border border-[#E3E8EF] rounded-[16px] p-6 shadow-sm">
                    <div className="flex flex-col lg:flex-row items-end gap-4 w-full">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 w-full lg:flex-1">
                            <Input
                                label="Filter by Email"
                                placeholder="Enter email"
                                value={pendingFilters.email}
                                onChange={(e) => setPendingFilters(prev => ({ ...prev, email: e.target.value }))}
                                leftIcon={<IoSearchOutline size={18} className="text-[#667085]" />}
                            />
                            <Input
                                label="Filter by Phone"
                                placeholder="Enter phone number"
                                value={pendingFilters.phoneNumber}
                                onChange={(e) => setPendingFilters(prev => ({ ...prev, phoneNumber: e.target.value }))}
                                leftIcon={<IoSearchOutline size={18} className="text-[#667085]" />}
                            />
                            <Input
                                label="Filter by Account No."
                                placeholder="Enter account number"
                                value={pendingFilters.accountNumber}
                                onChange={(e) => setPendingFilters(prev => ({ ...prev, accountNumber: e.target.value }))}
                                leftIcon={<IoSearchOutline size={18} className="text-[#667085]" />}
                            />
                            <Select
                                label="Status"
                                placeholder="Select status"
                                value={pendingFilters.status}
                                onChange={(e) => setPendingFilters(prev => ({ ...prev, status: e.target.value }))}
                                options={[
                                    { value: "Active", label: "Active" },
                                    { value: "Inactive", label: "Inactive" },
                                ]}
                            />
                        </div>
                        <div className="flex items-center gap-4 w-full lg:w-auto mt-4 lg:mt-0">
                            <Button onClick={handleApply} className="w-full lg:w-auto px-8 font-medium">Apply</Button>
                            <button
                                onClick={handleReset}
                                className="text-[#697586] font-medium text-sm hover:text-gray-900 transition-colors whitespace-nowrap"
                            >
                                Reset Filter
                            </button>
                        </div>
                    </div>
                </div>

                {/* Customer Table */}
                <div className="bg-white border border-[#E3E8EF] rounded-[16px] overflow-hidden shadow-sm">
                    {isLoading ? (
                        <div className="flex justify-center items-center py-20">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
                        </div>
                    ) : (
                        <>
                            <Table
                                columns={columns}
                                data={customers}
                                //data={showOnlyFirstCustomer ? customers.slice(0, 1) : customers}
                                emptyMessage="No customers found."
                            />

                            {/* Pagination Bar */}
                            {customers.length > 0 && (
                                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t border-[#E3E8EF]">
                                    <div className="flex items-center gap-4">
                                        <p className="text-[#667085] text-sm whitespace-nowrap">
                                            Showing <span className="font-medium text-[#101828]">{startItem}–{endItem}</span> of{' '}
                                            <span className="font-medium text-[#101828]">{totalRecords}</span> customers
                                        </p>
                                        <div className="flex items-center gap-2 border-l border-[#E3E8EF] pl-4">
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

                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                            disabled={currentPage === 1}
                                            className="flex items-center gap-1 px-3 py-2 rounded-[8px] text-sm font-medium text-[#344054] border border-[#D0D5DD] hover:bg-[#F9FAFB] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                        >
                                            ← Prev
                                        </button>

                                        <div className="flex items-center gap-1">
                                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                                // Simple pagination logic for 5 pages around current
                                                let pageNum = currentPage;
                                                if (totalPages <= 5) pageNum = i + 1;
                                                else if (currentPage <= 3) pageNum = i + 1;
                                                else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                                                else pageNum = currentPage - 2 + i;

                                                return (
                                                    <button
                                                        key={pageNum}
                                                        onClick={() => setCurrentPage(pageNum)}
                                                        className={`w-9 h-9 rounded-[8px] text-sm font-medium transition-colors ${pageNum === currentPage
                                                            ? 'bg-[#002244] text-white'
                                                            : 'text-[#344054] border border-[#D0D5DD] hover:bg-[#F9FAFB]'
                                                            }`}
                                                    >
                                                        {pageNum}
                                                    </button>
                                                );
                                            })}
                                        </div>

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

            {/* Confirmation Modal */}
            <Modal
                isOpen={showConfirmModal}
                onClose={() => !isResetting && setShowConfirmModal(false)}
                title="Reset Password"
            >
                <div className="space-y-6">
                    <p className="text-[#344054] text-base">
                        Are you sure you want to reset the password for <span className="font-bold text-[#101828]">{selectedCustomer?.firstName} {selectedCustomer?.lastName}</span> ({selectedCustomer?.bankCustomerId})?
                    </p>
                    {selectedCustomer?.accountNumbers && selectedCustomer.accountNumbers.length > 0 && (
                        <div className="bg-[#F9FAFB] border border-[#E3E8EF] rounded-[8px] px-4 py-3">
                            <p className="text-xs font-medium text-[#667085] uppercase tracking-wide mb-1.5">Account Number{selectedCustomer.accountNumbers.length > 1 ? 's' : ''}</p>
                            <div className="flex flex-wrap gap-2">
                                {selectedCustomer.accountNumbers.map((acct, i) => (
                                    <span key={i} className="px-2 py-0.5 rounded-[8px] text-sm font-semibold bg-[#EFF8FF] text-[#1570EF] border border-[#B2DDFF]">
                                        {acct}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="flex items-center gap-4">
                        <Button
                            variant="secondary"
                            className="w-full"
                            onClick={() => setShowConfirmModal(false)}
                            disabled={isResetting}
                        >
                            Cancel
                        </Button>
                        <Button
                            className="w-full"
                            onClick={handleResetPassword}
                            isLoading={isResetting}
                            disabled={isResetting}
                        >
                            Confirm Reset
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Toggle Status Confirmation Modal */}
            <Modal
                isOpen={showStatusModal}
                onClose={() => !isUpdatingStatus && setShowStatusModal(false)}
                title={statusCustomer?.status === 'Active' ? 'Lock Customer' : 'Unlock Customer'}
            >
                <div className="space-y-6">
                    <p className="text-[#344054] text-base">
                        Are you sure you want to {statusCustomer?.status === 'Active' ? 'lock' : 'unlock'} <span className="font-bold text-[#101828]">{statusCustomer?.firstName} {statusCustomer?.lastName}</span> ({statusCustomer?.bankCustomerId})?
                    </p>
                    {statusCustomer?.accountNumbers && statusCustomer.accountNumbers.length > 0 && (
                        <div className="bg-[#F9FAFB] border border-[#E3E8EF] rounded-[8px] px-4 py-3">
                            <p className="text-xs font-medium text-[#667085] uppercase tracking-wide mb-1.5">Account Number{statusCustomer.accountNumbers.length > 1 ? 's' : ''}</p>
                            <div className="flex flex-wrap gap-2">
                                {statusCustomer.accountNumbers.map((acct, i) => (
                                    <span key={i} className="px-2 py-0.5 rounded-[8px] text-sm font-semibold bg-[#EFF8FF] text-[#1570EF] border border-[#B2DDFF]">
                                        {acct}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="flex items-center gap-4">
                        <Button
                            variant="secondary"
                            className="w-full"
                            onClick={() => setShowStatusModal(false)}
                            disabled={isUpdatingStatus}
                        >
                            Cancel
                        </Button>
                        <Button
                            className="w-full"
                            onClick={handleToggleStatus}
                            isLoading={isUpdatingStatus}
                            disabled={isUpdatingStatus}
                        >
                            Confirm
                        </Button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}

