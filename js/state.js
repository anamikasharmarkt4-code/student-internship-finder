(function (global) {
  'use strict';

  const STORAGE_KEY = 'student_internship_finder_v1';
  const {
    INTERNSHIPS,
    COMMON_SKILLS,
    DEFAULT_PROFILE,
    DEFAULT_SAVED_IDS,
    DEFAULT_APPLICATIONS,
    APPLICATION_STATUSES,
  } = global.MockData;

  function clone(val) {
    return JSON.parse(JSON.stringify(val));
  }

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function canUseApi() {
    return global.location && (global.location.protocol === 'http:' || global.location.protocol === 'https:');
  }

  function createInitialState() {
    return {
      currentView: 'find',
      previousView: 'find',
      selectedInternshipId: INTERNSHIPS[0].id,
      storageMode: canUseApi() ? 'connecting' : 'local-fallback',
      internships: clone(INTERNSHIPS),
      filters: {
        search: '',
        workMode: 'All',
        location: 'All',
        eligibleYear: '1st Year',
        beginnerOnly: false,
        selectedSkills: [],
        matchProfileOnly: false,
      },
      profile: clone(DEFAULT_PROFILE),
      savedIds: clone(DEFAULT_SAVED_IDS),
      applications: clone(DEFAULT_APPLICATIONS),
      aiFitCache: {},
    };
  }

  function loadLocalFallback() {
    const base = createInitialState();
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (parsed.profile && typeof parsed.profile === 'object') {
          base.profile = {
            name: typeof parsed.profile.name === 'string' ? parsed.profile.name : DEFAULT_PROFILE.name,
            year: parsed.profile.year || DEFAULT_PROFILE.year,
            roleMode: parsed.profile.roleMode === 'Volunteer' ? 'Volunteer' : 'Student',
            skills: Array.isArray(parsed.profile.skills) ? parsed.profile.skills : clone(DEFAULT_PROFILE.skills),
          };
        }
        if (Array.isArray(parsed.savedIds)) {
          base.savedIds = parsed.savedIds.filter((id) => base.internships.some((item) => item.id === id));
        }
        if (Array.isArray(parsed.applications)) {
          base.applications = parsed.applications;
        }
        if (parsed.selectedInternshipId && base.internships.some((i) => i.id === parsed.selectedInternshipId)) {
          base.selectedInternshipId = parsed.selectedInternshipId;
        }
      }
    } catch (err) {
      // Ignore storage errors
    }
    return base;
  }

  const state = loadLocalFallback();
  const listeners = [];

  function saveLocalFallback() {
    try {
      global.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          profile: state.profile,
          savedIds: state.savedIds,
          applications: state.applications,
          selectedInternshipId: state.selectedInternshipId,
        })
      );
    } catch (err) {
      // Ignore storage errors
    }
  }

  function notify() {
    saveLocalFallback();
    listeners.forEach((fn) => fn(state));
  }

  function subscribe(fn) {
    listeners.push(fn);
  }

  async function apiRequest(url, options = {}) {
    const res = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function applyBootstrapPayload(boot) {
    if (Array.isArray(boot.internships) && boot.internships.length > 0) {
      state.internships = boot.internships;
    }
    if (boot.profile) {
      state.profile = {
        user_id: boot.profile.user_id || 'student-1',
        name: boot.profile.name || '',
        year: boot.profile.year || '1st Year',
        roleMode: boot.profile.roleMode === 'Volunteer' ? 'Volunteer' : 'Student',
        skills: Array.isArray(boot.profile.skills) ? boot.profile.skills : [],
      };
    }
    if (Array.isArray(boot.savedIds)) {
      state.savedIds = boot.savedIds;
    }
    if (Array.isArray(boot.applications)) {
      state.applications = boot.applications;
    }
    if (!state.internships.some((i) => i.id === state.selectedInternshipId) && state.internships[0]) {
      state.selectedInternshipId = state.internships[0].id;
    }
    state.aiFitCache = {};
    state.storageMode = 'sqlite';
    notify();
  }

  async function initFromBackend() {
    if (!canUseApi()) {
      state.storageMode = 'local-fallback';
      notify();
      return;
    }
    try {
      const boot = await apiRequest('/api/bootstrap');
      applyBootstrapPayload(boot);
    } catch (err) {
      state.storageMode = 'local-fallback';
      notify();
    }
  }

  function setView(view, internshipId) {
    if (view === 'details' && state.currentView !== 'details') {
      state.previousView = state.currentView;
    }
    if (internshipId && state.internships.some((item) => item.id === internshipId)) {
      state.selectedInternshipId = internshipId;
    }
    state.currentView = view;
    notify();
    global.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateFilters(partial) {
    state.filters = { ...state.filters, ...partial };
    notify();
  }

  function toggleSkillFilter(skill) {
    const exists = state.filters.selectedSkills.includes(skill);
    const next = exists
      ? state.filters.selectedSkills.filter((s) => s !== skill)
      : [...state.filters.selectedSkills, skill];
    state.filters = { ...state.filters, selectedSkills: next };
    notify();
  }

  function clearFilters() {
    state.filters = {
      search: '',
      workMode: 'All',
      location: 'All',
      eligibleYear: 'All',
      beginnerOnly: false,
      selectedSkills: [],
      matchProfileOnly: false,
    };
    notify();
  }

  function applyProfileToFilters() {
    state.filters = {
      ...state.filters,
      eligibleYear: state.profile.year,
      matchProfileOnly: state.profile.skills.length > 0,
      selectedSkills: [],
    };
    notify();
  }

  function isSaved(internshipId) {
    return state.savedIds.includes(internshipId);
  }

  function getApplicationForInternship(internshipId) {
    return state.applications.find((app) => app.internshipId === internshipId) || null;
  }

  async function toggleSaved(internshipId) {
    const exists = isSaved(internshipId);
    if (state.storageMode === 'sqlite') {
      if (exists) {
        await apiRequest(`/api/saved/${encodeURIComponent(internshipId)}`, { method: 'DELETE' });
        state.savedIds = state.savedIds.filter((id) => id !== internshipId);
      } else {
        await apiRequest('/api/saved', {
          method: 'POST',
          body: JSON.stringify({ internship_id: internshipId }),
        });
        state.savedIds = [internshipId, ...state.savedIds];
      }
      notify();
      return !exists;
    }

    if (exists) {
      state.savedIds = state.savedIds.filter((id) => id !== internshipId);
    } else {
      state.savedIds = [internshipId, ...state.savedIds];
    }
    notify();
    return !exists;
  }

  async function removeSaved(internshipId) {
    if (state.storageMode === 'sqlite') {
      await apiRequest(`/api/saved/${encodeURIComponent(internshipId)}`, { method: 'DELETE' });
    }
    state.savedIds = state.savedIds.filter((id) => id !== internshipId);
    notify();
  }

  async function markInternshipAsApplied(internshipId, options = {}) {
    const internship = state.internships.find((item) => item.id === internshipId);
    if (!internship) return { created: false, application: null };

    const existing = getApplicationForInternship(internshipId);
    if (existing) {
      if (options.removeFromSaved && isSaved(internshipId)) {
        await removeSaved(internshipId);
      }
      return { created: false, application: existing };
    }

    if (state.storageMode === 'sqlite') {
      const created = await apiRequest('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          internship_id: internship.id,
          status: 'Applied',
          applied_on: getTodayISO(),
          removeFromSaved: Boolean(options.removeFromSaved),
        }),
      });
      state.applications = [created, ...state.applications];
      if (options.removeFromSaved) {
        state.savedIds = state.savedIds.filter((id) => id !== internshipId);
      }
      notify();
      return { created: true, application: created };
    }

    const newApp = {
      id: `app-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      internshipId: internship.id,
      title: internship.title,
      company: internship.company,
      workMode: internship.workMode,
      location: internship.location,
      appliedDate: getTodayISO(),
      applied_on: getTodayISO(),
      status: 'Applied',
      sourceUrl: internship.sourceUrl,
      notes: 'Tracked directly from curated internship list.',
    };

    state.applications = [newApp, ...state.applications];
    if (options.removeFromSaved) {
      state.savedIds = state.savedIds.filter((id) => id !== internshipId);
    }
    notify();
    return { created: true, application: newApp };
  }

  async function addManualApplication(payload) {
    if (state.storageMode === 'sqlite') {
      const created = await apiRequest('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          title: payload.title.trim(),
          company: payload.company.trim(),
          workMode: payload.workMode || 'Remote',
          location: payload.location ? payload.location.trim() : payload.workMode || 'Remote',
          applied_on: payload.appliedDate,
          status: payload.status,
          sourceUrl: payload.sourceUrl ? payload.sourceUrl.trim() : '',
          notes: payload.notes ? payload.notes.trim() : '',
        }),
      });
      state.applications = [created, ...state.applications];
      notify();
      return created;
    }

    const newApp = {
      id: `app-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      internshipId: null,
      title: payload.title.trim(),
      company: payload.company.trim(),
      workMode: payload.workMode || 'Remote',
      location: payload.location ? payload.location.trim() : payload.workMode || 'Remote',
      appliedDate: payload.appliedDate,
      applied_on: payload.appliedDate,
      status: APPLICATION_STATUSES.includes(payload.status) ? payload.status : 'Applied',
      sourceUrl: payload.sourceUrl ? payload.sourceUrl.trim() : '',
      notes: payload.notes ? payload.notes.trim() : '',
    };

    state.applications = [newApp, ...state.applications];
    notify();
    return newApp;
  }

  async function updateApplicationStatus(applicationId, status) {
    if (!APPLICATION_STATUSES.includes(status)) return;
    if (state.storageMode === 'sqlite') {
      const updated = await apiRequest(`/api/applications/${encodeURIComponent(applicationId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      state.applications = state.applications.map((app) =>
        app.id === applicationId ? updated : app
      );
      notify();
      return;
    }

    state.applications = state.applications.map((app) =>
      app.id === applicationId ? { ...app, status } : app
    );
    notify();
  }

  async function removeApplication(applicationId) {
    if (state.storageMode === 'sqlite') {
      await apiRequest(`/api/applications/${encodeURIComponent(applicationId)}`, {
        method: 'DELETE',
      });
    }
    state.applications = state.applications.filter((app) => app.id !== applicationId);
    notify();
  }

  async function updateProfile(nextProfile) {
    const cleanPayload = {
      name: nextProfile.name.trim(),
      year: nextProfile.year,
      roleMode: nextProfile.roleMode === 'Volunteer' ? 'Volunteer' : 'Student',
      skills: Array.from(new Set(nextProfile.skills)),
    };

    if (state.storageMode === 'sqlite') {
      const saved = await apiRequest('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(cleanPayload),
      });
      state.profile = saved;
      state.aiFitCache = {};
      notify();
      return saved;
    }

    state.profile = cleanPayload;
    state.aiFitCache = {};
    notify();
    return state.profile;
  }

  async function resetDemoData() {
    if (state.storageMode === 'sqlite') {
      const boot = await apiRequest('/api/reset-demo', { method: 'POST' });
      applyBootstrapPayload(boot);
      return;
    }

    const fresh = createInitialState();
    state.currentView = fresh.currentView;
    state.previousView = fresh.previousView;
    state.selectedInternshipId = fresh.selectedInternshipId;
    state.filters = fresh.filters;
    state.profile = fresh.profile;
    state.savedIds = fresh.savedIds;
    state.applications = fresh.applications;
    state.aiFitCache = {};
    notify();
  }

  function computeLocalAiFit(internship, profile) {
    const profileLower = {};
    (profile.skills || []).forEach((s) => {
      profileLower[s.toLowerCase()] = s;
    });
    const eligibleYears = internship.eligibleYears || [];
    const requiredSkills = internship.requiredSkills || [];
    const yearEligible = eligibleYears.includes(profile.year);
    const matchedSkills = requiredSkills.filter((s) => Boolean(profileLower[s.toLowerCase()]));
    const missingSkills = requiredSkills.filter((s) => !profileLower[s.toLowerCase()]);
    const ratio = requiredSkills.length ? matchedSkills.length / requiredSkills.length : 1;
    const scorePct = Math.round(ratio * 70 + (yearEligible ? 30 : 0));

    let fitLabel = 'Reach Role (Eligibility Year Mismatch)';
    let fitTone = 'reach';
    if (yearEligible && ratio >= 0.66) {
      fitLabel = 'Strong Starter Fit';
      fitTone = 'strong';
    } else if (yearEligible && ratio > 0) {
      fitLabel = 'Good Stretch Fit (Upskill 1–2 Basics)';
      fitTone = 'moderate';
    } else if (yearEligible) {
      fitLabel = 'Eligible Year — Starter Prep Needed';
      fitTone = 'moderate';
    }

    const prepTips = missingSkills.slice(0, 3).map(
      (skill) =>
        `Review core ${skill} basics for 1–2 hours and build a small sample you can link in your application.`
    );
    if (prepTips.length === 0) {
      prepTips.push(
        'You already cover all required skills—link one small class or club example for each.'
      );
    }
    if (internship.beginnerTips) {
      prepTips.push(`Role-specific tip: ${internship.beginnerTips}`);
    }

    return {
      mode: 'Labelled Mock Assistant',
      isLiveAi: false,
      fitLabel,
      fitTone,
      scorePct,
      yearEligible,
      yearAssessment: yearEligible
        ? `Your profile year (${profile.year}) is eligible (${eligibleYears.join(', ')}).`
        : `This listing targets ${eligibleYears.join(', ')}, while your profile is ${profile.year}.`,
      matchedSkills,
      missingSkills,
      prepTips,
      disclaimer:
        'Generated by a deterministic Labelled Mock Assistant (no external AI API key used). Fit scores support preparation only and never guarantee selection.',
    };
  }

  async function fetchAiBeginnerFit(internshipId) {
    const cacheKey = `${internshipId}::${state.profile.year}::${state.profile.skills.join(',')}`;
    if (state.aiFitCache[cacheKey]) {
      return state.aiFitCache[cacheKey];
    }

    if (state.storageMode === 'sqlite') {
      try {
        const res = await apiRequest(
          `/api/ai-fit?internship_id=${encodeURIComponent(internshipId)}`
        );
        state.aiFitCache[cacheKey] = res;
        return res;
      } catch (err) {
        // Fall through to deterministic local mock if offline
      }
    }

    const internship = state.internships.find((i) => i.id === internshipId);
    if (!internship) return null;
    const localRes = computeLocalAiFit(internship, state.profile);
    state.aiFitCache[cacheKey] = localRes;
    return localRes;
  }

  function getAllAvailableSkills() {
    const set = new Set(COMMON_SKILLS);
    state.internships.forEach((item) => item.requiredSkills.forEach((s) => set.add(s)));
    state.profile.skills.forEach((s) => set.add(s));
    return Array.from(set);
  }

  function getAllLocations() {
    const set = new Set();
    state.internships.forEach((item) => set.add(item.location));
    return Array.from(set).sort();
  }

  global.AppStore = {
    state,
    subscribe,
    initFromBackend,
    getTodayISO,
    setView,
    updateFilters,
    toggleSkillFilter,
    clearFilters,
    applyProfileToFilters,
    isSaved,
    getApplicationForInternship,
    toggleSaved,
    removeSaved,
    markInternshipAsApplied,
    addManualApplication,
    updateApplicationStatus,
    removeApplication,
    updateProfile,
    resetDemoData,
    fetchAiBeginnerFit,
    getAllAvailableSkills,
    getAllLocations,
  };
})(window);
