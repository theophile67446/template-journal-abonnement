import { useState, useEffect, useRef } from "react";

// ─── Color Palette & Design Tokens ───
const COLORS = {
  primary: "#1B4332",
  primaryLight: "#2D6A4F",
  primaryDark: "#0B2618",
  accent: "#D4A017",
  accentLight: "#F2D06B",
  accentDark: "#B8860B",
  surface: "#FAFAF7",
  surfaceWarm: "#F5F0E8",
  card: "#FFFFFF",
  text: "#1A1A1A",
  textMuted: "#6B7280",
  textLight: "#9CA3AF",
  border: "#E5E1D8",
  borderLight: "#F0EDE6",
  success: "#059669",
  warning: "#D97706",
  danger: "#DC2626",
  info: "#2563EB",
};

// ─── Fake Data ───
const EDITIONS = [
  { id: 1, title: "Cameroon Tribune", date: "01/04/2026", type: "CT", status: "published", cover: "📰", views: 1247, downloads: 389 },
  { id: 2, title: "Cameroon Tribune", date: "31/03/2026", type: "CT", status: "published", cover: "📰", views: 2103, downloads: 612 },
  { id: 3, title: "Nyanga", date: "28/03/2026", type: "NYG", status: "published", cover: "📖", views: 876, downloads: 234 },
  { id: 4, title: "Cameroon Tribune", date: "30/03/2026", type: "CT", status: "published", cover: "📰", views: 1890, downloads: 467 },
  { id: 5, title: "Cameroon Tribune", date: "29/03/2026", type: "CT", status: "published", cover: "📰", views: 1654, downloads: 398 },
  { id: 6, title: "Nyanga", date: "21/03/2026", type: "NYG", status: "draft", cover: "📖", views: 0, downloads: 0 },
  { id: 7, title: "Cameroon Tribune", date: "28/03/2026", type: "CT", status: "published", cover: "📰", views: 1432, downloads: 356 },
  { id: 8, title: "Cameroon Tribune", date: "27/03/2026", type: "CT", status: "archived", cover: "📰", views: 2567, downloads: 789 },
];

const SUBSCRIBERS = [
  { id: 1, name: "Jean-Pierre Kamga", email: "jp.kamga@gmail.com", category: "personnel", status: "actif", subscription: "12 mois", expiry: "15/09/2026", phone: "+237 699 123 456" },
  { id: 2, name: "Ministère des Finances", email: "abonnement@minfi.cm", category: "institution", status: "actif", subscription: "12 mois", expiry: "01/12/2026", phone: "+237 222 234 567" },
  { id: 3, name: "Marie Fouda", email: "m.fouda@yahoo.fr", category: "personnel", status: "expiré", subscription: "6 mois", expiry: "10/02/2026", phone: "+237 677 345 678" },
  { id: 4, name: "Total Energies Cameroun", email: "comm@total.cm", category: "entreprise", status: "actif", subscription: "12 mois", expiry: "30/06/2026", phone: "+237 233 456 789" },
  { id: 5, name: "Ambassade de France", email: "presse@ambafrance-cm.org", category: "organisation_internationale", status: "actif", subscription: "12 mois", expiry: "15/11/2026", phone: "+237 222 567 890" },
  { id: 6, name: "Paul Biya Jr", email: "p.biya@vip.cm", category: "VIP", status: "suspendu", subscription: "12 mois", expiry: "01/01/2027", phone: "+237 699 000 001" },
  { id: 7, name: "Université de Yaoundé I", email: "biblio@uy1.cm", category: "institution", status: "actif", subscription: "12 mois", expiry: "20/08/2026", phone: "+237 222 678 901" },
];

const STATS = {
  totalSubscribers: 4287,
  activeSubscriptions: 3651,
  expiredSubscriptions: 489,
  suspended: 147,
  totalEditions: 1843,
  monthlyRevenue: "12 450 000",
  renewalRate: 78.4,
  avgDailyViews: 3240,
};

// ─── Icons (inline SVG) ───
const Icons = {
  Dashboard: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
  Newspaper: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 22h16a2 2 0 002-2V4a2 2 0 00-2-2H8a2 2 0 00-2 2v16a2 2 0 01-2 2zm0 0a2 2 0 01-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/></svg>,
  Users: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>,
  CreditCard: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
  Bell: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"/></svg>,
  Settings: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>,
  Chart: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  Shield: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  Log: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
  Search: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  ChevronDown: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6,9 12,15 18,9"/></svg>,
  Eye: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  Download: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>,
  Plus: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Menu: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
  X: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Home: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  Book: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>,
  User: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  Clock: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  Mail: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
  Headphones: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 18v-6a9 9 0 0118 0v6"/><path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3z"/></svg>,
  Logout: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>,
  ArrowLeft: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>,
  Monitor: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>,
  Smartphone: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>,
  Filter: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>,
  TrendUp: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
  FileText: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
};

// ─── Utility Components ───
const Badge = ({ children, variant = "default" }) => {
  const styles = {
    actif: { background: "#ECFDF5", color: "#059669", border: "1px solid #A7F3D0" },
    published: { background: "#ECFDF5", color: "#059669", border: "1px solid #A7F3D0" },
    expiré: { background: "#FEF2F2", color: "#DC2626", border: "1px solid #FECACA" },
    suspendu: { background: "#FFFBEB", color: "#D97706", border: "1px solid #FDE68A" },
    draft: { background: "#F3F4F6", color: "#6B7280", border: "1px solid #E5E7EB" },
    archived: { background: "#EFF6FF", color: "#2563EB", border: "1px solid #BFDBFE" },
    default: { background: "#F3F4F6", color: "#6B7280", border: "1px solid #E5E7EB" },
    institution: { background: "#EDE9FE", color: "#7C3AED", border: "1px solid #DDD6FE" },
    entreprise: { background: "#FFF7ED", color: "#EA580C", border: "1px solid #FED7AA" },
    personnel: { background: "#F0F9FF", color: "#0284C7", border: "1px solid #BAE6FD" },
    organisation_internationale: { background: "#FDF4FF", color: "#C026D3", border: "1px solid #F0ABFC" },
    VIP: { background: "#FEF9C3", color: "#A16207", border: "1px solid #FDE047" },
    CT: { background: "#ECFDF5", color: COLORS.primary, border: `1px solid ${COLORS.primaryLight}44` },
    NYG: { background: "#FFF7ED", color: "#EA580C", border: "1px solid #FED7AA" },
  };
  const s = styles[variant] || styles.default;
  return (
    <span style={{
      ...s,
      padding: "3px 10px",
      borderRadius: "6px",
      fontSize: "11px",
      fontWeight: 600,
      letterSpacing: "0.02em",
      textTransform: "capitalize",
      display: "inline-block",
      whiteSpace: "nowrap",
    }}>{children}</span>
  );
};

