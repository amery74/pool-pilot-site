document.addEventListener('DOMContentLoaded', function () {
  const header = document.querySelector('[data-site-header]');
  const button = document.querySelector('.menu-toggle');
  const menu = document.querySelector('.mobile-menu');
  const starTargets = document.querySelectorAll('[data-github-stars]');

  function trackUmami(eventName, data) {
    try {
      if (window.umami && typeof window.umami.track === 'function') {
        window.umami.track(eventName, data || {});
      }
    } catch (error) {}
  }

  function clickContext(link) {
    if (link.closest('.site-header')) return link.closest('.mobile-menu') ? 'header_mobile' : 'header_desktop';
    if (link.closest('.site-footer')) return 'footer';
    if (link.closest('#installer')) return 'installation_hacs';
    if (link.closest('#configurer')) return 'installation_config';
    if (link.closest('.install-section')) return 'installation';
    return 'site';
  }

  function enableOutboundTracking() {
    document.querySelectorAll('a[href]').forEach(function (link) {
      if (link.dataset.poolPilotTracked === '1') return;
      const href = link.href || '';
      let eventName = '';

      if (href.includes('github.com/amery74/ha-poolpilot')) {
        eventName = 'github_pool_pilot_click';
      } else if (href.includes('github.com/amery74/pool-pilot-dashboard')) {
        eventName = 'github_dashboard_click';
      } else if (href.includes('my.home-assistant.io/redirect/hacs_repository/')) {
        eventName = 'install_hacs_open';
      } else if (href.includes('my.home-assistant.io/redirect/config_flow_start/')) {
        eventName = 'install_configure_ha';
      }

      if (!eventName) return;
      link.dataset.poolPilotTracked = '1';
      link.addEventListener('click', function () {
        trackUmami(eventName, {
          context: clickContext(link),
          path: window.location.pathname,
          label: (link.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80),
        });
      });
    });
  }

  function addHomeAssistantShortcuts() {
    const installer = document.querySelector('#installer .install-section-heading');
    if (installer && !document.querySelector('[data-ha-install-shortcuts]')) {
      const actions = document.createElement('div');
      actions.className = 'install-quick-actions';
      actions.dataset.haInstallShortcuts = '1';
      actions.innerHTML = `
        <a class="button install-ha-button" href="https://my.home-assistant.io/redirect/hacs_repository/?owner=amery74&repository=ha-poolpilot&category=integration" target="_blank" rel="noopener">
          <span aria-hidden="true">↗</span> Ouvrir Pool Pilot dans HACS
        </a>
        <a class="button button-secondary" href="https://github.com/amery74/ha-poolpilot" target="_blank" rel="noopener">
          Voir le dépôt GitHub
        </a>`;
      installer.insertAdjacentElement('afterend', actions);
    }

    const configurer = document.querySelector('#configurer .install-section-heading');
    if (configurer && !document.querySelector('[data-ha-config-shortcut]')) {
      const action = document.createElement('div');
      action.className = 'install-config-action';
      action.dataset.haConfigShortcut = '1';
      action.innerHTML = `
        <a class="button install-ha-button" href="https://my.home-assistant.io/redirect/config_flow_start/?domain=pool_pilot" target="_blank" rel="noopener">
          <span aria-hidden="true">＋</span> Ajouter Pool Pilot à Home Assistant
        </a>
        <p>À utiliser après l’installation HACS et le redémarrage de Home Assistant.</p>`;
      configurer.insertAdjacentElement('afterend', action);
    }
  }

  function setScrolledState() {
    if (header) {
      header.classList.toggle('is-scrolled', window.scrollY > 10);
    }
  }

  function displayGithubStars(count) {
    const formatted = new Intl.NumberFormat('fr-FR', { notation: count >= 1000 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(count);
    starTargets.forEach(function (target) {
      target.textContent = formatted;
      target.title = count + (count > 1 ? ' étoiles GitHub' : ' étoile GitHub');
    });
  }

  addHomeAssistantShortcuts();
  enableOutboundTracking();

  if (starTargets.length) {
    const cacheKey = 'pool-pilot:github-stars';
    const cacheDuration = 60 * 60 * 1000;
    let cached = null;

    try {
      cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
    } catch (error) {
      cached = null;
    }

    if (cached && Number.isFinite(cached.count)) {
      displayGithubStars(cached.count);
    }

    if (!cached || !cached.updated || Date.now() - cached.updated > cacheDuration) {
      fetch('https://api.github.com/repos/amery74/ha-poolpilot', {
        headers: { Accept: 'application/vnd.github+json' }
      })
        .then(function (response) {
          if (!response.ok) throw new Error('GitHub API ' + response.status);
          return response.json();
        })
        .then(function (repo) {
          if (!Number.isFinite(repo.stargazers_count)) return;
          displayGithubStars(repo.stargazers_count);
          try {
            localStorage.setItem(cacheKey, JSON.stringify({ count: repo.stargazers_count, updated: Date.now() }));
          } catch (error) {}
        })
        .catch(function () {
          if (!cached) {
            starTargets.forEach(function (target) { target.textContent = ''; });
          }
        });
    }
  }

  setScrolledState();
  window.addEventListener('scroll', setScrolledState, { passive: true });

  if (!button || !menu) {
    return;
  }

  function closeMenu() {
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Ouvrir le menu');
    menu.hidden = true;
    document.body.classList.remove('menu-open');
  }

  function openMenu() {
    button.setAttribute('aria-expanded', 'true');
    button.setAttribute('aria-label', 'Fermer le menu');
    menu.hidden = false;
    document.body.classList.add('menu-open');
  }

  button.addEventListener('click', function () {
    const open = button.getAttribute('aria-expanded') === 'true';
    if (open) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  menu.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', closeMenu);
  });

  window.addEventListener('resize', function () {
    if (window.innerWidth > 1040) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      closeMenu();
    }
  });
});
