(function () {
  "use strict";

  var SDK = window.__HERMES_PLUGIN_SDK__;
  if (!SDK) return;

  var React = SDK.React;
  var h = React.createElement;
  var useState = SDK.hooks.useState;
  var useEffect = SDK.hooks.useEffect;
  var useMemo = SDK.hooks.useMemo;
  var useCallback = SDK.hooks.useCallback;
  var useRef = SDK.hooks.useRef;
  var Card = SDK.components.Card;
  var CardHeader = SDK.components.CardHeader;
  var CardTitle = SDK.components.CardTitle;
  var CardContent = SDK.components.CardContent;
  var Badge = SDK.components.Badge;
  var cn = SDK.utils.cn;

  var API_BASE = "/api/plugins/hermes-analytics";

  function fetchAPI(path) {
    return (SDK.fetchJSON || function (u) {
      return fetch(u).then(function (r) { return r.json(); });
    })(API_BASE + path);
  }

  // ── Utility functions ──

  function formatNumber(n) {
    if (n === null || n === undefined) return "0";
    if (n >= 1e9) return (n / 1e9).toFixed(1) + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
    return String(Math.round(n));
  }

  function formatCost(n) {
    if (!n || n === 0) return "$0.00";
    if (n < 0.01) return "<$0.01";
    return "$" + n.toFixed(2);
  }

  function timeAgo(ts) {
    if (!ts) return "—";
    var secs = Math.floor(Date.now() / 1000 - ts);
    if (secs < 60) return secs + "s ago";
    if (secs < 3600) return Math.floor(secs / 60) + "m ago";
    if (secs < 86400) return Math.floor(secs / 3600) + "h ago";
    return Math.floor(secs / 86400) + "d ago";
  }

  function formatDate(ts) {
    if (!ts) return "—";
    return new Date(ts * 1000).toLocaleDateString("en-US", {
      month: "short", day: "numeric", year: "numeric"
    });
  }

  function formatDateTime(ts) {
    if (!ts) return "—";
    return new Date(ts * 1000).toLocaleString("en-US", {
      month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
    });
  }

  // ── Color palette ──
  var COLORS = [
    "var(--color-primary, #14b8a6)",
    "var(--color-accent, #3b82f6)",
    "#a855f7",
    "#f59e0b",
    "#ef4444",
    "#10b981",
    "#ec4899",
    "#6366f1",
    "#84cc16",
    "#06b6d4"
  ];

  // ── Stat Card ──
  function StatCard(props) {
    return h("div", {
      className: "hermes-analytics-stat-card"
    },
      h("div", { className: "hermes-analytics-stat-label" }, props.label),
      h("div", { className: "hermes-analytics-stat-value" }, props.value),
      props.sub ? h("div", { className: "hermes-analytics-stat-sub" }, props.sub) : null
    );
  }

  // ── Activity Heatmap (GitHub-style) ──
  function ActivityHeatmap(props) {
    var data = props.data;
    if (!data || !data.days || data.days.length === 0) {
      return h("div", { className: "text-sm text-muted-foreground" }, "No activity data");
    }

    var dayMap = {};
    var maxCount = 1;
    data.days.forEach(function (d) {
      dayMap[d.day] = d;
      if (d.count > maxCount) maxCount = d.count;
    });

    // Build 26 weeks of cells
    var weeks = 26;
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var cells = [];
    var startDate = new Date(today);
    startDate.setDate(startDate.getDate() - (weeks * 7 - 1) - startDate.getDay());

    var monthLabels = [];
    var lastMonth = -1;

    for (var w = 0; w < weeks; w++) {
      var weekCells = [];
      for (var d = 0; d < 7; d++) {
        var cellDate = new Date(startDate);
        cellDate.setDate(startDate.getDate() + w * 7 + d);
        if (cellDate > today) {
          weekCells.push(null);
          continue;
        }
        var dateStr = cellDate.toISOString().split("T")[0];
        var entry = dayMap[dateStr];
        var count = entry ? entry.count : 0;
        var intensity = count === 0 ? 0 : Math.min(4, Math.ceil((count / maxCount) * 4));

        if (cellDate.getMonth() !== lastMonth && d === 0) {
          monthLabels.push({
            week: w,
            label: cellDate.toLocaleDateString("en-US", { month: "short" })
          });
          lastMonth = cellDate.getMonth();
        }

        weekCells.push({
          date: dateStr,
          count: count,
          intensity: intensity,
          tokens: entry ? entry.tokens : 0,
          messages: entry ? entry.messages : 0
        });
      }
      cells.push(weekCells);
    }

    var cellSize = 13;
    var cellGap = 3;
    var leftPad = 28;
    var topPad = 18;
    var svgW = leftPad + weeks * (cellSize + cellGap);
    var svgH = topPad + 7 * (cellSize + cellGap);
    var dayLabels = ["", "Mon", "", "Wed", "", "Fri", ""];

    var hoveredRef = useRef(null);
    var tooltipState = useState(null);
    var tooltip = tooltipState[0];
    var setTooltip = tooltipState[1];

    var rects = [];
    cells.forEach(function (week, wi) {
      week.forEach(function (cell, di) {
        if (!cell) return;
        rects.push(
          h("rect", {
            key: cell.date,
            x: leftPad + wi * (cellSize + cellGap),
            y: topPad + di * (cellSize + cellGap),
            width: cellSize,
            height: cellSize,
            rx: 2,
            className: "hermes-analytics-heatmap-cell hermes-analytics-heatmap-l" + cell.intensity,
            onMouseEnter: function (e) {
              setTooltip({
                date: cell.date,
                count: cell.count,
                tokens: cell.tokens,
                messages: cell.messages,
                x: e.clientX,
                y: e.clientY
              });
            },
            onMouseLeave: function () { setTooltip(null); }
          })
        );
      });
    });

    return h("div", { className: "hermes-analytics-heatmap-container", style: { position: "relative" } },
      h("svg", {
        width: svgW,
        height: svgH,
        className: "hermes-analytics-heatmap-svg",
        style: { maxWidth: "100%", height: "auto" }
      },
        dayLabels.map(function (label, i) {
          if (!label) return null;
          return h("text", {
            key: "day-" + i,
            x: leftPad - 6,
            y: topPad + i * (cellSize + cellGap) + cellSize - 2,
            className: "hermes-analytics-heatmap-label",
            textAnchor: "end"
          }, label);
        }),
        monthLabels.map(function (m) {
          return h("text", {
            key: "month-" + m.week,
            x: leftPad + m.week * (cellSize + cellGap),
            y: topPad - 5,
            className: "hermes-analytics-heatmap-label"
          }, m.label);
        }),
        rects
      ),
      tooltip ? h("div", {
        className: "hermes-analytics-tooltip",
        style: {
          position: "fixed",
          left: tooltip.x + 12 + "px",
          top: tooltip.y - 40 + "px",
          zIndex: 9999
        }
      },
        h("strong", null, tooltip.date),
        h("br"),
        tooltip.count + " sessions, " + formatNumber(tooltip.tokens) + " tokens"
      ) : null
    );
  }

  // ── SVG Donut Chart ──
  function DonutChart(props) {
    var data = props.data || [];
    if (data.length === 0) {
      return h("div", { className: "text-sm text-muted-foreground" }, "No data");
    }

    var total = data.reduce(function (sum, d) { return sum + d.value; }, 0);
    if (total === 0) return h("div", { className: "text-sm text-muted-foreground" }, "No data");

    var size = props.size || 180;
    var cx = size / 2;
    var cy = size / 2;
    var outerR = size / 2 - 4;
    var innerR = outerR * 0.6;

    var paths = [];
    var angle = -Math.PI / 2;
    data.forEach(function (d, i) {
      var pct = d.value / total;
      var sweep = pct * Math.PI * 2;
      if (pct < 0.005) return;

      var x1o = cx + outerR * Math.cos(angle);
      var y1o = cy + outerR * Math.sin(angle);
      var x2o = cx + outerR * Math.cos(angle + sweep);
      var y2o = cy + outerR * Math.sin(angle + sweep);
      var x1i = cx + innerR * Math.cos(angle + sweep);
      var y1i = cy + innerR * Math.sin(angle + sweep);
      var x2i = cx + innerR * Math.cos(angle);
      var y2i = cy + innerR * Math.sin(angle);
      var largeArc = sweep > Math.PI ? 1 : 0;

      var pathD = [
        "M", x1o, y1o,
        "A", outerR, outerR, 0, largeArc, 1, x2o, y2o,
        "L", x1i, y1i,
        "A", innerR, innerR, 0, largeArc, 0, x2i, y2i,
        "Z"
      ].join(" ");

      paths.push(h("path", {
        key: i,
        d: pathD,
        fill: COLORS[i % COLORS.length],
        opacity: 0.85,
        className: "hermes-analytics-donut-segment"
      }));

      angle += sweep;
    });

    return h("div", { className: "hermes-analytics-donut-wrap" },
      h("svg", { width: size, height: size, viewBox: "0 0 " + size + " " + size },
        paths,
        h("text", {
          x: cx, y: cy - 6,
          textAnchor: "middle",
          className: "hermes-analytics-donut-center-value"
        }, formatNumber(total)),
        h("text", {
          x: cx, y: cy + 12,
          textAnchor: "middle",
          className: "hermes-analytics-donut-center-label"
        }, props.centerLabel || "total")
      ),
      h("div", { className: "hermes-analytics-donut-legend" },
        data.slice(0, 8).map(function (d, i) {
          return h("div", { key: i, className: "hermes-analytics-legend-item" },
            h("span", {
              className: "hermes-analytics-legend-dot",
              style: { background: COLORS[i % COLORS.length] }
            }),
            h("span", { className: "hermes-analytics-legend-label" },
              (d.label.length > 20 ? d.label.substring(0, 20) + "..." : d.label)
            ),
            h("span", { className: "hermes-analytics-legend-value" },
              formatNumber(d.value) + " (" + Math.round(d.value / total * 100) + "%)"
            )
          );
        })
      )
    );
  }

  // ── SVG Line/Area Chart ──
  function AreaChart(props) {
    var data = props.data || [];
    var series = props.series || [];
    if (data.length === 0) {
      return h("div", { className: "text-sm text-muted-foreground" }, "No data");
    }

    var width = props.width || 600;
    var height = props.height || 200;
    var padL = 55;
    var padR = 16;
    var padT = 12;
    var padB = 32;
    var chartW = width - padL - padR;
    var chartH = height - padT - padB;

    // Compute max across all series
    var maxVal = 0;
    data.forEach(function (d) {
      series.forEach(function (s) {
        var v = d[s.key] || 0;
        if (v > maxVal) maxVal = v;
      });
    });
    if (maxVal === 0) maxVal = 1;

    var xScale = function (i) { return padL + (i / Math.max(1, data.length - 1)) * chartW; };
    var yScale = function (v) { return padT + chartH - (v / maxVal) * chartH; };

    var elements = [];

    // Grid lines
    var gridLines = 4;
    for (var g = 0; g <= gridLines; g++) {
      var gy = padT + (g / gridLines) * chartH;
      var gVal = maxVal * (1 - g / gridLines);
      elements.push(
        h("line", {
          key: "grid-" + g,
          x1: padL, y1: gy, x2: width - padR, y2: gy,
          className: "hermes-analytics-chart-grid"
        }),
        h("text", {
          key: "gridlabel-" + g,
          x: padL - 8, y: gy + 4,
          textAnchor: "end",
          className: "hermes-analytics-chart-axis-label"
        }, formatNumber(gVal))
      );
    }

    // X-axis labels
    var labelStep = Math.max(1, Math.floor(data.length / 6));
    data.forEach(function (d, i) {
      if (i % labelStep !== 0 && i !== data.length - 1) return;
      var label = d.day ? d.day.substring(5) : String(i);
      elements.push(
        h("text", {
          key: "xlabel-" + i,
          x: xScale(i), y: height - 4,
          textAnchor: "middle",
          className: "hermes-analytics-chart-axis-label"
        }, label)
      );
    });

    // Draw series
    series.forEach(function (s, si) {
      var points = data.map(function (d, i) {
        return xScale(i) + "," + yScale(d[s.key] || 0);
      });

      // Area
      var areaPath = "M " + xScale(0) + "," + (padT + chartH) + " L " +
        points.join(" L ") + " L " + xScale(data.length - 1) + "," + (padT + chartH) + " Z";
      elements.push(
        h("path", {
          key: "area-" + si,
          d: areaPath,
          fill: COLORS[si % COLORS.length],
          opacity: 0.12,
        })
      );

      // Line
      elements.push(
        h("polyline", {
          key: "line-" + si,
          points: points.join(" "),
          fill: "none",
          stroke: COLORS[si % COLORS.length],
          strokeWidth: 2,
          opacity: 0.85,
          className: "hermes-analytics-chart-line"
        })
      );

      // Dots on line
      data.forEach(function (d, i) {
        if (data.length > 30 && i % Math.ceil(data.length / 20) !== 0) return;
        elements.push(
          h("circle", {
            key: "dot-" + si + "-" + i,
            cx: xScale(i),
            cy: yScale(d[s.key] || 0),
            r: 3,
            fill: COLORS[si % COLORS.length],
            opacity: 0.9
          })
        );
      });
    });

    // Legend
    var legend = h("div", { className: "hermes-analytics-chart-legend" },
      series.map(function (s, si) {
        return h("span", { key: si, className: "hermes-analytics-legend-item" },
          h("span", {
            className: "hermes-analytics-legend-dot",
            style: { background: COLORS[si % COLORS.length] }
          }),
          s.label
        );
      })
    );

    return h("div", null,
      h("svg", {
        width: "100%",
        height: height,
        viewBox: "0 0 " + width + " " + height,
        preserveAspectRatio: "xMidYMid meet",
        className: "hermes-analytics-chart-svg"
      }, elements),
      legend
    );
  }

  // ── Bar Chart (Hourly Distribution) ──
  function BarChart(props) {
    var data = props.data || [];
    if (data.length === 0) {
      return h("div", { className: "text-sm text-muted-foreground" }, "No data");
    }

    var width = props.width || 500;
    var height = props.height || 160;
    var padL = 35;
    var padR = 8;
    var padT = 8;
    var padB = 28;
    var chartW = width - padL - padR;
    var chartH = height - padT - padB;

    var maxVal = Math.max.apply(null, data.map(function (d) { return d.count; }));
    if (maxVal === 0) maxVal = 1;

    var barW = Math.max(4, (chartW / data.length) - 2);

    var elements = [];

    data.forEach(function (d, i) {
      var barH = (d.count / maxVal) * chartH;
      var x = padL + (i / data.length) * chartW + 1;
      elements.push(
        h("rect", {
          key: "bar-" + i,
          x: x,
          y: padT + chartH - barH,
          width: barW,
          height: barH,
          rx: 2,
          fill: "var(--color-primary, #14b8a6)",
          opacity: 0.7,
          className: "hermes-analytics-bar"
        })
      );
      if (i % 3 === 0) {
        elements.push(
          h("text", {
            key: "blabel-" + i,
            x: x + barW / 2,
            y: height - 6,
            textAnchor: "middle",
            className: "hermes-analytics-chart-axis-label"
          }, String(d.hour) + "h")
        );
      }
    });

    return h("svg", {
      width: "100%",
      height: height,
      viewBox: "0 0 " + width + " " + height,
      preserveAspectRatio: "xMidYMid meet",
    }, elements);
  }

  // ── Sessions Table ──
  function SessionsTable(props) {
    var sessions = props.sessions || [];
    if (sessions.length === 0) {
      return h("div", { className: "text-sm text-muted-foreground p-4" }, "No sessions found");
    }

    return h("div", { className: "hermes-analytics-table-wrap" },
      h("table", { className: "hermes-analytics-table" },
        h("thead", null,
          h("tr", null,
            h("th", null, "Title / ID"),
            h("th", null, "Source"),
            h("th", null, "Model"),
            h("th", { className: "text-right" }, "Messages"),
            h("th", { className: "text-right" }, "Tokens"),
            h("th", { className: "text-right" }, "Cost"),
            h("th", null, "Started")
          )
        ),
        h("tbody", null,
          sessions.map(function (s) {
            var totalTokens = (s.input_tokens || 0) + (s.output_tokens || 0);
            var cost = s.estimated_cost_usd || s.actual_cost_usd || 0;
            var displayTitle = s.title || (s.id ? s.id.substring(0, 12) + "..." : "—");
            var modelShort = s.model ? (s.model.length > 25 ? s.model.substring(0, 25) + "..." : s.model) : "—";

            return h("tr", { key: s.id },
              h("td", { className: "hermes-analytics-session-title" }, displayTitle),
              h("td", null, h(Badge, { variant: "secondary", className: "text-xs" }, s.source || "—")),
              h("td", { className: "hermes-analytics-model-cell" }, modelShort),
              h("td", { className: "text-right tabular-nums" }, formatNumber(s.message_count || 0)),
              h("td", { className: "text-right tabular-nums" }, formatNumber(totalTokens)),
              h("td", { className: "text-right tabular-nums" }, formatCost(cost)),
              h("td", { className: "hermes-analytics-time-cell" }, timeAgo(s.started_at))
            );
          })
        )
      )
    );
  }

  // ── Tab Buttons ──
  function TabBar(props) {
    return h("div", { className: "hermes-analytics-tab-bar" },
      props.tabs.map(function (tab) {
        return h("button", {
          key: tab.id,
          className: cn(
            "hermes-analytics-tab-btn",
            props.active === tab.id && "hermes-analytics-tab-active"
          ),
          onClick: function () { props.onChange(tab.id); }
        }, tab.label);
      })
    );
  }

  // ── Main Analytics Page ──
  function AnalyticsPage() {
    var overviewState = useState(null);
    var overview = overviewState[0];
    var setOverview = overviewState[1];

    var heatmapState = useState(null);
    var heatmap = heatmapState[0];
    var setHeatmap = heatmapState[1];

    var modelsState = useState(null);
    var models = modelsState[0];
    var setModels = modelsState[1];

    var sourcesState = useState(null);
    var sources = sourcesState[0];
    var setSources = sourcesState[1];

    var tokenTimelineState = useState(null);
    var tokenTimeline = tokenTimelineState[0];
    var setTokenTimeline = tokenTimelineState[1];

    var costTimelineState = useState(null);
    var costTimeline = costTimelineState[0];
    var setCostTimeline = costTimelineState[1];

    var sessionsState = useState(null);
    var sessions = sessionsState[0];
    var setSessions = sessionsState[1];

    var hourlyState = useState(null);
    var hourly = hourlyState[0];
    var setHourly = hourlyState[1];

    var loadingState = useState(true);
    var loading = loadingState[0];
    var setLoading = loadingState[1];

    var errorState = useState(null);
    var error = errorState[0];
    var setError = errorState[1];

    var tabState = useState("overview");
    var activeTab = tabState[0];
    var setActiveTab = tabState[1];

    useEffect(function () {
      setLoading(true);
      setError(null);
      Promise.all([
        fetchAPI("/overview").catch(function () { return null; }),
        fetchAPI("/activity-heatmap").catch(function () { return null; }),
        fetchAPI("/model-usage").catch(function () { return null; }),
        fetchAPI("/source-breakdown").catch(function () { return null; }),
        fetchAPI("/token-timeline").catch(function () { return null; }),
        fetchAPI("/cost-timeline").catch(function () { return null; }),
        fetchAPI("/recent-sessions?limit=50").catch(function () { return null; }),
        fetchAPI("/hourly-distribution").catch(function () { return null; })
      ]).then(function (results) {
        setOverview(results[0]);
        setHeatmap(results[1]);
        setModels(results[2]);
        setSources(results[3]);
        setTokenTimeline(results[4]);
        setCostTimeline(results[5]);
        setSessions(results[6]);
        setHourly(results[7]);
        setLoading(false);
      }).catch(function (err) {
        setError(err.message || "Failed to load analytics");
        setLoading(false);
      });
    }, []);

    if (loading) {
      return h("div", { className: "hermes-analytics-loading" },
        h("div", { className: "hermes-analytics-spinner" }),
        h("p", { className: "text-muted-foreground mt-3" }, "Loading analytics...")
      );
    }

    if (error) {
      return h(Card, null,
        h(CardContent, { className: "p-6" },
          h("p", { className: "text-destructive" }, "Error: " + error)
        )
      );
    }

    var totalTokens = overview
      ? (overview.total_input_tokens || 0) + (overview.total_output_tokens || 0)
      : 0;
    var totalCost = overview
      ? (overview.total_actual_cost || overview.total_estimated_cost || 0)
      : 0;

    var tabs = [
      { id: "overview", label: "Overview" },
      { id: "tokens", label: "Token Usage" },
      { id: "costs", label: "Costs" },
      { id: "sessions", label: "Sessions" }
    ];

    // ── Overview Tab ──
    function renderOverview() {
      return h("div", { className: "hermes-analytics-grid" },
        // Stats row
        h("div", { className: "hermes-analytics-stats-row" },
          h(StatCard, { label: "Total Sessions", value: formatNumber(overview ? overview.total_sessions : 0), sub: overview ? "across " + overview.unique_sources + " sources" : "" }),
          h(StatCard, { label: "Total Messages", value: formatNumber(overview ? overview.total_messages : 0), sub: overview ? formatNumber(overview.avg_messages_per_session) + " avg/session" : "" }),
          h(StatCard, { label: "Total Tokens", value: formatNumber(totalTokens), sub: overview ? formatNumber(overview.total_reasoning_tokens) + " reasoning" : "" }),
          h(StatCard, { label: "Est. Cost", value: formatCost(totalCost), sub: overview ? overview.unique_models + " models used" : "" })
        ),

        // Activity Heatmap
        h(Card, { className: "hermes-analytics-full-width" },
          h(CardHeader, { className: "pb-2" },
            h(CardTitle, { className: "text-sm font-medium" }, "Session Activity")
          ),
          h(CardContent, null,
            h(ActivityHeatmap, { data: heatmap })
          )
        ),

        // Row: Model Usage + Source Breakdown
        h("div", { className: "hermes-analytics-two-col" },
          h(Card, null,
            h(CardHeader, { className: "pb-2" },
              h(CardTitle, { className: "text-sm font-medium" }, "Model Usage")
            ),
            h(CardContent, null,
              h(DonutChart, {
                data: models && models.models ? models.models.map(function (m) {
                  return { label: m.model, value: m.total_tokens };
                }) : [],
                centerLabel: "tokens",
                size: 180
              })
            )
          ),
          h(Card, null,
            h(CardHeader, { className: "pb-2" },
              h(CardTitle, { className: "text-sm font-medium" }, "Source Breakdown")
            ),
            h(CardContent, null,
              h(DonutChart, {
                data: sources && sources.sources ? sources.sources.map(function (s) {
                  return { label: s.source, value: s.session_count };
                }) : [],
                centerLabel: "sessions",
                size: 180
              })
            )
          )
        ),

        // Hourly Distribution
        h(Card, { className: "hermes-analytics-full-width" },
          h(CardHeader, { className: "pb-2" },
            h(CardTitle, { className: "text-sm font-medium" }, "Activity by Hour (UTC)")
          ),
          h(CardContent, null,
            h(BarChart, {
              data: hourly && hourly.hours ? hourly.hours : [],
              width: 600,
              height: 140
            })
          )
        )
      );
    }

    // ── Tokens Tab ──
    function renderTokens() {
      return h("div", { className: "hermes-analytics-grid" },
        h("div", { className: "hermes-analytics-stats-row" },
          h(StatCard, { label: "Input Tokens", value: formatNumber(overview ? overview.total_input_tokens : 0) }),
          h(StatCard, { label: "Output Tokens", value: formatNumber(overview ? overview.total_output_tokens : 0) }),
          h(StatCard, { label: "Reasoning Tokens", value: formatNumber(overview ? overview.total_reasoning_tokens : 0) }),
          h(StatCard, { label: "Cache Read", value: formatNumber(overview ? overview.total_cache_read_tokens : 0) })
        ),
        h(Card, { className: "hermes-analytics-full-width" },
          h(CardHeader, { className: "pb-2" },
            h(CardTitle, { className: "text-sm font-medium" }, "Daily Token Usage (90 days)")
          ),
          h(CardContent, null,
            h(AreaChart, {
              data: tokenTimeline && tokenTimeline.timeline ? tokenTimeline.timeline : [],
              series: [
                { key: "input_tokens", label: "Input" },
                { key: "output_tokens", label: "Output" },
                { key: "reasoning_tokens", label: "Reasoning" }
              ],
              width: 700,
              height: 220
            })
          )
        ),
        h(Card, { className: "hermes-analytics-full-width" },
          h(CardHeader, { className: "pb-2" },
            h(CardTitle, { className: "text-sm font-medium" }, "Model Token Breakdown")
          ),
          h(CardContent, null,
            models && models.models ? h("div", { className: "hermes-analytics-model-breakdown" },
              models.models.map(function (m, i) {
                var total = m.input_tokens + m.output_tokens;
                var pct = totalTokens > 0 ? Math.round(total / totalTokens * 100) : 0;
                return h("div", { key: i, className: "hermes-analytics-model-row" },
                  h("div", { className: "hermes-analytics-model-info" },
                    h("span", {
                      className: "hermes-analytics-legend-dot",
                      style: { background: COLORS[i % COLORS.length] }
                    }),
                    h("span", { className: "hermes-analytics-model-name" },
                      m.model.length > 35 ? m.model.substring(0, 35) + "..." : m.model
                    )
                  ),
                  h("div", { className: "hermes-analytics-model-bar-wrap" },
                    h("div", {
                      className: "hermes-analytics-model-bar",
                      style: {
                        width: pct + "%",
                        background: COLORS[i % COLORS.length],
                        opacity: 0.7
                      }
                    })
                  ),
                  h("span", { className: "hermes-analytics-model-pct tabular-nums" },
                    formatNumber(total) + " (" + pct + "%)"
                  )
                );
              })
            ) : h("div", { className: "text-sm text-muted-foreground" }, "No data")
          )
        )
      );
    }

    // ── Costs Tab ──
    function renderCosts() {
      return h("div", { className: "hermes-analytics-grid" },
        h("div", { className: "hermes-analytics-stats-row" },
          h(StatCard, { label: "Total Estimated Cost", value: formatCost(overview ? overview.total_estimated_cost : 0) }),
          h(StatCard, { label: "Total Actual Cost", value: formatCost(overview ? overview.total_actual_cost : 0) }),
          h(StatCard, { label: "Avg Cost/Session", value: formatCost(overview && overview.total_sessions > 0 ? totalCost / overview.total_sessions : 0) }),
          h(StatCard, { label: "Cost/1K Tokens", value: formatCost(totalTokens > 0 ? (totalCost / totalTokens) * 1000 : 0) })
        ),
        h(Card, { className: "hermes-analytics-full-width" },
          h(CardHeader, { className: "pb-2" },
            h(CardTitle, { className: "text-sm font-medium" }, "Daily Cost (90 days)")
          ),
          h(CardContent, null,
            h(AreaChart, {
              data: costTimeline && costTimeline.timeline ? costTimeline.timeline : [],
              series: [
                { key: "estimated_cost", label: "Estimated Cost" }
              ],
              width: 700,
              height: 220
            })
          )
        ),
        h(Card, { className: "hermes-analytics-full-width" },
          h(CardHeader, { className: "pb-2" },
            h(CardTitle, { className: "text-sm font-medium" }, "Cost by Model")
          ),
          h(CardContent, null,
            h(DonutChart, {
              data: models && models.models ? models.models.filter(function (m) {
                return m.estimated_cost > 0;
              }).map(function (m) {
                return { label: m.model, value: m.estimated_cost };
              }) : [],
              centerLabel: "cost",
              size: 200
            })
          )
        )
      );
    }

    // ── Sessions Tab ──
    function renderSessions() {
      return h("div", { className: "hermes-analytics-grid" },
        h(Card, { className: "hermes-analytics-full-width" },
          h(CardHeader, { className: "pb-2" },
            h(CardTitle, { className: "text-sm font-medium" },
              "Recent Sessions (" + (sessions && sessions.sessions ? sessions.sessions.length : 0) + ")"
            )
          ),
          h(CardContent, { className: "p-0" },
            h(SessionsTable, { sessions: sessions ? sessions.sessions : [] })
          )
        )
      );
    }

    var tabContent;
    switch (activeTab) {
      case "tokens": tabContent = renderTokens(); break;
      case "costs": tabContent = renderCosts(); break;
      case "sessions": tabContent = renderSessions(); break;
      default: tabContent = renderOverview();
    }

    return h("div", { className: "hermes-analytics-root" },
      h("div", { className: "hermes-analytics-header" },
        h("div", null,
          h("h2", { className: "hermes-analytics-title" }, "Analytics"),
          h("p", { className: "text-sm text-muted-foreground" },
            overview
              ? "Tracking " + formatNumber(overview.total_sessions) + " sessions since " + formatDate(overview.first_session_at)
              : "Loading..."
          )
        ),
        h(TabBar, { tabs: tabs, active: activeTab, onChange: setActiveTab })
      ),
      tabContent
    );
  }

  // Register plugin
  window.__HERMES_PLUGINS__.register("hermes-analytics", AnalyticsPage);
})();