const StatCard = ({ icon, label, value, sub, color = COLORS.primary }) => (
  <div style={{
    background: COLORS.card,
    borderRadius: "14px",
    padding: "22px",
    border: `1px solid ${COLORS.borderLight}`,
    flex: 1,
    minWidth: 180,
    position: "relative",
    overflow: "hidden",
  }}>
    <div style={{
      position: "absolute", top: -20, right: -20,
      width: 80, height: 80, borderRadius: "50%",
      background: `${color}08`,
    }} />
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
      <div style={{
        width: 40, height: 40, borderRadius: "10px",
        background: `${color}12`, color: color,
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>{icon}</div>
      <span style={{ fontSize: 13, color: COLORS.textMuted, fontWeight: 500 }}>{label}</span>
    </div>
    <div style={{ fontSize: 28, fontWeight: 700, color: COLORS.text, letterSpacing: "-0.02em" }}>{value}</div>
    {sub && <div style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 4 }}>{sub}</div>}
  </div>
);

// ─── PDF Reader View ───
const PDFReaderView = ({ edition, onBack }) => (
  <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
    <div style={{
      display: "flex", alignItems: "center", gap: 12, padding: "16px 24px",
      borderBottom: `1px solid ${COLORS.border}`, background: COLORS.card,
    }}>
      <button onClick={onBack} style={{
        background: "none", border: "none", cursor: "pointer",
        color: COLORS.primary, display: "flex", alignItems: "center", gap: 6,
        fontSize: 14, fontWeight: 500,
      }}><Icons.ArrowLeft /> Retour au kiosque</button>
      <div style={{ flex: 1 }} />
      <span style={{ fontSize: 14, fontWeight: 600, color: COLORS.text }}>
        {edition.title} — {edition.date}
      </span>
      <div style={{ flex: 1 }} />
      <div style={{ display: "flex", gap: 8 }}>
        <button style={{
          padding: "6px 14px", borderRadius: 8, border: `1px solid ${COLORS.border}`,
          background: COLORS.card, fontSize: 13, cursor: "pointer", fontWeight: 500,
        }}>−</button>
        <span style={{ padding: "6px 8px", fontSize: 13, color: COLORS.textMuted }}>100%</span>
        <button style={{
          padding: "6px 14px", borderRadius: 8, border: `1px solid ${COLORS.border}`,
          background: COLORS.card, fontSize: 13, cursor: "pointer", fontWeight: 500,
        }}>+</button>
      </div>
    </div>
    <div style={{
      flex: 1, background: "#525659", display: "flex",
      alignItems: "center", justifyContent: "center", padding: 40,
    }}>
      <div style={{
        width: "100%", maxWidth: 620, background: "white",
        borderRadius: 4, boxShadow: "0 8px 40px rgba(0,0,0,0.4)",
        aspectRatio: "210/297", display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", padding: 40,
        position: "relative",
      }}>
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, height: 8,
          background: `linear-gradient(90deg, ${COLORS.primary}, ${COLORS.accent})`,
        }} />
        <div style={{ fontSize: 42, marginBottom: 16 }}>📰</div>
        <div style={{
          fontFamily: "'Playfair Display', Georgia, serif",
          fontSize: 28, fontWeight: 700, color: COLORS.primary,
          textAlign: "center", marginBottom: 8,
        }}>CAMEROON TRIBUNE</div>
        <div style={{
          fontSize: 14, color: COLORS.textMuted, marginBottom: 20,
          fontWeight: 500,
        }}>Édition du {edition.date}</div>
        <div style={{
          width: "80%", height: 1, background: COLORS.border, marginBottom: 20,
        }} />
        <div style={{ fontSize: 13, color: COLORS.textLight, textAlign: "center", lineHeight: 1.8 }}>
          Aperçu du lecteur PDF intégré<br />
          Le document s'afficherait ici via react-pdf<br />
          avec pagination, zoom et navigation fluide
        </div>
        <div style={{
          position: "absolute", bottom: 20, display: "flex", gap: 8, alignItems: "center",
        }}>
          <button style={{
            padding: "6px 16px", borderRadius: 6, border: `1px solid ${COLORS.border}`,
            background: "white", fontSize: 12, cursor: "pointer",
          }}>◀ Précédent</button>
          <span style={{ fontSize: 12, color: COLORS.textMuted, padding: "0 8px" }}>Page 1 / 24</span>
          <button style={{
            padding: "6px 16px", borderRadius: 6, border: `1px solid ${COLORS.border}`,
            background: "white", fontSize: 12, cursor: "pointer",
          }}>Suivant ▶</button>
        </div>
      </div>
    </div>
  </div>
);

// ═══════════════════════════════════════════════════
// ─── ADMIN PANEL ───
// ═══════════════════════════════════════════════════

const AdminSidebar = ({ active, setActive, collapsed, setCollapsed }) => {
  const items = [
    { id: "dashboard", label: "Tableau de bord", icon: <Icons.Dashboard /> },
    { id: "editions", label: "Éditions", icon: <Icons.Newspaper /> },
    { id: "subscribers", label: "Abonnés", icon: <Icons.Users /> },
    { id: "subscriptions", label: "Abonnements", icon: <Icons.CreditCard /> },
    { id: "notifications", label: "Notifications", icon: <Icons.Bell /> },
    { id: "analytics", label: "Analytics", icon: <Icons.Chart /> },
    { id: "logs", label: "Logs & Audit", icon: <Icons.Log /> },
    { id: "settings", label: "Paramètres", icon: <Icons.Settings /> },
  ];
  return (
    <div style={{
      width: collapsed ? 72 : 260,
      background: COLORS.primaryDark,
      color: "white",
      display: "flex",
      flexDirection: "column",
      transition: "width 0.3s cubic-bezier(0.4,0,0.2,1)",
      overflow: "hidden",
      flexShrink: 0,
      position: "relative",
      zIndex: 10,
    }}>
      <div style={{
        padding: collapsed ? "20px 16px" : "20px 24px",
        borderBottom: "1px solid rgba(255,255,255,0.08)",
        display: "flex", alignItems: "center", gap: 12,
        justifyContent: collapsed ? "center" : "flex-start",
      }}>
        {!collapsed && (
          <div>
            <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 16, fontWeight: 700, letterSpacing: "0.02em" }}>
              CAMEROON TRIBUNE
            </div>
            <div style={{ fontSize: 11, opacity: 0.5, marginTop: 2 }}>Administration</div>
          </div>
        )}
        <button onClick={() => setCollapsed(!collapsed)} style={{
          background: "rgba(255,255,255,0.06)", border: "none", color: "white",
          borderRadius: 6, cursor: "pointer", padding: 6,
          marginLeft: collapsed ? 0 : "auto",
          display: "flex", alignItems: "center",
        }}>
          {collapsed ? <Icons.Menu /> : <Icons.X />}
        </button>
      </div>

      <nav style={{ padding: "12px 8px", flex: 1 }}>
        {items.map(item => (
          <button key={item.id} onClick={() => setActive(item.id)} style={{
            display: "flex", alignItems: "center", gap: 12,
            width: "100%",
            padding: collapsed ? "12px 0" : "11px 16px",
            justifyContent: collapsed ? "center" : "flex-start",
            borderRadius: 10,
            border: "none",
            background: active === item.id ? "rgba(255,255,255,0.12)" : "transparent",
            color: active === item.id ? "white" : "rgba(255,255,255,0.55)",
            fontSize: 13.5,
            fontWeight: active === item.id ? 600 : 400,
            cursor: "pointer",
            marginBottom: 2,
            transition: "all 0.15s",
          }}>
            <span style={{ flexShrink: 0, display: "flex" }}>{item.icon}</span>
            {!collapsed && <span style={{ whiteSpace: "nowrap" }}>{item.label}</span>}
          </button>
        ))}
      </nav>

      <div style={{
        padding: collapsed ? "16px 8px" : "16px 20px",
        borderTop: "1px solid rgba(255,255,255,0.08)",
        display: "flex", alignItems: "center", gap: 10,
        justifyContent: collapsed ? "center" : "flex-start",
      }}>
        <div style={{
          width: 32, height: 32, borderRadius: "50%",
          background: COLORS.accent, display: "flex",
          alignItems: "center", justifyContent: "center",
          fontSize: 13, fontWeight: 700, color: COLORS.primaryDark, flexShrink: 0,
        }}>SA</div>
        {!collapsed && (
          <div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>Super Admin</div>
            <div style={{ fontSize: 11, opacity: 0.5 }}>admin@ct.cm</div>
          </div>
        )}
      </div>
    </div>
  );
};

