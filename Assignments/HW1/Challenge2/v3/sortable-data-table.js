import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React, { useState, useMemo, useCallback } from 'react';
import { ChevronUp, ChevronDown, ChevronsUpDown, Search, X } from 'lucide-react';
const generateUsers = () => {
    const firstNames = ['James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda', 'William', 'Barbara',
        'David', 'Elizabeth', 'Richard', 'Susan', 'Joseph', 'Jessica', 'Thomas', 'Sarah', 'Charles', 'Karen', 'Christopher',
        'Nancy', 'Daniel', 'Lisa', 'Matthew', 'Betty', 'Anthony', 'Margaret', 'Mark', 'Sandra'];
    const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez',
        'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez',
        'Thompson', 'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson'];
    const departments = ['Engineering', 'Sales', 'Marketing', 'HR'];
    const statuses = ['Active', 'Inactive'];
    const users = [];
    const count = Math.floor(Math.random() * 26) + 75; // 75-100 users
    for (let i = 1; i <= count; i++) {
        const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
        const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
        const name = `${firstName} ${lastName}`;
        const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@company.com`;
        const age = Math.floor(Math.random() * 38) + 23; // 23-60
        const department = departments[Math.floor(Math.random() * departments.length)];
        const status = statuses[Math.floor(Math.random() * statuses.length)];
        users.push({ id: i, name, email, age, department, status });
    }
    return users;
};
const DataTable = () => {
    const [data] = useState(generateUsers());
    const [searchTerm, setSearchTerm] = useState('');
    const [sortKey, setSortKey] = useState(null);
    const [sortDirection, setSortDirection] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const handleSort = useCallback((key) => {
        if (sortKey === key) {
            if (sortDirection === 'asc') {
                setSortDirection('desc');
            }
            else if (sortDirection === 'desc') {
                setSortDirection(null);
                setSortKey(null);
            }
        }
        else {
            setSortKey(key);
            setSortDirection('asc');
        }
        setCurrentPage(1);
    }, [sortKey, sortDirection]);
    const filteredAndSortedData = useMemo(() => {
        let result = [...data];
        if (searchTerm) {
            const searchLower = searchTerm.toLowerCase();
            result = result.filter((user) => user.name.toLowerCase().includes(searchLower) ||
                user.email.toLowerCase().includes(searchLower) ||
                user.department.toLowerCase().includes(searchLower) ||
                user.status.toLowerCase().includes(searchLower) ||
                user.age.toString().includes(searchLower) ||
                user.id.toString().includes(searchLower));
        }
        if (sortKey && sortDirection) {
            result.sort((a, b) => {
                const aVal = a[sortKey];
                const bVal = b[sortKey];
                let comparison = 0;
                if (typeof aVal === 'string' && typeof bVal === 'string') {
                    comparison = aVal.localeCompare(bVal);
                }
                else if (typeof aVal === 'number' && typeof bVal === 'number') {
                    comparison = aVal - bVal;
                }
                return sortDirection === 'asc' ? comparison : -comparison;
            });
        }
        return result;
    }, [data, searchTerm, sortKey, sortDirection]);
    const totalPages = Math.ceil(filteredAndSortedData.length / pageSize);
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = Math.min(startIndex + pageSize, filteredAndSortedData.length);
    const paginatedData = filteredAndSortedData.slice(startIndex, endIndex);
    const handlePageSizeChange = useCallback((newSize) => {
        setPageSize(newSize);
        setCurrentPage(1);
    }, []);
    const handleClearSearch = useCallback(() => {
        setSearchTerm('');
        setCurrentPage(1);
    }, []);
    const truncateText = (text, maxLength = 30) => {
        return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
    };
    const SortIcon = ({ columnKey }) => {
        if (sortKey !== columnKey) {
            return _jsx(ChevronsUpDown, { className: "w-4 h-4 text-gray-400" });
        }
        return sortDirection === 'asc' ?
            _jsx(ChevronUp, { className: "w-4 h-4 text-blue-600" }) :
            _jsx(ChevronDown, { className: "w-4 h-4 text-blue-600" });
    };
    const renderPageNumbers = () => {
        const pages = [];
        const maxVisible = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
        let endPage = Math.min(totalPages, startPage + maxVisible - 1);
        if (endPage - startPage < maxVisible - 1) {
            startPage = Math.max(1, endPage - maxVisible + 1);
        }
        if (startPage > 1) {
            pages.push(_jsx("button", { onClick: () => setCurrentPage(1), className: "px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors", children: "1" }, 1));
            if (startPage > 2) {
                pages.push(_jsx("span", { className: "px-2 py-2 text-gray-500", children: "..." }, "ellipsis-start"));
            }
        }
        for (let i = startPage; i <= endPage; i++) {
            pages.push(_jsx("button", { onClick: () => setCurrentPage(i), className: `px-3 py-2 text-sm font-medium rounded-md transition-colors ${currentPage === i
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'}`, children: i }, i));
        }
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                pages.push(_jsx("span", { className: "px-2 py-2 text-gray-500", children: "..." }, "ellipsis-end"));
            }
            pages.push(_jsx("button", { onClick: () => setCurrentPage(totalPages), className: "px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors", children: totalPages }, totalPages));
        }
        return pages;
    };
    const getDepartmentColor = (department) => {
        const colors = {
            Engineering: 'bg-blue-100 text-blue-800',
            Sales: 'bg-green-100 text-green-800',
            Marketing: 'bg-purple-100 text-purple-800',
            HR: 'bg-orange-100 text-orange-800'
        };
        return colors[department] || 'bg-gray-100 text-gray-800';
    };
    const getStatusColor = (status) => {
        return status === 'Active'
            ? 'bg-emerald-100 text-emerald-800'
            : 'bg-gray-100 text-gray-600';
    };
    return (_jsx("div", { className: "min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8", children: _jsx("div", { className: "max-w-7xl mx-auto", children: _jsxs("div", { className: "bg-white rounded-lg shadow-sm border border-gray-200", children: [_jsxs("div", { className: "px-6 py-5 border-b border-gray-200", children: [_jsx("h1", { className: "text-2xl font-semibold text-gray-900", children: "User Management" }), _jsx("p", { className: "mt-1 text-sm text-gray-600", children: "Manage your team members and their account permissions" })] }), _jsx("div", { className: "px-6 py-4 border-b border-gray-200 bg-gray-50", children: _jsxs("div", { className: "flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between", children: [_jsxs("div", { className: "relative flex-1 w-full sm:max-w-md", children: [_jsx(Search, { className: "absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" }), _jsx("input", { type: "text", placeholder: "Search by name, email, department...", value: searchTerm, onChange: (e) => {
                                                setSearchTerm(e.target.value);
                                                setCurrentPage(1);
                                            }, className: "w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm" }), searchTerm && (_jsx("button", { onClick: handleClearSearch, className: "absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600", children: _jsx(X, { className: "w-4 h-4" }) }))] }), _jsxs("div", { className: "flex items-center gap-2 flex-shrink-0", children: [_jsx("span", { className: "text-sm text-gray-600 font-medium", children: "Show:" }), [10, 25, 50].map((size) => (_jsx("button", { onClick: () => handlePageSizeChange(size), className: `px-3 py-2 rounded-md text-sm font-medium transition-colors ${pageSize === size
                                                ? 'bg-blue-600 text-white'
                                                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'}`, children: size }, size)))] })] }) }), _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-gray-50 border-b border-gray-200", children: [
                                            { key: 'id', label: 'ID', width: 'w-20' },
                                            { key: 'name', label: 'Name', width: 'w-48' },
                                            { key: 'email', label: 'Email', width: 'w-64' },
                                            { key: 'age', label: 'Age', width: 'w-20' },
                                            { key: 'department', label: 'Department', width: 'w-32' },
                                            { key: 'status', label: 'Status', width: 'w-28' }
                                        ].map(({ key, label, width }) => (_jsx("th", { onClick: () => handleSort(key), className: `${width} px-6 py-3.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors select-none ${sortKey === key ? 'bg-gray-100' : ''}`, children: _jsxs("div", { className: "flex items-center gap-2", children: [label, _jsx(SortIcon, { columnKey: key })] }) }, key))) }) }), _jsx("tbody", { className: "bg-white divide-y divide-gray-200", children: paginatedData.map((user, index) => (_jsxs("tr", { className: `hover:bg-blue-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`, children: [_jsx("td", { className: "px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-medium", children: user.id }), _jsx("td", { className: "px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900", children: truncateText(user.name) }), _jsx("td", { className: "px-6 py-4 whitespace-nowrap text-sm text-gray-600", children: truncateText(user.email) }), _jsx("td", { className: "px-6 py-4 whitespace-nowrap text-sm text-gray-600", children: user.age }), _jsx("td", { className: "px-6 py-4 whitespace-nowrap", children: _jsx("span", { className: `px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getDepartmentColor(user.department)}`, children: user.department }) }), _jsx("td", { className: "px-6 py-4 whitespace-nowrap", children: _jsx("span", { className: `px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(user.status)}`, children: user.status }) })] }, user.id))) })] }) }), filteredAndSortedData.length === 0 && (_jsxs("div", { className: "text-center py-12 px-4", children: [_jsx("div", { className: "text-gray-400 text-lg font-medium mb-2", children: "No results found" }), _jsx("p", { className: "text-gray-500 text-sm mb-4", children: "Try adjusting your search criteria or clear the search filter" }), _jsx("button", { onClick: handleClearSearch, className: "px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors", children: "Clear Search" })] })), filteredAndSortedData.length > 0 && (_jsx("div", { className: "px-6 py-4 bg-gray-50 border-t border-gray-200", children: _jsxs("div", { className: "flex flex-col sm:flex-row items-center justify-between gap-4", children: [_jsxs("div", { className: "text-sm text-gray-600", children: ["Showing ", _jsx("span", { className: "font-semibold text-gray-900", children: startIndex + 1 }), " to", ' ', _jsx("span", { className: "font-semibold text-gray-900", children: endIndex }), " of", ' ', _jsx("span", { className: "font-semibold text-gray-900", children: filteredAndSortedData.length }), " entries"] }), _jsxs("div", { className: "flex items-center gap-2 flex-wrap justify-center", children: [_jsx("button", { onClick: () => setCurrentPage(Math.max(1, currentPage - 1)), disabled: currentPage === 1, className: "px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white transition-colors", children: "Previous" }), _jsx("div", { className: "flex gap-1", children: renderPageNumbers() }), _jsx("button", { onClick: () => setCurrentPage(Math.min(totalPages, currentPage + 1)), disabled: currentPage === totalPages || totalPages === 0, className: "px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white transition-colors", children: "Next" })] })] }) }))] }) }) }));
};
export default DataTable;
