import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useToast } from './ToastProvider'
import appLogo from '../assets/app-logo.png'

export default function Sidebar({ onLogout }) {
    const [isCollapsed, setIsCollapsed] = useState(false)
    const { showConfirm } = useToast()
    const navigate = useNavigate()

    const handleLogout = (e) => {
        showConfirm('Are you sure you want to log out?', () => {
            if (onLogout) onLogout()
            else navigate('/lock', { replace: true })
        }, { type: 'info', event: e })
    }

    return (
        <aside className="sidebar" style={{ width: isCollapsed ? '80px' : '260px', transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)', position: 'relative', overflow: 'hidden' }}>
            <div className="sidebar-header" style={{ display: 'flex', alignItems: 'center', justifyContent: isCollapsed ? 'center' : 'space-between', padding: '24px 20px', backgroundColor: 'transparent', transition: 'padding 0.3s' }}>
                <div className="logo" style={{
                    display: 'flex', alignItems: 'center', overflow: 'hidden',
                    width: isCollapsed ? '0px' : '100%', opacity: isCollapsed ? 0 : 1,
                    transition: 'width 0.3s, opacity 0.2s', whiteSpace: 'nowrap'
                }}>
                    <img src={appLogo} alt="Order Book Logo" style={{ width: "28px", height: "28px", objectFit: 'contain', flexShrink: 0, marginRight: '10px' }} />
                    <span style={{ whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', flex: 1, paddingRight: '12px', fontWeight: 700, fontSize: '18px', color: 'var(--text-primary)' }}>Order Book</span>
                </div>

                <button
                    className="icon-btn"
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    style={{
                        color: 'var(--text-secondary)',
                        flexShrink: 0
                    }}
                >
                    <iconify-icon icon={isCollapsed ? "lucide:panel-right" : "lucide:panel-left"} style={{ fontSize: "20px" }}></iconify-icon>
                </button>
            </div>

            <nav className="sidebar-nav">
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} title="Dashboard" style={{ justifyContent: isCollapsed ? 'center' : 'flex-start' }}>
                        <div style={{ width: "20px", height: "20px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            <iconify-icon icon="lucide:layout-dashboard" style={{ fontSize: "20px" }}></iconify-icon>
                        </div>
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', opacity: isCollapsed ? 0 : 1, transition: 'opacity 0.2s', width: isCollapsed ? 0 : 'auto', display: isCollapsed ? 'none' : 'block' }}>Dashboard</span>
                    </NavLink>
                    <NavLink to="/" end className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} title="Order Book" style={{ justifyContent: isCollapsed ? 'center' : 'flex-start' }}>
                        <div style={{ width: "20px", height: "20px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            <iconify-icon icon="lucide:table" style={{ fontSize: "20px" }}></iconify-icon>
                        </div>
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', opacity: isCollapsed ? 0 : 1, transition: 'opacity 0.2s', width: isCollapsed ? 0 : 'auto', display: isCollapsed ? 'none' : 'block' }}>Order Book</span>
                    </NavLink>
                    <NavLink to="/customers" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} title="Customers" style={{ justifyContent: isCollapsed ? 'center' : 'flex-start' }}>
                        <div style={{ width: "20px", height: "20px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            <iconify-icon icon="lucide:users" style={{ fontSize: "20px" }}></iconify-icon>
                        </div>
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', opacity: isCollapsed ? 0 : 1, transition: 'opacity 0.2s', width: isCollapsed ? 0 : 'auto', display: isCollapsed ? 'none' : 'block' }}>Customers</span>
                    </NavLink>
                    <NavLink to="/products" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} title="Products" style={{ justifyContent: isCollapsed ? 'center' : 'flex-start' }}>
                        <div style={{ width: "20px", height: "20px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            <iconify-icon icon="lucide:package" style={{ fontSize: "20px" }}></iconify-icon>
                        </div>
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', opacity: isCollapsed ? 0 : 1, transition: 'opacity 0.2s', width: isCollapsed ? 0 : 'auto', display: isCollapsed ? 'none' : 'block' }}>Products</span>
                    </NavLink>
                    <NavLink to="/history" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} title="Order History" style={{ justifyContent: isCollapsed ? 'center' : 'flex-start' }}>
                        <div style={{ width: "20px", height: "20px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            <iconify-icon icon="lucide:clock" style={{ fontSize: "20px" }}></iconify-icon>
                        </div>
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', opacity: isCollapsed ? 0 : 1, transition: 'opacity 0.2s', width: isCollapsed ? 0 : 'auto', display: isCollapsed ? 'none' : 'block' }}>Order History</span>
                    </NavLink>
                </div>

                <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '4px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                    <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} title="Settings & Profile" style={{ justifyContent: isCollapsed ? 'center' : 'flex-start' }}>
                        <div style={{ width: "20px", height: "20px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            <iconify-icon icon="lucide:settings" style={{ fontSize: "20px" }}></iconify-icon>
                        </div>
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', opacity: isCollapsed ? 0 : 1, transition: 'opacity 0.2s', width: isCollapsed ? 0 : 'auto', display: isCollapsed ? 'none' : 'block' }}>Settings</span>
                    </NavLink>
                    <button className="nav-item" onClick={handleLogout} style={{ width: '100%', background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', justifyContent: isCollapsed ? 'center' : 'flex-start' }} title="Logout">
                        <div style={{ width: "20px", height: "20px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            <iconify-icon icon="lucide:log-out" style={{ fontSize: "20px", color: 'var(--destructive-foreground)' }}></iconify-icon>
                        </div>
                        <span style={{ color: 'var(--destructive-foreground)', whiteSpace: 'nowrap', overflow: 'hidden', opacity: isCollapsed ? 0 : 1, transition: 'opacity 0.2s', width: isCollapsed ? 0 : 'auto', display: isCollapsed ? 'none' : 'block' }}>Logout</span>
                    </button>
                </div>
            </nav>
        </aside>
    )
}
