/* Sagateshwar Blogger Autofill — content script
 * Injects a floating gold "Autofill" launcher on Blogger post-edit pages.
 * Clicking it reads the Sagateshwar JSON blob from the clipboard and shows a
 * copy-assist overlay with every field one-tap-away. Best-effort paints the
 * Title field automatically; falls back to copy-assist for everything else.
 */

(function () {
  if (window.__sagateshwar_autofill_loaded__) return;
  window.__sagateshwar_autofill_loaded__ = true;

  const MAGIC_KEY = "__sagateshwar_v1__";

  // ---------- Floating launcher ----------
  const launcher = document.createElement("button");
  launcher.id = "sagateshwar-launcher";
  launcher.type = "button";
  launcher.innerHTML =
    '<span class="s-launcher-icon">S</span>' +
    '<span class="s-launcher-text">Sagateshwar Autofill</span>';
  launcher.title = "Paint Title / Description / Labels / Schema from clipboard";
  document.documentElement.appendChild(launcher);
  launcher.addEventListener("click", openOverlay);

  // ---------- Overlay ----------
  let overlay = null;

  async function openOverlay() {
    let payload = null;
    let errorMsg = null;
    try {
      const clip = await navigator.clipboard.readText();
      const trimmed = (clip || "").trim();
      if (!trimmed) {
        errorMsg =
          'Clipboard is empty. On the Sagateshwar Dashboard → Blog Post tab, click "Copy for Extension" first.';
      } else {
        const parsed = JSON.parse(trimmed);
        if (parsed && parsed[MAGIC_KEY]) {
          payload = parsed;
        } else {
          errorMsg =
            'The clipboard does not contain a Sagateshwar metadata blob. Click "Copy for Extension" on the Dashboard.';
        }
      }
    } catch (e) {
      errorMsg =
        "Could not read clipboard — grant clipboard permission or copy the metadata again from the Dashboard.";
    }

    if (overlay) overlay.remove();
    overlay = buildOverlay(payload, errorMsg);
    document.documentElement.appendChild(overlay);

    if (payload) {
      // Best-effort auto-paint the Title
      const painted = tryPaintTitle(payload.title || "");
      const titleStatus = overlay.querySelector('[data-s-status="title"]');
      if (titleStatus) {
        titleStatus.textContent = painted
          ? "✓ Painted into the Title field"
          : "Auto-paint failed — click Copy and paste manually";
        titleStatus.className = painted ? "s-status s-ok" : "s-status s-warn";
      }
    }
  }

  function buildOverlay(payload, errorMsg) {
    const el = document.createElement("div");
    el.id = "sagateshwar-overlay";
    el.setAttribute("role", "dialog");
    el.innerHTML = `
      <div class="s-overlay-panel">
        <div class="s-overlay-head">
          <div class="s-title-wrap">
            <div class="s-crest">S</div>
            <div>
              <div class="s-eyebrow">Sagateshwar · Blogger Autofill</div>
              <div class="s-headline">${
                payload ? "Metadata ready" : "Waiting for metadata"
              }</div>
            </div>
          </div>
          <button class="s-close" type="button" aria-label="Close">×</button>
        </div>
        <div class="s-overlay-body"></div>
        <div class="s-overlay-foot">
          <span class="s-foot-hint">Tip · Copy every field once, then paste them into the matching Blogger inputs.</span>
        </div>
      </div>
    `;
    el.querySelector(".s-close").addEventListener("click", () => el.remove());
    el.addEventListener("click", (e) => {
      if (e.target === el) el.remove();
    });

    const body = el.querySelector(".s-overlay-body");

    if (errorMsg) {
      const alert = document.createElement("div");
      alert.className = "s-alert";
      alert.textContent = errorMsg;
      body.appendChild(alert);

      const help = document.createElement("div");
      help.className = "s-help";
      help.innerHTML = `
        <div class="s-help-title">How to load the metadata</div>
        <ol>
          <li>Open the Sagateshwar Dashboard in another tab.</li>
          <li>Generate a campaign → go to the <b>Blog Post</b> tab.</li>
          <li>Click <b>Copy for Extension</b> in the Blogger Metadata Box.</li>
          <li>Return here and click the floating "Sagateshwar Autofill" button again.</li>
        </ol>
      `;
      body.appendChild(help);
      return el;
    }

    // Build the field list
    const fields = [
      {
        key: "title",
        label: "Post Title",
        value: payload.title || "",
        note: "Auto-paint attempted",
        showStatus: true,
      },
      {
        key: "search_description",
        label: "Search Description",
        value: payload.search_description || "",
        note: "Post Settings → Search Description",
      },
      {
        key: "labels",
        label: "Labels",
        value: payload.labels || "",
        note: "Post Settings → Labels",
      },
      {
        key: "slug",
        label: "Permalink",
        value: payload.slug || "",
        note: "Post Settings → Permalink → Custom",
      },
      {
        key: "schema_html",
        label: "JSON-LD Schema (HTML)",
        value: payload.schema_html || "",
        note: "Toggle Blogger to HTML view → paste right before the closing content",
        mono: true,
      },
      {
        key: "image_seo",
        label: "Image SEO — Filenames & Alt Tags",
        value: payload.image_seo || "",
        note: "Rename each on-site photo before upload — Google Images ranks the filename first",
        pre: true,
      },
    ];

    fields.forEach((f) => {
      const card = document.createElement("div");
      card.className = "s-field";
      card.innerHTML = `
        <div class="s-field-head">
          <div>
            <div class="s-field-label">${f.label}</div>
            <div class="s-field-note">${f.note}</div>
          </div>
          <button class="s-copy" type="button">Copy</button>
        </div>
        <div class="s-field-value ${f.mono ? "s-mono" : ""} ${
        f.pre ? "s-pre" : ""
      }">${escapeHtml(f.value) || '<span class="s-empty">(not provided)</span>'}</div>
        ${
          f.showStatus
            ? '<div class="s-status" data-s-status="' + f.key + '">Painting…</div>'
            : ""
        }
      `;
      const btn = card.querySelector(".s-copy");
      btn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(f.value || "");
          btn.textContent = "Copied ✓";
          btn.classList.add("s-copied");
          setTimeout(() => {
            btn.textContent = "Copy";
            btn.classList.remove("s-copied");
          }, 1400);
        } catch {
          btn.textContent = "Copy failed";
        }
      });
      body.appendChild(card);
    });

    return el;
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  // ---------- Best-effort Title paint ----------
  function tryPaintTitle(title) {
    if (!title) return false;
    // Blogger post editor uses a variety of selectors for the title. Try each until one matches.
    const candidates = [
      'input[aria-label="Title"]',
      'input[placeholder="Title"]',
      'input[data-test-id="post-title-input"]',
      'div[role="textbox"][aria-label*="Title"]',
      'div[contenteditable="true"][aria-label*="Title"]',
      "textarea[aria-label='Title']",
    ];
    for (const sel of candidates) {
      const el = document.querySelector(sel);
      if (!el) continue;
      try {
        if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
          const setter = Object.getOwnPropertyDescriptor(
            el.tagName === "INPUT" ? window.HTMLInputElement.prototype : window.HTMLTextAreaElement.prototype,
            "value"
          ).set;
          setter.call(el, title);
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
          el.focus();
        } else {
          // contenteditable path
          el.focus();
          el.textContent = title;
          el.dispatchEvent(new InputEvent("input", { bubbles: true }));
        }
        return true;
      } catch {
        continue;
      }
    }
    return false;
  }
})();
