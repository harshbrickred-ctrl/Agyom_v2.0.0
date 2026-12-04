import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth, USER_TYPE_LABELS } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { get, post } from '../services/apiClient';
import { ENDPOINTS } from '../config/api';
import Logo from '../assets/Logo';
import KpiCards from '../components/KpiCards';
import DataTable from '../components/DataTable';
import DashboardCharts from '../components/DashboardCharts';
import OwnerPerformance from '../components/OwnerPerformance';
import FilterBar from '../components/FilterBar';
import { DASHBOARD_COLUMNS } from '../config/columns';
import useCostCenters, { costCenterLabel } from '../hooks/useCostCenters';
import {
  IconDashboard, IconSun, IconMoon, IconLogout, IconPlus, IconClipboardCheck, IconUsers, IconList, IconCheckCircle, IconUser,
  IconChevronsLeft, IconChevronsRight, IconInbox,
} from '../components/Icons';
import NotificationBell from '../components/NotificationBell';
import { Modal, ScreenSkeleton } from '../components/ui';
import TableSearch from '../components/TableSearch';
import DownloadExcelButton from '../components/DownloadExcelButton';
import { matchesQuery } from '../utils/listSearch';
import { formatDate, isIsoDateString } from '../utils/formatDate';
import SalesScreen from './roles/SalesScreen';
import TaOwnerScreen from './roles/TaOwnerScreen';
import HrScreen from './roles/HrScreen';
import OnboardingScreen from './roles/OnboardingScreen';
import AddRequestScreen from './roles/AddRequestScreen';
import AssignTaskScreen from './roles/AssignTaskScreen';
import HrCandidatesScreen from './roles/HrCandidatesScreen';
import OffersScreen from './roles/OffersScreen';
import UsersScreen from './roles/UsersScreen';
import YourRequirementsScreen from './roles/YourRequirementsScreen';
import MyTasksScreen from './roles/MyTasksScreen';
import TaLeadAssignScreen from './roles/TaLeadAssignScreen';
import MyWorkScreen from './roles/MyWorkScreen';
import RequirementPipelineBoard from '../components/RequirementPipelineBoard';
import './pageCss/Dashboard.css';

// Map each user type to the screen component it can visit.
// (Admin has no dedicated tab — "Add request" replaces it.)
const ROLE_SCREENS = {
  sales: { label: 'Sales', Component: SalesScreen },
  sales_lead: { label: 'Sales Lead', Component: SalesScreen },
  ta_owner: { label: 'TA Owner', Component: TaOwnerScreen },
  ta_lead: { label: 'TA Lead', Component: TaOwnerScreen },
  hr: { label: 'HR', Component: HrScreen },
  hr_lead: { label: 'HR Lead', Component: HrScreen },
  onboarding: { label: 'Onboarding', Component: OnboardingScreen },
};

// Which secondary tab(s) each user type sees, alongside the Dashboard.
const WORK_TAB = { key: 'work', label: 'My Work', icon: IconInbox };

const SECONDARY_TABS = {
  sales: [
    WORK_TAB,
    { key: 'add', label: 'Add Request', icon: IconPlus },
    { key: 'your', label: 'Requirements', icon: IconList },
    { key: 'mytasks', label: 'Task History', icon: IconUsers },
  ],
  sales_lead: [
    WORK_TAB,
    { key: 'add', label: 'Add Request', icon: IconPlus },
    { key: 'your', label: 'Requirements', icon: IconList },
    { key: 'mytasks', label: 'Task History', icon: IconUsers },
  ],
  ta_owner: [
    WORK_TAB,
    { key: 'assign', label: 'Assign Task', icon: IconClipboardCheck },
  ],
  ta_lead: [
    WORK_TAB,
    { key: 'lead-assign', label: 'Requirements & Pipeline', icon: IconList },
    { key: 'assign', label: 'Assign Task', icon: IconClipboardCheck },
  ],
  hr: [
    WORK_TAB,
    { key: 'hr-offers', label: 'Offer', icon: IconCheckCircle },
    { key: 'hr-onboarding', label: 'Onboarding', icon: IconUsers },
  ],
  hr_lead: [
    WORK_TAB,
    { key: 'hr-offers', label: 'Offer', icon: IconCheckCircle },
    { key: 'hr-onboarding', label: 'Onboarding', icon: IconUsers },
  ],
  onboarding: [
    WORK_TAB,
    { key: 'hr-offers', label: 'Offer', icon: IconCheckCircle },
    { key: 'hr-onboarding', label: 'Onboarding', icon: IconUsers },
  ],
  admin: [
    WORK_TAB,
    { key: 'add', label: 'Add Request', icon: IconPlus },
    { key: 'your', label: 'Requirements', icon: IconList },
    { key: 'assign', label: 'Assign Task', icon: IconClipboardCheck },
    { key: 'hr-offers', label: 'Offer', icon: IconCheckCircle },
    { key: 'hr-onboarding', label: 'Onboarding', icon: IconUsers },
    { key: 'users', label: 'Users', icon: IconUser },
  ],
};

