'use client'
import React, { useState, useRef, useCallback, useEffect } from 'react';
import AppLayout from "@/layouts/appLayout";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Toast, ToastType } from "@/components/ui/Toast";
import { IoSearchOutline, IoTrashOutline, IoPencilOutline, IoAddOutline, IoBusiness, IoCloudUploadOutline, IoCloseOutline } from "react-icons/io5";
import { apiRequest } from "@/utils/api";

// ----------------------------------------------
//  Types
// ----------------------------------------------
interface Bank {
    id: string;
    name: string;
    code: string;
    shortName: string;
    category: string;
    categoryCode: string;
    logo: string | null;
    status: 'Active' | 'Inactive';
    isInternalBank: boolean;
}

function mapApiBankToBank(item: any): Bank {
    const id = (item.id ?? item.Id ?? '').toString();
    const name = item.name ?? item.Name ?? '';
    const code = item.code ?? item.Code ?? '';
    const shortName = item.shortName ?? item.ShortName ?? name.split(' ')[0] ?? '';
    const category = item.categoryName ?? item.CategoryName ?? item.category ?? item.Category ?? 'Commercial';
    const categoryCode = item.categoryCode ?? item.CategoryCode ?? '01';
    const logo = item.logoUrl ?? item.LogoUrl ?? item.logo ?? item.Logo ?? null;
    const isInternalBank = item.isInternalBank ?? item.IsInternalBank ?? false;

    let status: 'Active' | 'Inactive' = 'Active';
    if (item.status !== undefined || item.Status !== undefined) {
        const s = (item.status ?? item.Status ?? '').toString().toLowerCase();
        status = (s === 'active' || s === 'true' || s === '1') ? 'Active' : 'Inactive';
    } else if (item.isActive !== undefined || item.IsActive !== undefined) {
        status = (item.isActive ?? item.IsActive) ? 'Active' : 'Inactive';
    }

    return {
        id,
        name,
        code,
        shortName,
        category,
        categoryCode,
        logo,
        status,
        isInternalBank
    };
}

// ----------------------------------------------
//  Dummy data – 25 Nigerian banks
// ----------------------------------------------


const AVATAR_COLORS = [
    '#002244', '#1570EF', '#0BA5EC', '#099250', '#B93815',
    '#7839EE', '#D92D20', '#C4320A', '#067647', '#344054',
];

function getBankColor(id: string) {
    return AVATAR_COLORS[parseInt(id, 10) % AVATAR_COLORS.length];
}

// ----------------------------------------------
//  BankAvatar
// ----------------------------------------------
function BankAvatar({ bank, size = 48 }: { bank: Bank; size?: number }) {
    if (bank.logo) {
        return (
            <img
                src={bank.logo}
                alt={bank.name}
                style={{ width: size, height: size }}
                className="rounded-full object-cover border border-[#E3E8EF] flex-shrink-0"
            />
        );
    }
    const bg = getBankColor(bank.id);
    const initials = bank.shortName
        .split(' ')
        .map((w: string) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
    return (
        <div
            style={{ width: size, height: size, background: bg, fontSize: size * 0.35 }}
            className="rounded-full flex items-center justify-center text-white font-bold flex-shrink-0"
        >
            {initials}
        </div>
    );
}

// ----------------------------------------------
//  ImageDropzone
// ----------------------------------------------
interface ImageDropzoneProps {
    preview: string | null;
    onChange: (base64: string, file: File) => void;
    onClear: () => void;
}

function ImageDropzone({ preview, onChange, onClear }: ImageDropzoneProps) {
    const fileRef = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);

    const processFile = (file: File) => {
        if (!file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            if (e.target?.result) onChange(e.target.result as string, file);
        };
        reader.readAsDataURL(file);
    };

    const onDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) processFile(file);
    };

    return (
        <div className="space-y-2">
            <label className="text-sm font-medium text-[#344054]">Bank Logo</label>
            {preview ? (
                <div className="flex flex-col items-start gap-2">
                    <div className="relative inline-block">
                        <img src={preview} alt="preview" className="w-24 h-24 rounded-[12px] object-cover border border-[#E3E8EF]" />
                        <button
                            type="button"
                            onClick={onClear}
                            className="absolute -top-2 -right-2 bg-[#F04438] text-white rounded-full p-0.5 hover:bg-[#D92D20] transition-colors"
                        >
                            <IoCloseOutline size={14} />
                        </button>
                    </div>
                    <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="text-xs text-[#1570EF] hover:underline font-medium"
                    >
                        Change image
                    </button>
                </div>
            ) : (
                <div
                    onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={onDrop}
                    onClick={() => fileRef.current?.click()}
                    className={`border-2 border-dashed rounded-[12px] p-6 flex flex-col items-center gap-2 cursor-pointer transition-colors ${dragging ? 'border-[#1570EF] bg-[#EFF8FF]' : 'border-[#D0D5DD] hover:border-[#1570EF] hover:bg-[#F9FAFB]'}`}
                >
                    <IoCloudUploadOutline size={28} className="text-[#667085]" />
                    <p className="text-sm text-[#344054] font-medium">Drop image here or click to upload</p>
                    <p className="text-xs text-[#667085]">PNG, JPG, WEBP up to 2MB</p>
                </div>
            )}
            <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) processFile(file);
                    e.target.value = '';
                }}
            />
        </div>
    );
}

