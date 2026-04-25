(function () {
  "use strict";

  const SDK = window.__HERMES_PLUGIN_SDK__;
  const PLUGINS = window.__HERMES_PLUGINS__;
  if (!SDK || !PLUGINS || !PLUGINS.registerSlot) return;

  const React = SDK.React;
  const h = React.createElement;
  const NAME = "synthwave-nav";

  /* ── SVG icon paths (Lucide icons) ── */
  const ICONS = {
    Activity: "M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2",
    Layers: "M12 2 2 7l10 5 10-5-10-5ZM2 17l10 5 10-5M2 12l10 5 10-5",
    BarChart3: "M3 3v16a2 2 0 0 0 2 2h16M7 16v-3M11 16V9M15 16v-5M19 16v-8",
    FileText: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8",
    Clock: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM12 6v6l4 2",
    Zap: "M13 2 3 14h9l-1 8 10-12h-9l1-8Z",
    Settings: "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
    Key: "M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1h1a1 1 0 0 0 1-1v-1h1a1 1 0 0 0 .707-.293l.707-.707a6.5 6.5 0 1 0-3-3ZM16.5 5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z",
    Puzzle: "M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.611a2.404 2.404 0 0 1-1.705.706 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.315 8.685a.98.98 0 0 1 .837-.276c.47.07.802.48.968.925a2.501 2.501 0 1 0 3.214-3.214c-.446-.166-.855-.497-.925-.968a.979.979 0 0 1 .276-.837l1.611-1.611a2.404 2.404 0 0 1 1.704-.706c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.969a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z"
  };

  function Icon({ path, size }) {
    size = size || 18;
    return h("svg", {
      width: size, height: size, viewBox: "0 0 24 24",
      fill: "none", stroke: "currentColor", strokeWidth: 2,
      strokeLinecap: "round", strokeLinejoin: "round"
    }, h("path", { d: path }));
  }

  /* ── Navigation items ── */
  const NAV_ITEMS = [
    { path: "/",         label: "Status",    icon: "Activity" },
    { path: "/sessions", label: "Sessions",  icon: "Layers" },
    { path: "/analytics",label: "Analytics", icon: "BarChart3" },
    { path: "/logs",     label: "Logs",      icon: "FileText" },
    { path: "/cron",     label: "Cron",      icon: "Clock" },
    { path: "/skills",   label: "Skills",    icon: "Zap" },
    { path: "/config",   label: "Config",    icon: "Settings" },
    { path: "/keys",     label: "Keys",      icon: "Key" },
    { path: "/insights", label: "Insights",  icon: "BarChart3" },
  ];

  /* ── Detect plugin tabs from DOM ── */
  function getPluginTabs() {
    try {
      var links = document.querySelectorAll("header nav a");
      var extra = [];
      links.forEach(function(a) {
        var href = new URL(a.href, window.location.origin).pathname;
        var label = a.textContent.trim();
        var alreadyInNav = NAV_ITEMS.some(function(n) { return n.path === href; });
        if (!alreadyInNav && href && label) {
          extra.push({ path: href, label: label, icon: "Puzzle" });
        }
      });
      return extra;
    } catch (e) {
      return [];
    }
  }

  function NavItem({ item, isActive }) {
    return h("a", {
      href: item.path,
      className: "sw-nav-item" + (isActive ? " sw-nav-active" : ""),
      onClick: function(e) {
        e.preventDefault();
        window.history.pushState({}, "", item.path);
        window.dispatchEvent(new PopStateEvent("popstate"));
      }
    },
      h("span", { className: "sw-nav-icon" },
        h(Icon, { path: ICONS[item.icon] || ICONS.Puzzle, size: 18 })
      ),
      h("span", { className: "sw-nav-label" }, item.label)
    );
  }

  function SynthwaveNav() {
    var _s = React.useState(window.location.pathname);
    var currentPath = _s[0];
    var setCurrentPath = _s[1];

    var _p = React.useState([]);
    var pluginTabs = _p[0];
    var setPluginTabs = _p[1];

    React.useEffect(function() {
      /* Detect plugin tabs once on mount */
      setTimeout(function() {
        setPluginTabs(getPluginTabs());
      }, 500);

      function onNav() {
        setCurrentPath(window.location.pathname);
      }
      window.addEventListener("popstate", onNav);

      /* Also watch for click-based nav in SPA */
      var observer = new MutationObserver(function() {
        if (window.location.pathname !== currentPath) {
          setCurrentPath(window.location.pathname);
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });

      return function() {
        window.removeEventListener("popstate", onNav);
        observer.disconnect();
      };
    }, []);

    var allItems = NAV_ITEMS.concat(pluginTabs);

    return h("div", { className: "sw-nav-root" },
      /* Brand */
      h("div", { className: "sw-nav-brand" },
        h("div", { className: "sw-nav-brand-label" }, "SYNTHWAVE"),
        h("div", { className: "sw-nav-brand-sub" }, "HERMES AGENT")
      ),

      /* Divider */
      h("div", { className: "sw-nav-divider" }),

      /* Nav items */
      h("nav", { className: "sw-nav-list" },
        allItems.map(function(item) {
          var isActive = currentPath === item.path ||
            (item.path !== "/" && currentPath.startsWith(item.path));
          return h(NavItem, {
            key: item.path,
            item: item,
            isActive: isActive
          });
        })
      ),

      /* Footer */
      h("div", { className: "sw-nav-footer" },
        h("div", { className: "sw-nav-footer-text" }, "v1.0")
      )
    );
  }

  /* Register as a hidden tab (no visible page) */
  function HiddenPage() { return null; }
  PLUGINS.register(NAME, HiddenPage);

  /* Register sidebar slot */
  PLUGINS.registerSlot(NAME, "sidebar", SynthwaveNav);
})();