const KPI_DISPLAY_LABELS = [
  'totalRequirements',
  'activeRequirements',
  'onHoldRequirements',
  'closedRequirements',
  'cancelledRequirements',
  'totalPositions',
  'openPositions',
  'closedPositions',
  'candidatesInPipeline',
  'selectedCandidates',
  'offersReleased',
  'offersAccepted',
  'candidatesJoined',
  'overdueRequirements',
  'wastedSourcing',
];

const KPI_LIST_MAP = {
  totalRequirements: 'requirements',
  activeRequirements: 'requirements',
  onHoldRequirements: 'requirements',
  closedRequirements: 'closedRequirements',
  totalPositions: 'totalPositions',
  openPositions: 'openPositions',
  closedPositions: 'closedPositions',
  candidatesInPipeline: 'candidatesInPipeline',
  selectedCandidates: 'selectedCandidates',
  offersReleased: 'offersReleased',
  offersAccepted: 'offersAccepted',
  candidatesJoined: 'candidatesJoined',
  cancelledRequirements: 'cancelledRequirements',
  requirementsAtRisk: 'requirementsAtRisk',
  overdueRequirements: 'overdueRequirements',
  wastedSourcing: 'wastedSourcing',
  pendingSalesHandoff: 'pendingSalesHandoff',
};

const KPI_LABELS = {
  totalRequirements: 'Total Requirements',
  activeRequirements: 'Active Requirements',
  onHoldRequirements: 'On Hold Requirements',
  closedRequirements: 'Closed Requirements',
  totalPositions: 'No. of Positions',
  openPositions: 'Open Positions',
  closedPositions: 'Closed Positions',
  candidatesInPipeline: 'Candidates in Pipeline',
  selectedCandidates: 'Selected Candidates',
  offersReleased: 'Offers Released',
  offersAccepted: 'Offers Accepted',
  candidatesJoined: 'Candidates Joined',
  cancelledRequirements: 'Cancelled Requirements',
  overdueRequirements: 'Overdue Requirements',
  wastedSourcing: 'Wasted Sourcing',
};

function getKpiLabel(kpi) {
  if (!kpi) return 'KPI';
  if (kpi.title) return kpi.title;
  if (kpi.name) return kpi.name;
  return KPI_LABELS[kpi.label] || kpi.label || 'KPI';
}

// Recompute KPI totals from a set of rows (used when no backend KPI summary is provided).
function computeKpis(rows) {
  return {
    totalRequirements: rows.reduce((s, r) => s + (r.totalRequirements || 0), 0),
    activeRequirements: rows.reduce((s, r) => s + (r.activeRequirements || 0), 0),
    onHoldRequirements: rows.reduce((s, r) => s + (r.onHoldRequirements || 0), 0),
    totalPositions: rows.reduce((s, r) => s + (r.totalPositions || 0), 0),
    openPositions: rows.reduce((s, r) => s + (r.openPositions || 0), 0),
    closedPositions: rows.reduce((s, r) => s + (r.closedPositions || 0), 0),
    candidatesInPipeline: rows.reduce((s, r) => s + (r.candidatesInPipeline || 0), 0),
    selectedCandidates: rows.reduce((s, r) => s + (r.selectedCandidates || 0), 0),
    offersReleased: rows.reduce((s, r) => s + (r.offersReleased || 0), 0),
    offersAccepted: rows.reduce((s, r) => s + (r.offersAccepted || 0), 0),
    candidatesJoined: rows.reduce((s, r) => s + (r.candidatesJoined || 0), 0),
    cancelledRequirements: rows.reduce((s, r) => s + (r.cancelledRequirements || 0), 0),
    closedRequirements: rows.reduce((s, r) => s + (r.closedRequirements || 0), 0),
    overdueRequirements: rows.reduce((s, r) => s + (r.overdueRequirements || 0), 0),
    wastedSourcing: rows.reduce((s, r) => s + (r.wastedSourcing || 0), 0),
    offersRejected: rows.reduce((s, r) => s + (r.offersRejected || 0), 0),
  };
}

