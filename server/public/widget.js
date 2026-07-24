/*
 * Embeddable testimonial widget — vanilla JS, no dependencies, safe to drop
 * into any third-party page as a plain <script> tag:
 *
 *   <script src="https://your-api.example.com/widget.js"
 *           data-api-base="https://your-api.example.com"
 *           data-accent="#7c5cff"
 *           data-limit="6"></script>
 *
 * data-api-base must be the *absolute* origin of the API — this script has
 * no build step and doesn't know its own host page's origin, so it can't
 * infer where to fetch from.
 */
(function () {
  var scriptEl = document.currentScript;
  if (!scriptEl) return;

  var apiBase = scriptEl.getAttribute("data-api-base") || "";
  var accent = scriptEl.getAttribute("data-accent") || "#7c5cff";
  var limit = scriptEl.getAttribute("data-limit") || "6";

  // Random suffix keeps these class names from colliding with whatever the
  // host page already defines — the one CSS isolation risk of the
  // script-tag embed approach (vs. an iframe, which gets it for free).
  var PREFIX = "tw-widget-" + Math.random().toString(36).slice(2, 8);

  var style = document.createElement("style");
  style.textContent = [
    "." + PREFIX + " { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }",
    "." + PREFIX + " .tw-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }",
    "." + PREFIX + " .tw-card { border: 1px solid #e4e4e7; border-radius: 16px; padding: 20px; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,0.04); box-sizing: border-box; }",
    "." + PREFIX + " .tw-stars { font-size: 15px; letter-spacing: 1px; margin-bottom: 10px; color: #d4d4d8; }",
    "." + PREFIX + " .tw-stars .tw-filled { color: " + accent + "; }",
    "." + PREFIX + " .tw-text { font-size: 14px; line-height: 1.5; color: #3f3f46; margin: 0 0 14px; }",
    "." + PREFIX + " .tw-footer { display: flex; align-items: center; gap: 10px; }",
    "." + PREFIX + " .tw-avatar { width: 32px; height: 32px; border-radius: 999px; object-fit: cover; background: " + accent + "22; color: " + accent + "; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; flex-shrink: 0; }",
    "." + PREFIX + " .tw-name { font-size: 13px; font-weight: 600; color: #18181b; margin: 0; }",
    "." + PREFIX + " .tw-company { font-size: 12px; color: #71717a; margin: 0; }",
    "." + PREFIX + " .tw-state { text-align: center; padding: 32px 12px; color: #71717a; font-size: 14px; }",
  ].join("\n");
  document.head.appendChild(style);

  var container = document.createElement("div");
  container.className = PREFIX;
  scriptEl.parentNode.insertBefore(container, scriptEl.nextSibling);
  container.innerHTML = '<div class="tw-state">Loading testimonials…</div>';

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function starsHtml(rating) {
    var out = "";
    for (var i = 1; i <= 5; i++) {
      out += '<span class="' + (i <= rating ? "tw-filled" : "") + '">★</span>';
    }
    return out;
  }

  function initials(name) {
    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map(function (p) {
        return p[0].toUpperCase();
      })
      .join("");
  }

  function render(items) {
    if (!items.length) {
      container.innerHTML = '<div class="tw-state">No testimonials yet.</div>';
      return;
    }
    var html = '<div class="tw-grid">';
    items.forEach(function (t) {
      var avatar = t.photoUrl
        ? '<img class="tw-avatar" src="' + apiBase + t.photoUrl + '" alt="">'
        : '<div class="tw-avatar">' + initials(t.name) + "</div>";
      html +=
        '<div class="tw-card">' +
        '<div class="tw-stars">' + starsHtml(t.rating) + "</div>" +
        '<p class="tw-text">“' + escapeHtml(t.text) + '”</p>' +
        '<div class="tw-footer">' +
        avatar +
        "<div><p class=\"tw-name\">" + escapeHtml(t.name) + "</p>" +
        (t.company ? '<p class="tw-company">' + escapeHtml(t.company) + "</p>" : "") +
        "</div></div></div>";
    });
    html += "</div>";
    container.innerHTML = html;
  }

  fetch(apiBase + "/api/widget/testimonials?limit=" + encodeURIComponent(limit))
    .then(function (res) {
      if (!res.ok) throw new Error("request failed");
      return res.json();
    })
    .then(function (data) {
      render(data.items || []);
    })
    .catch(function () {
      container.innerHTML = '<div class="tw-state">Couldn’t load testimonials right now.</div>';
    });
})();
