import React, { useState, useMemo } from 'react';
import { Search, Filter, ChevronDown, ChevronUp } from 'lucide-react';

const DataTable = ({
    data = [],
    columns = [],
    searchableColumns = [],
    filterConfig = {},
    onRowClick
}) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filters, setFilters] = useState({});
    const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(20);

    // Handle sorting
    const handleSort = (columnKey) => {
        let direction = 'asc';
        if (sortConfig.key === columnKey && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key: columnKey, direction });
    };

    // Handle filter change
    const handleFilterChange = (columnKey, value) => {
        setFilters(prev => ({
            ...prev,
            [columnKey]: value
        }));
        setCurrentPage(1); // Reset to first page when filtering
    };

    // Filter and search data
    const filteredData = useMemo(() => {
        let result = [...data];

        // Apply search
        if (searchTerm && searchableColumns.length > 0) {
            result = result.filter(row => {
                return searchableColumns.some(col => {
                    const value = row[col];
                    if (value === null || value === undefined) return false;
                    return String(value).toLowerCase().includes(searchTerm.toLowerCase());
                });
            });
        }

        // Apply filters
        Object.keys(filters).forEach(key => {
            if (filters[key] && filters[key] !== 'all') {
                result = result.filter(row => {
                    const value = row[key];
                    return String(value).toLowerCase() === String(filters[key]).toLowerCase();
                });
            }
        });

        // Apply sorting
        if (sortConfig.key) {
            result.sort((a, b) => {
                const aVal = a[sortConfig.key];
                const bVal = b[sortConfig.key];

                if (aVal === null || aVal === undefined) return 1;
                if (bVal === null || bVal === undefined) return -1;

                if (typeof aVal === 'number' && typeof bVal === 'number') {
                    return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
                }

                const aStr = String(aVal).toLowerCase();
                const bStr = String(bVal).toLowerCase();

                if (aStr < bStr) return sortConfig.direction === 'asc' ? -1 : 1;
                if (aStr > bStr) return sortConfig.direction === 'asc' ? 1 : -1;
                return 0;
            });
        }

        return result;
    }, [data, searchTerm, filters, sortConfig, searchableColumns]);

    // Pagination
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedData = filteredData.slice(startIndex, startIndex + itemsPerPage);

    // Get unique values for filter dropdowns
    const getUniqueValues = (columnKey) => {
        const values = [...new Set(data.map(row => row[columnKey]).filter(v => v !== null && v !== undefined))];
        return values.sort();
    };

    return (
        <div className="data-table-container">
            {/* Search and Filters */}
            <div style={{ display: 'flex', gap: 15, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
                {/* Search Bar */}
                {searchableColumns.length > 0 && (
                    <div className="search-bar" style={{ flex: '1 1 300px', maxWidth: 400 }}>
                        <Search size={16} color="var(--text-muted)" />
                        <input
                            type="text"
                            placeholder="Search..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="search-input"
                            style={{ width: '100%' }}
                        />
                    </div>
                )}

                {/* Filter Dropdowns */}
                {Object.keys(filterConfig).map(key => (
                    <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Filter size={14} color="var(--text-muted)" />
                        <select
                            value={filters[key] || 'all'}
                            onChange={(e) => handleFilterChange(key, e.target.value)}
                            className="input-field"
                            style={{ minWidth: 150 }}
                        >
                            <option value="all">{filterConfig[key].label}: All</option>
                            {getUniqueValues(key).map(value => (
                                <option key={value} value={value}>
                                    {value}
                                </option>
                            ))}
                        </select>
                    </div>
                ))}

                {/* Results Count */}
                <div style={{ marginLeft: 'auto', fontSize: 13, color: '#64748b', fontWeight: 500 }}>
                    Showing {paginatedData.length} of {filteredData.length} results
                </div>
            </div>

            {/* Table */}
            <div className="glass-panel" style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead style={{ background: '#f8fafc', position: 'sticky', top: 0 }}>
                        <tr>
                            {columns.map(col => (
                                <th
                                    key={col.key}
                                    style={{
                                        padding: '12px 8px',
                                        textAlign: col.align || 'left',
                                        borderBottom: '2px solid #e2e8f0',
                                        cursor: col.sortable !== false ? 'pointer' : 'default',
                                        userSelect: 'none',
                                        fontWeight: 600
                                    }}
                                    onClick={() => col.sortable !== false && handleSort(col.key)}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: col.align === 'center' ? 'center' : col.align === 'right' ? 'flex-end' : 'flex-start', gap: 5 }}>
                                        {col.label}
                                        {col.sortable !== false && sortConfig.key === col.key && (
                                            sortConfig.direction === 'asc'
                                                ? <ChevronUp size={14} />
                                                : <ChevronDown size={14} />
                                        )}
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedData.map((row, idx) => (
                            <tr
                                key={row.id || idx}
                                style={{
                                    borderBottom: '1px solid #f1f5f9',
                                    background: idx % 2 === 0 ? 'white' : '#fafafa',
                                    cursor: onRowClick ? 'pointer' : 'default'
                                }}
                                onClick={() => onRowClick && onRowClick(row)}
                            >
                                {columns.map(col => (
                                    <td
                                        key={col.key}
                                        style={{
                                            padding: '10px 8px',
                                            textAlign: col.align || 'left',
                                            ...col.cellStyle
                                        }}
                                    >
                                        {col.render ? col.render(row[col.key], row) : row[col.key]}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>

                {filteredData.length === 0 && (
                    <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>
                        No data found
                    </div>
                )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 20, alignItems: 'center' }}>
                    <button
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="btn-secondary"
                        style={{ padding: '6px 12px', fontSize: 13 }}
                    >
                        Previous
                    </button>

                    <div style={{ display: 'flex', gap: 5 }}>
                        {[...Array(totalPages)].map((_, i) => {
                            const page = i + 1;
                            // Show first, last, current, and nearby pages
                            if (
                                page === 1 ||
                                page === totalPages ||
                                (page >= currentPage - 1 && page <= currentPage + 1)
                            ) {
                                return (
                                    <button
                                        key={page}
                                        onClick={() => setCurrentPage(page)}
                                        className={currentPage === page ? 'btn-primary' : 'btn-secondary'}
                                        style={{
                                            padding: '6px 12px',
                                            minWidth: 36,
                                            fontSize: 13
                                        }}
                                    >
                                        {page}
                                    </button>
                                );
                            } else if (
                                page === currentPage - 2 ||
                                page === currentPage + 2
                            ) {
                                return <span key={page} style={{ padding: '6px 4px' }}>...</span>;
                            }
                            return null;
                        })}
                    </div>

                    <button
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="btn-secondary"
                        style={{ padding: '6px 12px', fontSize: 13 }}
                    >
                        Next
                    </button>
                </div>
            )}
        </div>
    );
};

export default DataTable;