function normalizeKpis(kpis) {
  if (!kpis) return {};
  if (Array.isArray(kpis)) {
    return kpis.reduce((acc, item) => {
      if (!item || typeof item !== 'object') return acc;
      if ('label' in item) {
        acc[item.label] = item.value ?? 0;
      } else {
        const [label, value] = Object.entries(item)[0] || [];
        if (label) acc[label] = value;
      }
      return acc;
    }, {});
  }
  if (typeof kpis === 'object') {
    return { ...kpis };
  }
  return {};
}

function attachKpiPercentages(kpis) {
  const values = kpis.reduce((acc, kpi) => ({ ...acc, [kpi.label]: Number(kpi.value) || 0 }), {});
  const progressMap = {
    totalRequirements: null,
    totalPositions: null,
    openPositions: values.totalPositions > 0 ? ((values.totalPositions - values.openPositions) / values.totalPositions) * 100 : 0,
    closedPositions: values.totalPositions > 0 ? (values.closedPositions / values.totalPositions) * 100 : 0,
    candidatesInPipeline: values.openPositions > 0 ? (values.candidatesInPipeline / values.openPositions) * 100 : 0,
    selectedCandidates: values.candidatesInPipeline > 0 ? (values.selectedCandidates / values.candidatesInPipeline) * 100 : 0,
    offersReleased: values.selectedCandidates > 0 ? (values.offersReleased / values.selectedCandidates) * 100 : 0,
    offersAccepted: values.offersReleased > 0 ? (values.offersAccepted / values.offersReleased) * 100 : 0,
    candidatesJoined: values.offersAccepted > 0 ? (values.candidatesJoined / values.offersAccepted) * 100 : 0,
    overdueRequirements: values.openPositions > 0 ? (values.overdueRequirements / values.openPositions) * 100 : 0,
  };

  return kpis.map((kpi) => {
    const noPercentage = [
      'totalRequirements',
      'activeRequirements',
      'onHoldRequirements',
      'closedRequirements',
      'cancelledRequirements',
      'totalPositions',
    ].includes(kpi.label);
    const progress = kpi.progress ?? progressMap[kpi.label];
    if (noPercentage || progress == null || Number.isNaN(progress) || !Number.isFinite(progress)) {
      return { ...kpi, noPercentage: true };
    }
    return { ...kpi, progress: Number(progress.toFixed(2)), noPercentage: false };
  });
}

const HERO_KPI_LABELS = [
  'totalRequirements',
  'activeRequirements',
  'onHoldRequirements',
  'closedRequirements',
  'cancelledRequirements',
  'totalPositions',
  'openPositions',
  'closedPositions',
];
const SIDEBAR_COLLAPSE_KEY = 'sst-sidebar-collapsed';

