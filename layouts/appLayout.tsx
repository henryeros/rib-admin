'use client'
import Logo from '@/assets/images/logo.svg'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import React, { useState, useEffect } from 'react'
import dashboardInactiveIcon from '@/assets/icons/sidebar-icons/dashboard-inactive-icon.svg'
import manageTransactionsIcon from '@/assets/icons/sidebar-icons/manage-transactions-icon.svg'
import customerManagementIcon from '@/assets/icons/sidebar-icons/customer-management-icon.svg'
import manageApprovalsIcon from '@/assets/icons/sidebar-icons/manage-approval-icon.svg'
import accountUpdateRequestIcon from '@/assets/icons/sidebar-icons/account-update-request.svg'
import limitUpgradeIcon from '@/assets/icons/sidebar-icons/limit-upgrade-icon.svg'
import manageConfigurationsIcon from '@/assets/icons/sidebar-icons/manage-configurations.svg'
import reportManagementIcon from '@/assets/icons/sidebar-icons/report-management-icon.svg'
import banksIcon from '@/assets/icons/sidebar-icons/banks-icon.svg'
import notificationIcon from '@/assets/icons/notification-icon.svg'
import profileIcon from '@/assets/icons/profile-icon.svg'
import { IoMenuOutline, IoClose } from 'react-icons/io5'

export default function AppLayout({ children }: { children: React.ReactNode }) {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    return (
        <div className="w-full h-full flex">
            {/* Desktop Sidebar */}
            <div className="hidden lg:block w-[20%] min-w-[250px] fixed h-screen">
                <Sidebar />
            </div>

            {/* Mobile Sidebar (Drawer) */}
            {isMobileMenuOpen && (
                <div className="lg:hidden fixed inset-0 z-100 flex">
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-black/50 transition-opacity"
                        onClick={() => setIsMobileMenuOpen(false)}
                    />
                    {/* Drawer */}
                    <div className="relative w-[300px] max-w-[85%] h-full bg-white shadow-xl transition-transform overflow-hidden flex flex-col">
                        <div className="flex-1 overflow-y-auto">
                            <Sidebar onLinkClick={() => setIsMobileMenuOpen(false)} />
                        </div>
                        {/* Close button inside drawer */}
                        <button
                            className="absolute top-6 right-4 text-gray-500 hover:text-gray-900"
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            <IoClose size={28} />
                        </button>
                    </div>
                </div>
            )}

            <main className="lg:ml-[20%] lg:w-[80%] w-full min-h-screen">
                <Header onMenuToggle={() => setIsMobileMenuOpen(true)} />
                {children}
            </main>
        </div>
    )
}

