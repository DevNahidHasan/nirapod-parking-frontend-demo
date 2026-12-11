// Nirapod Parking - Core State, Interactive Views & Booking Logic

(function () {
  const STORAGE_KEY = 'nirapod_parking_v3';

  let state = loadInitialState();

  // Ephemeral UI state
  let currentRole = 'landing'; // 'landing' | 'vehicle_owner' | 'my_bookings' | 'spot_owner' | 'admin'
  let mobileExploreTab = 'list'; // 'list' | 'map'
  let hostSubTab = 'spots'; // 'spots' | 'add' | 'kyc'
  let adminFilter = 'PENDING'; // 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'
  let driverBookingFilter = 'ALL'; // 'ALL' | 'CONFIRMED' | 'CANCELLED'
  let pendingBookSpotId = null;

  let exploreFilters = {
    area: 'ALL',
    vehicleType: 'ALL',
    durationMode: 'Hourly',
    nearMeActive: false,
    userLat: null,
    userLng: null,
    selectedSpotId: null
  };

  let activeBookingSpotId = null;
  let activePassId = null;

  let kycDraftDocs = {
    nidUrl: '',
    taxSlipUrl: '',
    garagePhotoUrl: ''
  };

  function cloneData(val) {
    return JSON.parse(JSON.stringify(val));
  }

  function createFreshState() {
    return {
      accounts: cloneData(window.NirapodData.INITIAL_ACCOUNTS),
      sessionUserId: null,
      spots: cloneData(window.NirapodData.INITIAL_SPOTS),
      bookings: cloneData(window.NirapodData.INITIAL_BOOKINGS),
      kycRequests: cloneData(window.NirapodData.INITIAL_KYC_REQUESTS)
    };
  }

  function loadInitialState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          Array.isArray(parsed.accounts) &&
          Array.isArray(parsed.spots) &&
          Array.isArray(parsed.bookings) &&
          Array.isArray(parsed.kycRequests)
        ) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Could not read localStorage, using defaults.', e);
    }
    return createFreshState();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Could not persist to localStorage.', e);
    }
  }

  function getCurrentUser() {
    if (!state.sessionUserId) return null;
    return state.accounts.find((a) => a.id === state.sessionUserId) || null;
  }

  function resetDemo() {
    localStorage.removeItem(STORAGE_KEY);
    state = createFreshState();
    saveState();

    exploreFilters = {
      area: 'ALL',
      vehicleType: 'ALL',
      durationMode: 'Hourly',
      nearMeActive: false,
      userLat: null,
      userLng: null,
      selectedSpotId: null
    };
    window.NirapodMap.clearUserLocation();
    window.NirapodMap.fitDhakaOverview();

    document.getElementById('filter-area').value = 'ALL';
    document.getElementById('filter-duration').value = 'Hourly';
    updateVehicleFilterUI();
    updateNearMeBtnUI();

    switchRole('landing');
    showToast('Session and sample listings refreshed.', 'emerald');
  }

  // Toast helper
  function showToast(message, tone = 'emerald') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const palette = {
      emerald: 'bg-slate-900 text-white border-l-4 border-emerald-400',
      amber: 'bg-slate-900 text-white border-l-4 border-amber-400',
      red: 'bg-rose-950 text-white border-l-4 border-rose-400'
    };

    const toast = document.createElement('div');
    toast.className = `px-4 py-3 rounded-xl shadow-xl text-sm font-medium flex items-center gap-2.5 max-w-sm transition-all duration-200 ${palette[tone] || palette.emerald}`;
    toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      setTimeout(() => toast.remove(), 220);
    }, 3400);
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  const ROLE_LABELS = {
    landing: 'Guest',
    vehicle_owner: 'Vehicle Owner',
    my_bookings: 'Vehicle Owner',
    spot_owner: 'Parking Spot Owner',
    admin: 'Admin'
  };

  // Authentication Modal & Session Management
  function setAuthTab(mode) {
    const isLogin = mode !== 'signup';
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const tabLogin = document.getElementById('auth-tab-login');
    const tabSignup = document.getElementById('auth-tab-signup');
    const loginErr = document.getElementById('login-error');
    const signupErr = document.getElementById('signup-error');

    if (loginErr) loginErr.classList.add('hidden');
    if (signupErr) signupErr.classList.add('hidden');

    loginForm.classList.toggle('hidden', !isLogin);
    signupForm.classList.toggle('hidden', isLogin);

    tabLogin.className = isLogin
      ? 'py-2 rounded-lg text-xs font-extrabold bg-white text-slate-900 shadow-sm cursor-pointer'
      : 'py-2 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer';
    tabSignup.className = !isLogin
      ? 'py-2 rounded-lg text-xs font-extrabold bg-white text-slate-900 shadow-sm cursor-pointer'
      : 'py-2 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer';
  }

  function openAuthModal(mode = 'login', contextNotice = '') {
    setAuthTab(mode);
    const noticeEl = document.getElementById('auth-context-notice');
    if (noticeEl) {
      if (contextNotice) {
        noticeEl.textContent = contextNotice;
        noticeEl.classList.remove('hidden');
      } else {
        noticeEl.classList.add('hidden');
      }
    }
    document.getElementById('auth-modal').classList.remove('hidden');
    refreshIcons();
  }

  function closeAuthModal() {
    document.getElementById('auth-modal').classList.add('hidden');
    const noticeEl = document.getElementById('auth-context-notice');
    if (noticeEl) noticeEl.classList.add('hidden');
  }

  function resumePendingGuestBooking() {
    if (!pendingBookSpotId) return;
    const spotToBook = pendingBookSpotId;
    pendingBookSpotId = null;
    setTimeout(() => openBookingModal(spotToBook), 160);
  }

  function handleLoginSubmit(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;
    const errEl = document.getElementById('login-error');

    const account = state.accounts.find(
      (acc) => acc.email.toLowerCase() === email && acc.password === password
    );

    if (!account) {
      errEl.textContent = 'Invalid email or password. Please check your credentials and try again.';
      errEl.classList.remove('hidden');
      return;
    }

    errEl.classList.add('hidden');
    state.sessionUserId = account.id;
    saveState();
    document.getElementById('login-form').reset();
    closeAuthModal();

    if (account.accountType === 'ADMIN') {
      pendingBookSpotId = null;
      switchRole('admin');
      showToast(`Signed in as ${account.name}.`, 'emerald');
    } else {
      switchRole('vehicle_owner');
      showToast(`Welcome back, ${account.name}!`, 'emerald');
      resumePendingGuestBooking();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSignupSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim().toLowerCase();
    const phone = document.getElementById('signup-phone').value.trim();
    const plate = document.getElementById('signup-plate').value.trim().toUpperCase();
    const password = document.getElementById('signup-password').value;
    const confirmPassword = document.getElementById('signup-confirm-password').value;
    const errEl = document.getElementById('signup-error');

    if (!name || !email || !phone || !plate || !password) {
      errEl.textContent = 'Please fill out all required fields.';
      errEl.classList.remove('hidden');
      return;
    }

    if (password.length < 6) {
      errEl.textContent = 'Password must be at least 6 characters long.';
      errEl.classList.remove('hidden');
      return;
    }

    if (password !== confirmPassword) {
      errEl.textContent = 'Passwords do not match.';
      errEl.classList.remove('hidden');
      return;
    }

    if (state.accounts.some((acc) => acc.email.toLowerCase() === email)) {
      errEl.textContent = 'An account with this email already exists. Please sign in instead.';
      errEl.classList.remove('hidden');
      return;
    }

    errEl.classList.add('hidden');
    const newAccount = {
      id: 'user-' + Date.now(),
      name,
      email,
      password,
      phone,
      carPlate: plate,
      bikePlate: plate,
      accountType: 'USER',
      isVerifiedHost: false,
      kycStatus: 'NONE'
    };

    state.accounts.push(newAccount);
    state.sessionUserId = newAccount.id;
    saveState();

    document.getElementById('signup-form').reset();
    closeAuthModal();
    switchRole('vehicle_owner');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Welcome to Nirapod Parking, ${name}!`, 'emerald');
    resumePendingGuestBooking();
  }

  function handleSignOut() {
    state.sessionUserId = null;
    pendingBookSpotId = null;
    saveState();
    document.getElementById('keycloak-modal').classList.add('hidden');
    switchRole('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('Signed out safely.', 'amber');
  }

  function getInitials(name) {
    return String(name || 'NP')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0] ? p[0].toUpperCase() : '')
      .join('') || 'NP';
  }

  function syncAccountNavPill(user, targetRole) {
    if (!user) return;
    const initialsEl = document.getElementById('nav-user-initials');
    const nameEl = document.getElementById('nav-user-name');
    const roleEl = document.getElementById('nav-account-role-label');
    const mobileEl = document.getElementById('nav-account-role-mobile');

    const latestKyc = state.kycRequests.find((k) => k.userId === user.id);
    const isVerifiedHost = Boolean(user.isVerifiedHost || (latestKyc && latestKyc.status === 'APPROVED'));
    const displayRole =
      targetRole === 'spot_owner' && !isVerifiedHost
        ? 'Vehicle Owner'
        : ROLE_LABELS[targetRole] || 'Vehicle Owner';

    if (initialsEl) initialsEl.textContent = getInitials(user.name);
    if (nameEl) nameEl.textContent = user.name;
    if (roleEl) roleEl.textContent = displayRole;
    if (mobileEl) mobileEl.textContent = user.name.split(' ')[0] || 'Account';
  }

  function syncPublicNavHighlights(targetRole) {
    const homeBtn = document.querySelector('#nav-links-public [data-nav-action="go-home"]');
    const exploreBtn = document.querySelector('#nav-links-public [data-nav-action="guest-explore"]');
    if (!homeBtn || !exploreBtn) return;

    const onExplore = targetRole === 'vehicle_owner';
    homeBtn.className = !onExplore
      ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white shadow-sm transition cursor-pointer'
      : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-700/80 transition cursor-pointer';
    exploreBtn.className = onExplore
      ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white shadow-sm transition cursor-pointer'
      : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-700/80 transition cursor-pointer';
  }

  function syncKeycloakModalUI(user) {
    if (!user) return;
    document.getElementById('kc-user-name').textContent = user.name;
    document.getElementById('kc-user-email').textContent = user.email;
    const plateRow = document.getElementById('kc-user-plate-row');
    const plateEl = document.getElementById('kc-user-plate');
    if (user.accountType === 'ADMIN') {
      plateRow.classList.add('hidden');
    } else {
      plateRow.classList.remove('hidden');
      plateEl.textContent = user.carPlate || user.bikePlate || 'N/A';
    }

    const isAdmin = user.accountType === 'ADMIN';
    const latestKyc = state.kycRequests.find((k) => k.userId === user.id);
    const isVerifiedHost = Boolean(user.isVerifiedHost || (latestKyc && latestKyc.status === 'APPROVED'));
    const kycState = isVerifiedHost ? 'APPROVED' : latestKyc ? latestKyc.status : user.kycStatus || 'NONE';

    const vehicleBtn = document.querySelector('[data-keycloak-role="vehicle_owner"]');
    const hostBtn = document.querySelector('[data-keycloak-role="spot_owner"]');
    const adminCard = document.getElementById('kc-admin-card');
    const hostPill = document.getElementById('kc-host-status-pill');

    if (vehicleBtn) {
      vehicleBtn.classList.toggle('hidden', isAdmin);
      if (!isAdmin) {
        const vehicleIsActive =
          currentRole === 'vehicle_owner' || currentRole === 'my_bookings' || !isVerifiedHost;
        vehicleBtn.className = vehicleIsActive
          ? 'w-full p-3.5 rounded-2xl border-2 border-emerald-500 bg-emerald-50/70 text-left transition cursor-pointer'
          : 'w-full p-3.5 rounded-2xl border border-slate-200 bg-white hover:border-emerald-300 text-left transition cursor-pointer';
        const vehicleBadge = vehicleBtn.querySelector('[data-keycloak-active-badge]');
        if (vehicleBadge) {
          vehicleBadge.classList.toggle('hidden', !vehicleIsActive);
        }
      }
    }

    if (hostBtn) {
      hostBtn.classList.toggle('hidden', isAdmin);
      if (!isAdmin) {
        const hostIsActive = isVerifiedHost && currentRole === 'spot_owner';
        if (hostIsActive) {
          hostBtn.className = 'w-full p-3.5 rounded-2xl border-2 border-emerald-500 bg-emerald-50/70 text-left transition cursor-pointer';
        } else if (!isVerifiedHost && currentRole === 'spot_owner' && kycState === 'PENDING') {
          hostBtn.className = 'w-full p-3.5 rounded-2xl border-2 border-amber-300 bg-amber-50/50 text-left transition cursor-pointer';
        } else {
          hostBtn.className = 'w-full p-3.5 rounded-2xl border border-slate-200 bg-white hover:border-emerald-300 text-left transition cursor-pointer';
        }
      }
    }

    if (adminCard) adminCard.classList.toggle('hidden', !isAdmin);

    if (!isAdmin && hostPill) {
      if (isVerifiedHost && currentRole === 'spot_owner') {
        hostPill.textContent = 'Active';
        hostPill.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white';
      } else if (isVerifiedHost) {
        hostPill.textContent = 'Verified Host';
        hostPill.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800';
      } else if (kycState === 'PENDING') {
        hostPill.textContent = 'Pending Review';
        hostPill.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800';
      } else if (kycState === 'REJECTED') {
        hostPill.textContent = 'KYC Rejected';
        hostPill.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700';
      } else {
        hostPill.textContent = 'Not Verified';
        hostPill.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700';
      }
    }
  }

  // Role & View Switching (Supports Guest Browse Mode for Map & Listings)
  function switchRole(role) {
    const user = getCurrentUser();
    let targetRole = role;

    if (!user && targetRole !== 'landing' && targetRole !== 'vehicle_owner') {
      targetRole = 'landing';
      openAuthModal('login', 'Please sign in or create an account to access this section.');
      return;
    } else if (user && targetRole === 'admin' && user.accountType !== 'ADMIN') {
      showToast('Admin access requires an Admin account.', 'red');
      return;
    } else if (user && user.accountType === 'ADMIN' && targetRole !== 'admin' && targetRole !== 'landing') {
      targetRole = 'admin';
    }

    currentRole = targetRole;

    const views = {
      landing: document.getElementById('view-landing'),
      vehicle_owner: document.getElementById('view-vehicle-owner'),
      my_bookings: document.getElementById('view-my-bookings'),
      spot_owner: document.getElementById('view-spot-owner'),
      admin: document.getElementById('view-admin')
    };

    Object.entries(views).forEach(([key, el]) => {
      if (!el) return;
      el.classList.toggle('hidden', key !== targetRole);
    });

    const isGuestBrowse = !user;
    const effectiveNavGroup = targetRole === 'my_bookings' ? 'vehicle_owner' : targetRole;
    const navGroups = {
      public: document.getElementById('nav-links-public'),
      vehicle_owner: document.getElementById('nav-links-vehicle'),
      spot_owner: document.getElementById('nav-links-host'),
      admin: document.getElementById('nav-links-admin')
    };

    Object.entries(navGroups).forEach(([key, navEl]) => {
      if (!navEl) return;
      const isMatch = isGuestBrowse ? key === 'public' : key === effectiveNavGroup;
      navEl.classList.toggle('hidden', !isMatch);
      navEl.classList.toggle('flex', isMatch);
    });

    if (isGuestBrowse) {
      syncPublicNavHighlights(targetRole);
    } else if (effectiveNavGroup === 'vehicle_owner') {
      const findParkingBtn = document.querySelector('#nav-links-vehicle [data-nav-action="explore-home"]');
      const myBookingsBtn = document.getElementById('btn-my-bookings');
      const onBookingsPage = targetRole === 'my_bookings';
      if (findParkingBtn) {
        findParkingBtn.className = !onBookingsPage
          ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white shadow-sm transition cursor-pointer'
          : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-700/80 transition cursor-pointer';
      }
      if (myBookingsBtn) {
        myBookingsBtn.className = onBookingsPage
          ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white shadow-sm transition cursor-pointer'
          : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-700/80 transition cursor-pointer';
      }
    }

    const guestBanner = document.getElementById('guest-browse-banner');
    if (guestBanner) {
      guestBanner.classList.toggle('hidden', !(isGuestBrowse && targetRole === 'vehicle_owner'));
    }

    const guestControls = document.getElementById('nav-auth-guest');
    const userControls = document.getElementById('nav-auth-user');
    const isLoggedIn = Boolean(user);
    if (guestControls) {
      guestControls.classList.toggle('hidden', isLoggedIn);
      guestControls.classList.toggle('flex', !isLoggedIn);
    }
    if (userControls) {
      userControls.classList.toggle('hidden', !isLoggedIn);
      userControls.classList.toggle('flex', isLoggedIn);
    }

    const becomeHostLabel = document.getElementById('nav-become-host-label');
    if (becomeHostLabel && user) {
      becomeHostLabel.textContent = user.isVerifiedHost ? 'Host Dashboard' : 'List Your Parking Spot';
    }

    if (user && targetRole === 'spot_owner' && !user.isVerifiedHost) {
      switchHostSubTab('kyc');
      const kycName = document.getElementById('kyc-name');
      const kycPhone = document.getElementById('kyc-phone');
      if (kycName && !kycName.value) kycName.value = user.name;
      if (kycPhone && !kycPhone.value) kycPhone.value = user.phone;
    }

    if (user) {
      syncAccountNavPill(user, targetRole);
      syncKeycloakModalUI(user);
    }

    renderAll();

    if (targetRole === 'vehicle_owner') {
      window.NirapodMap.invalidate();
    }
  }

  // Explore Filtering & Rendering
  function getFilteredSpots() {
    let list = state.spots.filter((spot) => spot.status === 'ACTIVE');

    if (exploreFilters.area !== 'ALL') {
      list = list.filter((s) => s.area === exploreFilters.area);
    }

    if (exploreFilters.vehicleType !== 'ALL') {
      list = list.filter((s) => s.vehicleType === exploreFilters.vehicleType);
    }

    if (exploreFilters.nearMeActive && exploreFilters.userLat !== null && exploreFilters.userLng !== null) {
      list = list
        .map((s) => ({
          ...s,
          distanceKm: window.NirapodMap.haversineKm(exploreFilters.userLat, exploreFilters.userLng, s.lat, s.lng)
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm);
    } else {
      // Default pseudo-distance relative to Dhanmondi 27 hub when GPS isn't toggled
      list = list.map((s) => ({
        ...s,
        distanceKm: null
      }));
    }

    return list;
  }

  function updateVehicleFilterUI() {
    document.querySelectorAll('[data-vehicle-filter]').forEach((btn) => {
      const active = btn.getAttribute('data-vehicle-filter') === exploreFilters.vehicleType;
      btn.className = active
        ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 text-white shadow-sm transition cursor-pointer'
        : 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition cursor-pointer';
    });
  }

  function updateNearMeBtnUI() {
    const btn = document.getElementById('btn-find-near-me');
    if (!btn) return;
    if (exploreFilters.nearMeActive) {
      btn.className =
        'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 transition cursor-pointer';
      btn.innerHTML = '<i data-lucide="navigation" class="w-3.5 h-3.5"></i><span>Near Me: ON</span>';
    } else {
      btn.className =
        'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-50 transition cursor-pointer';
      btn.innerHTML = '<i data-lucide="locate-fixed" class="w-3.5 h-3.5"></i><span>Find Near Me</span>';
    }
    refreshIcons();
  }

  function renderExplore() {
    const filtered = getFilteredSpots();
    const container = document.getElementById('explore-cards-list');
    const countLabel = document.getElementById('explore-count-label');

    if (countLabel) {
      const areaText = exploreFilters.area === 'ALL' ? 'Dhaka' : exploreFilters.area;
      countLabel.textContent = `${filtered.length} verified spot${filtered.length === 1 ? '' : 's'} in ${areaText}`;
    }

    if (container) {
      if (filtered.length === 0) {
        container.innerHTML = `
          <div class="bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <div class="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
              <i data-lucide="search-x" class="w-6 h-6"></i>
            </div>
            <h3 class="text-sm font-bold text-slate-900">No active parking spots match this filter</h3>
            <p class="text-xs text-slate-500 mt-1">Try switching Area to "All Dhaka" or selecting "All" vehicle types.</p>
          </div>
        `;
      } else {
        container.innerHTML = filtered
          .map((spot) => {
            const isSelected = spot.id === exploreFilters.selectedSpotId;
            const priceLabel = window.NirapodMap.formatDurationPrice(spot.hourlyRate, exploreFilters.durationMode);
            const typeBadge =
              spot.vehicleType === 'BIKE'
                ? '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200">🏍️ Motorcycle</span>'
                : '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-200">🚗 Car</span>';

            const distBadge =
              spot.distanceKm !== null
                ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">${spot.distanceKm.toFixed(1)} km away</span>`
                : '';

            const isMultiSpotBuilding = spot.lat === 23.7461 && spot.lng === 90.376;

            return `
              <article
                data-spot-card="${spot.id}"
                class="bg-white rounded-2xl border ${
                  isSelected ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200 hover:border-slate-300'
                } p-4 shadow-sm hover:shadow-md transition cursor-pointer"
              >
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <div class="flex flex-wrap items-center gap-1.5 mb-1.5">
                      ${typeBadge}
                      ${distBadge}
                      ${
                        isMultiSpotBuilding
                          ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">3-Slot Building</span>'
                          : ''
                      }
                    </div>
                    <h3 class="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">${escapeHtml(spot.title)}</h3>
                    <p class="text-xs font-semibold text-emerald-700 mt-0.5">${escapeHtml(spot.flatBay)} • ${escapeHtml(spot.area)}</p>
                  </div>
                  <div class="text-right shrink-0">
                    <div class="text-base sm:text-lg font-extrabold text-slate-900">${priceLabel}</div>
                    <div class="text-[11px] text-slate-500">${spot.availableFrom} – ${spot.availableUntil}</div>
                  </div>
                </div>

                <p class="text-xs text-slate-500 mt-2 flex items-center gap-1.5">
                  <i data-lucide="map-pin" class="w-3.5 h-3.5 text-slate-400 shrink-0"></i>
                  <span>${escapeHtml(spot.fullAddress)}</span>
                </p>

                <div class="flex flex-wrap items-center gap-1.5 mt-3 pt-3 border-t border-slate-100">
                  ${
                    spot.verifiedHost
                      ? '<span class="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md"><i data-lucide="shield-check" class="w-3 h-3"></i>Verified Owner</span>'
                      : ''
                  }
                  ${
                    spot.hasCctv
                      ? '<span class="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md"><i data-lucide="video" class="w-3 h-3"></i>CCTV</span>'
                      : ''
                  }
                  ${
                    spot.hasGuard
                      ? '<span class="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md"><i data-lucide="user-check" class="w-3 h-3"></i>24/7 Guard</span>'
                      : ''
                  }
                  ${
                    spot.isCovered
                      ? '<span class="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">Covered</span>'
                      : ''
                  }
                </div>

                <div class="mt-3 flex items-center justify-between gap-2">
                  <span class="text-[11px] text-slate-500">Owner: <strong class="text-slate-700">${escapeHtml(spot.hostName)}</strong></span>
                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      data-locate-spot="${spot.id}"
                      class="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                    >
                      Locate
                    </button>
                    <button
                      type="button"
                      data-book-spot="${spot.id}"
                      class="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition cursor-pointer"
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              </article>
            `;
          })
          .join('');
      }
    }

    window.NirapodMap.renderMarkers(filtered, exploreFilters.durationMode, exploreFilters.selectedSpotId);
    refreshIcons();
  }

  function selectSpot(spotId, shouldFocusMap = true) {
    exploreFilters.selectedSpotId = spotId;
    const spot = state.spots.find((s) => s.id === spotId);

    // Highlight matching card in-place without rebuilding markers (so open map popups & clusters stay intact)
    document.querySelectorAll('[data-spot-card]').forEach((card) => {
      const isMatch = card.getAttribute('data-spot-card') === spotId;
      card.classList.toggle('border-emerald-500', isMatch);
      card.classList.toggle('ring-2', isMatch);
      card.classList.toggle('ring-emerald-500/20', isMatch);
      card.classList.toggle('border-slate-200', !isMatch);
    });

    window.NirapodMap.setSelectedSpot(spotId);

    if (!shouldFocusMap) {
      // Map pin clicked: smoothly scroll only the left card feed container so the card comes into view
      const listPane = document.getElementById('explore-list-pane');
      const targetCard = document.querySelector(`[data-spot-card="${spotId}"]`);
      if (listPane && targetCard) {
        const paneRect = listPane.getBoundingClientRect();
        const cardRect = targetCard.getBoundingClientRect();
        const targetTop = listPane.scrollTop + (cardRect.top - paneRect.top) - (paneRect.height - cardRect.height) / 2;
        listPane.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
      }
      return;
    }

    if (spot) {
      if (window.innerWidth < 1024 && mobileExploreTab === 'list') {
        setMobileExploreTab('map');
      }
      window.NirapodMap.focusSpot(spot);
    }
  }

  function setMobileExploreTab(tab) {
    mobileExploreTab = tab;
    const listPane = document.getElementById('explore-list-pane');
    const mapPane = document.getElementById('explore-map-pane');
    const btnList = document.getElementById('btn-mobile-list');
    const btnMap = document.getElementById('btn-mobile-map');

    if (tab === 'list') {
      listPane.classList.remove('hidden');
      mapPane.classList.add('hidden', 'lg:block');
      btnList.className = 'flex-1 py-2 rounded-lg text-xs font-bold bg-slate-900 text-white cursor-pointer';
      btnMap.className = 'flex-1 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 cursor-pointer';
    } else {
      listPane.classList.add('hidden', 'lg:block');
      mapPane.classList.remove('hidden');
      btnMap.className = 'flex-1 py-2 rounded-lg text-xs font-bold bg-slate-900 text-white cursor-pointer';
      btnList.className = 'flex-1 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 cursor-pointer';
      window.NirapodMap.invalidate();
    }
  }

  function handleFindNearMe() {
    if (exploreFilters.nearMeActive) {
      exploreFilters.nearMeActive = false;
      exploreFilters.userLat = null;
      exploreFilters.userLng = null;
      window.NirapodMap.clearUserLocation();
      window.NirapodMap.fitDhakaOverview();
      updateNearMeBtnUI();
      renderExplore();
      showToast('GPS proximity filter cleared.', 'amber');
      return;
    }

    const applyPosition = (lat, lng, usedFallback) => {
      exploreFilters.nearMeActive = true;
      exploreFilters.userLat = lat;
      exploreFilters.userLng = lng;
      window.NirapodMap.setUserLocation(lat, lng);
      updateNearMeBtnUI();
      renderExplore();
      if (usedFallback) {
        showToast('Showing nearest parking spots around Dhanmondi 27.', 'emerald');
      } else {
        showToast('Showing nearest parking spots from your current location.', 'emerald');
      }
    };

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          // If the presenter is far from Dhaka or wants Dhaka spots nearby, still use real coords if near Dhaka,
          // otherwise fallback cleanly to Dhanmondi 27 so distance badges look realistic for Dhaka demo.
          const distFromDhaka = window.NirapodMap.haversineKm(latitude, longitude, 23.751, 90.3765);
          if (distFromDhaka > 60) {
            applyPosition(23.7510, 90.3765, true);
          } else {
            applyPosition(latitude, longitude, false);
          }
        },
        () => {
          applyPosition(23.7510, 90.3765, true);
        },
        { timeout: 3500 }
      );
    } else {
      applyPosition(23.7510, 90.3765, true);
    }
  }

  // Booking Modal & Double-Booking Overlap Check
  function timeToMinutes(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + (m || 0);
  }

  function openBookingModal(spotId) {
    const spot = state.spots.find((s) => s.id === spotId);
    if (!spot) return;

    const activeUser = getCurrentUser();
    if (!activeUser) {
      pendingBookSpotId = spotId;
      openAuthModal('signup', `Sign up or sign in to reserve ${spot.title} (${spot.flatBay}).`);
      return;
    }

    activeBookingSpotId = spotId;
    const modal = document.getElementById('booking-modal');
    const summary = document.getElementById('booking-spot-summary');
    const plateInput = document.getElementById('booking-plate');
    const dateInput = document.getElementById('booking-date');
    const durationSelect = document.getElementById('booking-duration');
    const startSelect = document.getElementById('booking-start');
    const endSelect = document.getElementById('booking-end');

    summary.innerHTML = `
      <div class="flex items-start justify-between gap-3">
        <div>
          <span class="text-[11px] font-bold uppercase tracking-wide text-emerald-700">${spot.vehicleType === 'BIKE' ? 'Motorcycle Slot' : 'Car Garage Bay'}</span>
          <h3 class="text-base font-extrabold text-slate-900">${escapeHtml(spot.title)}</h3>
          <p class="text-xs font-semibold text-slate-600">${escapeHtml(spot.flatBay)} • ${escapeHtml(spot.area)}</p>
          <p class="text-xs text-slate-500 mt-0.5">${escapeHtml(spot.fullAddress)}</p>
        </div>
        <div class="text-right">
          <div class="text-lg font-extrabold text-emerald-700">৳${spot.hourlyRate}/hr</div>
          <div class="text-[11px] text-slate-500">${spot.availableFrom} – ${spot.availableUntil}</div>
        </div>
      </div>
    `;

    plateInput.value = spot.vehicleType === 'BIKE'
      ? activeUser.bikePlate || activeUser.carPlate
      : activeUser.carPlate || activeUser.bikePlate;
    dateInput.value = window.NirapodData.getTodayIsoDate();
    durationSelect.value = exploreFilters.durationMode || 'Hourly';

    // Default start/end: if spot-1, pre-set 14:00 - 16:00 (and show existing 11:00 - 13:00 slot clearly!)
    startSelect.value = '14:00';
    endSelect.value = '16:00';

    updateBookingModalCalculations();
    modal.classList.remove('hidden');
    refreshIcons();
  }

  function closeBookingModal() {
    document.getElementById('booking-modal').classList.add('hidden');
    activeBookingSpotId = null;
  }

  function updateBookingModalCalculations() {
    const spot = state.spots.find((s) => s.id === activeBookingSpotId);
    if (!spot) return;

    const dateVal = document.getElementById('booking-date').value;
    const durationMode = document.getElementById('booking-duration').value;
    const startVal = document.getElementById('booking-start').value;
    const endVal = document.getElementById('booking-end').value;
    const timeRow = document.getElementById('booking-time-row');
    const existingBox = document.getElementById('booking-existing-slots');
    const overlapAlert = document.getElementById('booking-overlap-alert');
    const overlapText = document.getElementById('booking-overlap-text');
    const breakdownEl = document.getElementById('booking-fare-breakdown');
    const totalEl = document.getElementById('booking-total-amount');
    const confirmBtn = document.getElementById('btn-confirm-booking');

    const isHourly = durationMode === 'Hourly';
    timeRow.classList.toggle('hidden', !isHourly);

    // Effective start & end window for overlap calculation
    let reqStart = startVal;
    let reqEnd = endVal;
    if (durationMode === 'Full Day') {
      reqStart = '08:00';
      reqEnd = '20:00';
    } else if (durationMode === 'Overnight') {
      reqStart = '20:00';
      reqEnd = '23:59';
    } else if (durationMode === 'Monthly') {
      reqStart = '00:00';
      reqEnd = '23:59';
    }

    // Existing confirmed bookings on this spot & date
    const existingBookings = state.bookings.filter(
      (b) => b.spotId === spot.id && b.date === dateVal && b.status === 'CONFIRMED'
    );

    if (existingBookings.length > 0) {
      existingBox.classList.remove('hidden');
      existingBox.innerHTML = `
        <div class="text-[11px] font-bold text-amber-800 mb-1 flex items-center gap-1.5">
          <i data-lucide="clock" class="w-3.5 h-3.5"></i>
          <span>Already Reserved Windows on ${escapeHtml(dateVal)}:</span>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${existingBookings
            .map(
              (b) =>
                `<span class="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-mono-plate text-[11px] font-bold">${b.startTime} – ${b.endTime}</span>`
            )
            .join('')}
        </div>
      `;
    } else {
      existingBox.classList.add('hidden');
      existingBox.innerHTML = '';
    }

    // Validate time range & overlap
    const reqStartMin = timeToMinutes(reqStart);
    const reqEndMin = timeToMinutes(reqEnd);
    let invalidRange = isHourly && reqEndMin <= reqStartMin;

    let overlappingBooking = null;
    if (!invalidRange) {
      overlappingBooking = existingBookings.find((b) => {
        const bStart = timeToMinutes(b.startTime);
        const bEnd = timeToMinutes(b.endTime);
        return reqStartMin < bEnd && reqEndMin > bStart;
      });
    }

    let totalAmount = 0;
    let breakdownLabel = '';

    if (durationMode === 'Hourly') {
      const hours = Math.max(0, (reqEndMin - reqStartMin) / 60);
      totalAmount = Math.round(hours * spot.hourlyRate);
      breakdownLabel = `${hours} hr${hours === 1 ? '' : 's'} × ৳${spot.hourlyRate}/hr`;
    } else if (durationMode === 'Full Day') {
      totalAmount = Math.round(spot.hourlyRate * 7);
      breakdownLabel = `Full Day Pass (08:00 – 20:00)`;
    } else if (durationMode === 'Overnight') {
      totalAmount = Math.round(spot.hourlyRate * 5);
      breakdownLabel = `Overnight Safe Garage (08:00 PM – 08:00 AM)`;
    } else {
      totalAmount = Math.round(spot.hourlyRate * 90);
      breakdownLabel = `30-Day Monthly Residential Subscription`;
    }

    breakdownEl.textContent = invalidRange ? 'End time must be after start time' : breakdownLabel;
    totalEl.textContent = invalidRange ? '৳0' : `৳${totalAmount.toLocaleString('en-US')}`;

    if (invalidRange) {
      overlapAlert.classList.remove('hidden');
      overlapText.textContent = 'Invalid Time Range: End time must be later than Start time.';
      confirmBtn.disabled = true;
      confirmBtn.classList.add('opacity-50', 'cursor-not-allowed');
    } else if (overlappingBooking) {
      overlapAlert.classList.remove('hidden');
      overlapText.textContent = `Slot Overlap Prevented! Already reserved from ${overlappingBooking.startTime} to ${overlappingBooking.endTime} (${overlappingBooking.id}). Choose a non-overlapping time.`;
      confirmBtn.disabled = true;
      confirmBtn.classList.add('opacity-50', 'cursor-not-allowed');
    } else {
      overlapAlert.classList.add('hidden');
      confirmBtn.disabled = false;
      confirmBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    }

    refreshIcons();
  }

  function handleConfirmBooking(e) {
    e.preventDefault();
    const spot = state.spots.find((s) => s.id === activeBookingSpotId);
    if (!spot) return;

    const plate = document.getElementById('booking-plate').value.trim().toUpperCase();
    const dateVal = document.getElementById('booking-date').value;
    const durationMode = document.getElementById('booking-duration').value;
    let startVal = document.getElementById('booking-start').value;
    let endVal = document.getElementById('booking-end').value;

    if (!plate) {
      showToast('Please enter your Vehicle License Plate number.', 'red');
      return;
    }

    let totalAmount = 0;
    if (durationMode === 'Hourly') {
      const hours = (timeToMinutes(endVal) - timeToMinutes(startVal)) / 60;
      if (hours <= 0) return;
      totalAmount = Math.round(hours * spot.hourlyRate);
    } else if (durationMode === 'Full Day') {
      startVal = '08:00';
      endVal = '20:00';
      totalAmount = Math.round(spot.hourlyRate * 7);
    } else if (durationMode === 'Overnight') {
      startVal = '20:00';
      endVal = '23:59';
      totalAmount = Math.round(spot.hourlyRate * 5);
    } else {
      startVal = '00:00';
      endVal = '23:59';
      totalAmount = Math.round(spot.hourlyRate * 90);
    }

    // Re-verify overlap safety before insert
    const reqStartMin = timeToMinutes(startVal);
    const reqEndMin = timeToMinutes(endVal);
    const conflict = state.bookings.find(
      (b) =>
        b.spotId === spot.id &&
        b.date === dateVal &&
        b.status === 'CONFIRMED' &&
        reqStartMin < timeToMinutes(b.endTime) &&
        reqEndMin > timeToMinutes(b.startTime)
    );
    if (conflict) {
      updateBookingModalCalculations();
      return;
    }

    const activeUser = getCurrentUser();
    if (!activeUser) {
      closeBookingModal();
      openAuthModal('login');
      return;
    }

    const newId = 'NP-2026-' + Math.floor(1100 + Math.random() * 8800);
    const newBooking = {
      id: newId,
      spotId: spot.id,
      hostId: spot.hostId,
      driverId: activeUser.id,
      driverName: activeUser.name,
      vehiclePlate: plate,
      date: dateVal,
      durationMode,
      startTime: startVal,
      endTime: endVal,
      totalAmount,
      status: 'CONFIRMED',
      paymentMethod: 'Paid via bKash',
      createdAt: `${dateVal} Just now`
    };

    state.bookings.unshift(newBooking);
    saveState();
    closeBookingModal();
    closePassModal();
    switchRole('my_bookings');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    showToast(`Booking ${newId} confirmed! View your pass anytime from My Bookings.`, 'emerald');
  }

  // Digital Parking Pass & My Bookings Page
  function getDriverBookings() {
    const activeUser = getCurrentUser();
    if (!activeUser) return [];
    return state.bookings.filter((b) => b.driverId === activeUser.id);
  }

  function getDriverPasses() {
    return getDriverBookings().filter((b) => b.status === 'CONFIRMED');
  }

  function setDriverBookingFilter(filter) {
    driverBookingFilter = filter;
    document.querySelectorAll('[data-driver-booking-filter]').forEach((btn) => {
      const active = btn.getAttribute('data-driver-booking-filter') === filter;
      btn.className = active
        ? 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-white shadow-sm transition cursor-pointer'
        : 'px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 transition cursor-pointer';
    });
    renderMyBookingsPage();
  }

  function cancelDriverBooking(bookingId) {
    const booking = state.bookings.find((b) => b.id === bookingId);
    if (!booking || booking.status === 'CANCELLED') return;
    booking.status = 'CANCELLED';
    saveState();
    renderAll();
    showToast(`Booking ${booking.id} cancelled and slot released.`, 'amber');
  }

  function renderMyBookingsPage() {
    const listEl = document.getElementById('my-bookings-list');
    if (!listEl) return;

    const allBookings = getDriverBookings();
    const confirmedBookings = allBookings.filter((b) => b.status === 'CONFIRMED');
    const totalSpent = confirmedBookings.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

    const totalEl = document.getElementById('stat-driver-total-bookings');
    const activeEl = document.getElementById('stat-driver-active-bookings');
    const spentEl = document.getElementById('stat-driver-total-spent');
    if (totalEl) totalEl.textContent = allBookings.length;
    if (activeEl) activeEl.textContent = confirmedBookings.length;
    if (spentEl) spentEl.textContent = `৳${totalSpent.toLocaleString('en-US')}`;

    const filtered =
      driverBookingFilter === 'ALL'
        ? allBookings
        : allBookings.filter((b) => b.status === driverBookingFilter);

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <i data-lucide="calendar-x" class="w-10 h-10 text-slate-400 mx-auto"></i>
          <div>
            <p class="text-sm font-extrabold text-slate-800">${
              allBookings.length === 0 ? 'No bookings yet' : `No ${driverBookingFilter.toLowerCase()} bookings`
            }</p>
            <p class="text-xs text-slate-500 mt-1">Book any residential garage spot on the map to see it here and unlock your Digital Parking Pass.</p>
          </div>
          <button type="button" data-close-bookings-explore class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer">
            Find Parking Spots
          </button>
        </div>
      `;
      refreshIcons();
      return;
    }

    listEl.innerHTML = filtered
      .map((b) => {
        const spot = state.spots.find((s) => s.id === b.spotId) || {
          title: 'Residential Parking Spot',
          flatBay: 'Allocated Bay',
          fullAddress: 'Dhaka, Bangladesh',
          lat: 23.7461,
          lng: 90.376
        };
        const isConfirmed = b.status === 'CONFIRMED';

        return `
          <div class="bg-white border ${isConfirmed ? 'border-slate-200' : 'border-slate-200 opacity-75'} rounded-2xl p-5 shadow-sm space-y-3">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div class="flex flex-wrap items-center gap-2 mb-1">
                  <span class="font-mono-plate text-xs font-extrabold text-slate-900">${escapeHtml(b.id)}</span>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    isConfirmed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'
                  }">${escapeHtml(b.status)}</span>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">${escapeHtml(b.durationMode)}</span>
                </div>
                <h4 class="text-base font-extrabold text-slate-900">${escapeHtml(spot.title)}</h4>
                <p class="text-xs font-semibold text-emerald-700">${escapeHtml(spot.flatBay)}</p>
                <p class="text-xs text-slate-500 mt-0.5">${escapeHtml(spot.fullAddress)}</p>
              </div>
              <div class="text-right shrink-0">
                <div class="text-lg font-extrabold text-slate-900">৳${Number(b.totalAmount || 0).toLocaleString('en-US')}</div>
                <div class="text-[11px] text-emerald-700 font-semibold">${escapeHtml(b.paymentMethod)}</div>
              </div>
            </div>

            <div class="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div class="text-slate-700 font-semibold">
                <span>${escapeHtml(b.date)} &bull; ${escapeHtml(b.startTime)} – ${escapeHtml(b.endTime)}</span>
              </div>
              <span class="font-mono-plate text-[11px] font-bold bg-amber-100 text-slate-900 px-2.5 py-0.5 rounded border border-amber-300">
                ${escapeHtml(b.vehiclePlate)}
              </span>
            </div>

            ${
              isConfirmed
                ? `
              <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div class="flex flex-wrap items-center gap-2">
                  <button type="button" data-open-pass="${b.id}" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition cursor-pointer">
                    <i data-lucide="ticket" class="w-3.5 h-3.5"></i>
                    <span>View Gate Pass</span>
                  </button>
                  <a href="https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lng}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition">
                    <i data-lucide="navigation" class="w-3.5 h-3.5 text-emerald-600"></i>
                    <span>Directions</span>
                  </a>
                </div>
                <button type="button" data-cancel-booking="${b.id}" class="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition cursor-pointer">
                  Cancel Booking
                </button>
              </div>
            `
                : `
              <div class="text-xs text-slate-500 font-medium pt-1">
                This reservation was cancelled and the time slot was released.
              </div>
            `
            }
          </div>
        `;
      })
      .join('');

    refreshIcons();
  }

  function openPassModal(bookingId = null) {
    const passes = getDriverPasses();
    const targetPass = bookingId
      ? state.bookings.find((b) => b.id === bookingId)
      : passes[0] || state.bookings[0];

    if (!targetPass) {
      showToast('No active passes found yet. Book a parking spot first!', 'amber');
      return;
    }

    activePassId = targetPass.id;
    renderPassModalContent();
    document.getElementById('pass-modal').classList.remove('hidden');
    refreshIcons();
  }

  function closePassModal() {
    document.getElementById('pass-modal').classList.add('hidden');
  }

  function renderPassModalContent() {
    const passes = getDriverPasses();
    const booking = state.bookings.find((b) => b.id === activePassId) || passes[0];
    if (!booking) return;

    const spot = state.spots.find((s) => s.id === booking.spotId) || {
      title: 'Dhaka Residential Garage',
      fullAddress: 'Dhaka, Bangladesh',
      flatBay: 'Allocated Bay',
      hostPhone: '+880 1711-000000',
      lat: 23.7461,
      lng: 90.376
    };

    const switcherEl = document.getElementById('pass-selector');
    if (passes.length > 1) {
      switcherEl.classList.remove('hidden');
      switcherEl.innerHTML = passes
        .map(
          (p) => `
          <button
            type="button"
            data-switch-pass="${p.id}"
            class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
              p.id === booking.id
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }"
          >
            ${p.id}
          </button>
        `
        )
        .join('');
    } else {
      switcherEl.classList.add('hidden');
      switcherEl.innerHTML = '';
    }

    document.getElementById('pass-booking-id').textContent = booking.id;
    document.getElementById('pass-plate').textContent = booking.vehiclePlate;
    document.getElementById('pass-spot-title').textContent = spot.title;
    document.getElementById('pass-address').textContent = spot.fullAddress;
    document.getElementById('pass-flat-bay').textContent = spot.flatBay;
    document.getElementById('pass-datetime').textContent = `${booking.date} • ${booking.startTime} – ${booking.endTime} (${booking.durationMode})`;
    document.getElementById('pass-host-phone').textContent = `${spot.hostName || 'Parking Spot Owner'} (${spot.hostPhone})`;
    document.getElementById('pass-total').textContent = `৳${booking.totalAmount.toLocaleString('en-US')}`;
    document.getElementById('pass-payment-badge').textContent = booking.paymentMethod;
  }

  function handleDownloadPass() {
    const passes = getDriverPasses();
    const booking = state.bookings.find((b) => b.id === activePassId) || passes[0];
    if (!booking) return;

    const spot = state.spots.find((s) => s.id === booking.spotId) || {
      title: 'Dhaka Residential Garage',
      fullAddress: 'Dhaka, Bangladesh',
      flatBay: 'Allocated Bay',
      hostName: 'Parking Spot Owner',
      hostPhone: '+880 1711-000000'
    };

    const canvas = document.createElement('canvas');
    const W = 900;
    const H = 1040;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawRoundRect = (x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    // Outer background
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, W, H);

    // Card container
    ctx.save();
    drawRoundRect(30, 30, W - 60, H - 60, 28);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();
    ctx.clip();

    // Header gradient
    const grad = ctx.createLinearGradient(30, 30, W - 30, 170);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#065f46');
    ctx.fillStyle = grad;
    ctx.fillRect(30, 30, W - 60, 145);

    ctx.fillStyle = '#6ee7b7';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('NIRAPOD PARKING  •  CONFIRMED GATE PASS', 72, 85);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(booking.id, 72, 134);

    // Gate verification label
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SECURITY GUARD (DARWAN) GATE VERIFICATION PLATE', W / 2, 232);

    // Bangladesh-style license plate box
    drawRoundRect(80, 256, W - 160, 118, 22);
    ctx.fillStyle = '#fde047';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 46px monospace';
    ctx.fillText(booking.vehiclePlate, W / 2, 330);

    ctx.fillStyle = '#047857';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('Show this pass at the building gate — 3-second visual plate match', W / 2, 412);

    // Divider
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(72, 450);
    ctx.lineTo(W - 72, 450);
    ctx.stroke();
    ctx.setLineDash([]);

    // Detail rows
    const rows = [
      ['Building', spot.title, '#0f172a'],
      ['Flat / Bay', spot.flatBay, '#047857'],
      ['Address', spot.fullAddress, '#334155'],
      ['Schedule', `${booking.date} • ${booking.startTime} – ${booking.endTime} (${booking.durationMode})`, '#0f172a'],
      ['Spot Owner', `${spot.hostName || 'Parking Spot Owner'} (${spot.hostPhone})`, '#334155']
    ];

    let y = 515;
    rows.forEach(([label, value, color]) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#64748b';
      ctx.font = '600 22px sans-serif';
      ctx.fillText(label, 72, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = color;
      ctx.font = 'bold 22px sans-serif';
      const displayVal = String(value).length > 44 ? String(value).slice(0, 41) + '...' : String(value);
      ctx.fillText(displayVal, W - 72, y);
      y += 66;
    });

    // Payment summary pill
    drawRoundRect(72, 835, W - 144, 88, 20);
    ctx.fillStyle = '#ecfdf5';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#a7f3d0';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(booking.paymentMethod || 'Paid via bKash', 102, 888);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#047857';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(`৳${booking.totalAmount.toLocaleString('en-US')}`, W - 102, 892);

    // Footer mark
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 18px sans-serif';
    ctx.fillText('nirapodparking.com  •  Safe Residential Parking Across Dhaka', W / 2, 972);

    ctx.restore();

    const link = document.createElement('a');
    link.download = `Nirapod-Pass-${booking.id}.png`;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();

    showToast(`Gate Pass downloaded (Nirapod-Pass-${booking.id}.png)`, 'emerald');
  }

  // Host Dashboard (Parking Spot Owner)
  function switchHostSubTab(tab) {
    hostSubTab = tab;
    const activeUser = getCurrentUser();
    const latestUserKyc = activeUser ? state.kycRequests.find((k) => k.userId === activeUser.id) : null;
    const isVerified = Boolean(activeUser && (activeUser.isVerifiedHost || (latestUserKyc && latestUserKyc.status === 'APPROVED')));

    document.querySelectorAll('[data-host-tab]').forEach((btn) => {
      const active = btn.getAttribute('data-host-tab') === tab;
      btn.className = active
        ? 'px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-slate-900 text-white shadow-sm transition cursor-pointer'
        : 'px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition cursor-pointer';
    });

    if (isVerified) {
      document.getElementById('host-panel-spots').classList.toggle('hidden', tab !== 'spots');
      document.getElementById('host-panel-add').classList.toggle('hidden', tab !== 'add');
      document.getElementById('host-kyc-section').classList.toggle('hidden', tab !== 'kyc');
    } else {
      document.getElementById('host-kyc-section').classList.remove('hidden');
    }
  }

  function renderHostKycTracker(kycState, latestKyc) {
    const trackerEl = document.getElementById('host-kyc-tracker');
    const pillEl = document.getElementById('host-tracker-pill');
    const statusCardEl = document.getElementById('host-kyc-status-card');
    const formWrapEl = document.getElementById('host-kyc-form-wrap');

    const steps = [
      {
        num: '1',
        title: 'Submit 3-Point KYC',
        desc: 'NID, Flat Allotment/Tax Slip & Garage Photo',
        state: kycState === 'NONE' || kycState === 'REJECTED' ? 'active' : 'done'
      },
      {
        num: '2',
        title: 'Admin Verification',
        desc: kycState === 'REJECTED' ? 'Rejected — re-submit docs' : 'Document & ownership review',
        state:
          kycState === 'APPROVED'
            ? 'done'
            : kycState === 'PENDING'
              ? 'pending'
              : kycState === 'REJECTED'
                ? 'rejected'
                : 'upcoming'
      },
      {
        num: '3',
        title: 'List & Earn',
        desc: 'Publish spots & track earnings',
        state: kycState === 'APPROVED' ? 'done' : 'upcoming'
      }
    ];

    if (pillEl) {
      if (kycState === 'APPROVED') {
        pillEl.textContent = 'Step 3 of 3 • Verified';
        pillEl.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800';
      } else if (kycState === 'PENDING') {
        pillEl.textContent = 'Step 2 of 3 • Under Review';
        pillEl.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800';
      } else if (kycState === 'REJECTED') {
        pillEl.textContent = 'Action Needed • Re-submit';
        pillEl.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700';
      } else {
        pillEl.textContent = 'Step 1 of 3 • Pending Submission';
        pillEl.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700';
      }
    }

    if (trackerEl) {
      const styleMap = {
        done: {
          card: 'border-emerald-300 bg-emerald-50/70',
          badge: 'bg-emerald-600 text-white',
          icon: '✓',
          label: 'Completed'
        },
        active: {
          card: 'border-slate-900 bg-slate-50 ring-1 ring-slate-900/10',
          badge: 'bg-slate-900 text-white',
          icon: null,
          label: 'Current Step'
        },
        pending: {
          card: 'border-amber-300 bg-amber-50/80 ring-1 ring-amber-300/40',
          badge: 'bg-amber-500 text-white',
          icon: '•••',
          label: 'In Review'
        },
        rejected: {
          card: 'border-rose-300 bg-rose-50/80',
          badge: 'bg-rose-600 text-white',
          icon: '!',
          label: 'Rejected'
        },
        upcoming: {
          card: 'border-slate-200 bg-slate-50/60 opacity-75',
          badge: 'bg-slate-200 text-slate-600',
          icon: null,
          label: 'Locked'
        }
      };

      trackerEl.innerHTML = steps
        .map((s) => {
          const st = styleMap[s.state];
          return `
            <div class="rounded-xl border p-3.5 ${st.card} transition">
              <div class="flex items-center justify-between gap-2 mb-1.5">
                <span class="w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center ${st.badge}">
                  ${st.icon || s.num}
                </span>
                <span class="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">${st.label}</span>
              </div>
              <div class="text-xs font-extrabold text-slate-900">${s.title}</div>
              <div class="text-[11px] text-slate-600 mt-0.5">${s.desc}</div>
            </div>
          `;
        })
        .join('');
    }

    if (statusCardEl) {
      if (kycState === 'PENDING' && latestKyc) {
        statusCardEl.className = 'rounded-2xl border border-amber-300 bg-amber-50 p-5 shadow-sm space-y-3';
        statusCardEl.innerHTML = `
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div class="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-amber-800">
                <i data-lucide="clock" class="w-4 h-4"></i>
                <span>Verification Submitted — Pending Admin Review</span>
              </div>
              <h3 class="text-base font-extrabold text-slate-900 mt-1">${escapeHtml(latestKyc.buildingAddress)}</h3>
              <p class="text-xs text-amber-900 mt-0.5">Application ID: <strong class="font-mono-plate">${escapeHtml(latestKyc.id)}</strong> &bull; Submitted ${escapeHtml(latestKyc.submittedAt)}</p>
            </div>
            <span class="px-3 py-1 rounded-full text-xs font-extrabold bg-amber-200 text-amber-950">Under Review</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-amber-200/80 text-xs font-semibold text-emerald-800">
            <div class="bg-white/80 rounded-xl px-3 py-2 border border-amber-200 flex items-center gap-2"><i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-600"></i><span>National ID Uploaded</span></div>
            <div class="bg-white/80 rounded-xl px-3 py-2 border border-amber-200 flex items-center gap-2"><i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-600"></i><span>Allotment / Tax Slip Uploaded</span></div>
            <div class="bg-white/80 rounded-xl px-3 py-2 border border-amber-200 flex items-center gap-2"><i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-600"></i><span>Garage Pillar Photo Uploaded</span></div>
          </div>
          <p class="text-xs text-amber-900">Once our Admin approves your documents, all locked Parking Spot Owner tools below will unlock automatically.</p>
        `;
        statusCardEl.classList.remove('hidden');
      } else if (kycState === 'REJECTED' && latestKyc) {
        statusCardEl.className = 'rounded-2xl border border-rose-300 bg-rose-50 p-5 shadow-sm space-y-2';
        statusCardEl.innerHTML = `
          <div class="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-rose-700">
            <i data-lucide="x-circle" class="w-4 h-4"></i>
            <span>Verification Not Approved (${escapeHtml(latestKyc.id)})</span>
          </div>
          <p class="text-xs sm:text-sm font-semibold text-rose-900">${escapeHtml(latestKyc.adminRemarks || 'Please upload clearer identity and flat ownership documents below.')}</p>
        `;
        statusCardEl.classList.remove('hidden');
      } else if (kycState === 'APPROVED') {
        statusCardEl.className = 'rounded-2xl border border-emerald-300 bg-emerald-50 p-5 shadow-sm flex flex-wrap items-center justify-between gap-3';
        statusCardEl.innerHTML = `
          <div>
            <div class="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-emerald-800">
              <i data-lucide="badge-check" class="w-4 h-4"></i>
              <span>Verified Parking Spot Owner</span>
            </div>
            <p class="text-xs sm:text-sm text-emerald-900 mt-1">Your identity and residential flat documents are verified. All listing and earnings tools are unlocked.</p>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-600 text-white">Approved</span>
        `;
        statusCardEl.classList.remove('hidden');
      } else {
        statusCardEl.classList.add('hidden');
      }
    }

    if (formWrapEl) {
      formWrapEl.classList.toggle('hidden', kycState === 'PENDING' || kycState === 'APPROVED');
    }
  }

  function renderHostDashboard() {
    const activeUser = getCurrentUser();
    if (!activeUser) return;

    const ownerSpots = state.spots.filter((s) => s.hostId === activeUser.id);
    const activeSpotsCount = ownerSpots.filter((s) => s.status === 'ACTIVE').length;
    const ownerBookings = state.bookings.filter((b) => b.hostId === activeUser.id && b.status === 'CONFIRMED');
    const totalEarnings = ownerBookings.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

    document.getElementById('stat-host-active-spots').textContent = activeSpotsCount;
    document.getElementById('stat-host-total-bookings').textContent = ownerBookings.length;
    document.getElementById('stat-host-total-earnings').textContent = `৳${totalEarnings.toLocaleString('en-US')}`;

    const latestUserKyc = state.kycRequests.find((k) => k.userId === activeUser.id);
    const isVerified = Boolean(activeUser.isVerifiedHost || (latestUserKyc && latestUserKyc.status === 'APPROVED'));
    const kycState = isVerified ? 'APPROVED' : latestUserKyc ? latestUserKyc.status : activeUser.kycStatus || 'NONE';

    // Update page title, subtitle, and status badge
    const pageTitle = document.getElementById('host-page-title');
    const pageSubtitle = document.getElementById('host-page-subtitle');
    const statusBadge = document.getElementById('host-status-badge');

    if (isVerified) {
      if (pageTitle) pageTitle.textContent = 'Parking Spot Owner Dashboard';
      if (pageSubtitle) pageSubtitle.textContent = 'Manage your residential garage slots, publish new spots, and track live earnings.';
      statusBadge.className =
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200';
      statusBadge.innerHTML = '<i data-lucide="badge-check" class="w-3.5 h-3.5"></i><span>Verified Parking Spot Owner</span>';
    } else if (kycState === 'PENDING') {
      if (pageTitle) pageTitle.textContent = 'List Your Parking Spot';
      if (pageSubtitle) pageSubtitle.textContent = 'Track your verification progress below. Host tools will unlock once approved.';
      statusBadge.className =
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200';
      statusBadge.innerHTML = '<i data-lucide="clock" class="w-3.5 h-3.5"></i><span>Verification Under Review</span>';
    } else if (kycState === 'REJECTED') {
      if (pageTitle) pageTitle.textContent = 'List Your Parking Spot';
      if (pageSubtitle) pageSubtitle.textContent = 'Please review the feedback and re-submit your 3-Point KYC documents.';
      statusBadge.className =
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200';
      statusBadge.innerHTML = '<i data-lucide="x-circle" class="w-3.5 h-3.5"></i><span>KYC Rejected</span>';
    } else {
      if (pageTitle) pageTitle.textContent = 'List Your Parking Spot';
      if (pageSubtitle) pageSubtitle.textContent = 'Verify your identity and residential flat ownership to unlock listing and earning tools.';
      statusBadge.className =
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200';
      statusBadge.innerHTML = '<i data-lucide="shield-alert" class="w-3.5 h-3.5"></i><span>KYC Required</span>';
    }

    // Toggle Verified Workspace vs Locked Previews + KYC Section
    const verifiedWorkspace = document.getElementById('host-verified-workspace');
    const lockedSection = document.getElementById('host-locked-features-section');
    const kycSection = document.getElementById('host-kyc-section');

    if (verifiedWorkspace) verifiedWorkspace.classList.toggle('hidden', !isVerified);
    if (lockedSection) lockedSection.classList.toggle('hidden', isVerified);

    renderHostKycTracker(kycState, latestUserKyc);

    if (!isVerified) {
      if (kycSection) kycSection.classList.remove('hidden');
      const kycName = document.getElementById('kyc-name');
      const kycPhone = document.getElementById('kyc-phone');
      if (kycName && !kycName.value) kycName.value = activeUser.name;
      if (kycPhone && !kycPhone.value) kycPhone.value = activeUser.phone;
    } else {
      switchHostSubTab(hostSubTab);
    }

    // Owner Spots List
    const spotsListEl = document.getElementById('host-spots-list');
    if (ownerSpots.length === 0) {
      spotsListEl.innerHTML = `
        <div class="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500">
          You have not listed any parking spots yet. Click "+ Add New Parking Spot" to publish one!
        </div>
      `;
    } else {
      spotsListEl.innerHTML = ownerSpots
        .map((spot) => {
          const isActive = spot.status === 'ACTIVE';
          return `
            <div class="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
              <div>
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                  }">${spot.status}</span>
                  <span class="text-xs font-bold text-slate-500">${spot.vehicleType === 'BIKE' ? '🏍️ Motorcycle' : '🚗 Car'} • ৳${spot.hourlyRate}/hr</span>
                </div>
                <h4 class="text-sm sm:text-base font-extrabold text-slate-900 mt-1">${escapeHtml(spot.title)} — ${escapeHtml(spot.flatBay)}</h4>
                <p class="text-xs text-slate-500">${escapeHtml(spot.fullAddress)} (${spot.availableFrom} – ${spot.availableUntil})</p>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-toggle-spot-status="${spot.id}"
                  class="px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    isActive
                      ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  }"
                >
                  ${isActive ? 'Mark INACTIVE' : 'Mark ACTIVE'}
                </button>
              </div>
            </div>
          `;
        })
        .join('');
    }

    // Recent Incoming Bookings
    const bookingsListEl = document.getElementById('host-bookings-list');
    if (ownerBookings.length === 0) {
      bookingsListEl.innerHTML = '<div class="text-xs text-slate-500 bg-white border border-slate-200 rounded-2xl p-6 text-center">No incoming bookings yet.</div>';
    } else {
      bookingsListEl.innerHTML = ownerBookings
        .map((b) => {
          const spot = state.spots.find((s) => s.id === b.spotId);
          return `
            <div class="bg-white border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-mono-plate text-xs font-bold bg-amber-100 text-slate-900 px-2 py-0.5 rounded border border-amber-300">${escapeHtml(b.vehiclePlate)}</span>
                  <span class="text-[11px] text-slate-500 font-medium">${b.id}</span>
                </div>
                <div class="text-xs font-bold text-slate-800 mt-1">${escapeHtml(spot ? `${spot.title} (${spot.flatBay})` : b.spotId)}</div>
                <div class="text-[11px] text-slate-500">${escapeHtml(b.driverName)} • ${b.date} (${b.startTime} – ${b.endTime})</div>
              </div>
              <div class="text-right shrink-0">
                <div class="text-sm font-extrabold text-emerald-700">+৳${b.totalAmount}</div>
                <div class="text-[10px] font-bold text-emerald-600 uppercase">${b.status}</div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    refreshIcons();
  }

  function toggleSpotStatus(spotId) {
    const spot = state.spots.find((s) => s.id === spotId);
    if (!spot) return;
    spot.status = spot.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    saveState();
    renderAll();
    showToast(
      spot.status === 'ACTIVE'
        ? `${spot.flatBay} is now ACTIVE and visible on the Explore map.`
        : `${spot.flatBay} marked INACTIVE and hidden from drivers.`,
      spot.status === 'ACTIVE' ? 'emerald' : 'amber'
    );
  }

  function handleCaptureGps() {
    const area = document.getElementById('spot-area').value;
    const areaCenter = window.NirapodData.AREA_COORDS[area] || window.NirapodData.AREA_COORDS.Dhanmondi;
    const latInput = document.getElementById('spot-lat');
    const lngInput = document.getElementById('spot-lng');

    const applyCoords = (lat, lng, fallback) => {
      latInput.value = Number(lat).toFixed(4);
      lngInput.value = Number(lng).toFixed(4);
      showToast(
        fallback
          ? `Location pinned for ${area} (${latInput.value}, ${lngInput.value}).`
          : `Current GPS location captured (${latInput.value}, ${lngInput.value}).`,
        'emerald'
      );
    };

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const dist = window.NirapodMap.haversineKm(pos.coords.latitude, pos.coords.longitude, 23.75, 90.38);
          if (dist > 60) {
            // Add tiny random offset around selected Dhaka area so new pins don't overlap identically unless intended
            applyCoords(areaCenter.lat + (Math.random() - 0.5) * 0.004, areaCenter.lng + (Math.random() - 0.5) * 0.004, true);
          } else {
            applyCoords(pos.coords.latitude, pos.coords.longitude, false);
          }
        },
        () => {
          applyCoords(areaCenter.lat + (Math.random() - 0.5) * 0.004, areaCenter.lng + (Math.random() - 0.5) * 0.004, true);
        },
        { timeout: 3000 }
      );
    } else {
      applyCoords(areaCenter.lat, areaCenter.lng, true);
    }
  }

  function handleAddSpotSubmit(e) {
    e.preventDefault();
    const title = document.getElementById('spot-title').value.trim();
    const area = document.getElementById('spot-area').value;
    const fullAddress = document.getElementById('spot-address').value.trim();
    const flatBay = document.getElementById('spot-flat-bay').value.trim();
    const vehicleType = document.getElementById('spot-vehicle-type').value;
    const hourlyRate = Number(document.getElementById('spot-rate').value) || 50;
    const availableFrom = document.getElementById('spot-from').value || '08:00';
    const availableUntil = document.getElementById('spot-until').value || '22:00';
    const hasCctv = document.getElementById('spot-cctv').checked;
    const hasGuard = document.getElementById('spot-guard').checked;
    const isCovered = document.getElementById('spot-covered').checked;
    const lat = parseFloat(document.getElementById('spot-lat').value);
    const lng = parseFloat(document.getElementById('spot-lng').value);

    if (!title || !fullAddress || !flatBay || isNaN(lat) || isNaN(lng)) {
      showToast('Please fill all fields and click "Capture GPS" first.', 'red');
      return;
    }

    const activeUser = getCurrentUser();
    if (!activeUser || !activeUser.isVerifiedHost) {
      showToast('Admin KYC verification is required before publishing a spot.', 'red');
      return;
    }

    const newSpot = {
      id: 'spot-' + Date.now(),
      hostId: activeUser.id,
      hostName: activeUser.name,
      hostPhone: activeUser.phone,
      title,
      area,
      fullAddress,
      flatBay,
      lat,
      lng,
      vehicleType,
      hourlyRate,
      availableFrom,
      availableUntil,
      hasCctv,
      hasGuard,
      isCovered,
      verifiedHost: activeUser.isVerifiedHost,
      status: 'ACTIVE'
    };

    state.spots.unshift(newSpot);
    saveState();

    document.getElementById('add-spot-form').reset();
    document.getElementById('spot-from').value = '08:00';
    document.getElementById('spot-until').value = '22:00';
    document.getElementById('spot-cctv').checked = true;
    document.getElementById('spot-guard').checked = true;
    document.getElementById('spot-covered').checked = true;

    switchHostSubTab('spots');
    renderAll();
    showToast(`New spot "${title}" published! It is now live on the Vehicle Owner Explore Map.`, 'emerald');
  }

  // Host 3-Point KYC Submission
  function handleKycFilePreview(inputEl, docKey, previewImgId) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      kycDraftDocs[docKey] = ev.target.result;
      const imgEl = document.getElementById(previewImgId);
      if (imgEl) {
        imgEl.src = ev.target.result;
        imgEl.classList.remove('hidden');
      }
    };
    reader.readAsDataURL(file);
  }

  function handleLoadSampleKycDocs() {
    const activeUser = getCurrentUser();
    const name = document.getElementById('kyc-name').value.trim() || (activeUser ? activeUser.name : 'Applicant');
    const nid = document.getElementById('kyc-nid').value.trim() || '1996269554433';
    const address = document.getElementById('kyc-address').value.trim() || 'House 15, Road 10, Dhanmondi (Flat 3C)';

    kycDraftDocs.nidUrl = window.NirapodData.createSampleNidSvg(name, nid);
    kycDraftDocs.taxSlipUrl = window.NirapodData.createSampleTaxSlipSvg(address, name);
    kycDraftDocs.garagePhotoUrl = window.NirapodData.createSampleGaragePhotoSvg('BAY 3C');

    ['kyc-nid-preview', 'kyc-tax-preview', 'kyc-garage-preview'].forEach((id, idx) => {
      const img = document.getElementById(id);
      const urls = [kycDraftDocs.nidUrl, kycDraftDocs.taxSlipUrl, kycDraftDocs.garagePhotoUrl];
      if (img) {
        img.src = urls[idx];
        img.classList.remove('hidden');
      }
    });

    showToast('Sample verification documents attached.', 'emerald');
  }

  function handleKycSubmit(e) {
    e.preventDefault();
    const applicantName = document.getElementById('kyc-name').value.trim();
    const phone = document.getElementById('kyc-phone').value.trim();
    const buildingAddress = document.getElementById('kyc-address').value.trim();
    const nidNumber = document.getElementById('kyc-nid').value.trim();

    if (!applicantName || !phone || !buildingAddress || !nidNumber) {
      showToast('Please complete all KYC applicant details.', 'red');
      return;
    }

    const nidUrl = kycDraftDocs.nidUrl || window.NirapodData.createSampleNidSvg(applicantName, nidNumber);
    const taxSlipUrl = kycDraftDocs.taxSlipUrl || window.NirapodData.createSampleTaxSlipSvg(buildingAddress, applicantName);
    const garagePhotoUrl = kycDraftDocs.garagePhotoUrl || window.NirapodData.createSampleGaragePhotoSvg('GARAGE');

    const activeUser = getCurrentUser();
    if (!activeUser) return;

    const newKyc = {
      id: 'KYC-2026-' + Math.floor(10 + Math.random() * 89),
      userId: activeUser.id,
      applicantName,
      phone,
      buildingAddress,
      nidNumber,
      status: 'PENDING',
      submittedAt: 'Just now',
      adminRemarks: '',
      docs: { nidUrl, taxSlipUrl, garagePhotoUrl }
    };

    state.kycRequests.unshift(newKyc);
    activeUser.kycStatus = 'PENDING';
    saveState();

    kycDraftDocs = { nidUrl: '', taxSlipUrl: '', garagePhotoUrl: '' };
    document.getElementById('kyc-form').reset();
    ['kyc-nid-preview', 'kyc-tax-preview', 'kyc-garage-preview'].forEach((id) => {
      const img = document.getElementById(id);
      if (img) {
        img.src = '';
        img.classList.add('hidden');
      }
    });

    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Verification submitted (${newKyc.id})! Track your approval status above.`, 'emerald');
  }

  // Admin Portal
  function setAdminFilter(status) {
    adminFilter = status;
    document.querySelectorAll('[data-admin-filter]').forEach((btn) => {
      const active = btn.getAttribute('data-admin-filter') === status;
      btn.className = active
        ? 'px-3.5 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-white shadow-sm transition cursor-pointer'
        : 'px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 transition cursor-pointer';
    });

    document.querySelectorAll('[data-nav-admin-filter]').forEach((btn) => {
      const active = btn.getAttribute('data-nav-admin-filter') === status;
      btn.className = active
        ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white shadow-sm transition cursor-pointer'
        : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-700/80 transition cursor-pointer';
    });

    renderAdminPortal();
  }

  function renderAdminPortal() {
    const pendingCount = state.kycRequests.filter((k) => k.status === 'PENDING').length;
    const approvedKycHosts = new Set(state.kycRequests.filter((k) => k.status === 'APPROVED').map((k) => k.userId));
    // Include pre-seeded verified hosts from initial spots so count feels realistic
    state.spots.filter((s) => s.verifiedHost).forEach((s) => approvedKycHosts.add(s.hostId));
    const activeListingsCount = state.spots.filter((s) => s.status === 'ACTIVE').length;

    document.getElementById('stat-admin-pending').textContent = pendingCount;
    document.getElementById('stat-admin-verified').textContent = approvedKycHosts.size;
    document.getElementById('stat-admin-listings').textContent = activeListingsCount;
    document.getElementById('admin-pending-pill').textContent = pendingCount;

    const filtered =
      adminFilter === 'ALL'
        ? state.kycRequests
        : state.kycRequests.filter((k) => k.status === adminFilter);

    const listEl = document.getElementById('admin-kyc-list');
    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <p class="text-sm font-bold text-slate-700">No ${adminFilter.toLowerCase()} KYC applications found.</p>
          <p class="text-xs text-slate-500 mt-1">Submit a new 3-point KYC from the Parking Spot Owner view or switch tabs above.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered
      .map((kyc) => {
        const badgeStyles = {
          PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
          APPROVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
          REJECTED: 'bg-rose-100 text-rose-800 border-rose-200'
        };

        return `
          <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeStyles[kyc.status]}">${kyc.status}</span>
                  <span class="font-mono-plate text-xs font-bold text-slate-500">${escapeHtml(kyc.id)}</span>
                  <span class="text-xs text-slate-400">• ${escapeHtml(kyc.submittedAt)}</span>
                </div>
                <h4 class="text-base font-extrabold text-slate-900 mt-2">${escapeHtml(kyc.applicantName)}</h4>
                <p class="text-xs text-slate-600 mt-0.5">${escapeHtml(kyc.buildingAddress)}</p>
                <div class="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-1.5">
                  <span>NID: <strong class="font-mono-plate text-slate-800">${escapeHtml(kyc.nidNumber)}</strong></span>
                  <span>Phone: <strong class="text-slate-800">${escapeHtml(kyc.phone)}</strong></span>
                </div>
              </div>

              ${
                kyc.status === 'PENDING'
                  ? `
                <div class="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    data-kyc-action="REJECTED"
                    data-kyc-id="${kyc.id}"
                    class="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    data-kyc-action="APPROVED"
                    data-kyc-id="${kyc.id}"
                    class="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm transition cursor-pointer"
                  >
                    Approve Host
                  </button>
                </div>
              `
                  : `<div class="text-xs font-medium text-slate-500 italic">${escapeHtml(kyc.adminRemarks || 'Reviewed by Admin')}</div>`
              }
            </div>

            <div class="mt-4 pt-4 border-t border-slate-100">
              <div class="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-2">3-Point Verification Documents (Click to Inspect)</div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button type="button" data-preview-title="National ID Card — ${escapeHtml(kyc.applicantName)}" data-preview-src="${kyc.docs.nidUrl}" class="group text-left border border-slate-200 rounded-xl p-2 hover:border-emerald-400 transition cursor-pointer bg-slate-50">
                  <img src="${kyc.docs.nidUrl}" alt="NID Document" class="w-full h-24 object-cover rounded-lg border border-slate-200 bg-white" />
                  <div class="text-[11px] font-bold text-slate-700 mt-1.5 group-hover:text-emerald-700">1. National ID (NID)</div>
                </button>
                <button type="button" data-preview-title="Holding Tax / Allotment Slip — ${escapeHtml(kyc.applicantName)}" data-preview-src="${kyc.docs.taxSlipUrl}" class="group text-left border border-slate-200 rounded-xl p-2 hover:border-emerald-400 transition cursor-pointer bg-slate-50">
                  <img src="${kyc.docs.taxSlipUrl}" alt="Tax / Allotment Slip" class="w-full h-24 object-cover rounded-lg border border-slate-200 bg-white" />
                  <div class="text-[11px] font-bold text-slate-700 mt-1.5 group-hover:text-emerald-700">2. Holding Tax / Allotment</div>
                </button>
                <button type="button" data-preview-title="Garage Pillar Photo — ${escapeHtml(kyc.applicantName)}" data-preview-src="${kyc.docs.garagePhotoUrl}" class="group text-left border border-slate-200 rounded-xl p-2 hover:border-emerald-400 transition cursor-pointer bg-slate-50">
                  <img src="${kyc.docs.garagePhotoUrl}" alt="Garage Pillar Photo" class="w-full h-24 object-cover rounded-lg border border-slate-200 bg-white" />
                  <div class="text-[11px] font-bold text-slate-700 mt-1.5 group-hover:text-emerald-700">3. Garage Pillar Photo</div>
                </button>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    refreshIcons();
  }

  function handleAdminKycDecision(kycId, decision) {
    const kyc = state.kycRequests.find((k) => k.id === kycId);
    if (!kyc) return;

    kyc.status = decision;
    kyc.adminRemarks =
      decision === 'APPROVED'
        ? 'Approved after 3-point NID, Allotment & Garage inspection.'
        : 'Rejected: Document clarity or flat ownership proof mismatch.';

    if (kyc.userId) {
      const targetAccount = state.accounts.find((a) => a.id === kyc.userId);
      if (targetAccount) {
        targetAccount.isVerifiedHost = decision === 'APPROVED';
        targetAccount.kycStatus = decision;
      }
      state.spots.forEach((s) => {
        if (s.hostId === kyc.userId) {
          s.verifiedHost = decision === 'APPROVED';
        }
      });
    }

    saveState();
    renderAll();
    showToast(
      decision === 'APPROVED'
        ? `${kyc.applicantName} approved as a Verified Parking Spot Owner!`
        : `KYC ${kyc.id} marked as Rejected.`,
      decision === 'APPROVED' ? 'emerald' : 'red'
    );
  }

  // Lightbox for Admin KYC Docs
  function openDocLightbox(title, src) {
    document.getElementById('lightbox-title').textContent = title;
    document.getElementById('lightbox-img').src = src;
    document.getElementById('doc-lightbox').classList.remove('hidden');
  }

  function closeDocLightbox() {
    document.getElementById('doc-lightbox').classList.add('hidden');
  }

  // Navbar badges
  function renderNavbarBadges() {
    const bookingsCountEl = document.getElementById('nav-bookings-count');
    if (bookingsCountEl) {
      const activeCount = getDriverPasses().length;
      bookingsCountEl.textContent = activeCount;
      bookingsCountEl.classList.toggle('hidden', activeCount === 0);
    }
    const adminPendingEl = document.getElementById('nav-admin-pending-count');
    if (adminPendingEl) {
      adminPendingEl.textContent = state.kycRequests.filter((k) => k.status === 'PENDING').length;
    }
  }

  function renderAll() {
    renderNavbarBadges();
    renderExplore();
    renderMyBookingsPage();
    renderHostDashboard();
    renderAdminPortal();
    refreshIcons();
  }

  // Event Delegation & Bootstrapping
  function bindEvents() {
    // Public Guest & Auth modal triggers
    document.getElementById('btn-open-login').addEventListener('click', () => openAuthModal('login'));
    document.getElementById('btn-open-signup').addEventListener('click', () => openAuthModal('signup'));
    document.querySelectorAll('[data-open-auth]').forEach((btn) => {
      btn.addEventListener('click', () => openAuthModal(btn.getAttribute('data-open-auth')));
    });

    document.querySelectorAll('[data-nav-action="go-home"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchRole('landing');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    document.querySelectorAll('[data-nav-action="guest-explore"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchRole('vehicle_owner');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    document.querySelectorAll('[data-landing-anchor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-landing-anchor');
        if (currentRole !== 'landing') {
          switchRole('landing');
        }
        setTimeout(() => {
          const el = document.querySelector(targetId);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      });
    });

    document.getElementById('btn-auth-close').addEventListener('click', closeAuthModal);
    document.getElementById('auth-modal').addEventListener('click', (e) => {
      if (e.target.id === 'auth-modal') closeAuthModal();
    });
    document.getElementById('auth-tab-login').addEventListener('click', () => setAuthTab('login'));
    document.getElementById('auth-tab-signup').addEventListener('click', () => setAuthTab('signup'));
    document.getElementById('btn-switch-to-signup').addEventListener('click', () => setAuthTab('signup'));
    document.getElementById('login-form').addEventListener('submit', handleLoginSubmit);
    document.getElementById('signup-form').addEventListener('submit', handleSignupSubmit);
    document.getElementById('btn-sign-out').addEventListener('click', handleSignOut);

    // Role-specific navbar quick actions
    document.querySelectorAll('[data-nav-action="explore-home"]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const user = getCurrentUser();
        if (!user) {
          switchRole('landing');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        if (user.accountType === 'ADMIN') {
          switchRole('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        if (currentRole !== 'vehicle_owner') {
          switchRole('vehicle_owner');
        }
        exploreFilters.area = 'ALL';
        const areaSelect = document.getElementById('filter-area');
        if (areaSelect) areaSelect.value = 'ALL';
        renderExplore();
        window.NirapodMap.fitDhakaOverview();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    document.querySelectorAll('[data-nav-action="become-host"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const user = getCurrentUser();
        switchRole('spot_owner');
        switchHostSubTab(user && user.isVerifiedHost ? 'spots' : 'kyc');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    document.querySelectorAll('[data-nav-action="host-dashboard"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchRole('spot_owner');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    document.querySelectorAll('[data-nav-action="switch-driver"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchRole('vehicle_owner');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    document.querySelectorAll('[data-nav-admin-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setAdminFilter(btn.getAttribute('data-nav-admin-filter'));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    // Footer role navigation
    document.querySelectorAll('[data-footer-role]').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchRole(btn.getAttribute('data-footer-role'));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    // Reset Demo
    document.getElementById('btn-reset-demo').addEventListener('click', resetDemo);

    // My Bookings Page
    document.getElementById('btn-my-bookings').addEventListener('click', () => {
      switchRole('my_bookings');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.querySelectorAll('[data-driver-booking-filter]').forEach((btn) => {
      btn.addEventListener('click', () => setDriverBookingFilter(btn.getAttribute('data-driver-booking-filter')));
    });
    document.getElementById('my-bookings-list').addEventListener('click', (e) => {
      const passBtn = e.target.closest('[data-open-pass]');
      if (passBtn) {
        openPassModal(passBtn.getAttribute('data-open-pass'));
        return;
      }

      const cancelBtn = e.target.closest('[data-cancel-booking]');
      if (cancelBtn) {
        cancelDriverBooking(cancelBtn.getAttribute('data-cancel-booking'));
        return;
      }

      if (e.target.closest('[data-close-bookings-explore]')) {
        switchRole('vehicle_owner');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    // Keycloak Modal
    document.getElementById('btn-keycloak-open').addEventListener('click', () => {
      syncKeycloakModalUI(getCurrentUser());
      document.getElementById('keycloak-modal').classList.remove('hidden');
      refreshIcons();
    });
    document.getElementById('btn-keycloak-close').addEventListener('click', () => {
      document.getElementById('keycloak-modal').classList.add('hidden');
    });
    document.getElementById('keycloak-modal').addEventListener('click', (e) => {
      if (e.target.id === 'keycloak-modal') {
        document.getElementById('keycloak-modal').classList.add('hidden');
      }
    });
    document.querySelectorAll('[data-keycloak-role]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetRole = btn.getAttribute('data-keycloak-role');
        document.getElementById('keycloak-modal').classList.add('hidden');
        switchRole(targetRole);
        showToast(`Switched to ${ROLE_LABELS[targetRole]} view`, 'emerald');
      });
    });

    // Explore filters
    document.getElementById('filter-area').addEventListener('change', (e) => {
      exploreFilters.area = e.target.value;
      renderExplore();
      if (exploreFilters.area !== 'ALL' && window.NirapodData.AREA_COORDS[exploreFilters.area]) {
        const matchingSpot = state.spots.find((s) => s.area === exploreFilters.area && s.status === 'ACTIVE');
        if (matchingSpot) {
          window.NirapodMap.focusSpot(matchingSpot);
        }
      } else {
        window.NirapodMap.fitDhakaOverview();
      }
    });

    document.getElementById('filter-duration').addEventListener('change', (e) => {
      exploreFilters.durationMode = e.target.value;
      renderExplore();
    });

    document.querySelectorAll('[data-vehicle-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        exploreFilters.vehicleType = btn.getAttribute('data-vehicle-filter');
        updateVehicleFilterUI();
        renderExplore();
      });
    });

    document.getElementById('btn-find-near-me').addEventListener('click', handleFindNearMe);

    document.getElementById('btn-mobile-list').addEventListener('click', () => setMobileExploreTab('list'));
    document.getElementById('btn-mobile-map').addEventListener('click', () => setMobileExploreTab('map'));

    // Explore card delegation
    document.getElementById('explore-cards-list').addEventListener('click', (e) => {
      const bookBtn = e.target.closest('[data-book-spot]');
      if (bookBtn) {
        e.stopPropagation();
        openBookingModal(bookBtn.getAttribute('data-book-spot'));
        return;
      }

      const locateBtn = e.target.closest('[data-locate-spot]');
      if (locateBtn) {
        e.stopPropagation();
        selectSpot(locateBtn.getAttribute('data-locate-spot'), true);
        return;
      }

      const card = e.target.closest('[data-spot-card]');
      if (card) {
        selectSpot(card.getAttribute('data-spot-card'), true);
      }
    });

    // Booking modal events
    document.getElementById('btn-booking-close').addEventListener('click', closeBookingModal);
    document.getElementById('booking-form').addEventListener('submit', handleConfirmBooking);
    ['booking-date', 'booking-duration', 'booking-start', 'booking-end'].forEach((id) => {
      document.getElementById(id).addEventListener('change', updateBookingModalCalculations);
    });

    // Pass modal events
    document.getElementById('btn-pass-close').addEventListener('click', closePassModal);
    document.getElementById('btn-pass-back-bookings').addEventListener('click', () => {
      closePassModal();
      switchRole('my_bookings');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.getElementById('btn-download-pass').addEventListener('click', handleDownloadPass);
    document.getElementById('btn-print-pass').addEventListener('click', () => window.print());
    document.getElementById('pass-selector').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-switch-pass]');
      if (btn) {
        activePassId = btn.getAttribute('data-switch-pass');
        renderPassModalContent();
      }
    });

    // Host Dashboard events
    document.querySelectorAll('[data-host-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchHostSubTab(btn.getAttribute('data-host-tab')));
    });

    document.getElementById('host-spots-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-toggle-spot-status]');
      if (btn) {
        toggleSpotStatus(btn.getAttribute('data-toggle-spot-status'));
      }
    });

    document.getElementById('btn-capture-gps').addEventListener('click', handleCaptureGps);
    document.getElementById('add-spot-form').addEventListener('submit', handleAddSpotSubmit);

    // Host KYC form events
    document.getElementById('kyc-nid-file').addEventListener('change', (e) => handleKycFilePreview(e.target, 'nidUrl', 'kyc-nid-preview'));
    document.getElementById('kyc-tax-file').addEventListener('change', (e) => handleKycFilePreview(e.target, 'taxSlipUrl', 'kyc-tax-preview'));
    document.getElementById('kyc-garage-file').addEventListener('change', (e) => handleKycFilePreview(e.target, 'garagePhotoUrl', 'kyc-garage-preview'));
    document.getElementById('btn-load-sample-kyc').addEventListener('click', handleLoadSampleKycDocs);
    document.getElementById('kyc-form').addEventListener('submit', handleKycSubmit);

    // Admin Portal events
    document.querySelectorAll('[data-admin-filter]').forEach((btn) => {
      btn.addEventListener('click', () => setAdminFilter(btn.getAttribute('data-admin-filter')));
    });

    document.getElementById('admin-kyc-list').addEventListener('click', (e) => {
      const actionBtn = e.target.closest('[data-kyc-action]');
      if (actionBtn) {
        handleAdminKycDecision(actionBtn.getAttribute('data-kyc-id'), actionBtn.getAttribute('data-kyc-action'));
        return;
      }

      const previewBtn = e.target.closest('[data-preview-src]');
      if (previewBtn) {
        openDocLightbox(previewBtn.getAttribute('data-preview-title'), previewBtn.getAttribute('data-preview-src'));
      }
    });

    document.getElementById('btn-lightbox-close').addEventListener('click', closeDocLightbox);
    document.getElementById('doc-lightbox').addEventListener('click', (e) => {
      if (e.target.id === 'doc-lightbox') closeDocLightbox();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.NirapodMap.init(
      'map',
      (spotId) => selectSpot(spotId, false),
      (spotId) => openBookingModal(spotId)
    );
    bindEvents();
    updateVehicleFilterUI();
    updateNearMeBtnUI();
    switchHostSubTab('spots');
    setAdminFilter('PENDING');
    const existingSession = getCurrentUser();
    if (existingSession) {
      switchRole(existingSession.accountType === 'ADMIN' ? 'admin' : 'vehicle_owner');
    } else {
      switchRole('landing');
    }
  });
})();
