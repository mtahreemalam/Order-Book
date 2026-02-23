import React from 'react'

export default function TopHeader({ searchQuery, setSearchQuery }) {
    return (
        <header className="top-header">
            <div className="breadcrumbs">
                <span className="text-muted">Sales</span>
                <div style={{ width: "16px", height: "16px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <iconify-icon icon="lucide:chevron-right" style={{ fontSize: "16px", color: "var(--muted-foreground)" }}></iconify-icon>
                </div>
                <span className="font-medium">Order Book</span>
            </div>
        </header >
    )
}