const Header = ({ onMenuToggle }: { onMenuToggle: () => void }) => {
    const pathname = usePathname();
    const [user, setUser] = useState<{ displayName: string; roleType: string; jobTitle: string } | null>(null);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = React.useRef<HTMLDivElement>(null);

    const getPageTitle = (path: string) => {
        if (path.startsWith('/limit-upgrade-requests')) return 'Limit Upgrade Requests';
        if (path.startsWith('/account-upgrade-requests')) return 'Account Upgrade Requests';
        if (path.startsWith('/password-reset')) return 'Password Reset';
        if (path.startsWith('/dashboard')) return 'Dashboard';
        if (path.startsWith('/manage-transactions')) return 'Manage Transactions';
        if (path.startsWith('/customer-management')) return 'Customer Management';
        if (path.startsWith('/manage-approvals')) return 'Manage Approvals';
        if (path.startsWith('/account-update-requests')) return 'Account Update Requests';
        if (path.startsWith('/manage-configurations')) return 'Manage Configurations';
        if (path.startsWith('/reports-management')) return 'Reports Management';
        if (path.startsWith('/banks')) return 'Banks';
        return 'Admin Portal';
    };

    useEffect(() => {
        try {
            const stored = localStorage.getItem('user');
            if (stored) setUser(JSON.parse(stored));
        } catch {
            // ignore parse errors
        }
    }, []);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
    };

    return (
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex flex-row justify-between items-center sticky top-0 z-40">
            <div className="flex items-center gap-3">
                <button
                    onClick={onMenuToggle}
                    className="lg:hidden p-1 -ml-1 text-[#667085] hover:text-[#101828] transition-colors"
                >
                    <IoMenuOutline size={28} />
                </button>
                <p className='text-[#101828] font-medium text-[20px] whitespace-nowrap'>{getPageTitle(pathname)}</p>
            </div>

            <div className='flex flex-row items-center gap-4'>
                <Image src={notificationIcon} alt="Notification" width={20} height={20} />

                {/* Profile + Dropdown */}
                <div className="relative" ref={dropdownRef}>
                    <button
                        onClick={() => setDropdownOpen(prev => !prev)}
                        className="flex flex-row items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
                    >
                        <Image src={profileIcon} alt="Profile" width={40} height={40} className="w-10 h-10 rounded-full" />
                        <div className="text-left hidden sm:block">
                            <p className='text-[#101828] text-base font-medium whitespace-nowrap'>
                                {user?.displayName ?? 'Admin User'}
                            </p>
                            <p className="text-[#344054] text-[14px] font-normal">
                                {user?.roleType ?? 'Admin'}
                            </p>
                        </div>
                        {/* Chevron */}
                        <svg
                            className={`w-4 h-4 text-[#667085] transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
                            fill="none" stroke="currentColor" viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </button>

                    {/* Dropdown */}
                    {dropdownOpen && (
                        <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-[#E3E8EF] rounded-[12px] shadow-lg z-50 overflow-hidden">
                            {/* User info */}
                            <div className="px-4 py-3 border-b border-[#E3E8EF]">
                                <p className="text-[#101828] text-sm font-semibold truncate">
                                    {user?.displayName ?? 'Admin User'}
                                </p>
                                <p className="text-[#667085] text-xs mt-0.5 truncate">
                                    {user?.jobTitle ?? ''}
                                </p>
                            </div>
                            {/* Logout */}
                            <button
                                onClick={handleLogout}
                                className="w-full flex items-center gap-3 px-4 py-3 text-[#F04438] text-sm font-medium hover:bg-[#FEF3F2] transition-colors"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                        d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                </svg>
                                Logout
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}


const Sidebar = ({ onLinkClick }: { onLinkClick?: () => void }) => {
    const pathname = usePathname()
    const [openSections, setOpenSections] = useState(['CORE MANAGEMENT', 'APPROVALS', 'REQUESTS', 'SYSTEMS'])

    const navLinks = [
        {
            id: 1,
            name: 'Dashboard',
            icon: dashboardInactiveIcon,
            path: '/dashboard',
            parentRoute: 'none',
            enabled: false
        },
        {
            id: 2,
            name: 'Manage Transactions',
            icon: manageTransactionsIcon,
            path: '/manage-transactions',
            parentRoute: 'CORE MANAGEMENT',
            enabled: false
        },
        {
            id: 3,
            name: 'Customer Management',
            icon: customerManagementIcon,
            path: '/customer-management',
            parentRoute: 'CORE MANAGEMENT',
            enabled: true
        },
        // {
        //     id: 11,
        //     name: 'Password Reset',
        //     icon: dashboardInactiveIcon,
        //     path: '/password-reset',
        //     parentRoute: 'CORE MANAGEMENT',
        //     enabled: true
        // },
        {
            id: 4,
            name: 'Manage Approvals',
            icon: manageApprovalsIcon,
            path: '/manage-approvals',
            parentRoute: 'APPROVALS',
            enabled: false
        },
        {
            id: 6,
            name: 'Account Update Requests',
            icon: accountUpdateRequestIcon,
            path: '/account-update-requests',
            parentRoute: 'REQUESTS',
            enabled: false
        },
        {
            id: 7,
            name: 'Account Upgrade Requests',
            icon: dashboardInactiveIcon,
            path: '/account-upgrade-requests',
            parentRoute: 'REQUESTS',
            enabled: true
        },
        {
            id: 8,
            name: 'Limit Upgrade Requests',
            icon: limitUpgradeIcon,
            path: '/limit-upgrade-requests',
            parentRoute: 'REQUESTS',
            enabled: true
        },
        {
            id: 9,
            name: 'Manage Configurations',
            icon: manageConfigurationsIcon,
            path: '/manage-configurations',
            parentRoute: 'SYSTEMS',
            enabled: false
        },
        {
            id: 10,
            name: 'Reports Management',
            icon: reportManagementIcon,
            path: '/reports-management',
            parentRoute: 'SYSTEMS',
            enabled: false
        },
        {
            id: 11,
            name: 'Banks',
            icon: banksIcon,
            path: '/banks',
            parentRoute: 'SYSTEMS',
            enabled: true
        },
    ]

    const groupedLinks: Record<string, typeof navLinks> = navLinks.reduce((acc: any, link) => {
        const parent = link.parentRoute
        if (!acc[parent]) {
            acc[parent] = []
        }
        acc[parent].push(link)
        return acc
    }, {})

    const toggleSection = (section: string) => {
        setOpenSections(prev =>
            prev.includes(section)
                ? prev.filter(s => s !== section)
                : [...prev, section]
        )
    }

    return (
        <div className="h-full bg-white border-r border-gray-200 overflow-y-auto w-full">
            <div className="p-6 border-b border-[#CDD5DF]">
                <Image src={Logo} alt="Logo" width={140} height={40} />
            </div>

            <nav className="p-4">
                {Object.entries(groupedLinks).map(([parentRoute, links]) => {
                    if (parentRoute === 'none') {
                        return links.map(link => (
                            <div key={link.id} className="relative">
                                {link.enabled ? (
                                    <Link
                                        href={link.path}
                                        onClick={onLinkClick}
                                        className={`flex items-center gap-3 px-4 py-3 mb-2 rounded-lg transition-colors ${pathname.startsWith(link.path)
                                            ? 'bg-blue-600 text-white'
                                            : 'text-gray-700 hover:bg-gray-100'
                                            }`}
                                    >
                                        <Image
                                            src={link.icon}
                                            alt={link.name}
                                            width={20}
                                            height={20}
                                            className={pathname.startsWith(link.path) ? 'brightness-0 invert' : ''}
                                        />
                                        <span className="font-medium">{link.name}</span>
                                    </Link>
                                ) : (
                                    <div
                                        className="flex items-center gap-3 px-4 py-3 mb-2 rounded-lg text-gray-400 cursor-not-allowed opacity-60"
                                        title="Coming soon"
                                    >
                                        <Image
                                            src={link.icon}
                                            alt={link.name}
                                            width={20}
                                            height={20}
                                            className="grayscale"
                                        />
                                        <span className="font-medium">{link.name}</span>
                                    </div>
                                )}
                            </div>
                        ))
                    }

                    const isOpen = openSections.includes(parentRoute)

                    return (
                        <div key={parentRoute} className="mb-4">
                            <button
                                onClick={() => toggleSection(parentRoute)}
                                className="w-full flex items-center justify-between px-4 py-2 text-sm font-semibold text-gray-500 hover:text-gray-700 transition-colors"
                            >
                                <span>{parentRoute}</span>
                                <svg
                                    className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </button>

                            {isOpen && (
                                <div className="mt-1">
                                    {links.map(link => (
                                        <div key={link.id} className="relative">
                                            {link.enabled ? (
                                                <Link
                                                    href={link.path}
                                                    onClick={onLinkClick}
                                                    className={`flex items-center gap-3 px-4 py-3 mb-1 rounded-lg transition-colors ${pathname.startsWith(link.path)
                                                        ? 'bg-[#002244]! text-white'
                                                        : 'text-gray-700 hover:bg-gray-100'
                                                        }`}
                                                >
                                                    <Image
                                                        src={link.icon}
                                                        alt={link.name}
                                                        width={20}
                                                        height={20}
                                                        className={pathname.startsWith(link.path) ? 'brightness-0 invert' : ''}
                                                    />
                                                    <span className="text-sm font-medium">{link.name}</span>
                                                </Link>
                                            ) : (
                                                <div
                                                    className="flex items-center gap-3 px-4 py-3 mb-1 rounded-lg text-gray-400 cursor-not-allowed opacity-60"
                                                    title="Coming soon"
                                                >
                                                    <Image
                                                        src={link.icon}
                                                        alt={link.name}
                                                        width={20}
                                                        height={20}
                                                        className="grayscale"
                                                    />
                                                    <span className="text-sm font-medium">{link.name}</span>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )
                })}
            </nav>
        </div>
    )
}
