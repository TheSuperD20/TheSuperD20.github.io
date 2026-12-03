/* Store links by the visitor's country + Google Analytics / Ads with consent.
   window.SITE is injected by build.py (see config.json). */
(function () {
  "use strict";
  var S = window.SITE || {};

  // ---------- 1. Country detection (no external requests) ----------
  // Time zone -> ISO country. Covers the markets we sell in; anything else falls back.
  var TZ = {
    "America/Sao_Paulo":"br","America/Bahia":"br","America/Fortaleza":"br","America/Recife":"br",
    "America/Belem":"br","America/Manaus":"br","America/Cuiaba":"br","America/Campo_Grande":"br",
    "America/Porto_Velho":"br","America/Boa_Vista":"br","America/Rio_Branco":"br","America/Maceio":"br",
    "America/Araguaina":"br","America/Santarem":"br","America/Noronha":"br","America/Eirunepe":"br",
    "Europe/Lisbon":"pt","Atlantic/Madeira":"pt","Atlantic/Azores":"pt",
    "Europe/Madrid":"es","Atlantic/Canary":"es","Africa/Ceuta":"es",
    "America/Mexico_City":"mx","America/Cancun":"mx","America/Merida":"mx","America/Monterrey":"mx",
    "America/Matamoros":"mx","America/Chihuahua":"mx","America/Ciudad_Juarez":"mx","America/Ojinaga":"mx",
    "America/Mazatlan":"mx","America/Bahia_Banderas":"mx","America/Hermosillo":"mx","America/Tijuana":"mx",
    "America/Argentina/Buenos_Aires":"ar","America/Buenos_Aires":"ar","America/Argentina/Cordoba":"ar",
    "America/Argentina/Mendoza":"ar","America/Argentina/Salta":"ar","America/Argentina/Jujuy":"ar",
    "America/Argentina/Tucuman":"ar","America/Argentina/Catamarca":"ar","America/Argentina/La_Rioja":"ar",
    "America/Argentina/San_Juan":"ar","America/Argentina/San_Luis":"ar","America/Argentina/Rio_Gallegos":"ar",
    "America/Argentina/Ushuaia":"ar",
    "America/Santiago":"cl","America/Punta_Arenas":"cl","Pacific/Easter":"cl",
    "America/Bogota":"co","America/Lima":"pe",
    "America/Montevideo":"uy","America/Asuncion":"py","America/La_Paz":"bo","America/Guayaquil":"ec",
    "America/Caracas":"ve","America/Costa_Rica":"cr","America/Panama":"pa","America/Guatemala":"gt",
    "America/El_Salvador":"sv","America/Tegucigalpa":"hn","America/Managua":"ni",
    "America/Santo_Domingo":"do","America/Puerto_Rico":"pr","America/Havana":"cu",
    "Africa/Luanda":"ao","Africa/Maputo":"mz","Atlantic/Cape_Verde":"cv",
    "America/New_York":"us","America/Chicago":"us","America/Denver":"us","America/Los_Angeles":"us",
    "America/Phoenix":"us","America/Anchorage":"us","Pacific/Honolulu":"us","America/Detroit":"us",
    "America/Indiana/Indianapolis":"us","America/Kentucky/Louisville":"us","America/Boise":"us",
    "America/Toronto":"ca","America/Vancouver":"ca","America/Edmonton":"ca","America/Winnipeg":"ca",
    "America/Halifax":"ca","America/St_Johns":"ca","America/Regina":"ca","America/Montreal":"ca",
    "Europe/London":"gb","Europe/Dublin":"ie","Australia/Sydney":"au","Australia/Melbourne":"au",
    "Australia/Brisbane":"au","Australia/Perth":"au","Australia/Adelaide":"au","Australia/Hobart":"au",
    "Australia/Darwin":"au","Pacific/Auckland":"nz","Africa/Johannesburg":"za","Asia/Kolkata":"in",
    "Asia/Calcutta":"in","Europe/Paris":"fr","Europe/Berlin":"de","Europe/Vienna":"at","Europe/Zurich":"ch",
    "Europe/Rome":"it","Europe/Amsterdam":"nl","Europe/Brussels":"be","Europe/Luxembourg":"lu",
    "Europe/Warsaw":"pl","Europe/Stockholm":"se","Europe/Oslo":"no","Europe/Copenhagen":"dk",
    "Europe/Helsinki":"fi","Europe/Istanbul":"tr","Asia/Tokyo":"jp","Asia/Singapore":"sg",
    "Asia/Kuala_Lumpur":"my","Asia/Manila":"ph","Asia/Bangkok":"th","Asia/Taipei":"tw","Asia/Hong_Kong":"hk",
    "Europe/Athens":"gr","Europe/Prague":"cz","Europe/Budapest":"hu","Europe/Bucharest":"ro",
    "Europe/Sofia":"bg","Europe/Zagreb":"hr","Europe/Ljubljana":"si","Europe/Bratislava":"sk",
    "Europe/Vilnius":"lt","Europe/Riga":"lv","Europe/Tallinn":"ee","Asia/Nicosia":"cy","Europe/Malta":"mt",
    "Atlantic/Reykjavik":"is","Europe/Vaduz":"li"
  };

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  function detectCountry() {
    var q = new URLSearchParams(location.search).get("cc");          // manual override: ?cc=br
    if (q && /^[a-z]{2}$/i.test(q)) { store("cc", q.toLowerCase()); return q.toLowerCase(); }
    var saved = store("cc"); if (saved) return saved;
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (TZ[tz]) return TZ[tz];
    } catch (e) {}
    var langs = navigator.languages || [navigator.language || ""];
    for (var i = 0; i < langs.length; i++) {
      var m = /^[a-z]{2,3}-([A-Z]{2})$/i.exec(langs[i]);
      if (m) return m[1].toLowerCase();
    }
    return "";
  }

  var CC = detectCountry();

  // ---------- 2. Store URLs ----------
  function koboUrl(ed, lang) {
    if (!ed.kobo_slug) return null;
    var cc = (S.kobo_storefronts || []).indexOf(CC) >= 0 ? CC : "ww";
    return "https://www.kobo.com/" + cc + "/" + lang + "/ebook/" + ed.kobo_slug;
  }
  function amazonUrl(ed) {
    if (!ed.amazon_asin) return null;
    var d = S.amazon_domains || {};
    return "https://www." + (d[CC] || d._default || "amazon.com") + "/dp/" + ed.amazon_asin;
  }
  var BUILDERS = { kobo: koboUrl, amazon: amazonUrl };

  var countryName = "";
  // Name the country only when it has its own storefront (otherwise the link goes to the worldwide store)
  try { if (CC && (S.kobo_storefronts || []).indexOf(CC) >= 0) countryName = new Intl.DisplayNames([S.lang || "en"], { type: "region" }).of(CC.toUpperCase()); } catch (e) {}

  document.querySelectorAll("[data-store]").forEach(function (a) {
    var ed = (S.editions || {})[a.getAttribute("data-edition")] || {};
    var url = BUILDERS[a.getAttribute("data-store")](ed, a.getAttribute("data-lang"));
    if (url) { a.href = url; a.hidden = false; }
  });
  document.querySelectorAll("[data-country]").forEach(function (el) {
    if (countryName) { el.textContent = el.getAttribute("data-template").replace("{country}", countryName); el.hidden = false; }
  });

  // ---------- 3. Consent + Google tag ----------
  var EEA = "at be bg hr cy cz dk ee fi fr de gr hu ie it lv lt lu mt nl pl pt ro sk si es se is li no gb ch".split(" ");
  var needsConsent = !CC || EEA.indexOf(CC) >= 0;
  var tagIds = [S.ga4_id, S.google_ads_id].filter(Boolean);

  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = gtag;

  function consentState(v) {
    return { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v };
  }
  var choice = store("consent");                                // "granted" | "denied" | null
  gtag("consent", "default", consentState(choice || (needsConsent ? "denied" : "granted")));

  if (tagIds.length) {
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + tagIds[0];
    document.head.appendChild(s);
    gtag("js", new Date());
    tagIds.forEach(function (id) { gtag("config", id); });
  }

  var banner = document.getElementById("consent");
  function setConsent(v) {
    store("consent", v);
    gtag("consent", "update", consentState(v));
    if (banner) banner.hidden = true;
  }
  if (banner) {
    if (needsConsent && !choice) banner.hidden = false;
    banner.querySelector("[data-accept]").onclick = function () { setConsent("granted"); };
    banner.querySelector("[data-decline]").onclick = function () { setConsent("denied"); };
  }
  document.querySelectorAll("[data-cookie-settings]").forEach(function (a) {
    a.onclick = function (e) { e.preventDefault(); if (banner) banner.hidden = false; };
  });

  // ---------- 4. Conversion: click on a store button ----------
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-store]");
    if (!a || !a.href) return;
    var params = { store: a.getAttribute("data-store"), edition: a.getAttribute("data-edition"),
                   country: CC || "unknown", link_url: a.href, transport_type: "beacon" };
    gtag("event", "buy_click", params);
    if (S.google_ads_id && S.google_ads_buy_label)
      gtag("event", "conversion", { send_to: S.google_ads_id + "/" + S.google_ads_buy_label, transport_type: "beacon" });
  });
})();