const AdminDashboard = () => (
  <div>
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 28 }}>
      <StatCard icon={<Icons.Users />} label="Abonnés actifs" value={STATS.activeSubscriptions.toLocaleString("fr")} sub="+124 ce mois" color={COLORS.success} />
      <StatCard icon={<Icons.Newspaper />} label="Éditions publiées" value={STATS.totalEditions.toLocaleString("fr")} sub="6 cette semaine" color={COLORS.primary} />
      <StatCard icon={<Icons.TrendUp />} label="Revenus mensuels" value={`${STATS.monthlyRevenue} FCFA`} sub="↑ 12.3% vs mois dernier" color={COLORS.accent} />
      <StatCard icon={<Icons.Chart />} label="Taux de renouvellement" value={`${STATS.renewalRate}%`} sub="Objectif: 85%" color={COLORS.info} />
    </div>

    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 28 }}>
      {/* Chart placeholder */}
      <div style={{
        background: COLORS.card, borderRadius: 14,
        border: `1px solid ${COLORS.borderLight}`, padding: 24,
      }}>
        <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 20, color: COLORS.text }}>
          Évolution des abonnés
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 160 }}>
          {[65, 72, 58, 80, 92, 85, 95, 88, 100, 108, 112, 124].map((v, i) => (
            <div key={i} style={{
              flex: 1, background: `linear-gradient(180deg, ${COLORS.primary} 0%, ${COLORS.primaryLight} 100%)`,
              borderRadius: "4px 4px 0 0",
              height: `${(v / 130) * 100}%`,
              opacity: 0.7 + (i / 40),
              position: "relative",
            }}>
              {i === 11 && <div style={{
                position: "absolute", top: -22, left: "50%", transform: "translateX(-50%)",
                fontSize: 11, fontWeight: 600, color: COLORS.primary, whiteSpace: "nowrap",
              }}>+{v}</div>}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
          {["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"].map(m => (
            <span key={m} style={{ fontSize: 10, color: COLORS.textLight, flex: 1, textAlign: "center" }}>{m}</span>
          ))}
        </div>
      </div>

      {/* Répartition abonnés */}
      <div style={{
        background: COLORS.card, borderRadius: 14,
        border: `1px solid ${COLORS.borderLight}`, padding: 24,
      }}>
        <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 20, color: COLORS.text }}>
          Répartition par catégorie
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {[
            { label: "Personnel", pct: 52, color: "#0284C7" },
            { label: "Institution", pct: 23, color: "#7C3AED" },
            { label: "Entreprise", pct: 15, color: "#EA580C" },
            { label: "Organisation internationale", pct: 7, color: "#C026D3" },
            { label: "VIP", pct: 3, color: "#A16207" },
          ].map(cat => (
            <div key={cat.label}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 13, color: COLORS.text, fontWeight: 500 }}>{cat.label}</span>
                <span style={{ fontSize: 13, color: COLORS.textMuted, fontWeight: 600 }}>{cat.pct}%</span>
              </div>
              <div style={{ height: 8, background: COLORS.borderLight, borderRadius: 4, overflow: "hidden" }}>
                <div style={{
                  width: `${cat.pct}%`, height: "100%",
                  background: cat.color, borderRadius: 4,
                  transition: "width 0.8s cubic-bezier(0.4,0,0.2,1)",
                }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>

    {/* Recent editions table */}
    <div style={{
      background: COLORS.card, borderRadius: 14,
      border: `1px solid ${COLORS.borderLight}`, overflow: "hidden",
    }}>
      <div style={{
        padding: "18px 24px", display: "flex",
        justifyContent: "space-between", alignItems: "center",
        borderBottom: `1px solid ${COLORS.borderLight}`,
      }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: COLORS.text }}>Dernières éditions</span>
        <button style={{
          padding: "7px 16px", borderRadius: 8,
          background: COLORS.primary, color: "white",
          border: "none", fontSize: 13, fontWeight: 500,
          cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
        }}><Icons.Plus /> Nouvelle édition</button>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: COLORS.surface }}>
            {["Titre", "Date", "Type", "Statut", "Vues", "Téléch."].map(h => (
              <th key={h} style={{
                padding: "12px 20px", textAlign: "left",
                fontSize: 11, fontWeight: 600, color: COLORS.textMuted,
                textTransform: "uppercase", letterSpacing: "0.06em",
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {EDITIONS.slice(0, 5).map(ed => (
            <tr key={ed.id} style={{ borderBottom: `1px solid ${COLORS.borderLight}` }}>
              <td style={{ padding: "14px 20px", display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{
                  width: 36, height: 44, borderRadius: 6,
                  background: COLORS.surfaceWarm, display: "flex",
                  alignItems: "center", justifyContent: "center", fontSize: 18,
                }}>{ed.cover}</span>
                <span style={{ fontSize: 13.5, fontWeight: 500, color: COLORS.text }}>{ed.title}</span>
              </td>
              <td style={{ padding: "14px 20px", fontSize: 13, color: COLORS.textMuted }}>{ed.date}</td>
              <td style={{ padding: "14px 20px" }}><Badge variant={ed.type}>{ed.type}</Badge></td>
              <td style={{ padding: "14px 20px" }}><Badge variant={ed.status}>{ed.status}</Badge></td>
              <td style={{ padding: "14px 20px", fontSize: 13, color: COLORS.textMuted }}>
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Icons.Eye />{ed.views.toLocaleString("fr")}</span>
              </td>
              <td style={{ padding: "14px 20px", fontSize: 13, color: COLORS.textMuted }}>
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Icons.Download />{ed.downloads.toLocaleString("fr")}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

const AdminEditions = () => {
  const [filter, setFilter] = useState("all");
  const filtered = filter === "all" ? EDITIONS : EDITIONS.filter(e => e.status === filter);
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div style={{ display: "flex", gap: 8 }}>
          {["all", "published", "draft", "archived"].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: "7px 16px", borderRadius: 8, fontSize: 13, fontWeight: 500,
              border: `1px solid ${filter === f ? COLORS.primary : COLORS.border}`,
              background: filter === f ? `${COLORS.primary}0D` : "white",
              color: filter === f ? COLORS.primary : COLORS.textMuted,
              cursor: "pointer",
            }}>{f === "all" ? "Toutes" : f === "published" ? "Publiées" : f === "draft" ? "Brouillons" : "Archivées"}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            background: COLORS.card, border: `1px solid ${COLORS.border}`,
            borderRadius: 8, padding: "0 14px",
          }}>
            <Icons.Search />
            <input placeholder="Rechercher..." style={{
              border: "none", outline: "none", fontSize: 13,
              padding: "9px 0", background: "transparent", width: 180,
            }} />
          </div>
          <button style={{
            padding: "9px 20px", borderRadius: 8,
            background: COLORS.primary, color: "white",
            border: "none", fontSize: 13, fontWeight: 600,
            cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
          }}><Icons.Plus /> Nouvelle édition</button>
        </div>
      </div>
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
        gap: 16,
      }}>
        {filtered.map(ed => (
          <div key={ed.id} style={{
            background: COLORS.card, borderRadius: 14,
            border: `1px solid ${COLORS.borderLight}`,
            overflow: "hidden", cursor: "pointer",
            transition: "transform 0.2s, box-shadow 0.2s",
          }}>
            <div style={{
              height: 180, background: `linear-gradient(135deg, ${COLORS.surfaceWarm}, ${COLORS.surface})`,
              display: "flex", alignItems: "center", justifyContent: "center",
              position: "relative",
            }}>
              <span style={{ fontSize: 52 }}>{ed.cover}</span>
              <div style={{ position: "absolute", top: 10, right: 10 }}>
                <Badge variant={ed.status}>{ed.status}</Badge>
              </div>
            </div>
            <div style={{ padding: "14px 16px" }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: COLORS.text, marginBottom: 4 }}>{ed.title}</div>
              <div style={{ fontSize: 12, color: COLORS.textMuted, marginBottom: 10, display: "flex", alignItems: "center", gap: 4 }}>
                <Icons.Clock /> {ed.date}
              </div>
              <div style={{ display: "flex", gap: 12, fontSize: 12, color: COLORS.textLight }}>
                <span style={{ display: "flex", alignItems: "center", gap: 3 }}><Icons.Eye /> {ed.views}</span>
                <span style={{ display: "flex", alignItems: "center", gap: 3 }}><Icons.Download /> {ed.downloads}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const AdminSubscribers = () => (
  <div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
      <div style={{ display: "flex", gap: 10 }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          background: COLORS.card, border: `1px solid ${COLORS.border}`,
          borderRadius: 8, padding: "0 14px",
        }}>
          <Icons.Search />
          <input placeholder="Rechercher un abonné..." style={{
            border: "none", outline: "none", fontSize: 13,
            padding: "9px 0", background: "transparent", width: 220,
          }} />
        </div>
        <button style={{
          padding: "9px 14px", borderRadius: 8,
          border: `1px solid ${COLORS.border}`,
          background: COLORS.card, fontSize: 13,
          cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
          color: COLORS.textMuted, fontWeight: 500,
        }}><Icons.Filter /> Filtrer</button>
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        <button style={{
          padding: "9px 16px", borderRadius: 8,
          border: `1px solid ${COLORS.border}`,
          background: COLORS.card, fontSize: 13,
          cursor: "pointer", fontWeight: 500, color: COLORS.text,
        }}>Import CSV</button>
        <button style={{
          padding: "9px 20px", borderRadius: 8,
          background: COLORS.primary, color: "white",
          border: "none", fontSize: 13, fontWeight: 600,
          cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
        }}><Icons.Plus /> Nouvel abonné</button>
      </div>
    </div>
    <div style={{
      background: COLORS.card, borderRadius: 14,
      border: `1px solid ${COLORS.borderLight}`, overflow: "hidden",
    }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: COLORS.surface }}>
            {["Abonné", "Email", "Catégorie", "Statut", "Abonnement", "Expiration"].map(h => (
              <th key={h} style={{
                padding: "12px 18px", textAlign: "left",
                fontSize: 11, fontWeight: 600, color: COLORS.textMuted,
                textTransform: "uppercase", letterSpacing: "0.06em",
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SUBSCRIBERS.map(sub => (
            <tr key={sub.id} style={{
              borderBottom: `1px solid ${COLORS.borderLight}`,
              cursor: "pointer",
            }}>
              <td style={{ padding: "14px 18px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: "50%",
                    background: `${COLORS.primary}12`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 13, fontWeight: 600, color: COLORS.primary,
                  }}>{sub.name.split(" ").map(n => n[0]).join("").slice(0, 2)}</div>
                  <span style={{ fontSize: 13.5, fontWeight: 500, color: COLORS.text }}>{sub.name}</span>
                </div>
              </td>
              <td style={{ padding: "14px 18px", fontSize: 13, color: COLORS.textMuted }}>{sub.email}</td>
              <td style={{ padding: "14px 18px" }}><Badge variant={sub.category}>{sub.category.replace("_", " ")}</Badge></td>
              <td style={{ padding: "14px 18px" }}><Badge variant={sub.status}>{sub.status}</Badge></td>
              <td style={{ padding: "14px 18px", fontSize: 13, color: COLORS.textMuted }}>{sub.subscription}</td>
              <td style={{ padding: "14px 18px", fontSize: 13, color: sub.status === "expiré" ? COLORS.danger : COLORS.textMuted, fontWeight: sub.status === "expiré" ? 600 : 400 }}>{sub.expiry}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{
        padding: "14px 20px", display: "flex", justifyContent: "space-between",
        alignItems: "center", borderTop: `1px solid ${COLORS.borderLight}`,
        background: COLORS.surface,
      }}>
        <span style={{ fontSize: 13, color: COLORS.textMuted }}>
          Affichage 1-7 sur {STATS.totalSubscribers.toLocaleString("fr")} abonnés
        </span>
        <div style={{ display: "flex", gap: 4 }}>
          {[1, 2, 3, "...", 612].map((p, i) => (
            <button key={i} style={{
              padding: "6px 12px", borderRadius: 6, fontSize: 12,
              border: `1px solid ${p === 1 ? COLORS.primary : COLORS.border}`,
              background: p === 1 ? COLORS.primary : "white",
              color: p === 1 ? "white" : COLORS.textMuted,
              cursor: "pointer", fontWeight: 500,
            }}>{p}</button>
          ))}
        </div>
      </div>
    </div>
  </div>
);

const AdminPanel = ({ onSwitch }) => {
  const [active, setActive] = useState("dashboard");
  const [collapsed, setCollapsed] = useState(false);

  const renderContent = () => {
    switch (active) {
      case "dashboard": return <AdminDashboard />;
      case "editions": return <AdminEditions />;
      case "subscribers": return <AdminSubscribers />;
      default: return (
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", height: 400, color: COLORS.textMuted,
        }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🚧</div>
          <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 8, color: COLORS.text }}>
            Module en cours de développement
          </div>
          <div style={{ fontSize: 14 }}>Cette section sera disponible prochainement</div>
        </div>
      );
    }
  };

  const titles = {
    dashboard: "Tableau de bord",
    editions: "Gestion des éditions",
    subscribers: "Gestion des abonnés",
    subscriptions: "Gestion des abonnements",
    notifications: "Notifications & Campagnes",
    analytics: "Analytics & Pilotage",
    logs: "Logs & Audit",
    settings: "Paramètres",
  };

  return (
    <div style={{ display: "flex", height: "100vh", background: COLORS.surface, fontFamily: "'DM Sans', -apple-system, sans-serif" }}>
      <AdminSidebar active={active} setActive={setActive} collapsed={collapsed} setCollapsed={setCollapsed} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Top bar */}
        <header style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "0 32px", height: 64,
          background: COLORS.card, borderBottom: `1px solid ${COLORS.borderLight}`,
        }}>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: COLORS.text, margin: 0 }}>
            {titles[active]}
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <button onClick={onSwitch} style={{
              padding: "7px 16px", borderRadius: 8,
              background: `${COLORS.accent}15`, color: COLORS.accentDark,
              border: `1px solid ${COLORS.accent}40`, fontSize: 12,
              fontWeight: 600, cursor: "pointer",
            }}>↔ Vue Utilisateur</button>
            <div style={{
              width: 20, height: 20, borderRadius: "50%",
              border: `2px solid ${COLORS.border}`, position: "relative",
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer",
            }}>
              <Icons.Bell />
              <span style={{
                position: "absolute", top: -4, right: -4,
                width: 8, height: 8, borderRadius: "50%",
                background: COLORS.danger,
              }} />
            </div>
          </div>
        </header>
        <main style={{ flex: 1, overflow: "auto", padding: 32 }}>
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════
// ─── USER PANEL ───
// ═══════════════════════════════════════════════════

const UserSidebar = ({ active, setActive }) => {
  const items = [
    { id: "dashboard", label: "Accueil", icon: <Icons.Home /> },
    { id: "kiosk", label: "Kiosque", icon: <Icons.Book /> },
    { id: "subscription", label: "Mon Abonnement", icon: <Icons.CreditCard /> },
    { id: "profile", label: "Mon Profil", icon: <Icons.User /> },
    { id: "devices", label: "Appareils", icon: <Icons.Monitor /> },
    { id: "support", label: "Support", icon: <Icons.Headphones /> },
  ];
  return (
    <div style={{
      width: 260,
      background: "white",
      borderRight: `1px solid ${COLORS.borderLight}`,
      display: "flex",
      flexDirection: "column",
      flexShrink: 0,
    }}>
      <div style={{
        padding: "22px 24px",
        borderBottom: `1px solid ${COLORS.borderLight}`,
      }}>
        <div style={{
          fontFamily: "'Playfair Display', Georgia, serif",
          fontSize: 18, fontWeight: 700, color: COLORS.primary,
          letterSpacing: "0.01em",
        }}>CAMEROON TRIBUNE</div>
        <div style={{ fontSize: 11, color: COLORS.textLight, marginTop: 3 }}>Espace Abonné</div>
      </div>

      <nav style={{ padding: "16px 12px", flex: 1 }}>
        {items.map(item => (
          <button key={item.id} onClick={() => setActive(item.id)} style={{
            display: "flex", alignItems: "center", gap: 12,
            width: "100%",
            padding: "11px 16px",
            borderRadius: 10,
            border: "none",
            background: active === item.id ? `${COLORS.primary}0A` : "transparent",
            color: active === item.id ? COLORS.primary : COLORS.textMuted,
            fontSize: 13.5,
            fontWeight: active === item.id ? 600 : 400,
            cursor: "pointer",
            marginBottom: 2,
            transition: "all 0.15s",
          }}>
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div style={{
        padding: "16px 20px",
        borderTop: `1px solid ${COLORS.borderLight}`,
        display: "flex", alignItems: "center", gap: 10,
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: "50%",
          background: `linear-gradient(135deg, ${COLORS.primary}, ${COLORS.primaryLight})`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 13, fontWeight: 700, color: "white", flexShrink: 0,
        }}>JK</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: COLORS.text }}>Jean-Pierre Kamga</div>
          <div style={{ fontSize: 11, color: COLORS.textLight }}>Abonné Personnel</div>
        </div>
        <button style={{
          background: "none", border: "none",
          color: COLORS.textLight, cursor: "pointer", display: "flex",
        }}><Icons.Logout /></button>
      </div>
    </div>
  );
};

const UserDashboard = ({ setActive }) => (
  <div>
    {/* Subscription banner */}
    <div style={{
      background: `linear-gradient(135deg, ${COLORS.primary} 0%, ${COLORS.primaryLight} 100%)`,
      borderRadius: 16, padding: "28px 32px",
      color: "white", marginBottom: 28,
      display: "flex", justifyContent: "space-between", alignItems: "center",
      position: "relative", overflow: "hidden",
    }}>
      <div style={{
        position: "absolute", top: -40, right: -40,
        width: 200, height: 200, borderRadius: "50%",
        background: "rgba(255,255,255,0.05)",
      }} />
      <div style={{
        position: "absolute", bottom: -60, right: 80,
        width: 160, height: 160, borderRadius: "50%",
        background: "rgba(255,255,255,0.03)",
      }} />
      <div>
        <div style={{ fontSize: 14, opacity: 0.75, marginBottom: 6 }}>Statut de votre abonnement</div>
        <div style={{ fontSize: 26, fontWeight: 700, marginBottom: 4, letterSpacing: "-0.01em" }}>Abonnement Actif</div>
        <div style={{ fontSize: 14, opacity: 0.7 }}>
          Expire le <strong style={{ opacity: 1 }}>15 septembre 2026</strong> — 168 jours restants
        </div>
      </div>
      <div style={{
        background: "rgba(255,255,255,0.15)",
        borderRadius: 12, padding: "14px 24px",
        backdropFilter: "blur(10px)",
        textAlign: "center",
      }}>
        <div style={{ fontSize: 32, fontWeight: 700 }}>168</div>
        <div style={{ fontSize: 11, opacity: 0.8 }}>jours restants</div>
      </div>
    </div>

    {/* Quick stats */}
    <div style={{ display: "flex", gap: 16, marginBottom: 28 }}>
      <StatCard icon={<Icons.Book />} label="Éditions disponibles" value="24" sub="6 nouvelles cette semaine" color={COLORS.primary} />
      <StatCard icon={<Icons.Eye />} label="Lectures ce mois" value="18" sub="Dernière: il y a 2h" color={COLORS.info} />
      <StatCard icon={<Icons.Monitor />} label="Appareils connectés" value="2 / 3" sub="1 slot disponible" color={COLORS.success} />
    </div>

    {/* Latest editions */}
    <div style={{
      background: COLORS.card, borderRadius: 14,
      border: `1px solid ${COLORS.borderLight}`, overflow: "hidden",
    }}>
      <div style={{
        padding: "18px 24px", display: "flex",
        justifyContent: "space-between", alignItems: "center",
        borderBottom: `1px solid ${COLORS.borderLight}`,
      }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: COLORS.text }}>Dernières éditions disponibles</span>
        <button onClick={() => setActive("kiosk")} style={{
          padding: "7px 16px", borderRadius: 8,
          background: `${COLORS.primary}0A`, color: COLORS.primary,
          border: `1px solid ${COLORS.primary}20`, fontSize: 13,
          fontWeight: 600, cursor: "pointer",
        }}>Voir le kiosque →</button>
      </div>
      <div style={{ display: "flex", gap: 16, padding: 20, overflowX: "auto" }}>
        {EDITIONS.filter(e => e.status === "published").slice(0, 4).map(ed => (
          <div key={ed.id} style={{
            minWidth: 170, borderRadius: 12, overflow: "hidden",
            border: `1px solid ${COLORS.borderLight}`,
            cursor: "pointer",
            transition: "transform 0.2s",
          }}>
            <div style={{
              height: 200, background: `linear-gradient(135deg, ${COLORS.surfaceWarm}, ${COLORS.surface})`,
              display: "flex", alignItems: "center", justifyContent: "center",
              position: "relative",
            }}>
              <span style={{ fontSize: 42 }}>{ed.cover}</span>
              <Badge variant={ed.type}><span style={{ position: "absolute", top: 8, right: 8 }}>{ed.type}</span></Badge>
            </div>
            <div style={{ padding: 12 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: COLORS.text, marginBottom: 3 }}>{ed.title}</div>
              <div style={{ fontSize: 11, color: COLORS.textMuted, display: "flex", alignItems: "center", gap: 4 }}>
                <Icons.Clock /> {ed.date}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const UserKiosk = ({ onRead }) => {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const published = EDITIONS.filter(e => e.status === "published");
  const filtered = published.filter(e => {
    const matchType = filter === "all" || e.type === filter;
    const matchSearch = e.title.toLowerCase().includes(search.toLowerCase()) || e.date.includes(search);
    return matchType && matchSearch;
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", gap: 8 }}>
          {["all", "CT", "NYG"].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: "8px 18px", borderRadius: 8, fontSize: 13, fontWeight: 500,
              border: `1px solid ${filter === f ? COLORS.primary : COLORS.border}`,
              background: filter === f ? `${COLORS.primary}0D` : "white",
              color: filter === f ? COLORS.primary : COLORS.textMuted,
              cursor: "pointer",
            }}>{f === "all" ? "Toutes les éditions" : f === "CT" ? "Cameroon Tribune" : "Nyanga"}</button>
          ))}
        </div>
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          background: "white", border: `1px solid ${COLORS.border}`,
          borderRadius: 8, padding: "0 14px",
        }}>
          <Icons.Search />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher une édition..." style={{
            border: "none", outline: "none", fontSize: 13,
            padding: "9px 0", background: "transparent", width: 200,
          }} />
        </div>
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
        gap: 18,
      }}>
        {filtered.map(ed => (
          <div key={ed.id} style={{
            background: "white", borderRadius: 14,
            border: `1px solid ${COLORS.borderLight}`,
            overflow: "hidden", cursor: "pointer",
            transition: "transform 0.2s, box-shadow 0.2s",
          }} onClick={() => onRead(ed)}>
            <div style={{
              height: 220,
              background: `linear-gradient(160deg, ${ed.type === "CT" ? "#E8F5EE" : "#FFF3E6"}, ${COLORS.surface})`,
              display: "flex", alignItems: "center", justifyContent: "center",
              position: "relative",
            }}>
              <div style={{
                width: 100, height: 140, background: "white",
                borderRadius: 6, boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
                padding: 12,
              }}>
                <div style={{
                  width: "100%", height: 4, borderRadius: 2,
                  background: `linear-gradient(90deg, ${COLORS.primary}, ${COLORS.accent})`,
                  marginBottom: 10,
                }} />
                <span style={{ fontSize: 30 }}>{ed.cover}</span>
                <div style={{
                  fontSize: 7, fontWeight: 700, color: COLORS.primary,
                  marginTop: 6, textAlign: "center",
                  fontFamily: "'Playfair Display', serif",
                }}>CAMEROON TRIBUNE</div>
              </div>
              <div style={{ position: "absolute", top: 10, right: 10 }}>
                <Badge variant={ed.type}>{ed.type === "CT" ? "Cameroon Tribune" : "Nyanga"}</Badge>
              </div>
            </div>
            <div style={{ padding: "14px 16px" }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: COLORS.text, marginBottom: 6 }}>
                {ed.title}
              </div>
              <div style={{
                fontSize: 12, color: COLORS.textMuted, marginBottom: 12,
                display: "flex", alignItems: "center", gap: 4,
              }}><Icons.Clock /> {ed.date}</div>
              <button onClick={(e) => { e.stopPropagation(); onRead(ed); }} style={{
                width: "100%", padding: "9px 0", borderRadius: 8,
                background: COLORS.primary, color: "white",
                border: "none", fontSize: 13, fontWeight: 600,
                cursor: "pointer", display: "flex",
                alignItems: "center", justifyContent: "center", gap: 6,
              }}>
                <Icons.Eye /> Lire
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const UserProfile = () => (
  <div style={{ maxWidth: 700 }}>
    <div style={{
      background: COLORS.card, borderRadius: 14,
      border: `1px solid ${COLORS.borderLight}`, overflow: "hidden",
      marginBottom: 24,
    }}>
      <div style={{
        height: 100,
        background: `linear-gradient(135deg, ${COLORS.primary}, ${COLORS.primaryLight})`,
        position: "relative",
      }}>
        <div style={{
          position: "absolute", bottom: -30, left: 28,
          width: 64, height: 64, borderRadius: "50%",
          background: "white", border: "3px solid white",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 22, fontWeight: 700, color: COLORS.primary,
          boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
        }}>JK</div>
      </div>
      <div style={{ padding: "40px 28px 24px" }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: COLORS.text, marginBottom: 4 }}>Jean-Pierre Kamga</div>
        <div style={{ fontSize: 13, color: COLORS.textMuted }}>jp.kamga@gmail.com · +237 699 123 456</div>
      </div>
    </div>

    <div style={{
      background: COLORS.card, borderRadius: 14,
      border: `1px solid ${COLORS.borderLight}`, padding: 28,
    }}>
      <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 24, margin: 0, marginBottom: 20 }}>Informations personnelles</h3>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {[
          { label: "Nom complet", value: "Jean-Pierre Kamga" },
          { label: "Email", value: "jp.kamga@gmail.com" },
          { label: "Téléphone", value: "+237 699 123 456" },
          { label: "Catégorie", value: "Personnel" },
          { label: "Membre depuis", value: "Mars 2024" },
          { label: "Dernier accès", value: "Aujourd'hui, 14h32" },
        ].map(f => (
          <div key={f.label}>
            <div style={{ fontSize: 12, color: COLORS.textMuted, marginBottom: 6, fontWeight: 500 }}>{f.label}</div>
            <div style={{
              padding: "10px 14px", borderRadius: 8,
              background: COLORS.surface, fontSize: 14,
              color: COLORS.text, border: `1px solid ${COLORS.borderLight}`,
            }}>{f.value}</div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 24, display: "flex", gap: 12 }}>
        <button style={{
          padding: "10px 24px", borderRadius: 8,
          background: COLORS.primary, color: "white",
          border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer",
        }}>Modifier le profil</button>
        <button style={{
          padding: "10px 24px", borderRadius: 8,
          border: `1px solid ${COLORS.border}`,
          background: "white", fontSize: 13, fontWeight: 500,
          cursor: "pointer", color: COLORS.text,
        }}>Changer le mot de passe</button>
      </div>
    </div>
  </div>
);

const UserDevices = () => (
  <div style={{ maxWidth: 700 }}>
    <div style={{
      background: `${COLORS.warning}10`, border: `1px solid ${COLORS.warning}30`,
      borderRadius: 12, padding: "14px 20px", marginBottom: 24,
      display: "flex", alignItems: "center", gap: 12,
    }}>
      <span style={{ fontSize: 20 }}>⚠️</span>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: COLORS.text }}>Limite d'appareils : 2 / 3</div>
        <div style={{ fontSize: 12, color: COLORS.textMuted }}>Vous pouvez connecter 1 appareil supplémentaire. Au-delà de 3, votre compte sera automatiquement bloqué.</div>
      </div>
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {[
        { name: "MacBook Pro — Chrome 124", type: "desktop", lastActive: "Actif maintenant", current: true, ip: "154.72.xxx.xxx" },
        { name: "iPhone 15 — Safari", type: "mobile", lastActive: "Hier, 18h45", current: false, ip: "197.239.xxx.xxx" },
      ].map((dev, i) => (
        <div key={i} style={{
          background: COLORS.card, borderRadius: 14,
          border: `1px solid ${dev.current ? `${COLORS.primary}30` : COLORS.borderLight}`,
          padding: 20, display: "flex", alignItems: "center", gap: 16,
        }}>
          <div style={{
            width: 48, height: 48, borderRadius: 12,
            background: `${COLORS.primary}08`,
            display: "flex", alignItems: "center", justifyContent: "center",
            color: COLORS.primary,
          }}>
            {dev.type === "desktop" ? <Icons.Monitor /> : <Icons.Smartphone />}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: COLORS.text, marginBottom: 3, display: "flex", alignItems: "center", gap: 8 }}>
              {dev.name}
              {dev.current && <span style={{
                fontSize: 10, background: `${COLORS.success}15`, color: COLORS.success,
                padding: "2px 8px", borderRadius: 4, fontWeight: 600,
              }}>Appareil actuel</span>}
            </div>
            <div style={{ fontSize: 12, color: COLORS.textMuted }}>
              {dev.lastActive} · IP: {dev.ip}
            </div>
          </div>
          {!dev.current && (
            <button style={{
              padding: "8px 16px", borderRadius: 8,
              border: `1px solid ${COLORS.danger}30`,
              background: `${COLORS.danger}08`, color: COLORS.danger,
              fontSize: 12, fontWeight: 600, cursor: "pointer",
            }}>Déconnecter</button>
          )}
        </div>
      ))}
    </div>
  </div>
);