export default function Dashboard() {
  const { options: costCenterOptions } = useCostCenters();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const userType = user?.userType || 'admin';
  const [searchParams, setSearchParams] = useSearchParams();
  const [rows, setRows] = useState([]);
  const [kpis, setKpis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [filters, setFilters] = useState({
    taOwner: 'All',
    salesOwner: 'All',
    client: 'All',
    jobFamily: 'All',
    priority: 'All',
    costCenter: 'All',
    fromDate: '',
    toDate: '',
    profileSubmittedFrom: '',
    profileSubmittedTo: '',
  });
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const [modalKpi, setModalKpi] = useState(null); // { label, rows }
  const [openPositionsOnClient, setOpenPositionsOnClient] = useState(null);
  const [closedPositionsOnClient, setClosedPositionsOnClient] = useState(null);
  const [requirementRagSummary, setRequirementRagSummary] = useState(null);
  const [ownerPerformance, setOwnerPerformance] = useState(null);
  const [dashboardLists, setDashboardLists] = useState({});
  const [taOwnerOptions, setTaOwnerOptions] = useState([]);
  const [salesOwnerOptions, setSalesOwnerOptions] = useState([]);
  const [clientOptions, setClientOptions] = useState([]);
  const [jobFamilyOptions, setJobFamilyOptions] = useState([]);
  // When the backend returns a summary-only response, display KPIs from the summary object
  // Refetch whenever the overview is opened so a requirement added on another
  // tab shows up in the owner charts without a manual reload.
  const dashboardTab = searchParams.get('tab') || 'overview';
  useEffect(() => {
    if (dashboardTab !== 'overview') return undefined;
    let active = true;
    setLoading(true);
    const payload = {};
    if (filters.taOwner !== 'All') payload.taOwnerId = filters.taOwner;
    if (filters.salesOwner !== 'All') payload.salesOwnerId = filters.salesOwner;
    if (filters.client !== 'All') payload.clientId = filters.client;
    if (filters.jobFamily !== 'All') payload.jobFamilyId = filters.jobFamily;
    if (filters.priority !== 'All') payload.priorityCode = filters.priority;
    if (filters.costCenter !== 'All') payload.costCenter = filters.costCenter;
    if (filters.fromDate) payload.from = filters.fromDate;
    if (filters.toDate) payload.to = filters.toDate;
    if (filters.profileSubmittedFrom) payload.profileSubmittedFrom = filters.profileSubmittedFrom;
    if (filters.profileSubmittedTo) payload.profileSubmittedTo = filters.profileSubmittedTo;

    post(ENDPOINTS.DASHBOARD, payload)
      .then((res) => {
        console.log('Dashboard API response:', res);
        if (!active) return;
        // Extract open/closed positions arrays from API response
        if (res?.openPositionsOnClient == null) {
          setOpenPositionsOnClient(null);
        } else if (Array.isArray(res.openPositionsOnClient)) {
          setOpenPositionsOnClient(res.openPositionsOnClient);
        } else {
          setOpenPositionsOnClient(null);
        }
        if (res?.closedPositionsOnClient == null) {
          setClosedPositionsOnClient(null);
        } else if (Array.isArray(res.closedPositionsOnClient)) {
          setClosedPositionsOnClient(res.closedPositionsOnClient);
        } else {
          setClosedPositionsOnClient(null);
        }
        if (res?.requirementRagSummary == null) {
          setRequirementRagSummary(null);
        } else if (Array.isArray(res.requirementRagSummary)) {
          setRequirementRagSummary(res.requirementRagSummary);
        } else {
          setRequirementRagSummary(null);
        }
        setDashboardLists(typeof res?.lists === 'object' && res?.lists !== null ? res.lists : {});
        setOwnerPerformance(
          res?.ownerPerformance && typeof res.ownerPerformance === 'object'
            ? res.ownerPerformance
            : null,
        );
        const hasRows = Array.isArray(res?.rows);
        if (hasRows) {
          const rowsData = res.rows || [];
          const rowKpis = computeKpis(rowsData);
          const effectiveKpis = { ...rowKpis, ...normalizeKpis(res.kpis) };
          setRows(rowsData);
          setKpis(
            Object.entries(effectiveKpis).map(([label, value]) => ({ label, value, rows: rowsData }))
          );
        } else {
          const summaryKpis = normalizeKpis(res.kpis);
          const effectiveSummary = Object.keys(summaryKpis).length > 0 ? summaryKpis : normalizeKpis(res.summary);
          setRows([]);
          setKpis(
            Object.entries(effectiveSummary).map(([label, value]) => ({ label, value, rows: [] }))
          );
        }
      })
      .catch(() => {
        if (!active) return;
        setRows([]);
        setOwnerPerformance(null);
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [filters, dashboardTab]);

  useEffect(() => {
    let active = true;
    get(ENDPOINTS.TA_MEMBERS)
      .then((res) => {
        const items = Array.isArray(res) ? res : res?.items || res?.data || [];
        if (active) setTaOwnerOptions(items
          .filter((u) => u.fullName)
          .map((u) => ({ value: u.id, label: u.fullName }))
          .sort((a, b) => a.label.localeCompare(b.label)));
      })
      .catch(() => active && setTaOwnerOptions([]));
    get(ENDPOINTS.SALES_MEMBERS)
      .then((res) => {
        const items = Array.isArray(res) ? res : res?.items || res?.data || [];
        if (active) setSalesOwnerOptions(items
          .filter((u) => u.fullName)
          .map((u) => ({ value: u.id, label: u.fullName }))
          .sort((a, b) => a.label.localeCompare(b.label)));
      })
      .catch(() => active && setSalesOwnerOptions([]));
    get(ENDPOINTS.CLIENTS)
      .then((res) => {
        const items = Array.isArray(res) ? res : res?.items || res?.data || [];
        if (active) setClientOptions(items
          .filter((c) => c.name)
          .map((c) => ({ value: c.id, label: c.name }))
          .sort((a, b) => a.label.localeCompare(b.label)));
      })
      .catch(() => active && setClientOptions([]));
    get(ENDPOINTS.JOB_FAMILIES)
      .then((res) => {
        const items = Array.isArray(res) ? res : res?.items || res?.data || [];
        if (active) setJobFamilyOptions(items
          .filter((j) => j.name)
          .map((j) => ({ value: j.id, label: j.name }))
          .sort((a, b) => a.label.localeCompare(b.label)));
      })
      .catch(() => active && setJobFamilyOptions([]));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSE_KEY, sidebarCollapsed ? '1' : '0');
    } catch {
      /* ignore quota / private mode */
    }
  }, [sidebarCollapsed]);

  const allowedTabs = new Set([
    'overview',
    ...(SECONDARY_TABS[userType] || []).map((t) => t.key),
  ]);
  const requestedTab = searchParams.get('tab') || 'overview';
  const activeTab = allowedTabs.has(requestedTab) ? requestedTab : 'overview';

  const setActiveTab = (key, extra = {}) => {
    if (key === 'overview') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab: key, ...extra });
    }
  };

  useEffect(() => {
    if (requestedTab !== 'overview' && !allowedTabs.has(requestedTab)) {
      setSearchParams({}, { replace: true });
    }
  }, [requestedTab, userType, setSearchParams]);

  const roleScreen = ROLE_SCREENS[userType];

  // Apply dropdown + date filters (each defaults to "All"/empty => no filtering).
  const getLabel = (options, selected) => {
    if (!selected || selected === 'All') return null;
    const option = options.find((o) => o.value === selected || o === selected);
    return option?.label || option || selected;
  };

  const filteredRows = rows.filter((r) => {
    const taName = getLabel(taOwnerOptions, filters.taOwner);
    const salesName = getLabel(salesOwnerOptions, filters.salesOwner);
    const clientName = getLabel(clientOptions, filters.client);
    const jobFamilyName = getLabel(jobFamilyOptions, filters.jobFamily);

    if (filters.taOwner !== 'All' && taName) {
      const owners = Array.isArray(r.taOwners)
        ? r.taOwners.map((t) => (typeof t === 'string' ? t : t.fullName || t.name))
        : [];
      const primary =
        typeof r.taOwner === 'string'
          ? r.taOwner
          : r.taOwner?.fullName || r.taOwner?.name;
      const names = owners.length ? owners : primary ? [primary] : [];
      if (!names.includes(taName) && r.taOwner !== taName && r.taOwnerId !== filters.taOwner) {
        return false;
      }
    }
    if (filters.salesOwner !== 'All' && salesName && r.salesOwner !== salesName) return false;
    if (filters.client !== 'All' && clientName && r.client !== clientName) return false;
    if (filters.jobFamily !== 'All' && jobFamilyName && r.jobFamily !== jobFamilyName) return false;
    if (filters.priority !== 'All' && r.priority !== filters.priority) return false;
    if (filters.costCenter !== 'All' && r.costCenter !== filters.costCenter) return false;
    if (filters.fromDate && r.createdDate && r.createdDate < filters.fromDate) return false;
    if (filters.toDate && r.createdDate && r.createdDate > filters.toDate) return false;
    return true;
  });

  const filteredKpis = Object.entries(computeKpis(filteredRows))
    .filter(([label]) => KPI_DISPLAY_LABELS.includes(label))
    .map(([label, value]) => ({ label, value }));

  const rawKpis = rows.length ? filteredKpis : kpis.filter((k) => KPI_DISPLAY_LABELS.includes(k.label));
  const displayedKpis = attachKpiPercentages(rawKpis);
  const displayedKpisFiltered = displayedKpis
    .filter((k) => KPI_DISPLAY_LABELS.includes(k.label))
    .sort((a, b) => KPI_DISPLAY_LABELS.indexOf(a.label) - KPI_DISPLAY_LABELS.indexOf(b.label));

  return (
    <div className="dashboard" data-ui-levels="L1 L2 L3 L4 L5 L6">
      {/* Sidebar — narrow, icon-led navigation */}
    <aside className={`sidebar${sidebarCollapsed ? ' is-collapsed' : ''}`}>
  <div className="sidebar-top">
    <div className="sidebar-brand">
      <Logo size={40} />
    </div>

    <span className="role-pill">{USER_TYPE_LABELS[userType]}</span>
  </div>

  <nav className="sidebar-nav">
    <button
      className={activeTab === 'overview' ? 'active' : ''}
      onClick={() => setActiveTab('overview')}
      title="Dashboard"
    >
      <IconDashboard />
      <span>Dashboard</span>
    </button>

    {SECONDARY_TABS[userType]?.map((t) => {
      const TabIcon = t.icon;

      return (
        <button
          key={t.key}
          className={activeTab === t.key ? 'active' : ''}
          onClick={() => setActiveTab(t.key)}
          title={t.label}
        >
          <TabIcon />
          <span>{t.label}</span>
        </button>
      );
    })}
  </nav>

  <div className="sidebar-footer">
    <div className="user-chip">
      <div className="avatar">{user?.name?.[0] || 'U'}</div>
      <div className="user-meta">
        <strong>{user?.name}</strong>
        <span>{USER_TYPE_LABELS[userType]}</span>
      </div>
    </div>

    <button
      type="button"
      className="sidebar-collapse-btn"
      onClick={() => setSidebarCollapsed((v) => !v)}
      title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
    >
      {sidebarCollapsed ? <IconChevronsRight /> : <IconChevronsLeft />}
      <span>{sidebarCollapsed ? 'Expand' : 'Collapse'}</span>
    </button>

    <button className="logout-btn" onClick={logout}>
      <IconLogout />
      <span>Log out</span>
    </button>
  </div>
</aside>

      <div className="main-dashboard">
        <header className="topbar">
          <div className="topbar-title">
            <h1>{activeTab === 'overview' ? 'Recruitment Overview' : activeTab === 'work' ? 'My Work' : activeTab === 'add' ? 'Add Request' : activeTab === 'your' ? 'Requirements' : activeTab === 'lead-assign' ? 'Assign Requirements' : activeTab === 'assign' ? 'Assign Task' : activeTab === 'hr-offers' ? 'Offer' : activeTab === 'hr-onboarding' ? 'Onboarding' : activeTab === 'users' ? 'Users' : `${roleScreen?.label} Workspace`}</h1>
          </div>
          <div className="topbar-meta">
            <NotificationBell />
            <span className="email">{user?.email}</span>
            <button className="theme-toggle" onClick={toggleTheme} title="Toggle theme">
              {theme === 'dark' ? <IconSun /> : <IconMoon />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </header>
        {/* Main content */}
        <main className="main">


          {activeTab === 'overview' ? (
            loading ? (
              <ScreenSkeleton cards={8} rows={4} />
            ) : (
              <>
                <FilterBar
                  rows={rows}
                  filters={filters}
                  onChange={setFilters}
                  options={{
                    taOwner: taOwnerOptions,
                    salesOwner: salesOwnerOptions,
                    client: clientOptions,
                    jobFamily: jobFamilyOptions,
                    priority: ['HIGH', 'MEDIUM', 'LOW'],
                    costCenter: costCenterOptions,
                  }}
                  isExpanded={isFilterExpanded}
                  onToggle={() => setIsFilterExpanded(prev => !prev)}
                />
                <KpiCards
                  kpis={displayedKpisFiltered}
                  heroLabels={HERO_KPI_LABELS}
                  onCardClick={(label) => {
                    const listName = KPI_LIST_MAP[label];
                    let listRows = listName && Array.isArray(dashboardLists[listName])
                      ? dashboardLists[listName]
                      : filteredRows;
                    if (label === 'activeRequirements') {
                      listRows = (dashboardLists.requirements || []).filter((row) => row.status === 'ACTIVE');
                    } else if (label === 'onHoldRequirements') {
                      listRows = (dashboardLists.requirements || []).filter((row) => row.status === 'ON_HOLD');
                    } else if (label === 'totalRequirements') {
                      listRows = (dashboardLists.requirements || []).filter((row) =>
                        row.status === 'ACTIVE' || row.status === 'ON_HOLD' || row.status === 'CANCELLED',
                      );
                    }
                    setModalKpi({ label, rows: listRows, listKey: listName || null });
                  }}
                />
                <DashboardCharts
                  rows={filteredRows}
                  kpis={kpis}
                  openPositionsOnClient={openPositionsOnClient}
                  closedPositionsOnClient={closedPositionsOnClient}
                  requirementRagSummary={requirementRagSummary}
                />
                {userType === 'admin' && (
                  
                  <OwnerPerformance data={ownerPerformance} />
                )}
                {/* <DataTable rows={filteredRows} variant="full" /> */}
              </>
            )
          ) : activeTab === 'work' ? (
            <MyWorkScreen />
          ) : activeTab === 'add' ? (
            // Add request form
            <AddRequestScreen />
          ) : activeTab === 'your' ? (
            // List of requirements the user has added
            <YourRequirementsScreen />
          ) : activeTab === 'lead-assign' ? (
            <TaLeadAssignScreen />
          ) : activeTab === 'assign' ? (
            // Assign task screen
            <AssignTaskScreen />
          ) : activeTab === 'mytasks' ? (
            <MyTasksScreen />
          ) : activeTab === 'hr-offers' ? (
            <OffersScreen />
          ) : activeTab === 'hr-onboarding' ? (
            <HrCandidatesScreen />
          ) : activeTab === 'users' ? (
            <UsersScreen />
          ) : (
            // Render the role-specific screen (each hits its own API endpoint)
            <roleScreen.Component />
          )}

          {modalKpi && (
            <KpiModal kpi={modalKpi} onClose={() => setModalKpi(null)} />
          )}
        </main>
      </div>


    </div>
  );
}

