"use strict";

(function () {
  var FULL_SLOTS = [
    { title: "First full break", usd: 100 },
    { title: "Second full break", usd: 50 },
    { title: "Third full break", usd: 25 }
  ];

  var PARTIAL_COLOURS = [
    { name: "Red", token: "--red" },
    { name: "Orange", token: "--orange" },
    { name: "Yellow", token: "--yellow" },
    { name: "Green", token: "--green" },
    { name: "Blue", token: "--blue" },
    { name: "Indigo", token: "--indigo" },
    { name: "Violet", token: "--violet" }
  ];

  var SEVERITIES = { medium: true, high: true, critical: true };

  function isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function parseInstant(value) {
    if (typeof value !== "string" || value.trim() === "") return null;
    var ms = Date.parse(value);
    if (Number.isNaN(ms)) return null;
    return ms;
  }

  function isPlaceholder(value) {
    return typeof value === "string" && /PLACEHOLDER/i.test(value);
  }

  function noteHashShape(value, label, warnings) {
    if (typeof value !== "string" || isPlaceholder(value)) return;
    if (!/^[0-9a-fA-F]{64}$/.test(value.trim())) {
      warnings.push(label + " should be 64 hexadecimal characters.");
    }
  }

  function optionalInstant(item, key) {
    if (!(key in item) || item[key] === null) return null;
    if (parseInstant(item[key]) === null) return key + " must be an ISO-8601 date or null.";
    return null;
  }

  function optionalString(item, key) {
    if (!(key in item) || item[key] === null) return null;
    if (typeof item[key] !== "string") return key + " must be a string or null.";
    return null;
  }

  function requireText(item, key) {
    if (typeof item[key] !== "string" || item[key].trim() === "") {
      return key + " must be a non-empty string.";
    }
    return null;
  }

  function validateFull(item) {
    if (!isObject(item)) return "entry must be an object.";
    return requireText(item, "handle")
      || requireText(item, "summary")
      || optionalString(item, "method_class")
      || optionalInstant(item, "awarded_at")
      || optionalString(item, "writeup_sha256")
      || optionalString(item, "writeup_url")
      || optionalString(item, "payout_note");
  }

  function validatePartial(item) {
    if (!isObject(item)) return "entry must be an object.";
    var severity = typeof item.severity === "string" ? item.severity.trim().toLowerCase() : "";
    if (!SEVERITIES[severity]) return "severity must be medium, high, or critical.";
    return requireText(item, "handle")
      || requireText(item, "summary")
      || optionalInstant(item, "awarded_at")
      || optionalString(item, "writeup_sha256")
      || optionalString(item, "writeup_url");
  }

  function validateCitation(item) {
    if (!isObject(item)) return "entry must be an object.";
    return requireText(item, "handle")
      || requireText(item, "note")
      || optionalInstant(item, "cited_at");
  }

  function validatePending(item, index, warnings) {
    if (!isObject(item)) return "entry must be an object.";
    var problem = requireText(item, "sha256")
      || requireText(item, "status");
    if (problem) return problem;
    if (parseInstant(item.received_date) === null) return "received_date must be an ISO-8601 date.";
    noteHashShape(item.sha256, "pending_claims[" + index + "].sha256", warnings);
    return null;
  }

  function validateHash(item, index, warnings) {
    if (!isObject(item)) return "entry must be an object.";
    var problem = requireText(item, "sha256")
      || requireText(item, "status");
    if (problem) return problem;
    if (parseInstant(item.posted_at) === null) return "posted_at must be an ISO-8601 date.";
    noteHashShape(item.sha256, "hash_timestamps[" + index + "].sha256", warnings);
    return null;
  }

  function validateDownload(item, index, warnings) {
    if (!isObject(item)) return "entry must be an object.";
    var problem = requireText(item, "label")
      || requireText(item, "file")
      || requireText(item, "sha256");
    if (problem) return problem;
    noteHashShape(item.sha256, "downloads[" + index + "].sha256", warnings);
    return null;
  }

  function takeArray(data, key, max, validateItem, errors, warnings) {
    var value = data[key];
    if (!Array.isArray(value)) {
      errors.push(key + " must be an array.");
      return;
    }
    var rows = value;
    if (rows.length > max) {
      warnings.push(key + " has " + rows.length + " entries. Only the first " + max + " are shown.");
      rows = rows.slice(0, max);
    }
    var kept = [];
    rows.forEach(function (item, index) {
      var problem = validateItem(item, index, warnings);
      if (problem) warnings.push(key + "[" + index + "]: " + problem + " That entry was skipped.");
      else kept.push(item);
    });
    data[key] = kept;
  }

  function validate(data) {
    var errors = [];
    var warnings = [];
    if (!isObject(data)) {
      return {
        ok: false,
        errors: ["The file must contain a JSON object."],
        warnings: warnings,
        data: null
      };
    }
    data = JSON.parse(JSON.stringify(data));

    if (!("last_crack_date" in data) || !(data.last_crack_date === null || typeof data.last_crack_date === "string")) {
      errors.push("last_crack_date must be null or an ISO-8601 date string. Use null when there has never been a full crack.");
    } else if (data.last_crack_date !== null && parseInstant(data.last_crack_date) === null) {
      errors.push("last_crack_date is not a valid date.");
    }

    if (parseInstant(data.launch_date) === null) {
      errors.push("launch_date must be an ISO-8601 date string.");
    }

    if (typeof data.last_update !== "string" || data.last_update.trim() === "") {
      errors.push("last_update must be a non-empty string.");
    } else if (parseInstant(data.last_update) === null) {
      warnings.push("last_update is not an ISO-8601 date, so it is shown as written.");
    }

    if (typeof data.current_release !== "string" || data.current_release.trim() === "") {
      errors.push("current_release must be a non-empty string.");
    }

    takeArray(data, "full_breaks", 3, validateFull, errors, warnings);
    takeArray(data, "partial_breaks", 7, validatePartial, errors, warnings);
    takeArray(data, "citations", Infinity, validateCitation, errors, warnings);
    takeArray(data, "pending_claims", Infinity, validatePending, errors, warnings);
    takeArray(data, "hash_timestamps", Infinity, validateHash, errors, warnings);
    takeArray(data, "downloads", Infinity, validateDownload, errors, warnings);

    return {
      ok: errors.length === 0,
      errors: errors,
      warnings: warnings,
      data: errors.length === 0 ? data : null
    };
  }

  function splitElapsed(ms) {
    var safe = ms < 0 ? 0 : ms;
    var totalSeconds = Math.floor(safe / 1000);
    return {
      days: Math.floor(totalSeconds / 86400),
      hours: Math.floor((totalSeconds % 86400) / 3600),
      minutes: Math.floor((totalSeconds % 3600) / 60),
      seconds: totalSeconds % 60
    };
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function formatUtc(ms) {
    var formatted = new Intl.DateTimeFormat("en-GB", {
      timeZone: "UTC",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).format(ms);
    return formatted + " UTC";
  }

  function formatMaybeDate(value) {
    var ms = parseInstant(value);
    return ms === null ? String(value) : formatUtc(ms);
  }

  function addMonthsUtc(ms, months) {
    var date = new Date(ms);
    var year = date.getUTCFullYear();
    var monthIndex = date.getUTCMonth() + months;
    var day = date.getUTCDate();
    var stamp = new Date(Date.UTC(
      year,
      monthIndex,
      1,
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds(),
      date.getUTCMilliseconds()
    ));
    var dim = new Date(Date.UTC(stamp.getUTCFullYear(), stamp.getUTCMonth() + 1, 0)).getUTCDate();
    stamp.setUTCDate(Math.min(day, dim));
    return stamp.getTime();
  }

  function nextCheckIn(launchMs, nowMs) {
    var now = typeof nowMs === "number" ? nowMs : Date.now();
    var cursor = addMonthsUtc(launchMs, 6);
    var guard = 0;
    while (cursor <= now && guard < 80) {
      cursor = addMonthsUtc(cursor, 6);
      guard += 1;
    }
    return cursor;
  }

  function crackOrigin(data, now) {
    var nowMs = typeof now === "number" ? now : Date.now();
    var fromLaunch = data.last_crack_date === null;
    var ms = fromLaunch ? parseInstant(data.launch_date) : parseInstant(data.last_crack_date);
    return {
      ms: ms,
      source: fromLaunch ? "launch" : "last_crack",
      future: ms > nowMs
    };
  }

  function safeHref(value, base) {
    if (typeof value !== "string" || value.trim() === "") return null;
    var baseHref = base || (typeof window !== "undefined" ? window.location.href : "https://pionymous.example/");
    var url;
    try {
      url = new URL(value, baseHref);
    } catch (err) {
      return null;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return url.href;
    if (value.indexOf("//") === 0) return null;
    return value;
  }

  function phrase(parts) {
    return parts.days + " days, " + parts.hours + " hours, " + parts.minutes +
      " minutes, and " + parts.seconds + " seconds without a full crack";
  }

  function showMessages(el, title, messages) {
    el.hidden = false;
    el.replaceChildren();
    var heading = document.createElement("p");
    heading.className = "banner-title";
    heading.textContent = title;
    el.appendChild(heading);
    var list = document.createElement("ul");
    messages.forEach(function (message) {
      var li = document.createElement("li");
      li.textContent = message;
      list.appendChild(li);
    });
    el.appendChild(list);
  }

  function externalize(anchor, href, base) {
    var resolved = new URL(href, base || window.location.href);
    if (resolved.origin !== window.location.origin) {
      anchor.rel = "noopener noreferrer";
      anchor.target = "_blank";
    }
  }

  function appendText(parent, tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = text;
    parent.appendChild(node);
    return node;
  }

  function appendClaim(article, item) {
    if (!item) {
      appendText(article, "p", "claim-state", "Unclaimed");
      return;
    }
    appendText(article, "p", "claim-state", "Claimed");
    appendText(article, "p", "handle", item.handle);
    appendText(article, "p", null, item.summary);
    if (item.severity) appendText(article, "p", "severity", "Severity: " + item.severity);
    if (item.method_class) appendText(article, "p", "method", "Method: " + item.method_class);
    if (item.payout_note) appendText(article, "p", null, item.payout_note);
    if (item.awarded_at || item.cited_at) {
      var raw = item.awarded_at || item.cited_at;
      var p = document.createElement("p");
      p.appendChild(document.createTextNode("Awarded "));
      var time = document.createElement("time");
      time.dateTime = raw;
      time.textContent = formatMaybeDate(raw);
      p.appendChild(time);
      article.appendChild(p);
    }
    if (item.writeup_sha256) {
      var line = document.createElement("p");
      line.className = "hash-line";
      line.appendChild(document.createTextNode("Write-up SHA-256: "));
      var code = document.createElement("code");
      code.className = "hash";
      code.textContent = item.writeup_sha256;
      line.appendChild(code);
      article.appendChild(line);
    }
    if (item.writeup_url && !isPlaceholder(item.writeup_url)) {
      var href = safeHref(item.writeup_url);
      if (href) {
        var linkP = document.createElement("p");
        var a = document.createElement("a");
        a.href = href;
        a.textContent = "Write-up";
        externalize(a, href);
        linkP.appendChild(a);
        article.appendChild(linkP);
      }
    }
  }

  function renderFull(breaks) {
    var root = document.getElementById("full-slots");
    root.replaceChildren();
    FULL_SLOTS.forEach(function (slot, index) {
      var item = breaks[index] || null;
      var article = document.createElement("article");
      article.className = "slot slot-full " + (item ? "is-claimed" : "is-empty");
      var ribbon = document.createElement("div");
      ribbon.className = "ribbon";
      ribbon.setAttribute("aria-hidden", "true");
      article.appendChild(ribbon);
      appendText(article, "h3", null, slot.title);
      appendText(article, "p", "reward", "$" + slot.usd + " worth of BTC at payout time");
      appendText(article, "p", "cert", "ROYGBIV PDF certificate");
      appendClaim(article, item);
      root.appendChild(article);
    });
  }

  function renderPartial(breaks) {
    var root = document.getElementById("partial-slots");
    root.replaceChildren();
    PARTIAL_COLOURS.forEach(function (colour, index) {
      var item = breaks[index] || null;
      var article = document.createElement("article");
      article.className = "slot slot-partial slot-" + colour.name.toLowerCase() + " " + (item ? "is-claimed" : "is-empty");
      var swatch = document.createElement("div");
      swatch.className = "swatch";
      swatch.setAttribute("aria-hidden", "true");
      article.appendChild(swatch);
      appendText(article, "h3", null, colour.name);
      appendText(article, "p", "cert", "Certificate");
      appendClaim(article, item);
      root.appendChild(article);
    });
  }

  function renderCitations(items) {
    var root = document.getElementById("citation-list");
    root.replaceChildren();
    if (items.length === 0) {
      appendText(root, "p", "empty", "No bug-reporter citations yet.");
      return;
    }
    var list = document.createElement("ul");
    list.className = "citations";
    items.forEach(function (item) {
      var li = document.createElement("li");
      appendText(li, "p", "handle", item.handle);
      appendText(li, "p", null, item.note);
      if (item.cited_at) {
        var time = document.createElement("time");
        time.dateTime = item.cited_at;
        time.textContent = formatMaybeDate(item.cited_at);
        li.appendChild(time);
      }
      list.appendChild(li);
    });
    root.appendChild(list);
  }

  function emptyRow(tbody, colspan, text) {
    var tr = document.createElement("tr");
    tr.setAttribute("role", "row");
    var td = document.createElement("td");
    td.setAttribute("role", "cell");
    td.colSpan = colspan;
    td.textContent = text;
    tr.appendChild(td);
    tbody.appendChild(tr);
  }

  function cell(text, isHash, label) {
    var td = document.createElement("td");
    td.setAttribute("role", "cell");
    var lab = document.createElement("span");
    lab.className = "cell-label";
    lab.textContent = label;
    td.appendChild(lab);
    if (isHash) {
      var code = document.createElement("code");
      code.className = "hash";
      code.textContent = text;
      td.appendChild(code);
    } else {
      td.appendChild(document.createTextNode(text));
    }
    return td;
  }

  function renderPending(rows) {
    var root = document.getElementById("pending-list");
    root.replaceChildren();
    if (rows.length === 0) {
      appendText(root, "p", "empty", "No pending claims yet.");
      return;
    }
    var wrap = document.createElement("div");
    wrap.className = "table-scroll";
    var table = document.createElement("table");
    table.id = "pending-table";
    table.setAttribute("role", "table");
    var caption = document.createElement("caption");
    caption.textContent = "Pending claim hashes";
    table.appendChild(caption);
    var thead = document.createElement("thead");
    thead.setAttribute("role", "rowgroup");
    var headRow = document.createElement("tr");
    headRow.setAttribute("role", "row");
    ["SHA-256", "Received", "Status"].forEach(function (label) {
      var th = document.createElement("th");
      th.setAttribute("role", "columnheader");
      th.scope = "col";
      th.textContent = label;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);
    var tbody = document.createElement("tbody");
    tbody.setAttribute("role", "rowgroup");
    rows.forEach(function (row) {
      var tr = document.createElement("tr");
      tr.setAttribute("role", "row");
      if (isPlaceholder(row.sha256) || isPlaceholder(row.status)) tr.className = "is-placeholder";
      tr.appendChild(cell(row.sha256, true, "SHA-256"));
      tr.appendChild(cell(formatMaybeDate(row.received_date), false, "Received"));
      tr.appendChild(cell(row.status, false, "Status"));
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    root.appendChild(wrap);
  }

  function renderCheckIn(data) {
    var node = document.getElementById("next-check-in");
    var launch = parseInstant(data.launch_date);
    var next = nextCheckIn(launch, Date.now());
    node.dateTime = new Date(next).toISOString();
    node.textContent = formatUtc(next);
  }

  function renderHashes(rows) {
    var tbody = document.querySelector("#hash-table tbody");
    tbody.replaceChildren();
    if (rows.length === 0) {
      emptyRow(tbody, 3, "No hash timestamps yet.");
      return;
    }
    rows.forEach(function (row) {
      var tr = document.createElement("tr");
      tr.setAttribute("role", "row");
      if (isPlaceholder(row.sha256) || isPlaceholder(row.status)) tr.className = "is-placeholder";
      tr.appendChild(cell(row.sha256, true, "SHA-256"));
      tr.appendChild(cell(formatMaybeDate(row.posted_at), false, "Posted at"));
      tr.appendChild(cell(row.status, false, "Status"));
      tbody.appendChild(tr);
    });
  }

  function renderDownloads(rows) {
    var tbody = document.querySelector("#download-table tbody");
    tbody.replaceChildren();
    if (rows.length === 0) {
      emptyRow(tbody, 3, "No downloads listed yet.");
      return;
    }
    rows.forEach(function (row) {
      var tr = document.createElement("tr");
      tr.setAttribute("role", "row");
      if (isPlaceholder(row.label) || isPlaceholder(row.file) || isPlaceholder(row.sha256)) {
        tr.className = "is-placeholder";
      }
      tr.appendChild(cell(row.label, false, "Label"));
      var fileCell = document.createElement("td");
      fileCell.setAttribute("role", "cell");
      var fileLabel = document.createElement("span");
      fileLabel.className = "cell-label";
      fileLabel.textContent = "File";
      fileCell.appendChild(fileLabel);
      var href = safeHref(row.file);
      if (href && !isPlaceholder(row.file) && !isPlaceholder(row.label)) {
        var a = document.createElement("a");
        a.href = href;
        a.textContent = row.file;
        externalize(a, href);
        fileCell.appendChild(a);
      } else {
        var code = document.createElement("code");
        code.className = "hash";
        code.textContent = row.file;
        fileCell.appendChild(code);
      }
      tr.appendChild(fileCell);
      tr.appendChild(cell(row.sha256, true, "SHA-256"));
      tbody.appendChild(tr);
    });
  }

  var clockId = 0;

  function startClock(origin) {
    if (clockId) window.clearInterval(clockId);
    var daysEl = document.getElementById("count-days");
    var hoursEl = document.getElementById("count-hours");
    var minutesEl = document.getElementById("count-minutes");
    var secondsEl = document.getElementById("count-seconds");
    var timer = document.getElementById("counter");
    var live = document.getElementById("counter-live");
    var originEl = document.getElementById("counter-origin");
    var futureEl = document.getElementById("counter-future");
    var lastAnnounced = "";

    originEl.textContent = origin.source === "launch"
      ? "No full crack yet. Counting from the launch date, " + formatUtc(origin.ms) + "."
      : "Counting from the last full crack, " + formatUtc(origin.ms) + ".";

    futureEl.hidden = !origin.future;
    futureEl.textContent = origin.future
      ? "That date is still in the future, so the counter stays at zero until then."
      : "";

    function tick() {
      var elapsed = Math.max(0, Date.now() - origin.ms);
      var parts = splitElapsed(elapsed);
      daysEl.textContent = String(parts.days);
      hoursEl.textContent = pad(parts.hours);
      minutesEl.textContent = pad(parts.minutes);
      secondsEl.textContent = pad(parts.seconds);
      var spoken = phrase(parts);
      timer.setAttribute("aria-label", spoken);
      var minuteKey = parts.days + ":" + parts.hours + ":" + parts.minutes;
      if (minuteKey !== lastAnnounced) {
        lastAnnounced = minuteKey;
        live.textContent = spoken;
      }
    }

    tick();
    clockId = window.setInterval(tick, 1000);
  }

  function renderBoard(data) {
    var updateMs = parseInstant(data.last_update);
    document.getElementById("last-update").textContent = updateMs === null
      ? data.last_update
      : formatUtc(updateMs);
    document.getElementById("current-release").textContent = data.current_release;
    renderFull(data.full_breaks);
    renderPartial(data.partial_breaks);
    renderCitations(data.citations);
    renderPending(data.pending_claims);
    renderCheckIn(data);
    renderHashes(data.hash_timestamps);
    renderDownloads(data.downloads);
    startClock(crackOrigin(data));
  }

  function boot() {
    var loading = document.getElementById("loading");
    var errorBox = document.getElementById("data-error");
    var warnBox = document.getElementById("data-warnings");
    var dataUrl = new URL("data/leaderboard.json", window.location.href);

    fetch(dataUrl, { cache: "no-cache", headers: { Accept: "application/json" } })
      .then(function (response) {
        if (!response.ok) {
          throw new Error("data/leaderboard.json could not be loaded (HTTP " + response.status + ").");
        }
        return response.text();
      })
      .then(function (text) {
        var parsed;
        try {
          parsed = JSON.parse(text);
        } catch (err) {
          throw new Error("data/leaderboard.json is not valid JSON (" + err.message + ").");
        }
        var result = validate(parsed);
        loading.hidden = true;
        if (!result.ok) {
          showMessages(errorBox, "Leaderboard data is missing or malformed.", result.errors);
          document.body.setAttribute("data-loaded", "error");
          return;
        }
        if (result.warnings.length) {
          showMessages(warnBox, "Leaderboard data needs attention.", result.warnings);
        }
        renderBoard(result.data);
        document.getElementById("dynamic-top").hidden = false;
        document.getElementById("dynamic-bottom").hidden = false;
        document.body.setAttribute("data-loaded", "ok");
      })
      .catch(function (err) {
        loading.hidden = true;
        var message = err && err.message ? err.message : "data/leaderboard.json could not be fetched.";
        if (/failed to fetch|networkerror|load failed/i.test(message)) {
          message = "data/leaderboard.json could not be fetched. Serve this folder over HTTP. Opening the HTML file directly blocks the fetch.";
        }
        showMessages(errorBox, "Leaderboard data is missing or malformed.", [message]);
        document.body.setAttribute("data-loaded", "error");
      });
  }

  var api = {
    validate: validate,
    splitElapsed: splitElapsed,
    parseInstant: parseInstant,
    formatUtc: formatUtc,
    crackOrigin: crackOrigin,
    addMonthsUtc: addMonthsUtc,
    nextCheckIn: nextCheckIn,
    safeHref: safeHref,
    FULL_SLOTS: FULL_SLOTS,
    PARTIAL_COLOURS: PARTIAL_COLOURS
  };

  if (typeof window !== "undefined") {
    window.PionymousBoard = api;
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot);
    } else {
      boot();
    }
  }

  if (typeof module !== "undefined" && module.exports && typeof window === "undefined") {
    module.exports = api;
  }
})();