const UserPanel = ({ onSwitch }) => {
  const [active, setActive] = useState("dashboard");
  const [readingEdition, setReadingEdition] = useState(null);

  if (readingEdition) {
    return (
      <div style={{ height: "100vh", fontFamily: "'DM Sans', -apple-system, sans-serif" }}>
        <PDFReaderView edition={readingEdition} onBack={() => setReadingEdition(null)} />
      </div>
    );
  }

  const titles = {
    dashboard: "Bienvenue, Jean-Pierre 👋",
    kiosk: "Kiosque Numérique",
    subscription: "Mon Abonnement",
    profile: "Mon Profil",
    devices: "Mes Appareils",
    support: "Support & Assistance",
  };

  const renderContent = () => {
    switch (active) {
      case "dashboard": return <UserDashboard setActive={setActive} />;
      case "kiosk": return <UserKiosk onRead={setReadingEdition} />;
      case "profile": return <UserProfile />;
      case "devices": return <UserDevices />;
      default: return (
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", height: 400, color: COLORS.textMuted,
        }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🔜</div>
          <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 8, color: COLORS.text }}>
            Module en préparation
          </div>
          <div style={{ fontSize: 14 }}>Cette section sera bientôt disponible</div>
        </div>
      );
    }
  };

  return (
    <div style={{ display: "flex", height: "100vh", background: COLORS.surface, fontFamily: "'DM Sans', -apple-system, sans-serif" }}>
      <UserSidebar active={active} setActive={setActive} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <header style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "0 32px", height: 64,
          background: COLORS.card, borderBottom: `1px solid ${COLORS.borderLight}`,
        }}>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: COLORS.text, margin: 0 }}>
            {titles[active]}
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <button onClick={onSwitch} style={{
              padding: "7px 16px", borderRadius: 8,
              background: `${COLORS.primary}0A`, color: COLORS.primary,
              border: `1px solid ${COLORS.primary}20`, fontSize: 12,
              fontWeight: 600, cursor: "pointer",
            }}>↔ Vue Admin</button>
            <div style={{ position: "relative", cursor: "pointer" }}>
              <Icons.Bell />
              <span style={{
                position: "absolute", top: -4, right: -4,
                width: 8, height: 8, borderRadius: "50%",
                background: COLORS.danger,
              }} />
            </div>
          </div>
        </header>
        <main style={{ flex: 1, overflow: "auto", padding: 32 }}>
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════
// ─── LOGIN PAGE ───
// ═══════════════════════════════════════════════════