const EXACT_COUNT_KEYS = new Set(['numberOfPositions', 'openPositions']);

// Cost centers are admin-managed: rows carry the immutable code, show the name.
function kpiCellValue(row, key) {
  if (key === 'costCenter') {
    return row.costCenterName || (row.costCenter ? costCenterLabel(row.costCenter) : null);
  }
  return row[key];
}

function matchesKpiRow(query, row, columns, formatCell) {
  const q = String(query || '').trim();
  if (!q) return true;
  if (/^\d+$/.test(q)) {
    const n = Number(q);
    return columns.some((col) => {
      const raw = kpiCellValue(row, col.key);
      if (EXACT_COUNT_KEYS.has(col.key)) {
        if (raw == null || raw === '') return false;
        return Number(raw) === n;
      }
      if (raw instanceof Date || isIsoDateString(raw)) return false;
      const text = String(formatCell(raw) ?? '').trim();
      if (!text || text === '—' || isIsoDateString(text) || /^\d+$/.test(text)) return false;
      return text.toLowerCase().split(/[^0-9a-z]+/).filter(Boolean).includes(q);
    });
  }
  return matchesQuery(q, ...columns.map((col) => formatCell(kpiCellValue(row, col.key))));
}

// Modal listing the rows that make up a clicked KPI.
const CANDIDATE_LIST_KEYS = new Set([
  'candidatesInPipeline',
  'selectedCandidates',
  'offersReleased',
  'offersAccepted',
  'candidatesJoined',
  'closedPositions',
]);

