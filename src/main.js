import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/hardware.css';

import { createIcons, icons } from 'lucide';
import { store } from './core/store.js';
import { advanceSimulatedClock } from './core/clock.js';
import { evaluateSecurityMode } from './core/securityEngine.js';

import { initToasts, showToast } from './components/toast.js';
import { initModal, closeModal } from './components/modal.js';
import { initDrawer, closeDrawer } from './components/drawer.js';
import { renderSimBar } from './components/simBar.js';
import { initShell, NAV_GROUPS } from './components/shell.js';
import { openGlobalSearch } from './components/globalSearch.js';

import { mountOverviewView } from './views/overviewView.js';
import { mountCamerasView } from './views/camerasView.js';
import { mountAccessView } from './views/accessView.js';
import { mountIncidentsView } from './views/incidentsView.js';
import { mountHardwareView } from './views/hardwareView.js';
import { mountOperationsView } from './views/operationsView.js';
import { mountAnalyticsView } from './views/analyticsView.js';
import { mountReportsView } from './views/reportsView.js';
import { mountSettingsView } from './views/settingsView.js';

function initApp() {
  initToasts(document.getElementById('toastStack'));
  initModal(document.getElementById('modalBackdrop'), document.getElementById('modalDialog'));
  initDrawer(document.getElementById('drawerBackdrop'), document.getElementById('drawerPanel'));
  renderSimBar(document.getElementById('simBar'), store);

  let analyticsHandle = null;

  const { navigateTo, syncMuteBtn } = initShell(store, (sectionId) => {
    if (sectionId === 'analytics' && analyticsHandle) {
      analyticsHandle.render();
    }
  });

  mountOverviewView(document.getElementById('section-overview'), store, navigateTo);
  mountCamerasView(document.getElementById('section-cameras'), store);
  mountAccessView(document.getElementById('section-access'), store);
  mountIncidentsView(document.getElementById('section-incidents'), store);
  mountHardwareView(document.getElementById('section-hardware'), store);
  mountOperationsView(document.getElementById('section-operations'), store);
  analyticsHandle = mountAnalyticsView(document.getElementById('section-analytics'), store);
  mountReportsView(document.getElementById('section-reports'), store);
  mountSettingsView(document.getElementById('section-settings'), store, syncMuteBtn);

  createIcons({ icons, attrs: { width: 16, height: 16 } });

  // Evaluate initial security mode on load
  evaluateSecurityMode(store);

  // Surface any storage recovery warnings
  for (const warn of store.getState().storageWarnings) {
    showToast(`Recovered from storage issue: ${warn}`, 'warning');
  }

  // 1-second clock tick (updates clock nodes only unless security mode transitions)
  setInterval(() => {
    advanceSimulatedClock(store, 1000);
    evaluateSecurityMode(store);
  }, 1000);

  // Global keyboard shortcuts
  const allSections = NAV_GROUPS.flatMap((g) => g.items);
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openGlobalSearch(store, navigateTo);
      return;
    }

    if (e.key === 'Escape') {
      closeModal();
      closeDrawer();
      document.getElementById('appSidebar')?.classList.remove('mobile-open');
      document.getElementById('sidebarBackdrop')?.classList.remove('active');
      return;
    }

    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const numIdx = Number(e.key);
    if (numIdx >= 1 && numIdx <= 9 && allSections[numIdx - 1]) {
      navigateTo(allSections[numIdx - 1].id);
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