const LoginPage = ({ onLogin }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div style={{
      height: "100vh",
      display: "flex",
      fontFamily: "'DM Sans', -apple-system, sans-serif",
    }}>
      {/* Left: Hero */}
      <div style={{
        flex: 1,
        background: `linear-gradient(160deg, ${COLORS.primaryDark} 0%, ${COLORS.primary} 40%, ${COLORS.primaryLight} 100%)`,
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        padding: 60, position: "relative", overflow: "hidden",
        color: "white",
      }}>
        <div style={{
          position: "absolute", top: -100, left: -100,
          width: 400, height: 400, borderRadius: "50%",
          background: "rgba(255,255,255,0.03)",
        }} />
        <div style={{
          position: "absolute", bottom: -150, right: -100,
          width: 500, height: 500, borderRadius: "50%",
          background: "rgba(255,255,255,0.02)",
        }} />
        <div style={{
          position: "absolute", top: "20%", right: "15%",
          width: 200, height: 200, borderRadius: "50%",
          border: "1px solid rgba(255,255,255,0.06)",
        }} />

        <div style={{
          fontFamily: "'Playfair Display', Georgia, serif",
          fontSize: 48, fontWeight: 700, letterSpacing: "0.02em",
          marginBottom: 8, textAlign: "center",
          textShadow: "0 2px 20px rgba(0,0,0,0.2)",
        }}>CAMEROON TRIBUNE</div>
        <div style={{
          fontSize: 16, opacity: 0.65, marginBottom: 48,
          fontWeight: 300, letterSpacing: "0.15em", textTransform: "uppercase",
        }}>Le quotidien national</div>

        <div style={{
          width: 200, height: 280, background: "rgba(255,255,255,0.08)",
          borderRadius: 12, backdropFilter: "blur(20px)",
          border: "1px solid rgba(255,255,255,0.12)",
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          padding: 24, marginBottom: 40,
          boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
        }}>
          <div style={{
            width: "100%", height: 5, borderRadius: 3,
            background: `linear-gradient(90deg, ${COLORS.accent}, ${COLORS.accentLight})`,
            marginBottom: 20,
          }} />
          <span style={{ fontSize: 56, marginBottom: 12 }}>📰</span>
          <div style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 12, fontWeight: 600, letterSpacing: "0.05em",
            opacity: 0.8,
          }}>ÉDITION DU JOUR</div>
          <div style={{ fontSize: 10, opacity: 0.5, marginTop: 4 }}>01 Avril 2026</div>
        </div>

        <div style={{ fontSize: 14, opacity: 0.6, textAlign: "center", lineHeight: 1.8, maxWidth: 380 }}>
          Accédez à toutes vos éditions numériques<br />
          depuis votre kiosque personnel sécurisé
        </div>
      </div>

      {/* Right: Form */}
      <div style={{
        width: 480, background: "white",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        padding: 60,
      }}>
        <div style={{ width: "100%", maxWidth: 340 }}>
          <div style={{ marginBottom: 40 }}>
            <h2 style={{ fontSize: 26, fontWeight: 700, color: COLORS.text, marginBottom: 8, margin: 0 }}>
              Connexion
            </h2>
            <p style={{ fontSize: 14, color: COLORS.textMuted, margin: 0, marginTop: 6 }}>
              Accédez à votre espace abonné
            </p>
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 13, fontWeight: 500, color: COLORS.text, display: "block", marginBottom: 8 }}>
              Adresse email
            </label>
            <input
              value={email} onChange={e => setEmail(e.target.value)}
              placeholder="votre@email.com"
              style={{
                width: "100%", padding: "12px 16px", borderRadius: 10,
                border: `1px solid ${COLORS.border}`, fontSize: 14,
                outline: "none", boxSizing: "border-box",
                transition: "border-color 0.2s",
              }}
              onFocus={e => e.target.style.borderColor = COLORS.primary}
              onBlur={e => e.target.style.borderColor = COLORS.border}
            />
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 13, fontWeight: 500, color: COLORS.text, display: "block", marginBottom: 8 }}>
              Mot de passe
            </label>
            <input
              type="password"
              value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              style={{
                width: "100%", padding: "12px 16px", borderRadius: 10,
                border: `1px solid ${COLORS.border}`, fontSize: 14,
                outline: "none", boxSizing: "border-box",
                transition: "border-color 0.2s",
              }}
              onFocus={e => e.target.style.borderColor = COLORS.primary}
              onBlur={e => e.target.style.borderColor = COLORS.border}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 28 }}>
            <button style={{
              background: "none", border: "none", color: COLORS.primary,
              fontSize: 13, fontWeight: 500, cursor: "pointer",
            }}>Mot de passe oublié ?</button>
          </div>

          <button onClick={() => onLogin("user")} style={{
            width: "100%", padding: "14px 0", borderRadius: 10,
            background: COLORS.primary, color: "white",
            border: "none", fontSize: 15, fontWeight: 600,
            cursor: "pointer", marginBottom: 14,
            transition: "background 0.2s",
          }}>Se connecter</button>

          <button onClick={() => onLogin("admin")} style={{
            width: "100%", padding: "14px 0", borderRadius: 10,
            background: "white", color: COLORS.primary,
            border: `2px solid ${COLORS.primary}`,
            fontSize: 15, fontWeight: 600,
            cursor: "pointer",
            transition: "all 0.2s",
          }}>Accès Administration</button>

          <div style={{
            textAlign: "center", marginTop: 32,
            fontSize: 13, color: COLORS.textLight,
          }}>
            Pas encore abonné ?{" "}
            <span style={{ color: COLORS.primary, fontWeight: 600, cursor: "pointer" }}>
              Contactez-nous
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════
// ─── MAIN APP ───
// ═══════════════════════════════════════════════════

export default function App() {
  const [view, setView] = useState("login"); // login | user | admin
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    const link1 = document.createElement("link");
    link1.href = "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700;800&family=DM+Sans:wght@300;400;500;600;700&display=swap";
    link1.rel = "stylesheet";
    document.head.appendChild(link1);
    link1.onload = () => setFontsLoaded(true);
  }, []);

  const handleLogin = (type) => setView(type);
  const switchView = () => setView(v => v === "admin" ? "user" : "admin");

  if (view === "login") return <LoginPage onLogin={handleLogin} />;
  if (view === "admin") return <AdminPanel onSwitch={switchView} />;
  return <UserPanel onSwitch={switchView} />;
}
