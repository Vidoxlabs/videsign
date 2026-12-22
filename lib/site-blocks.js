'use strict';

/**
 * Nocturne Museum: Progressive-enhancement controller for Modular Site Canvas Blocks
 * (zero dependencies, CSP-safe, Shadow DOM compatible, zero inline style mutations).
 *
 * Controllers:
 *   1. [data-vi-backdrop]       - Switchable calm zero-dot backdrop presets + live palette tint
 *   2. [data-vi-palette-picker] - Interactive 5-seat VWXYZ palette switcher with calibrated OKLCH readouts
 *   3. [data-vi-announcement]   - Dismissible & restorable top-of-section tonal announcement strip
 *   4. [data-vi-split-showcase] - Switchable schematic view tabs with ARIA tablist/tabpanel sync
 *   5. [data-vi-faq-list]       - Hairline FAQ group with Expand all / Collapse all and open counter
 */

(function attachSiteBlocks(rootGlobal, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (rootGlobal && typeof rootGlobal === 'object') {
    rootGlobal.ViSiteBlocks = api;
  }
  if (typeof document !== 'undefined') {
    var boot = function bootSiteBlocks() {
      api.initSiteBlocks(document);
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function createSiteBlocksApi() {
  var PALETTE_SPECS = {
    violet: {
      name: 'Violet',
      hue: '292.7 deg',
      role: 'Primary brand, Violet focus & core CTAs',
      focusDark: 'oklch(0.66 0.220 292.7)',
      solidDark: 'oklch(0.56 0.230 292.7)',
      onSolidDark: 'oklch(0.99 0.002 275)',
      focusLight: 'oklch(0.46 0.240 292.7)',
      solidLight: 'oklch(0.46 0.240 292.7)',
      onSolidLight: 'oklch(0.99 0.002 275)',
    },
    wisteria: {
      name: 'Wisteria',
      hue: '280 deg',
      role: 'Calm documentation, knowledge & reading cues',
      focusDark: 'oklch(0.74 0.130 280)',
      solidDark: 'oklch(0.74 0.125 280)',
      onSolidDark: 'oklch(0.14 0.025 275)',
      focusLight: 'oklch(0.47 0.175 280)',
      solidLight: 'oklch(0.45 0.185 280)',
      onSolidLight: 'oklch(0.99 0.002 275)',
    },
    xylia: {
      name: 'Xylia',
      hue: '22.5 deg',
      role: 'Review gates, risk cues & boundary attention',
      focusDark: 'oklch(0.64 0.215 22.5)',
      solidDark: 'oklch(0.54 0.215 22.5)',
      onSolidDark: 'oklch(0.99 0.002 275)',
      focusLight: 'oklch(0.47 0.205 22.5)',
      solidLight: 'oklch(0.45 0.205 22.5)',
      onSolidLight: 'oklch(0.99 0.002 275)',
    },
    yarrow: {
      name: 'Yarrow',
      hue: '75.5 deg',
      role: 'Diagnostics, advisories & warm telemetry highlights',
      focusDark: 'oklch(0.76 0.165 75.5)',
      solidDark: 'oklch(0.76 0.165 75.5)',
      onSolidDark: 'oklch(0.14 0.020 275)',
      focusLight: 'oklch(0.52 0.150 75.5)',
      solidLight: 'oklch(0.46 0.135 75.5)',
      onSolidLight: 'oklch(0.99 0.002 275)',
    },
    zinnia: {
      name: 'Zinnia',
      hue: '343.5 deg',
      role: 'Active milestones, research releases & emphasis markers',
      focusDark: 'oklch(0.66 0.215 343.5)',
      solidDark: 'oklch(0.54 0.220 343.5)',
      onSolidDark: 'oklch(0.99 0.002 275)',
      focusLight: 'oklch(0.47 0.210 343.5)',
      solidLight: 'oklch(0.45 0.210 343.5)',
      onSolidLight: 'oklch(0.99 0.002 275)',
    },
  };

  var BACKDROP_NAMES = {
    horizon: 'Horizon luminance wash',
    veil: 'Directional surface veil',
    tonal: 'Stepped tonal elevation',
    scrim: 'Bottom contrast scrim',
  };

  function initSiteBlocks(container) {
    var root = container || (typeof document !== 'undefined' ? document : null);
    if (!root || typeof root.querySelectorAll !== 'function') {
      return { destroy: function noop() {} };
    }

    var cleanups = [];
    var ownerDoc = root.ownerDocument || (root.nodeType === 9 ? root : (typeof document !== 'undefined' ? document : null));
    var docEl = ownerDoc && ownerDoc.documentElement ? ownerDoc.documentElement : null;

    function selectMatching(selector) {
      var list = typeof root.querySelectorAll === 'function'
        ? Array.prototype.slice.call(root.querySelectorAll(selector))
        : [];
      if (typeof root.matches === 'function' && root.matches(selector) && list.indexOf(root) === -1) {
        list.unshift(root);
      }
      return list;
    }

    function on(target, type, handler, opts) {
      if (!target || typeof target.addEventListener !== 'function') return;
      target.addEventListener(type, handler, opts);
      cleanups.push(function removeSiteBlockListener() {
        target.removeEventListener(type, handler, opts);
      });
    }

    function resolveActivePalette(host) {
      var explicit = host && typeof host.getAttribute === 'function' ? host.getAttribute('data-palette') : '';
      if (explicit && Object.prototype.hasOwnProperty.call(PALETTE_SPECS, explicit)) return explicit;
      var ancestor = host && typeof host.closest === 'function' ? host.closest('[data-palette]') : null;
      var ancestorVal = ancestor && typeof ancestor.getAttribute === 'function' ? ancestor.getAttribute('data-palette') : '';
      if (ancestorVal && Object.prototype.hasOwnProperty.call(PALETTE_SPECS, ancestorVal)) return ancestorVal;
      var hostVal = root && root.host && typeof root.host.getAttribute === 'function' ? root.host.getAttribute('data-palette') : '';
      if (hostVal && Object.prototype.hasOwnProperty.call(PALETTE_SPECS, hostVal)) return hostVal;
      var docVal = docEl && typeof docEl.getAttribute === 'function' ? docEl.getAttribute('data-palette') : '';
      if (docVal && Object.prototype.hasOwnProperty.call(PALETTE_SPECS, docVal)) return docVal;
      return 'violet';
    }

    function observePaletteChanges(host, onExternalChange) {
      if (typeof MutationObserver !== 'function') return;
      var parentAncestor = host && host.parentElement && typeof host.parentElement.closest === 'function'
        ? host.parentElement.closest('[data-palette]')
        : null;
      var targets = [
        parentAncestor,
        root && root.host ? root.host : null,
        docEl,
      ].filter(function keepUnique(node, idx, arr) {
        return Boolean(node && node !== host && typeof node.getAttribute === 'function' && arr.indexOf(node) === idx);
      });
      if (!targets.length) return;
      var observer = new MutationObserver(function onPaletteMutation(records) {
        for (var i = 0; i < records.length; i += 1) {
          if (records[i].attributeName === 'data-palette') {
            if (typeof host.removeAttribute === 'function') host.removeAttribute('data-palette');
            onExternalChange();
            return;
          }
        }
      });
      targets.forEach(function watchTarget(node) {
        observer.observe(node, { attributes: true, attributeFilter: ['data-palette'] });
      });
      cleanups.push(function disconnectPaletteObserver() {
        observer.disconnect();
      });
    }

    // 1. Canvas Atmosphere Backdrop
    selectMatching('[data-vi-backdrop]').forEach(function bindBackdrop(host) {
      if (host._viSbBackdropBound) return;
      host._viSbBackdropBound = true;
      cleanups.push(function unbindBackdrop() { host._viSbBackdropBound = false; });

      var stage = host.querySelector('[data-backdrop-stage]');
      var presetBtns = Array.prototype.slice.call(host.querySelectorAll('[data-backdrop-preset]'));
      var paletteBtns = Array.prototype.slice.call(host.querySelectorAll('[data-backdrop-palette]'));
      var statusEl = host.querySelector('[data-backdrop-status]');

      var activePreset = stage ? (stage.getAttribute('data-backdrop-kind') || 'horizon') : 'horizon';
      var activePalette = resolveActivePalette(host);

      function syncBackdrop() {
        if (stage) stage.setAttribute('data-backdrop-kind', activePreset);
        presetBtns.forEach(function syncPreset(btn) {
          btn.setAttribute('aria-pressed', btn.getAttribute('data-backdrop-preset') === activePreset ? 'true' : 'false');
        });
        paletteBtns.forEach(function syncPalette(btn) {
          btn.setAttribute('aria-pressed', btn.getAttribute('data-backdrop-palette') === activePalette ? 'true' : 'false');
        });
        if (statusEl) {
          var presetLabel = BACKDROP_NAMES[activePreset] || activePreset;
          var paletteLabel = PALETTE_SPECS[activePalette] ? PALETTE_SPECS[activePalette].name : activePalette;
          statusEl.textContent = presetLabel + ' on ' + paletteLabel + ' palette · zero dots';
        }
      }

      presetBtns.forEach(function wirePreset(btn) {
        on(btn, 'click', function handlePresetClick() {
          activePreset = btn.getAttribute('data-backdrop-preset') || 'horizon';
          syncBackdrop();
        });
      });

      paletteBtns.forEach(function wirePalette(btn) {
        on(btn, 'click', function handlePaletteClick() {
          activePalette = btn.getAttribute('data-backdrop-palette') || 'violet';
          host.setAttribute('data-palette', activePalette);
          syncBackdrop();
        });
      });

      observePaletteChanges(host, function handleExternalBackdropPalette() {
        activePalette = resolveActivePalette(host);
        syncBackdrop();
      });

      syncBackdrop();
    });

    // 2. VWXYZ Palette Switcher
    selectMatching('[data-vi-palette-picker]').forEach(function bindPalettePicker(host) {
      if (host._viSbPaletteBound) return;
      host._viSbPaletteBound = true;
      cleanups.push(function unbindPalettePicker() { host._viSbPaletteBound = false; });

      var seatBtns = Array.prototype.slice.call(host.querySelectorAll('[data-palette-option]'));
      var roleEl = host.querySelector('[data-palette-role]');
      var focusEl = host.querySelector('[data-palette-focus]');
      var solidEl = host.querySelector('[data-palette-solid]');
      var onSolidEl = host.querySelector('[data-palette-on-solid]');
      var statusEl = host.querySelector('[data-palette-status]');

      var activeSeat = resolveActivePalette(host);

      function syncSeat() {
        var spec = PALETTE_SPECS[activeSeat] || PALETTE_SPECS.violet;
        seatBtns.forEach(function syncBtn(btn) {
          btn.setAttribute('aria-pressed', btn.getAttribute('data-palette-option') === activeSeat ? 'true' : 'false');
        });
        if (roleEl) roleEl.textContent = spec.name + ' (' + spec.hue + ') · ' + spec.role;
        if (focusEl) focusEl.textContent = 'Dark ' + spec.focusDark + ' | Light ' + spec.focusLight;
        if (solidEl) solidEl.textContent = 'Dark ' + spec.solidDark + ' | Light ' + spec.solidLight;
        if (onSolidEl) onSolidEl.textContent = 'Dark ' + spec.onSolidDark + ' | Light ' + spec.onSolidLight;
        if (statusEl) {
          statusEl.textContent = 'Active palette: ' + spec.name + ' (data-palette="' + activeSeat + '")';
        }
      }

      seatBtns.forEach(function wireSeat(btn) {
        on(btn, 'click', function handleSeatClick() {
          activeSeat = btn.getAttribute('data-palette-option') || 'violet';
          host.setAttribute('data-palette', activeSeat);
          syncSeat();
        });
      });

      observePaletteChanges(host, function handleExternalSeatPalette() {
        activeSeat = resolveActivePalette(host);
        syncSeat();
      });

      syncSeat();
    });

    // 3. Announcement Ribbon
    selectMatching('[data-vi-announcement]').forEach(function bindAnnouncement(host) {
      if (host._viSbAnnounceBound) return;
      host._viSbAnnounceBound = true;
      cleanups.push(function unbindAnnouncement() { host._viSbAnnounceBound = false; });

      var ribbon = host.querySelector('[data-announcement-bar]');
      var restoreBar = host.querySelector('[data-announcement-restore-bar]');
      var dismissBtn = host.querySelector('[data-announcement-dismiss]');
      var restoreBtn = host.querySelector('[data-announcement-restore]');
      var statusEl = host.querySelector('[data-announcement-status]');

      function setDismissed(dismissed) {
        if (ribbon) ribbon.hidden = dismissed;
        if (restoreBar) restoreBar.hidden = !dismissed;
        if (statusEl) {
          statusEl.textContent = dismissed
            ? 'Announcement banner dismissed cleanly'
            : 'Announcement ribbon visible';
        }
      }

      on(dismissBtn, 'click', function handleDismiss() {
        setDismissed(true);
        if (restoreBtn && typeof restoreBtn.focus === 'function') restoreBtn.focus();
      });

      on(restoreBtn, 'click', function handleRestore() {
        setDismissed(false);
        if (dismissBtn && typeof dismissBtn.focus === 'function') dismissBtn.focus();
      });

      setDismissed(false);
    });

    // 4. Split Feature Showcase
    selectMatching('[data-vi-split-showcase]').forEach(function bindShowcase(host) {
      if (host._viSbShowcaseBound) return;
      host._viSbShowcaseBound = true;
      cleanups.push(function unbindShowcase() { host._viSbShowcaseBound = false; });

      var tabList = host.querySelector('[role="tablist"]');
      var tabs = Array.prototype.slice.call(host.querySelectorAll('[data-showcase-tab]'));
      var panels = Array.prototype.slice.call(host.querySelectorAll('[data-showcase-panel]'));
      var statusEl = host.querySelector('[data-showcase-status]');

      var activeTab = 'ledger';

      function syncTabs(focusActive) {
        tabs.forEach(function syncTab(btn) {
          var isSelected = btn.getAttribute('data-showcase-tab') === activeTab;
          btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
          btn.setAttribute('tabindex', isSelected ? '0' : '-1');
          if (isSelected && focusActive && typeof btn.focus === 'function') btn.focus();
        });
        panels.forEach(function syncPanel(panel) {
          var isMatch = panel.getAttribute('data-showcase-panel') === activeTab;
          panel.hidden = !isMatch;
          if (isMatch && tabs.length) {
            var ownerTab = tabs.find(function findTab(t) {
              return t.getAttribute('data-showcase-tab') === activeTab;
            });
            if (ownerTab && ownerTab.id) panel.setAttribute('aria-labelledby', ownerTab.id);
          }
        });
        if (statusEl) {
          statusEl.textContent = activeTab === 'rules'
            ? 'Viewing boundary integrity rules'
            : 'Viewing token-budgeted packet ledger';
        }
      }

      tabs.forEach(function wireTab(btn) {
        on(btn, 'click', function handleTabClick() {
          activeTab = btn.getAttribute('data-showcase-tab') || 'ledger';
          syncTabs(false);
        });
      });

      on(tabList, 'keydown', function handleTabKeydown(ev) {
        if (!tabs.length) return;
        if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
        ev.preventDefault();
        var idx = tabs.findIndex(function findActive(t) {
          return t.getAttribute('data-showcase-tab') === activeTab;
        });
        var delta = ev.key === 'ArrowRight' ? 1 : -1;
        var next = (Math.max(idx, 0) + delta + tabs.length) % tabs.length;
        activeTab = tabs[next].getAttribute('data-showcase-tab') || 'ledger';
        syncTabs(true);
      });

      syncTabs(false);
    });

    // 5. FAQ Disclosure List
    selectMatching('[data-vi-faq-list]').forEach(function bindFaq(host) {
      if (host._viSbFaqBound) return;
      host._viSbFaqBound = true;
      cleanups.push(function unbindFaq() { host._viSbFaqBound = false; });

      var items = Array.prototype.slice.call(host.querySelectorAll('details[data-faq-item]'));
      var expandBtn = host.querySelector('[data-faq-expand-all]');
      var collapseBtn = host.querySelector('[data-faq-collapse-all]');
      var countEl = host.querySelector('[data-faq-count]');

      function syncCount() {
        var openCount = items.filter(function isOpen(d) { return Boolean(d.open); }).length;
        if (countEl) {
          countEl.textContent = openCount + ' of ' + items.length + ' expanded';
        }
      }

      on(expandBtn, 'click', function handleExpandAll() {
        items.forEach(function openAll(d) { d.open = true; });
        syncCount();
      });

      on(collapseBtn, 'click', function handleCollapseAll() {
        items.forEach(function closeAll(d) { d.open = false; });
        syncCount();
      });

      items.forEach(function wireToggle(d) {
        on(d, 'toggle', syncCount);
      });

      syncCount();
    });

    return {
      destroy: function destroySiteBlocks() {
        for (var i = 0; i < cleanups.length; i += 1) cleanups[i]();
        cleanups.length = 0;
      },
    };
  }

  function mount(container) {
    var handle = initSiteBlocks(container);
    return function unmountSiteBlocks() {
      if (handle && typeof handle.destroy === 'function') handle.destroy();
    };
  }

  return {
    initSiteBlocks: initSiteBlocks,
    mount: mount,
  };
});