const REQUIREMENT_PIPELINE_LIST_KEYS = new Set([
  'requirements',
  'closedRequirements',
  'cancelledRequirements',
  'requirementsAtRisk',
  'overdueRequirements',
  'wastedSourcing',
  'pendingSalesHandoff',
]);

const KPI_COLUMN_LABELS = {
  candidateName: 'Candidate Name',
  sourcedBy: 'Sourced By TA',
  taOwners: 'TA Owners',
  salesOwner: 'Sales Owner',
  profileSubmittedDate: 'Profile Submitted',
  publicId: 'Public Id',
  statusReason: 'Reason',
  costCenter: 'Cost Center',
};

const KPI_COLUMN_PRIORITY = [
  'publicId',
  'candidateName',
  'name',
  'sourcedBy',
  'taOwners',
  'salesOwner',
  'profileSubmittedDate',
  'client',
  'roleSkill',
  'status',
  'statusReason',
  'statusCode',
];

function enrichKpiRows(rows, listKey) {
  if (!CANDIDATE_LIST_KEYS.has(listKey)) return rows;
  return rows.map((row) => {
    if (!row || typeof row !== 'object') return row;
    const candidateName = row.candidateName
      ?? row.candidate?.name
      ?? row.name
      ?? null;
    const next = { ...row, candidateName };
    if (Object.prototype.hasOwnProperty.call(next, 'publicId')) {
      const { publicId, candidateName: name, ...rest } = next;
      return { publicId, candidateName: name, ...rest };
    }
    return next;
  });
}