// ----------------------------------------------
//  BankCard
// ----------------------------------------------
function BankCard({ bank, onEdit, onDelete }: { bank: Bank; onEdit: (b: Bank) => void; onDelete: (b: Bank) => void }) {
    return (
        <div className="bg-white border border-[#E3E8EF] rounded-[16px] p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col gap-4">
            <div className="flex items-start justify-between">
                <BankAvatar bank={bank} size={52} />
                <span className={`px-2.5 py-1 rounded-[16px] text-xs font-semibold ${bank.status === 'Active' ? 'bg-[#ECFDF3] text-[#079455]' : 'bg-[#FEF3F2] text-[#F04438]'}`}>
                    {bank.status}
                </span>
            </div>
            <div className="flex-1">
                <p className="text-[#101828] font-semibold text-[15px] leading-snug line-clamp-2">{bank.name}</p>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <span className="text-xs text-[#667085]">Code: <span className="font-mono font-semibold text-[#344054]">{bank.code}</span></span>
                    <span className="w-1 h-1 rounded-full bg-[#D0D5DD]" />
                    <span className="text-xs text-[#667085]">{bank.category}</span>
                </div>
            </div>
            <div className="flex items-center gap-2 pt-3 border-t border-[#F2F4F7]">
                <button
                    id={`edit-bank-${bank.id}`}
                    onClick={() => onEdit(bank)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-[8px] text-sm font-medium text-[#344054] bg-[#F2F4F7] hover:bg-[#E4E7EC] transition-colors cursor-pointer"
                >
                    <IoPencilOutline size={15} />
                    Edit
                </button>
                <button
                    id={`delete-bank-${bank.id}`}
                    onClick={() => bank.isInternalBank && onDelete(bank)}
                    disabled={!bank.isInternalBank}
                    title={!bank.isInternalBank ? 'Only internal banks can be deleted' : 'Delete bank'}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-[8px] text-sm font-medium transition-colors ${bank.isInternalBank
                            ? 'text-[#B42318] bg-[#FEF3F2] hover:bg-[#FEE4E2] cursor-pointer'
                            : 'text-[#98A2B3] bg-[#F2F4F7] cursor-not-allowed opacity-50'
                        }`}
                >
                    <IoTrashOutline size={15} />
                    Delete
                </button>
            </div>
        </div>
    );
}

// ----------------------------------------------
//  Main Page
// ----------------------------------------------
type FormState = {
    name: string;
    code: string;
    shortName: string;
    category: string;
    categoryCode: string;
    status: 'Active' | 'Inactive';
    logo: string | null;
    logoFile: File | null;
};

const PAGE_SIZE = 10;

export default function BanksPage() {
    const [banks, setBanks] = useState<Bank[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [totalRecords, setTotalRecords] = useState(0);

    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [bankTypeFilter, setBankTypeFilter] = useState<'all' | 'internal' | 'external'>('all');
    const [currentPage, setCurrentPage] = useState(1);

    const [editModal, setEditModal] = useState(false);
    const [deleteModal, setDeleteModal] = useState(false);
    const [addModal, setAddModal] = useState(false);
    const [selectedBank, setSelectedBank] = useState<Bank | null>(null);

    const emptyForm: FormState = { name: '', code: '', shortName: '', category: 'Commercial', categoryCode: '01', status: 'Active', logo: null, logoFile: null };
    const [form, setForm] = useState<FormState>(emptyForm);

    const [toast, setToast] = useState<{ message: string; type: ToastType; isVisible: boolean }>({ message: '', type: 'success', isVisible: false });
    const showToast = (message: string, type: ToastType) => setToast({ message, type, isVisible: true });

    const fetchBanks = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await apiRequest(`Banks`, {
                method: 'GET'
            });

            if (response) {
                let items: any[] = [];
                let total = 0;

                if (Array.isArray(response)) {
                    items = response;
                    total = response.length;
                } else if (response.data && Array.isArray(response.data)) {
                    items = response.data;
                    total = response.totalRecords ?? response.data.length;
                } else if (response.isSuccessful && Array.isArray(response.data)) {
                    items = response.data;
                    total = response.totalRecords ?? response.data.length;
                } else {
                    // Fallback in case response is structured differently
                    const possibleData = response.banks || response.items || response.result;
                    if (Array.isArray(possibleData)) {
                        items = possibleData;
                        total = response.totalRecords || response.total || possibleData.length;
                    }
                }

                const mapped = items.map(mapApiBankToBank);
                setBanks(mapped);
                setTotalRecords(total);
            } else {
                setBanks([]);
                setTotalRecords(0);
            }
        } catch (error) {
            console.error('Error fetching banks:', error);
            showToast('Failed to fetch banks from API.', 'error');
            setBanks([]);
            setTotalRecords(0);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchBanks();
    }, [fetchBanks]);

    const filtered = banks.filter(b => {
        const q = search.toLowerCase();
        const matchSearch = !q || b.name.toLowerCase().includes(q) || b.shortName.toLowerCase().includes(q) || b.code.includes(q);
        const matchCat = !categoryFilter || b.category === categoryFilter;
        const matchType = bankTypeFilter === 'all' || (bankTypeFilter === 'internal' ? b.isInternalBank : !b.isInternalBank);
        return matchSearch && matchCat && matchType;
    });

    // Reset to page 1 whenever filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [search, categoryFilter, bankTypeFilter]);

    // Client-side pagination
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const pagedBanks = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

    const categories = Array.from(new Set(banks.map(b => b.category))).filter(Boolean);
    const displayCategories = categories.length > 0 ? categories : ['Commercial', 'Microfinance', 'Mobile Money', 'Non-Interest', 'Digital', 'Development'];

    const openAdd = () => { setForm(emptyForm); setAddModal(true); };

    const openEdit = (bank: Bank) => {
        setSelectedBank(bank);
        setForm({ name: bank.name, code: bank.code, shortName: bank.shortName, category: bank.category, categoryCode: bank.categoryCode, status: bank.status, logo: bank.logo, logoFile: null });
        setEditModal(true);
    };

    const openDelete = (bank: Bank) => { setSelectedBank(bank); setDeleteModal(true); };

    const handleAdd = async () => {
        if (!form.name.trim() || !form.code.trim()) {
            showToast('Please fill all required fields.', 'error');
            return;
        }
        try {
            const formData = new FormData();
            formData.append('Name', form.name.trim());
            formData.append('Code', form.code.trim());
            formData.append('Code2', form.code.trim());
            formData.append('CategoryCode', form.categoryCode || '01');
            formData.append('CategoryName', form.category);

            if (form.logoFile) {
                formData.append('Logo', form.logoFile);
            } else {
                formData.append('Logo', '');
            }

            const response = await apiRequest('Banks', {
                method: 'POST',
                payload: formData
            });

            if (response && response.isSuccessful !== false) {
                showToast(`${form.name.trim()} added successfully.`, 'success');
                setAddModal(false);
                setForm(emptyForm);
                fetchBanks();
            } else {
                showToast(response?.message || response?.Message || 'Failed to add bank.', 'error');
            }
        } catch (error: any) {
            console.error('Error adding bank:', error);
            showToast(error.response?.data?.message || error.response?.data?.Message || error.message || 'Error adding bank.', 'error');
        }
    };

    const handleEdit = async () => {
        if (!selectedBank) return;
        if (!form.name.trim() || !form.code.trim()) {
            showToast('Please fill all required fields.', 'error');
            return;
        }
        try {
            const formData = new FormData();
            formData.append('Name', form.name.trim());
            formData.append('Code', form.code.trim());
            formData.append('Code2', form.code.trim());
            formData.append('CategoryCode', form.categoryCode || '01');
            formData.append('CategoryName', form.category);

            if (form.logoFile) {
                formData.append('Logo', form.logoFile);
            } else {
                formData.append('Logo', '');
            }

            const response = await apiRequest('Banks/upsert', {
                method: 'POST',
                payload: formData
            });

            if (response && response.isSuccessful !== false) {
                showToast(`${form.name.trim()} updated successfully.`, 'success');
                setEditModal(false);
                setSelectedBank(null);
                fetchBanks();
            } else {
                showToast(response?.message || response?.Message || 'Failed to update bank.', 'error');
            }
        } catch (error: any) {
            console.error('Error updating bank:', error);
            showToast(error.response?.data?.message || error.response?.data?.Message || error.message || 'Error updating bank.', 'error');
        }
    };

    const handleDelete = async () => {
        if (!selectedBank) return;
        try {
            const response = await apiRequest(`Banks/${selectedBank.id}`, {
                method: 'DELETE'
            });

            if (response && response.isSuccessful !== false) {
                showToast(`${selectedBank.name} deleted.`, 'success');
                setDeleteModal(false);
                setSelectedBank(null);
                fetchBanks();
            } else {
                showToast(response?.message || response?.Message || 'Failed to delete bank.', 'error');
            }
        } catch (error: any) {
            console.error('Error deleting bank:', error);
            showToast(error.response?.data?.message || error.response?.data?.Message || error.message || 'Error deleting bank.', 'error');
        }
    };

    const formFields = (
        <div className="space-y-4">
            <ImageDropzone
                preview={form.logo}
                onChange={(b64, file) => setForm(f => ({ ...f, logo: b64, logoFile: file }))}
                onClear={() => setForm(f => ({ ...f, logo: null, logoFile: null }))}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-[#344054]">Bank Name <span className="text-[#F04438]">*</span></label>
                    <input placeholder="e.g. Access Bank Plc" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="bg-[#EEF2F6] rounded-[8px] py-3 px-4 w-full outline-none text-[#101828] placeholder:text-[#667085] text-sm" />
                </div>
                <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-[#344054]">Short Name <span className="text-[#F04438]">*</span></label>
                    <input placeholder="e.g. Access Bank" value={form.shortName} onChange={e => setForm(f => ({ ...f, shortName: e.target.value }))} className="bg-[#EEF2F6] rounded-[8px] py-3 px-4 w-full outline-none text-[#101828] placeholder:text-[#667085] text-sm" />
                </div>
                <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-[#344054]">Bank Code <span className="text-[#F04438]">*</span></label>
                    <input placeholder="e.g. 044" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} className="bg-[#EEF2F6] rounded-[8px] py-3 px-4 w-full outline-none text-[#101828] placeholder:text-[#667085] text-sm" />
                </div>
                <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-[#344054]">Category</label>
                    <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="bg-[#EEF2F6] rounded-[8px] py-3 px-4 w-full outline-none text-[#101828] text-sm cursor-pointer">
                        {['Commercial', 'Microfinance', 'Mobile Money', 'Non-Interest', 'Digital', 'Development'].map(c => (
                            <option key={c} value={c}>{c}</option>
                        ))}
                    </select>
                </div>
            </div>
            <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-[#344054]">Status</label>
                <div className="flex items-center gap-4">
                    {(['Active', 'Inactive'] as const).map(s => (
                        <label key={s} className="flex items-center gap-2 cursor-pointer">
                            <input type="radio" name="bank-status" value={s} checked={form.status === s} onChange={() => setForm(f => ({ ...f, status: s }))} className="accent-[#002244]" />
                            <span className="text-sm text-[#344054]">{s}</span>
                        </label>
                    ))}
                </div>
            </div>
        </div>
    );

    return (
        <AppLayout>
            <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast(prev => ({ ...prev, isVisible: false }))} />

            <div className="p-6 space-y-6">
                {/* Page header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-[#101828] text-2xl font-bold">Banks</h1>
                        <p className="text-[#667085] mt-1">Manage Nigerian banks — edit details, logos, and availability.</p>
                    </div>
                    <Button onClick={openAdd} className="sm:w-auto px-6 flex items-center gap-2">
                        <IoAddOutline size={20} />
                        Add Bank
                    </Button>
                </div>

                {/* Search & filter bar */}
                <div className="bg-white border border-[#E3E8EF] rounded-[16px] p-4 shadow-sm space-y-3">
                    {/* Bank type tabs */}
                    <div className="flex items-center gap-1 bg-[#F2F4F7] rounded-[10px] p-1 w-fit">
                        {(['all', 'internal', 'external'] as const).map(type => (
                            <button
                                key={type}
                                id={`bank-type-${type}`}
                                onClick={() => setBankTypeFilter(type)}
                                className={`px-4 py-1.5 rounded-[8px] text-sm font-medium transition-all capitalize ${bankTypeFilter === type
                                        ? 'bg-white text-[#101828] shadow-sm'
                                        : 'text-[#667085] hover:text-[#344054]'
                                    }`}
                            >
                                {type === 'all' ? 'All Banks' : type === 'internal' ? 'Internal' : 'External'}
                                <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full font-semibold ${bankTypeFilter === type ? 'bg-[#002244] text-white' : 'bg-[#E4E7EC] text-[#667085]'
                                    }`}>
                                    {type === 'all' ? banks.length : type === 'internal' ? banks.filter(b => b.isInternalBank).length : banks.filter(b => !b.isInternalBank).length}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                            <IoSearchOutline size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
                            <input
                                id="bank-search"
                                type="text"
                                placeholder="Search by name, short name or code..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                className="w-full bg-[#EEF2F6] rounded-[8px] py-3 pl-10 pr-4 outline-none text-[#101828] placeholder:text-[#667085] text-sm"
                            />
                        </div>
                        <select
                            id="bank-category-filter"
                            value={categoryFilter}
                            onChange={e => setCategoryFilter(e.target.value)}
                            className="bg-[#EEF2F6] rounded-[8px] py-3 px-4 outline-none text-sm text-[#344054] cursor-pointer min-w-[160px]"
                        >
                            <option value="">All Categories</option>
                            {displayCategories.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        {(search || categoryFilter || bankTypeFilter !== 'all') && (
                            <button onClick={() => { setSearch(''); setCategoryFilter(''); setBankTypeFilter('all'); }} className="text-sm text-[#697586] hover:text-[#101828] font-medium transition-colors whitespace-nowrap px-2">
                                Clear
                            </button>
                        )}
                    </div>
                    <p className="text-xs text-[#667085]">
                        Showing <span className="font-semibold text-[#344054]">{filtered.length}</span> of <span className="font-semibold text-[#344054]">{banks.length}</span> banks
                    </p>
                </div>

                {/* Banks grid or loading/empty state */}
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center p-16 space-y-4 bg-white border border-[#E3E8EF] rounded-[16px] shadow-sm">
                        <div className="w-10 h-10 border-4 border-[#002244] border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-[#667085] font-medium text-sm">Loading banks...</p>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="bg-white border border-[#E3E8EF] rounded-[16px] p-16 flex flex-col items-center gap-3 shadow-sm">
                        <IoBusiness size={40} className="text-[#D0D5DD]" />
                        <p className="text-[#667085] font-medium">No banks found</p>
                        <p className="text-sm text-[#98A2B3]">Try adjusting your search or filters.</p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {pagedBanks.map(bank => (
                                <BankCard key={`${bank.id}-${bank.code}`} bank={bank} onEdit={openEdit} onDelete={openDelete} />
                            ))}
                        </div>

                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-between border-t border-[#E3E8EF] pt-6 mt-4">
                                <p className="text-xs text-[#667085]">
                                    Showing{' '}
                                    <span className="font-semibold text-[#344054]">
                                        {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)}
                                    </span>{' '}
                                    of{' '}
                                    <span className="font-semibold text-[#344054]">{filtered.length}</span>{' '}
                                    banks
                                </p>
                                <div className="flex items-center gap-1">
                                    <button
                                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                        disabled={currentPage === 1}
                                        className="flex items-center gap-1 px-3 py-2 rounded-[8px] text-sm font-medium text-[#344054] border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                    >
                                        ← Prev
                                    </button>
                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                                        <button
                                            key={page}
                                            onClick={() => setCurrentPage(page)}
                                            className={`w-9 h-9 rounded-[8px] text-sm font-medium transition-colors cursor-pointer ${page === currentPage
                                                ? 'bg-[#002244] text-white border border-[#002244]'
                                                : 'text-[#344054] border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB]'
                                                }`}
                                        >
                                            {page}
                                        </button>
                                    ))}
                                    <button
                                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                        disabled={currentPage === totalPages}
                                        className="flex items-center gap-1 px-3 py-2 rounded-[8px] text-sm font-medium text-[#344054] border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                    >
                                        Next →
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Add Modal */}
            <Modal isOpen={addModal} onClose={() => setAddModal(false)} title="Add New Bank">
                <div className="space-y-5">
                    {formFields}
                    <div className="flex items-center gap-3 pt-2">
                        <Button variant="secondary" className="w-full" onClick={() => setAddModal(false)}>Cancel</Button>
                        <Button className="w-full" onClick={handleAdd}>Add Bank</Button>
                    </div>
                </div>
            </Modal>

            {/* Edit Modal */}
            <Modal isOpen={editModal} onClose={() => setEditModal(false)} title="Edit Bank">
                <div className="space-y-5">
                    {formFields}
                    <div className="flex items-center gap-3 pt-2">
                        <Button variant="secondary" className="w-full" onClick={() => setEditModal(false)}>Cancel</Button>
                        <Button className="w-full" onClick={handleEdit}>Save Changes</Button>
                    </div>
                </div>
            </Modal>

            {/* Delete Modal */}
            <Modal isOpen={deleteModal} onClose={() => setDeleteModal(false)} title="Delete Bank">
                <div className="space-y-5">
                    <div className="flex items-start gap-4 p-4 bg-[#FEF3F2] border border-[#FECDCA] rounded-[12px]">
                        <div className="flex-shrink-0 w-10 h-10 bg-[#FEE4E2] rounded-full flex items-center justify-center">
                            <IoTrashOutline size={20} className="text-[#D92D20]" />
                        </div>
                        <div>
                            <p className="font-semibold text-[#101828]">{selectedBank?.name}</p>
                            <p className="text-sm text-[#667085] mt-0.5">This action cannot be undone. The bank will be permanently removed.</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <Button variant="secondary" className="w-full" onClick={() => setDeleteModal(false)}>Cancel</Button>
                        <button onClick={handleDelete} className="w-full py-4 px-4 rounded-[8px] font-bold text-base bg-[#D92D20] text-white hover:bg-[#B42318] transition-colors cursor-pointer">
                            Delete Bank
                        </button>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}

