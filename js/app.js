(function (global) {
  'use strict';

  const { APPLICATION_STATUSES, COMMON_SKILLS } = global.MockData;
  const Store = global.AppStore;

  const appRoot = document.getElementById('appRoot');
  const savedCountBadge = document.getElementById('savedCountBadge');
  const trackerCountBadge = document.getElementById('trackerCountBadge');
  const headerProfileName = document.getElementById('headerProfileName');
  const headerProfileMeta = document.getElementById('headerProfileMeta');
  const toastContainer = document.getElementById('toastContainer');

  // Profile Modal DOM
  const profileModal = document.getElementById('profileModal');
  const profileForm = document.getElementById('profileForm');
  const profileNameInput = document.getElementById('profileNameInput');
  const profileYearSelect = document.getElementById('profileYearSelect');
  const profileRoleMode = document.getElementById('profileRoleMode');
  const profileSkillPicker = document.getElementById('profileSkillPicker');
  const customSkillInput = document.getElementById('customSkillInput');
  const customSkillError = document.getElementById('customSkillError');
  const addCustomSkillBtn = document.getElementById('addCustomSkillBtn');

  let draftProfileSkills = [];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(isoDate) {
    if (!isoDate) return '—';
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function getDeadlineMeta(isoDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const parts = isoDate.split('-');
    const target = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return { label: `Closed (${formatDate(isoDate)})`, urgent: true };
    if (diffDays === 0) return { label: `Closes today (${formatDate(isoDate)})`, urgent: true };
    if (diffDays <= 7) return { label: `Closes in ${diffDays}d · ${formatDate(isoDate)}`, urgent: true };
    return { label: `Deadline: ${formatDate(isoDate)}`, urgent: false };
  }

  function getWorkModeBadgeClass(workMode) {
    if (workMode === 'Remote') return 'badge-remote';
    if (workMode === 'Hybrid') return 'badge-hybrid';
    return 'badge-onsite';
  }

  function getStatusClass(status) {
    return `status-${status.replace(/\s+/g, '')}`;
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3400);
  }

  function getFilteredInternships() {
    const { filters, profile, internships } = Store.state;
    const q = filters.search.trim().toLowerCase();

    return internships.filter((item) => {
      if (q) {
        const haystack = [
          item.title,
          item.company,
          item.location,
          item.summary,
          ...item.requiredSkills,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (filters.workMode !== 'All' && item.workMode !== filters.workMode) {
        return false;
      }

      if (filters.location !== 'All' && item.location !== filters.location) {
        return false;
      }

      if (filters.eligibleYear !== 'All' && !item.eligibleYears.includes(filters.eligibleYear)) {
        return false;
      }

      if (filters.beginnerOnly && !item.beginnerFriendly) {
        return false;
      }

      if (filters.selectedSkills.length > 0) {
        const hasAny = filters.selectedSkills.some((skill) =>
          item.requiredSkills.includes(skill)
        );
        if (!hasAny) return false;
      }

      if (filters.matchProfileOnly && profile.skills.length > 0) {
        const matchesSkill = item.requiredSkills.some((skill) =>
          profile.skills.includes(skill)
        );
        if (!matchesSkill) return false;
      }

      return true;
    });
  }

  function renderSkillTags(skills, profileSkills) {
    return skills
      .map((skill) => {
        const isMatched = profileSkills.includes(skill);
        return `<span class="skill-tag ${isMatched ? 'matched' : ''}" title="${
          isMatched ? 'Matches your Student Profile' : 'Required or helpful skill'
        }">${isMatched ? '✓ ' : ''}${escapeHtml(skill)}</span>`;
      })
      .join('');
  }

  function renderInternshipCard(item) {
    const { profile } = Store.state;
    const saved = Store.isSaved(item.id);
    const trackedApp = Store.getApplicationForInternship(item.id);
    const deadlineMeta = getDeadlineMeta(item.deadline);

    const eligibleBadges = item.eligibleYears
      .map((yr) => {
        const isProfileYear = yr === profile.year;
        const isFirstYear = yr === '1st Year';
        return `<span class="badge ${isProfileYear || isFirstYear ? 'badge-year' : 'badge-year-neutral'}">${escapeHtml(
          yr
        )}</span>`;
      })
      .join('');

    return `
      <article class="internship-card" data-internship-id="${escapeHtml(item.id)}">
        <div class="card-top">
          <div class="company-row">
            <div class="company-avatar" aria-hidden="true">${escapeHtml(item.initials)}</div>
            <div class="card-title-wrap">
              <h3 class="card-title">${escapeHtml(item.title)}</h3>
              <p class="card-company">${escapeHtml(item.company)}</p>
            </div>
          </div>
          ${
            trackedApp
              ? `<span class="badge badge-applied" title="Tracked in Application Tracker">${escapeHtml(
                  trackedApp.status
                )}</span>`
              : ''
          }
        </div>

        <div class="badge-row">
          <span class="badge ${getWorkModeBadgeClass(item.workMode)}">${escapeHtml(item.workMode)} · ${escapeHtml(
            item.location
          )}</span>
          ${
            item.beginnerFriendly
              ? `<span class="badge badge-beginner">Beginner-Friendly</span>`
              : ''
          }
          ${eligibleBadges}
        </div>

        <p class="card-summary">${escapeHtml(item.summary)}</p>

        <div class="skills-wrap" aria-label="Required skills">
          ${renderSkillTags(item.requiredSkills, profile.skills)}
        </div>

        <div class="card-meta-footer">
          <span class="deadline-pill ${deadlineMeta.urgent ? 'urgent' : ''}">${escapeHtml(
            deadlineMeta.label
          )}</span>
          <span>${escapeHtml(item.compensation.split('+')[0].trim())}</span>
        </div>

        <div class="card-actions">
          <button type="button" class="btn btn-primary btn-sm" data-action="view-details" data-id="${escapeHtml(
            item.id
          )}">
            View Details
          </button>
          <button type="button" class="btn ${saved ? 'btn-saved' : 'btn-secondary'} btn-sm" data-action="toggle-save" data-id="${escapeHtml(
            item.id
          )}">
            ${saved ? '🔖 Saved' : '☆ Save Role'}
          </button>
        </div>
      </article>
    `;
  }

  function renderFindResultsMarkup(filtered) {
    if (filtered.length === 0) {
      return `
        <div class="empty-state">
          <div class="empty-icon" aria-hidden="true">🔎</div>
          <h3>No matching internships found</h3>
          <p>
            Try clearing a skill filter, switching Eligible Year to "All Years", or broadening your search keyword.
          </p>
          <button type="button" class="btn btn-primary" data-action="clear-filters">
            Reset All Filters
          </button>
        </div>
      `;
    }

    return `
      <div class="cards-grid">
        ${filtered.map(renderInternshipCard).join('')}
      </div>
    `;
  }

  function renderFindView() {
    const { filters, profile, internships, storageMode } = Store.state;
    const locations = Store.getAllLocations();
    const allSkills = Store.getAllAvailableSkills();
    const filtered = getFilteredInternships();

    const skillChipsHtml = allSkills
      .map((skill) => {
        const active = filters.selectedSkills.includes(skill);
        return `<button type="button" class="skill-chip-btn ${active ? 'active' : ''}" data-action="toggle-skill-filter" data-skill="${escapeHtml(
          skill
        )}">${escapeHtml(skill)}</button>`;
      })
      .join('');

    const storageBadge =
      storageMode === 'sqlite'
        ? '<span class="badge badge-beginner" title="Connected to SQLite backend (curated roles read-only)">● SQLite Backend Connected</span>'
        : '<span class="badge badge-warning" title="Using browser localStorage fallback">● Offline Local Fallback</span>';

    return `
      <section aria-labelledby="findPageTitle">
        <div class="page-header">
          <div>
            <h1 class="page-title" id="findPageTitle">Find Beginner &amp; 1st-Year Internships</h1>
            <p class="page-subtitle">
              Explore curated roles filtered by eligibility year, remote flexibility, and starter skills.
              ${
                profile.roleMode === 'Volunteer'
                  ? 'Volunteer view active: check verification timestamps and beginner tips before sharing with students.'
                  : ''
              }
            </p>
          </div>
          <div>${storageBadge}</div>
        </div>

        <div class="profile-sync-banner">
          <div class="profile-sync-text">
            Active Profile: <strong>${escapeHtml(profile.name || 'Student')}</strong> ·
            <strong>${escapeHtml(profile.year)}</strong> ·
            ${
              profile.skills.length
                ? `Highlighting skills: <strong>${profile.skills.map(escapeHtml).join(', ')}</strong>`
                : 'No skills selected yet'
            }
          </div>
          <div class="profile-sync-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-action="apply-profile-filters">
              Filter by My Profile
            </button>
            <button type="button" class="btn btn-ghost btn-sm" id="inlineEditProfileBtn">
              Edit Year &amp; Skills
            </button>
          </div>
        </div>

        <div class="filter-panel">
          <div class="filter-grid">
            <div class="filter-field">
              <label for="searchInput">Search role, company, or skill</label>
              <input
                type="search"
                id="searchInput"
                class="form-control"
                placeholder="e.g., Python, HTML, Remote, QA..."
                value="${escapeHtml(filters.search)}"
              />
            </div>

            <div class="filter-field">
              <label for="workModeSelect">Remote / Work Mode</label>
              <select id="workModeSelect" class="form-control">
                <option value="All" ${filters.workMode === 'All' ? 'selected' : ''}>All Modes</option>
                <option value="Remote" ${filters.workMode === 'Remote' ? 'selected' : ''}>Remote Only</option>
                <option value="Hybrid" ${filters.workMode === 'Hybrid' ? 'selected' : ''}>Hybrid</option>
                <option value="On-site" ${filters.workMode === 'On-site' ? 'selected' : ''}>On-site</option>
              </select>
            </div>

            <div class="filter-field">
              <label for="locationSelect">Location</label>
              <select id="locationSelect" class="form-control">
                <option value="All" ${filters.location === 'All' ? 'selected' : ''}>All Locations</option>
                ${locations
                  .map(
                    (loc) =>
                      `<option value="${escapeHtml(loc)}" ${
                        filters.location === loc ? 'selected' : ''
                      }>${escapeHtml(loc)}</option>`
                  )
                  .join('')}
              </select>
            </div>

            <div class="filter-field">
              <label for="yearSelect">Eligible Year</label>
              <select id="yearSelect" class="form-control">
                <option value="All" ${filters.eligibleYear === 'All' ? 'selected' : ''}>All Years</option>
                <option value="1st Year" ${filters.eligibleYear === '1st Year' ? 'selected' : ''}>1st Year</option>
                <option value="2nd Year" ${filters.eligibleYear === '2nd Year' ? 'selected' : ''}>2nd Year</option>
                <option value="3rd Year" ${filters.eligibleYear === '3rd Year' ? 'selected' : ''}>3rd Year</option>
                <option value="Final Year" ${filters.eligibleYear === 'Final Year' ? 'selected' : ''}>Final Year</option>
              </select>
            </div>
          </div>

          <div class="filter-secondary-row">
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
              <label class="toggle-chip ${filters.beginnerOnly ? 'active' : ''}">
                <input type="checkbox" id="beginnerOnlyCheckbox" ${filters.beginnerOnly ? 'checked' : ''} />
                <span>Beginner-Friendly Roles Only</span>
              </label>

              <label class="toggle-chip ${filters.matchProfileOnly ? 'active' : ''}">
                <input type="checkbox" id="matchProfileCheckbox" ${filters.matchProfileOnly ? 'checked' : ''} />
                <span>Matches My Profile Skills (${profile.skills.length})</span>
              </label>
            </div>

            <button type="button" class="btn btn-ghost btn-sm" data-action="clear-filters">
              Clear Filters
            </button>
          </div>

          <div class="skill-filter-bar" aria-label="Filter by required skill">
            <span class="skill-filter-label">Skills:</span>
            ${skillChipsHtml}
          </div>
        </div>

        <div class="results-meta-bar">
          <p class="results-count" id="findResultsCount">
            Showing <strong>${filtered.length}</strong> of <strong>${internships.length}</strong> curated internships (read-only catalog)
          </p>
        </div>

        <div id="findResultsContainer">
          ${renderFindResultsMarkup(filtered)}
        </div>
      </section>
    `;
  }

  function renderAiFitContent(fit) {
    if (!fit) {
      return `
        <div class="ai-fit-card">
          <div class="ai-fit-header">
            <div class="ai-fit-title">🤖 AI Beginner Fit &amp; Application Helper</div>
            <span class="ai-mode-badge">Labelled Mock Assistant</span>
          </div>
          <p style="font-size:0.86rem; color:var(--text-secondary);">Evaluating your Student Profile against this role...</p>
        </div>
      `;
    }

    const modeBadgeClass = fit.isLiveAi ? 'ai-mode-badge live' : 'ai-mode-badge';
    const modeLabel = fit.isLiveAi ? 'Live AI API' : 'Labelled Mock Assistant';

    return `
      <div class="ai-fit-card" aria-label="AI Beginner Fit and Application Helper">
        <div class="ai-fit-header">
          <div>
            <div class="ai-fit-title">🤖 AI Beginner Fit &amp; Application Helper</div>
            <p style="font-size:0.83rem; color:var(--text-secondary); margin-top:2px;">
              Compares your Student Profile (${escapeHtml(Store.state.profile.year)}) against this role's requirements.
            </p>
          </div>
          <span class="${modeBadgeClass}" title="Assistant implementation mode">${escapeHtml(modeLabel)}</span>
        </div>

        <div class="ai-fit-summary-row">
          <div>
            <div class="ai-fit-tier ${escapeHtml(fit.fitTone)}">${escapeHtml(fit.fitLabel)}</div>
            <div style="font-size:0.84rem; color:var(--text-secondary); margin-top:2px;">${escapeHtml(
              fit.yearAssessment
            )}</div>
          </div>
          <span class="ai-fit-score-pill">Profile Fit: ${escapeHtml(fit.scorePct)}%</span>
        </div>

        <div class="ai-fit-columns">
          <div class="ai-fit-box">
            <h4>Skills You Already Have (${fit.matchedSkills.length})</h4>
            ${
              fit.matchedSkills.length
                ? `<div class="skills-wrap">${fit.matchedSkills
                    .map((s) => `<span class="skill-tag matched">✓ ${escapeHtml(s)}</span>`)
                    .join('')}</div>`
                : '<p style="font-size:0.82rem; color:var(--text-muted);">None listed in your profile yet—click Edit in the top bar to add skills.</p>'
            }
          </div>

          <div class="ai-fit-box">
            <h4>Skills to Brush Up (${fit.missingSkills.length})</h4>
            ${
              fit.missingSkills.length
                ? `<div class="skills-wrap">${fit.missingSkills
                    .map((s) => `<span class="skill-tag">${escapeHtml(s)}</span>`)
                    .join('')}</div>`
                : '<p style="font-size:0.82rem; color:var(--success);">All listed starter skills are covered in your profile!</p>'
            }
          </div>
        </div>

        <div class="ai-fit-tips">
          <h4>Beginner Preparation Tips</h4>
          <ul class="details-list">
            ${fit.prepTips.map((tip) => `<li>${escapeHtml(tip)}</li>`).join('')}
          </ul>
        </div>

        <p class="ai-fit-footnote">${escapeHtml(fit.disclaimer)}</p>
      </div>
    `;
  }

  function renderDetailsView() {
    const { selectedInternshipId, previousView, profile, internships } = Store.state;
    const item = internships.find((i) => i.id === selectedInternshipId) || internships[0];
    const saved = Store.isSaved(item.id);
    const trackedApp = Store.getApplicationForInternship(item.id);
    const deadlineMeta = getDeadlineMeta(item.deadline);
    const backLabel =
      previousView === 'saved'
        ? 'Back to Saved Roles'
        : previousView === 'tracker'
          ? 'Back to Application Tracker'
          : 'Back to Find Internships';

    const cacheKey = `${item.id}::${profile.year}::${profile.skills.join(',')}`;
    const cachedFit = Store.state.aiFitCache[cacheKey] || null;

    return `
      <section aria-labelledby="detailsTitle">
        <div class="details-top-bar">
          <button type="button" class="btn btn-secondary btn-sm" data-action="go-back">
            ← ${escapeHtml(backLabel)}
          </button>

          <div class="role-selector-pill">
            <label for="quickRoleSwitch" class="field-hint-inline">Switch curated role:</label>
            <select id="quickRoleSwitch" class="form-control" style="width:auto; min-width:240px;">
              ${internships
                .map(
                  (role) =>
                    `<option value="${escapeHtml(role.id)}" ${
                      role.id === item.id ? 'selected' : ''
                    }>${escapeHtml(role.title)} — ${escapeHtml(role.company)}</option>`
                )
                .join('')}
            </select>
          </div>
        </div>

        <div class="details-layout">
          <div class="details-main-card">
            <div class="details-header">
              <div class="company-avatar details-avatar" aria-hidden="true">${escapeHtml(item.initials)}</div>
              <div>
                <h1 class="details-title" id="detailsTitle">${escapeHtml(item.title)}</h1>
                <p class="details-company-line">${escapeHtml(item.company)} · ${escapeHtml(item.curatedBy)}</p>
              </div>
            </div>

            <div class="badge-row">
              <span class="badge ${getWorkModeBadgeClass(item.workMode)}">${escapeHtml(item.workMode)}</span>
              ${
                item.beginnerFriendly
                  ? '<span class="badge badge-beginner">Beginner-Friendly (No Prior Internship Required)</span>'
                  : '<span class="badge badge-warning">Intermediate Starter Role</span>'
              }
              ${item.eligibleYears
                .map(
                  (yr) =>
                    `<span class="badge ${yr === profile.year || yr === '1st Year' ? 'badge-year' : 'badge-year-neutral'}">${escapeHtml(
                      yr
                    )} Eligible</span>`
                )
                .join('')}
            </div>

            <div class="details-facts-grid">
              <div class="fact-box">
                <div class="fact-label">Location &amp; Mode</div>
                <div class="fact-value">${escapeHtml(item.workMode)} · ${escapeHtml(item.location)}</div>
              </div>
              <div class="fact-box">
                <div class="fact-label">Application Deadline</div>
                <div class="fact-value">${escapeHtml(formatDate(item.deadline))} (${
                  deadlineMeta.urgent ? 'Apply soon' : 'Open'
                })</div>
              </div>
              <div class="fact-box">
                <div class="fact-label">Duration</div>
                <div class="fact-value">${escapeHtml(item.duration)}</div>
              </div>
              <div class="fact-box">
                <div class="fact-label">Compensation / Outcome</div>
                <div class="fact-value">${escapeHtml(item.compensation)}</div>
              </div>
            </div>

            <div class="details-section">
              <h3>About This Opportunity</h3>
              <p style="color: var(--text-secondary);">${escapeHtml(item.summary)}</p>
            </div>

            <div class="details-section">
              <h3>What You Will Do</h3>
              <ul class="details-list">
                ${item.responsibilities.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
              </ul>
            </div>

            <div class="details-section">
              <h3>Required &amp; Helpful Skills</h3>
              <div class="skills-wrap" style="margin-bottom:10px;">
                ${renderSkillTags(item.requiredSkills, profile.skills)}
              </div>
              <p class="field-hint">
                Green skills match your current Student Profile (${escapeHtml(profile.year)}).
              </p>
            </div>

            <div class="details-section">
              <h3>1st-Year &amp; Beginner Tip</h3>
              <p style="color: var(--text-secondary);">${escapeHtml(item.beginnerTips)}</p>
            </div>

            <div id="aiFitContainer">
              ${renderAiFitContent(cachedFit)}
            </div>

            ${
              profile.roleMode === 'Volunteer'
                ? `
                <div class="volunteer-note-box">
                  <strong>Campus Placement Volunteer Note:</strong> Remind students to tailor 2–3 bullet points to the required skills above and log the application date in their tracker for follow-up.
                </div>
              `
                : ''
            }
          </div>

          <aside class="details-side-card" aria-label="Role actions">
            <h2 style="font-size:1.1rem; font-weight:700;">Next Steps</h2>
            <p style="font-size:0.86rem; color:var(--text-secondary); margin-top:4px;">
              Review the official posting link, save for later, or track your application status.
            </p>

            <div class="side-actions-stack">
              <a
                href="${escapeHtml(item.sourceUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn-secondary"
              >
                🔗 Open Official Source URL
              </a>

              <button
                type="button"
                class="btn ${saved ? 'btn-saved' : 'btn-secondary'}"
                data-action="toggle-save"
                data-id="${escapeHtml(item.id)}"
              >
                ${saved ? '🔖 Saved in Your List (Click to Remove)' : '☆ Save Role'}
              </button>

              ${
                trackedApp
                  ? `
                  <div style="padding:10px 12px; border-radius:8px; background:var(--success-soft); border:1px solid var(--success-border); font-size:0.84rem; color:var(--success);">
                    ✓ Tracked as <strong>${escapeHtml(trackedApp.status)}</strong> (Applied ${escapeHtml(
                      formatDate(trackedApp.appliedDate)
                    )})
                  </div>
                  <button type="button" class="btn btn-primary" data-action="go-tracker">
                    Manage in Application Tracker →
                  </button>
                `
                  : `
                  <button
                    type="button"
                    class="btn btn-primary"
                    data-action="mark-applied"
                    data-id="${escapeHtml(item.id)}"
                  >
                    ✓ Mark as Applied / Track Application
                  </button>
                `
              }
            </div>

            <div class="side-disclaimer-note">
              <strong>No Guaranteed Selection:</strong> Meeting eligibility criteria or having matching skills helps you prepare, but does not guarantee an interview or offer.
            </div>
          </aside>
        </div>
      </section>
    `;
  }

  function renderSavedView() {
    const { savedIds, profile, internships } = Store.state;
    const savedRoles = savedIds
      .map((id) => internships.find((item) => item.id === id))
      .filter(Boolean);

    return `
      <section aria-labelledby="savedTitle">
        <div class="page-header">
          <div>
            <h1 class="page-title" id="savedTitle">Saved Roles (${savedRoles.length})</h1>
            <p class="page-subtitle">
              Shortlisted internships you want to review with a placement volunteer or apply to before their deadlines.
            </p>
          </div>
          <button type="button" class="btn btn-secondary" data-action="go-find">
            + Browse More Internships
          </button>
        </div>

        ${
          savedRoles.length === 0
            ? `
            <div class="empty-state">
              <div class="empty-icon" aria-hidden="true">🔖</div>
              <h3>No saved roles yet</h3>
              <p>
                Click "Save Role" on any internship card or details page to build your personal shortlist.
              </p>
              <button type="button" class="btn btn-primary" data-action="go-find">
                Explore Curated Internships
              </button>
            </div>
          `
            : `
            <div class="saved-list">
              ${savedRoles
                .map((item) => {
                  const deadlineMeta = getDeadlineMeta(item.deadline);
                  const tracked = Store.getApplicationForInternship(item.id);
                  return `
                    <article class="saved-item-card">
                      <div class="saved-item-main">
                        <div class="company-row">
                          <div class="company-avatar" aria-hidden="true">${escapeHtml(item.initials)}</div>
                          <div>
                            <h3 class="card-title">${escapeHtml(item.title)}</h3>
                            <p class="card-company">${escapeHtml(item.company)} · ${escapeHtml(
                              item.workMode
                            )} · ${escapeHtml(item.location)}</p>
                          </div>
                        </div>
                        <div class="badge-row">
                          ${item.eligibleYears
                            .map(
                              (yr) =>
                                `<span class="badge ${
                                  yr === profile.year || yr === '1st Year' ? 'badge-year' : 'badge-year-neutral'
                                }">${escapeHtml(yr)}</span>`
                            )
                            .join('')}
                          ${
                            item.beginnerFriendly
                              ? '<span class="badge badge-beginner">Beginner-Friendly</span>'
                              : ''
                          }
                          <span class="badge ${deadlineMeta.urgent ? 'badge-warning' : 'badge-onsite'}">${escapeHtml(
                            deadlineMeta.label
                          )}</span>
                          ${
                            tracked
                              ? `<span class="badge badge-applied">Already Tracked (${escapeHtml(
                                  tracked.status
                                )})</span>`
                              : ''
                          }
                        </div>
                      </div>

                      <div class="saved-item-actions">
                        <button
                          type="button"
                          class="btn btn-secondary btn-sm"
                          data-action="view-details"
                          data-id="${escapeHtml(item.id)}"
                        >
                          View Details
                        </button>
                        <button
                          type="button"
                          class="btn btn-success-soft btn-sm"
                          data-action="move-to-applied"
                          data-id="${escapeHtml(item.id)}"
                        >
                          ✓ Move to Applied
                        </button>
                        <button
                          type="button"
                          class="btn btn-danger-soft btn-sm"
                          data-action="remove-saved"
                          data-id="${escapeHtml(item.id)}"
                        >
                          Remove
                        </button>
                      </div>
                    </article>
                  `;
                })
                .join('')}
            </div>
          `
        }
      </section>
    `;
  }

  function renderTrackerView() {
    const { applications } = Store.state;
    const counts = {
      Applied: 0,
      'In Review': 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0,
    };
    applications.forEach((app) => {
      if (counts[app.status] !== undefined) counts[app.status] += 1;
    });

    return `
      <section aria-labelledby="trackerTitle">
        <div class="page-header">
          <div>
            <h1 class="page-title" id="trackerTitle">Application Tracker (${applications.length})</h1>
            <p class="page-subtitle">
              Track every internship you applied to, update interview stages honestly, and log external applications.
            </p>
          </div>
          <button type="button" class="btn btn-secondary" data-action="go-find">
            Find More Roles
          </button>
        </div>

        <div class="stats-grid" aria-label="Application status summary">
          <div class="stat-card">
            <div class="stat-label">Applied</div>
            <div class="stat-value" style="color:var(--info);">${counts.Applied}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">In Review</div>
            <div class="stat-value" style="color:var(--warning);">${counts['In Review']}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Interview</div>
            <div class="stat-value" style="color:var(--purple);">${counts.Interview}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Offer</div>
            <div class="stat-value" style="color:var(--success);">${counts.Offer}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Rejected</div>
            <div class="stat-value" style="color:var(--danger);">${counts.Rejected}</div>
          </div>
        </div>

        <div class="tracker-layout">
          <!-- Tracked Applications List -->
          <div class="panel-card">
            <div class="panel-header">
              <h2>Your Tracked Applications</h2>
              <span class="field-hint-inline">Change any status dropdown to update &amp; save</span>
            </div>

            ${
              applications.length === 0
                ? `
                <div class="empty-state" style="padding:30px 18px;">
                  <div class="empty-icon" aria-hidden="true">📋</div>
                  <h3>No tracked applications yet</h3>
                  <p>
                    Mark any curated internship as applied or log an external application using the form on the right.
                  </p>
                </div>
              `
                : `
                <div class="tracker-list">
                  ${applications
                    .map((app) => {
                      const appliedDate = app.appliedDate || app.applied_on;
                      return `
                        <article class="tracker-row-card" data-app-id="${escapeHtml(app.id)}">
                          <div class="tracker-row-info">
                            <div class="tracker-row-title">${escapeHtml(app.title)}</div>
                            <div class="tracker-row-company">${escapeHtml(app.company)} · ${escapeHtml(
                              app.workMode || 'Remote'
                            )}${app.location ? ` (${escapeHtml(app.location)})` : ''}</div>
                            <div class="tracker-row-meta">
                              <span>📅 Applied: <strong>${escapeHtml(formatDate(appliedDate))}</strong></span>
                              ${
                                app.sourceUrl
                                  ? `<a href="${escapeHtml(
                                      app.sourceUrl
                                    )}" target="_blank" rel="noopener noreferrer">🔗 Posting Link</a>`
                                  : ''
                              }
                            </div>
                            ${
                              app.notes
                                ? `<div class="tracker-row-notes">${escapeHtml(app.notes)}</div>`
                                : ''
                            }
                          </div>

                          <div class="tracker-row-controls">
                            <label class="sr-only" for="status-${escapeHtml(app.id)}" style="position:absolute;left:-9999px;">
                              Application status for ${escapeHtml(app.title)}
                            </label>
                            <select
                              id="status-${escapeHtml(app.id)}"
                              class="status-select ${getStatusClass(app.status)}"
                              data-action="change-status"
                              data-app-id="${escapeHtml(app.id)}"
                            >
                              ${APPLICATION_STATUSES.map(
                                (st) =>
                                  `<option value="${escapeHtml(st)}" ${
                                    app.status === st ? 'selected' : ''
                                  }>${escapeHtml(st)}</option>`
                              ).join('')}
                            </select>

                            <div class="tracker-row-links">
                              ${
                                app.internshipId
                                  ? `<button type="button" class="btn btn-ghost btn-sm" data-action="view-details" data-id="${escapeHtml(
                                      app.internshipId
                                    )}">Details</button>`
                                  : ''
                              }
                              <button
                                type="button"
                                class="btn btn-danger-soft btn-sm"
                                data-action="delete-application"
                                data-app-id="${escapeHtml(app.id)}"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </article>
                      `;
                    })
                    .join('')}
                </div>
              `
            }
          </div>

          <!-- Log & Validate Application Form -->
          <div class="panel-card">
            <div class="panel-header">
              <h2>Log / Validate Application</h2>
            </div>
            <p style="font-size:0.84rem; color:var(--text-secondary); margin-bottom:14px;">
              Applied somewhere outside the curated list? Log it here with validation checks so nothing slips through the cracks.
            </p>

            <form id="logApplicationForm" class="form-stack" novalidate>
              <div class="form-group">
                <label for="appTitleInput">Role Title <span class="required-star">*</span></label>
                <input
                  type="text"
                  id="appTitleInput"
                  class="form-control"
                  placeholder="e.g., Summer Python Intern"
                  maxlength="80"
                />
                <p class="form-error hidden" id="err-appTitleInput"></p>
              </div>

              <div class="form-group">
                <label for="appCompanyInput">Company / Organization <span class="required-star">*</span></label>
                <input
                  type="text"
                  id="appCompanyInput"
                  class="form-control"
                  placeholder="e.g., BrightCode Labs"
                  maxlength="80"
                />
                <p class="form-error hidden" id="err-appCompanyInput"></p>
              </div>

              <div class="form-row-two">
                <div class="form-group">
                  <label for="appDateInput">Applied Date <span class="required-star">*</span></label>
                  <input
                    type="date"
                    id="appDateInput"
                    class="form-control"
                    value="${escapeHtml(Store.getTodayISO())}"
                  />
                  <p class="form-error hidden" id="err-appDateInput"></p>
                </div>

                <div class="form-group">
                  <label for="appStatusSelect">Current Status</label>
                  <select id="appStatusSelect" class="form-control">
                    ${APPLICATION_STATUSES.map(
                      (st) => `<option value="${escapeHtml(st)}">${escapeHtml(st)}</option>`
                    ).join('')}
                  </select>
                </div>
              </div>

              <div class="form-row-two">
                <div class="form-group">
                  <label for="appWorkModeSelect">Work Mode</label>
                  <select id="appWorkModeSelect" class="form-control">
                    <option value="Remote">Remote</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="On-site">On-site</option>
                  </select>
                </div>
                <div class="form-group">
                  <label for="appLocationInput">Location <span class="optional-label">(optional)</span></label>
                  <input
                    type="text"
                    id="appLocationInput"
                    class="form-control"
                    placeholder="e.g., Bengaluru / Remote"
                    maxlength="60"
                  />
                </div>
              </div>

              <div class="form-group">
                <label for="appUrlInput">Source / Application URL <span class="optional-label">(optional)</span></label>
                <input
                  type="url"
                  id="appUrlInput"
                  class="form-control"
                  placeholder="https://company.com/careers/intern"
                />
                <p class="form-error hidden" id="err-appUrlInput"></p>
              </div>

              <div class="form-group">
                <label for="appNotesInput">Notes / Follow-up <span class="optional-label">(optional)</span></label>
                <textarea
                  id="appNotesInput"
                  class="form-control"
                  rows="2"
                  placeholder="e.g., Submitted GitHub link, follow up in 7 days"
                  maxlength="240"
                ></textarea>
              </div>

              <div class="form-warning-box hidden" id="duplicateWarningBox"></div>

              <button type="submit" class="btn btn-primary" style="width:100%;">
                Validate &amp; Log Application
              </button>
            </form>
          </div>
        </div>
      </section>
    `;
  }

  function updateChrome() {
    const { currentView, savedIds, applications, profile } = Store.state;

    document.querySelectorAll('.nav-link').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === currentView);
    });

    savedCountBadge.textContent = String(savedIds.length);
    trackerCountBadge.textContent = String(applications.length);

    const displayName = profile.name ? `${profile.name} (${profile.year})` : `${profile.year} Student`;
    headerProfileName.textContent = displayName;
    headerProfileMeta.textContent = `${profile.skills.length} skill${
      profile.skills.length === 1 ? '' : 's'
    } · ${profile.roleMode}`;
  }

  function render() {
    updateChrome();
    const { currentView, selectedInternshipId, internships } = Store.state;

    if (currentView === 'find') {
      appRoot.innerHTML = renderFindView();
      bindFindFilterEvents();
    } else if (currentView === 'details') {
      appRoot.innerHTML = renderDetailsView();
      const switcher = document.getElementById('quickRoleSwitch');
      if (switcher) {
        switcher.addEventListener('change', (e) => {
          Store.setView('details', e.target.value);
        });
      }
      const activeItem = internships.find((i) => i.id === selectedInternshipId) || internships[0];
      if (activeItem) {
        Store.fetchAiBeginnerFit(activeItem.id).then((fit) => {
          if (Store.state.currentView !== 'details') return;
          const container = document.getElementById('aiFitContainer');
          if (container) {
            container.innerHTML = renderAiFitContent(fit);
          }
        });
      }
    } else if (currentView === 'saved') {
      appRoot.innerHTML = renderSavedView();
    } else if (currentView === 'tracker') {
      appRoot.innerHTML = renderTrackerView();
      bindTrackerFormEvents();
    }
  }

  function bindFindFilterEvents() {
    const searchInput = document.getElementById('searchInput');
    const workModeSelect = document.getElementById('workModeSelect');
    const locationSelect = document.getElementById('locationSelect');
    const yearSelect = document.getElementById('yearSelect');
    const beginnerCheckbox = document.getElementById('beginnerOnlyCheckbox');
    const matchProfileCheckbox = document.getElementById('matchProfileCheckbox');
    const inlineEditProfileBtn = document.getElementById('inlineEditProfileBtn');

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        Store.state.filters.search = e.target.value;
        const filtered = getFilteredInternships();
        const resultsEl = document.getElementById('findResultsContainer');
        const countEl = document.getElementById('findResultsCount');
        if (resultsEl) resultsEl.innerHTML = renderFindResultsMarkup(filtered);
        if (countEl) {
          countEl.innerHTML = `Showing <strong>${filtered.length}</strong> of <strong>${Store.state.internships.length}</strong> curated internships (read-only catalog)`;
        }
      });
    }

    if (workModeSelect) {
      workModeSelect.addEventListener('change', (e) => {
        Store.updateFilters({ workMode: e.target.value });
      });
    }

    if (locationSelect) {
      locationSelect.addEventListener('change', (e) => {
        Store.updateFilters({ location: e.target.value });
      });
    }

    if (yearSelect) {
      yearSelect.addEventListener('change', (e) => {
        Store.updateFilters({ eligibleYear: e.target.value });
      });
    }

    if (beginnerCheckbox) {
      beginnerCheckbox.addEventListener('change', (e) => {
        Store.updateFilters({ beginnerOnly: e.target.checked });
      });
    }

    if (matchProfileCheckbox) {
      matchProfileCheckbox.addEventListener('change', (e) => {
        Store.updateFilters({ matchProfileOnly: e.target.checked });
      });
    }

    if (inlineEditProfileBtn) {
      inlineEditProfileBtn.addEventListener('click', openProfileModal);
    }
  }

  function setFieldError(inputId, message) {
    const input = document.getElementById(inputId);
    const errEl = document.getElementById(`err-${inputId}`);
    if (!input || !errEl) return;
    if (message) {
      input.classList.add('is-invalid');
      errEl.textContent = message;
      errEl.classList.remove('hidden');
    } else {
      input.classList.remove('is-invalid');
      errEl.textContent = '';
      errEl.classList.add('hidden');
    }
  }

  function bindTrackerFormEvents() {
    const form = document.getElementById('logApplicationForm');
    if (!form) return;

    const titleInput = document.getElementById('appTitleInput');
    const companyInput = document.getElementById('appCompanyInput');
    const dateInput = document.getElementById('appDateInput');
    const statusSelect = document.getElementById('appStatusSelect');
    const workModeSelect = document.getElementById('appWorkModeSelect');
    const locationInput = document.getElementById('appLocationInput');
    const urlInput = document.getElementById('appUrlInput');
    const notesInput = document.getElementById('appNotesInput');
    const duplicateWarningBox = document.getElementById('duplicateWarningBox');

    function checkDuplicatePreview() {
      const titleVal = titleInput.value.trim().toLowerCase();
      const companyVal = companyInput.value.trim().toLowerCase();
      if (!titleVal || !companyVal) {
        duplicateWarningBox.classList.add('hidden');
        return false;
      }
      const duplicate = Store.state.applications.find(
        (app) =>
          app.title.toLowerCase() === titleVal && app.company.toLowerCase() === companyVal
      );
      if (duplicate) {
        duplicateWarningBox.textContent = `Duplicate blocked: "${duplicate.title}" at ${duplicate.company} is already logged (${duplicate.status}).`;
        duplicateWarningBox.classList.remove('hidden');
        return true;
      }
      duplicateWarningBox.classList.add('hidden');
      return false;
    }

    titleInput.addEventListener('input', () => {
      setFieldError('appTitleInput', '');
      checkDuplicatePreview();
    });
    companyInput.addEventListener('input', () => {
      setFieldError('appCompanyInput', '');
      checkDuplicatePreview();
    });
    dateInput.addEventListener('input', () => setFieldError('appDateInput', ''));
    urlInput.addEventListener('input', () => setFieldError('appUrlInput', ''));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      let valid = true;

      const title = titleInput.value.trim();
      const company = companyInput.value.trim();
      const appliedDate = dateInput.value;
      const sourceUrl = urlInput.value.trim();

      if (title.length < 2) {
        setFieldError('appTitleInput', 'Please enter a role title (at least 2 characters).');
        valid = false;
      } else {
        setFieldError('appTitleInput', '');
      }

      if (company.length < 2) {
        setFieldError('appCompanyInput', 'Please enter the company or organization name.');
        valid = false;
      } else {
        setFieldError('appCompanyInput', '');
      }

      if (!appliedDate) {
        setFieldError('appDateInput', 'Please select the date you applied.');
        valid = false;
      } else if (appliedDate > Store.getTodayISO()) {
        setFieldError('appDateInput', 'Applied date cannot be in the future.');
        valid = false;
      } else {
        setFieldError('appDateInput', '');
      }

      if (sourceUrl) {
        try {
          const parsed = new URL(sourceUrl);
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            setFieldError('appUrlInput', 'URL must start with http:// or https://');
            valid = false;
          } else {
            setFieldError('appUrlInput', '');
          }
        } catch (err) {
          setFieldError('appUrlInput', 'Please enter a valid URL (e.g., https://example.com/job).');
          valid = false;
        }
      } else {
        setFieldError('appUrlInput', '');
      }

      if (checkDuplicatePreview()) {
        valid = false;
      }

      if (!valid) {
        showToast('Please fix the highlighted fields before logging.', 'warning');
        return;
      }

      try {
        await Store.addManualApplication({
          title,
          company,
          appliedDate,
          status: statusSelect.value,
          workMode: workModeSelect.value,
          location: locationInput.value,
          sourceUrl,
          notes: notesInput.value,
        });
        showToast(`Application saved for ${title} at ${company}.`, 'success');
      } catch (err) {
        showToast(err.message || 'Could not log application.', 'warning');
      }
    });
  }

  // Profile Modal Logic
  function renderProfileSkillPicker() {
    const available = Array.from(new Set([...COMMON_SKILLS, ...draftProfileSkills]));
    profileSkillPicker.innerHTML = available
      .map((skill) => {
        const selected = draftProfileSkills.includes(skill);
        return `<button type="button" class="skill-toggle-pill ${
          selected ? 'selected' : ''
        }" data-profile-skill="${escapeHtml(skill)}">${selected ? '✓ ' : '+ '}${escapeHtml(
          skill
        )}</button>`;
      })
      .join('');
  }

  function openProfileModal() {
    const { profile } = Store.state;
    profileNameInput.value = profile.name || '';
    profileYearSelect.value = profile.year || '1st Year';
    profileRoleMode.value = profile.roleMode || 'Student';
    draftProfileSkills = [...profile.skills];
    customSkillInput.value = '';
    customSkillError.classList.add('hidden');
    renderProfileSkillPicker();
    profileModal.classList.remove('hidden');
    profileNameInput.focus();
  }

  function closeProfileModal() {
    profileModal.classList.add('hidden');
  }

  function handleAddCustomSkill() {
    const raw = customSkillInput.value.trim();
    if (!raw) {
      customSkillError.textContent = 'Enter a skill name first.';
      customSkillError.classList.remove('hidden');
      return;
    }
    if (raw.length < 2) {
      customSkillError.textContent = 'Skill name should be at least 2 characters.';
      customSkillError.classList.remove('hidden');
      return;
    }
    const duplicate = draftProfileSkills.some((s) => s.toLowerCase() === raw.toLowerCase());
    if (!duplicate) {
      draftProfileSkills.push(raw);
    }
    customSkillInput.value = '';
    customSkillError.classList.add('hidden');
    renderProfileSkillPicker();
  }

  // Global Event Delegation
  document.addEventListener('click', async (e) => {
    const navBtn = e.target.closest('[data-view]');
    if (navBtn) {
      Store.setView(navBtn.dataset.view);
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      const action = actionEl.dataset.action;
      const id = actionEl.dataset.id;

      try {
        if (action === 'view-details') {
          Store.setView('details', id);
        } else if (action === 'go-back') {
          Store.setView(Store.state.previousView || 'find');
        } else if (action === 'go-find') {
          Store.setView('find');
        } else if (action === 'go-tracker') {
          Store.setView('tracker');
        } else if (action === 'toggle-save') {
          const nowSaved = await Store.toggleSaved(id);
          showToast(nowSaved ? 'Role saved to Saved Roles.' : 'Removed from Saved Roles.', 'info');
        } else if (action === 'remove-saved') {
          await Store.removeSaved(id);
          showToast('Removed role from Saved Roles.', 'info');
        } else if (action === 'mark-applied') {
          const res = await Store.markInternshipAsApplied(id);
          if (res.created) {
            showToast('Marked as Applied and saved to Application Tracker!', 'success');
          } else {
            showToast('This role is already in your Application Tracker.', 'info');
          }
        } else if (action === 'move-to-applied') {
          const res = await Store.markInternshipAsApplied(id, { removeFromSaved: true });
          if (res.created) {
            showToast('Moved to Application Tracker with status "Applied".', 'success');
          } else {
            showToast('Removed from Saved (already tracked in Application Tracker).', 'info');
          }
        } else if (action === 'delete-application') {
          const appId = actionEl.dataset.appId;
          await Store.removeApplication(appId);
          showToast('Removed entry from Application Tracker.', 'info');
        } else if (action === 'toggle-skill-filter') {
          Store.toggleSkillFilter(actionEl.dataset.skill);
        } else if (action === 'clear-filters') {
          Store.clearFilters();
          showToast('Filters reset.', 'info');
        } else if (action === 'apply-profile-filters') {
          Store.applyProfileToFilters();
          showToast(`Filtered for ${Store.state.profile.year} and your profile skills.`, 'success');
        }
      } catch (err) {
        showToast(err.message || 'Action could not be completed.', 'warning');
      }
      return;
    }

    const profileSkillBtn = e.target.closest('[data-profile-skill]');
    if (profileSkillBtn) {
      const skill = profileSkillBtn.dataset.profileSkill;
      if (draftProfileSkills.includes(skill)) {
        draftProfileSkills = draftProfileSkills.filter((s) => s !== skill);
      } else {
        draftProfileSkills.push(skill);
      }
      renderProfileSkillPicker();
    }
  });

  document.addEventListener('change', async (e) => {
    const statusSelect = e.target.closest('[data-action="change-status"]');
    if (statusSelect) {
      try {
        await Store.updateApplicationStatus(statusSelect.dataset.appId, statusSelect.value);
        showToast(`Updated application status to "${statusSelect.value}".`, 'success');
      } catch (err) {
        showToast(err.message || 'Could not update application status.', 'warning');
        render();
      }
    }
  });

  // Static Header / Footer / Modal Bindings
  document.getElementById('brandHomeBtn').addEventListener('click', () => Store.setView('find'));
  document.getElementById('openProfileBtn').addEventListener('click', openProfileModal);
  document.getElementById('closeProfileBtn').addEventListener('click', closeProfileModal);
  document.getElementById('cancelProfileBtn').addEventListener('click', closeProfileModal);

  profileModal.addEventListener('click', (e) => {
    if (e.target === profileModal) closeProfileModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !profileModal.classList.contains('hidden')) {
      closeProfileModal();
    }
  });

  addCustomSkillBtn.addEventListener('click', handleAddCustomSkill);
  customSkillInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCustomSkill();
    }
  });

  profileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await Store.updateProfile({
        name: profileNameInput.value,
        year: profileYearSelect.value,
        roleMode: profileRoleMode.value,
        skills: draftProfileSkills,
      });
      closeProfileModal();
      showToast(`Profile saved (${profileYearSelect.value}, ${draftProfileSkills.length} skills).`, 'success');
    } catch (err) {
      showToast(err.message || 'Could not save profile.', 'warning');
    }
  });

  document.getElementById('resetDemoBtn').addEventListener('click', async () => {
    try {
      await Store.resetDemoData();
      showToast('Demo data reset to initial sample state.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not reset demo data.', 'warning');
    }
  });

  Store.subscribe(render);
  render();
  Store.initFromBackend();
})(window);