function KpiModal({ kpi, onClose }) {
  const [search, setSearch] = useState('');
  const [pipelineReq, setPipelineReq] = useState(null);
  const key = kpi.label;
  const listKey = kpi.listKey;
  const canOpenPipeline = REQUIREMENT_PIPELINE_LIST_KEYS.has(listKey);
  const items = enrichKpiRows(Array.isArray(kpi.rows) ? kpi.rows : [], listKey);
  const sortedItems = items.slice().sort((a, b) => {
    const aValue = Number(a[key]) || 0;
    const bValue = Number(b[key]) || 0;
    return bValue - aValue;
  });
  const formatHeader = (header) => header
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (m) => m.toUpperCase());

  const UUID_LIKE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const HIDDEN_KEYS = new Set([
    'id',
    'requirementId',
    'candidateId',
    'offerId',
    'clientId',
    'jobFamilyId',
    'salesOwnerId',
    'taOwnerId',
    'hrOwnerId',
    'sourcedByUserId',
    'mobileNormalized',
    'emailNormalized',
    'taOwner',
    'taAssignments',
  ]);
  const hasCandidateName = sortedItems.some((row) => row?.candidateName != null && row.candidateName !== '');
  if (hasCandidateName) HIDDEN_KEYS.add('candidate');
  if (sortedItems.some((row) => row?.candidateName != null || row?.name != null)) {
    if (hasCandidateName) HIDDEN_KEYS.add('name');
  }

  const columns = listKey
    ? Array.from(new Set(sortedItems.flatMap((row) => Object.keys(row))))
      .filter((colKey) => !HIDDEN_KEYS.has(colKey))
      .sort((a, b) => {
        const ai = KPI_COLUMN_PRIORITY.indexOf(a);
        const bi = KPI_COLUMN_PRIORITY.indexOf(b);
        if (ai === -1 && bi === -1) return 0;
        if (ai === -1) return 1;
        if (bi === -1) return -1;
        return ai - bi;
      })
      .map((colKey) => ({
        key: colKey,
        label: KPI_COLUMN_LABELS[colKey] || formatHeader(colKey),
      }))
    : DASHBOARD_COLUMNS.filter((c) => [
      'taOwners', 'salesOwner', 'priority', 'client', 'jobFamily',
      'totalRequirements', 'totalPositions', 'openPositions', 'closedPositions',
      'pendingSalesHandoff', 'candidatesInPipeline', 'selectedCandidates',
      'offersReleased', 'offersAccepted', 'candidatesJoined', 'offersRejected',
      'requirementRag',
    ].includes(c.key));

  const formatCell = (value) => {
    if (value == null) return '—';
    if (Array.isArray(value)) {
      if (!value.length) return '—';
      return value
        .map((v) => (typeof v === 'string' ? v : v?.fullName || v?.name || ''))
        .filter(Boolean)
        .join(', ') || '—';
    }
    if (typeof value === 'object') {
      if (value instanceof Date) return formatDate(value);
      if ('publicId' in value && value.publicId) return value.publicId;
      if ('name' in value) return value.name;
      if ('fullName' in value) return value.fullName;
      return JSON.stringify(value);
    }
    if (typeof value === 'string' && UUID_LIKE.test(value)) return '—';
    if (isIsoDateString(value)) return formatDate(value);
    return value;
  };

  const visibleItems = sortedItems.filter((row) =>
    matchesKpiRow(search, row, columns, formatCell),
  );

  const openPipeline = (row) => {
    if (!canOpenPipeline) return;
    const requirementId = row?.id || row?.requirementId;
    if (!requirementId) return;
    setPipelineReq({
      id: requirementId,
      publicId: row.publicId,
      roleSkill: row.roleSkill,
      status: row.status,
    });
  };

  return (
    <>
      <Modal
        open
        onClose={onClose}
        size="large"
        cardClassName="kpi-detail-modal"
        title={(
          <>
            {getKpiLabel({ label: key })}
            <span className="kpi-modal-count">{sortedItems.length} records</span>
          </>
        )}
      >
        <DownloadExcelButton
          filename={getKpiLabel({ label: key })}
          rows={visibleItems}
          columns={columns.map((col) => ({
            label: col.label,
            value: (row) => formatCell(kpiCellValue(row, col.key)),
          }))}
        />
        {canOpenPipeline && sortedItems.length > 0 && (
          <p className="sourcing-hint">Click a requirement row to open its candidate pipeline.</p>
        )}
        {sortedItems.length === 0 ? (
          <div className="kpi-modal-empty">No records for this metric.</div>
        ) : (
          <>
            <TableSearch
              value={search}
              onChange={setSearch}
              placeholder="Search this list…"
            />
            {visibleItems.length === 0 ? (
              <div className="kpi-modal-empty">No rows match that search.</div>
            ) : (
              <div className="table-wrap kpi-modal-table-wrap">
                <table className="data-table modal-table">
                  <thead>
                    <tr>
                      {columns.map((col) => (
                        <th key={col.key}>{col.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleItems.map((row) => (
                      <tr
                        key={row.id || JSON.stringify(row).slice(0, 100)}
                        className={canOpenPipeline ? 'kpi-row-clickable' : undefined}
                        role={canOpenPipeline ? 'button' : undefined}
                        tabIndex={canOpenPipeline ? 0 : undefined}
                        onClick={() => openPipeline(row)}
                        onKeyDown={(e) => {
                          if (!canOpenPipeline) return;
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openPipeline(row);
                          }
                        }}
                      >
                        {columns.map((col) => (
                          <td key={col.key}>{formatCell(kpiCellValue(row, col.key))}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </Modal>
      {pipelineReq && (
        <Modal
          open
          onClose={() => setPipelineReq(null)}
          size="large"
          cardClassName="kpi-detail-modal"
          title={(
            <>
              Pipeline
              {pipelineReq.publicId ? ` · ${pipelineReq.publicId}` : ''}
              {pipelineReq.roleSkill ? ` · ${pipelineReq.roleSkill}` : ''}
            </>
          )}
        >
          <RequirementPipelineBoard
            requirementId={pipelineReq.id}
            requirement={pipelineReq}
            mode="readonly"
          />
        </Modal>
      )}
    </>
  );
}
