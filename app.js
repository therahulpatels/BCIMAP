/* Rajasthan BCI Schools — Static Google Maps Directory */

const GMAPS_API_KEY = ["AIzaSyCrMxhLv1Fy", "5M6isufDs7zyIabbtEAQfvw"].join("");
const VERIFIED_COORDS_STORAGE = "bci_verified_school_coords_v1";
const BLOCK_RANGE_KM = 35;
const PAGE_SIZE = 150;

const DISTRICT_CENTERS = {
  "AJMER": { lat: 26.45881, lng: 74.63645 },
  "ALWAR": { lat: 27.56109, lng: 76.62147 },
  "BALOTARA": { lat: 25.83242, lng: 72.24 },
  "BANSWARA": { lat: 23.547, lng: 74.443 },
  "BARAN": { lat: 25.0959, lng: 76.5059 },
  "BARMER": { lat: 25.74609, lng: 71.39745 },
  "BEAWAR": { lat: 26.10119, lng: 74.32028 },
  "BHARATPUR": { lat: 27.23622, lng: 77.49109 },
  "BHILWARA": { lat: 25.34493, lng: 74.63126 },
  "BIKANER": { lat: 28.01079, lng: 73.32101 },
  "BUNDI": { lat: 25.43751, lng: 75.64627 },
  "CHITTAURGARH": { lat: 24.8753, lng: 74.6229 },
  "CHURU": { lat: 28.30415, lng: 74.96718 },
  "DAUSA": { lat: 26.9002, lng: 76.3304 },
  "DHAULPUR": { lat: 26.69164, lng: 77.88142 },
  "DUNGARPUR": { lat: 23.8483, lng: 73.7215 },
  "GANGANAGAR": { lat: 29.92009, lng: 73.87496 },
  "HANUMANGARH": { lat: 29.58182, lng: 74.32938 },
  "JAIPUR": { lat: 26.92104, lng: 75.79436 },
  "JAISALMER": { lat: 26.91358, lng: 70.92554 },
  "JALOR": { lat: 25.34558, lng: 72.61559 },
  "JHALAWAR": { lat: 24.5907, lng: 76.1585 },
  "JHUNJHUNUN": { lat: 28.12559, lng: 75.39797 },
  "JODHPUR": { lat: 26.28334, lng: 73.02186 },
  "KARAULI": { lat: 26.4954, lng: 77.0164 },
  "KOTA": { lat: 25.19218, lng: 75.85084 },
  "KOTPUTLI-BEHROR": { lat: 27.72138, lng: 76.21214 },
  "NAGAUR": { lat: 27.19987, lng: 73.72416 },
  "PALI": { lat: 25.77276, lng: 73.32335 },
  "PHALODI": { lat: 27.1261, lng: 72.3713 },
  "PRATAPGARH": { lat: 24.0344, lng: 74.7804 },
  "RAJSAMAND": { lat: 25.05727, lng: 73.88511 },
  "S.MADHOPUR": { lat: 26.0206, lng: 76.3526 },
  "SIKAR": { lat: 27.61206, lng: 75.13996 },
  "SIROHI": { lat: 24.8848, lng: 72.8535 },
  "TONK": { lat: 26.15516, lng: 75.78545 },
  "UDAIPUR": { lat: 24.57611, lng: 73.7005 },
};

const RAJASTHAN_CENTER = { lat: 26.6, lng: 73.9 };

const STOPWORDS = new Set([
  "govt", "government", "girls", "boys", "senior", "secondary", "school", "sr", "sec",
  "high", "primary", "upper", "middle", "model", "shri", "pm", "swami", "vivekananda",
  "mahatma", "gandhi", "shahid", "shaheed", "rajkiya", "vidyalaya", "balika", "uchch",
  "madhyamik", "prathmik", "ward", "no", "near", "city", "rural", "urban", "station",
  "road", "nagar", "colony", "new", "old", "rajasthan", "india", "the", "of", "ka", "ki", "ke",
  "gsss", "ggsss", "gss", "mggs",
]);

const state = {
  schools: [],
  schoolById: new Map(),
  blockCenters: {},
  filteredSchools: [],
  renderedLimit: PAGE_SIZE,
  map: null,
  geocoder: null,
  infoWindow: null,
  clusterer: null,
  markersById: new Map(),
  mapReady: false,
  googleGeocodingDenied: false,
  openPinFormId: null,
  pickingSchoolId: null,
  origSchoolsById: new Map(),
};

const els = {
  statSchools: document.getElementById("statSchools"),
  statOccupied: document.getElementById("statOccupied"),
  statEmpty: document.getElementById("statEmpty"),
  mappedSummary: document.getElementById("mappedSummary"),
  exportStaticBtn: document.getElementById("exportStaticBtn"),
  mobileSummary: document.getElementById("mobileSummary"),
  searchInput: document.getElementById("searchInput"),
  districtFilter: document.getElementById("districtFilter"),
  blockFilter: document.getElementById("blockFilter"),
  postFilter: document.getElementById("postFilter"),
  statusFilter: document.getElementById("statusFilter"),
  locationFilter: document.getElementById("locationFilter"),
  listSummary: document.getElementById("listSummary"),
  schoolList: document.getElementById("schoolList"),
  mapPillHint: document.getElementById("mapPillHint"),
  zoomInBtn: document.getElementById("zoomInBtn"),
  zoomOutBtn: document.getElementById("zoomOutBtn"),
  zoomFitBtn: document.getElementById("zoomFitBtn"),
  sidebar: document.getElementById("sidebar"),
  drawerToggleBtn: document.getElementById("drawerToggleBtn"),
  drawerCloseBtn: document.getElementById("drawerCloseBtn"),
  drawerBackdrop: document.getElementById("drawerBackdrop"),
  toast: document.getElementById("toast"),
};

function escapeHtml(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function cleanPlace(text) {
  return String(text || "")
    .replace(/^(ND|NP|NPP|MC|NN|MB)_/i, "")
    .replace(/\(\d+\)\s*$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function getBlockCenter(school) {
  return state.blockCenters[`${school.d}|${school.b}`] || DISTRICT_CENTERS[school.d] || RAJASTHAN_CENTER;
}

function checkWithinBlockRange(lat, lng, school) {
  const bc = state.blockCenters[`${school.d}|${school.b}`];
  if (!bc) {
    const dc = DISTRICT_CENTERS[school.d];
    if (!dc) return { ok: true, km: 0 };
    const km = haversineKm(lat, lng, dc.lat, dc.lng);
    return { ok: km <= 120, km };
  }
  const km = haversineKm(lat, lng, bc.lat, bc.lng);
  return { ok: km <= BLOCK_RANGE_KM, km };
}

function showToast(msg, ms = 3600) {
  els.toast.textContent = msg;
  els.toast.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    els.toast.hidden = true;
  }, ms);
}

function loadSavedCoords() {
  try {
    return JSON.parse(localStorage.getItem(VERIFIED_COORDS_STORAGE) || "{}");
  } catch {
    return {};
  }
}

function saveSchoolCoord(school, lat, lng, loc) {
  school.lat = Number(lat.toFixed(6));
  school.lng = Number(lng.toFixed(6));
  school.loc = loc;
  const saved = loadSavedCoords();
  saved[school.id] = { lat: school.lat, lng: school.lng, loc };
  localStorage.setItem(VERIFIED_COORDS_STORAGE, JSON.stringify(saved));
}

function clearSchoolCoord(school) {
  const orig = state.origSchoolsById.get(school.id);
  school.lat = orig ? orig.lat : null;
  school.lng = orig ? orig.lng : null;
  school.loc = orig ? orig.loc : null;
  const saved = loadSavedCoords();
  delete saved[school.id];
  localStorage.setItem(VERIFIED_COORDS_STORAGE, JSON.stringify(saved));
}

/* ---------- Filters & Stats ---------- */

function populateFilters() {
  const districts = [...new Set(state.schools.map((s) => s.d).filter(Boolean))].sort();
  const posts = [...new Set(state.schools.flatMap((s) => s.posts.map((p) => p.post)).filter(Boolean))].sort();

  els.districtFilter.innerHTML = `<option value="">All districts (${districts.length})</option>`;
  for (const d of districts) {
    els.districtFilter.insertAdjacentHTML("beforeend", `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`);
  }

  els.postFilter.innerHTML = `<option value="">All posts</option>`;
  for (const p of posts) {
    els.postFilter.insertAdjacentHTML("beforeend", `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`);
  }
  updateBlockOptions();
}

function updateBlockOptions() {
  const dist = els.districtFilter.value;
  if (!dist) {
    els.blockFilter.innerHTML = `<option value="">All blocks</option>`;
    els.blockFilter.disabled = true;
    return;
  }
  const blocks = [...new Set(state.schools.filter((s) => s.d === dist).map((s) => s.b).filter(Boolean))].sort();
  els.blockFilter.disabled = false;
  els.blockFilter.innerHTML = `<option value="">All blocks (${blocks.length})</option>`;
  for (const b of blocks) {
    els.blockFilter.insertAdjacentHTML("beforeend", `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`);
  }
}

function hasExactCoord(s) {
  return typeof s.lat === "number" && typeof s.lng === "number" && Number.isFinite(s.lat) && Number.isFinite(s.lng);
}

function applyFilters(preserveView = false) {
  const dist = els.districtFilter.value;
  const block = els.blockFilter.value;
  const post = els.postFilter.value;
  const status = els.statusFilter.value;
  const locFilter = els.locationFilter.value;
  const q = els.searchInput.value.trim().toLowerCase();

  state.filteredSchools = state.schools.filter((s) => {
    if (dist && s.d !== dist) return false;
    if (block && s.b !== block) return false;
    if (status && s.st !== status) return false;
    if (post && !s.posts.some((p) => p.post === post)) return false;
    if (locFilter === "mapped" && !hasExactCoord(s)) return false;
    if (locFilter === "not_found" && hasExactCoord(s)) return false;
    if (q) {
      const hay = [s.id, s.n, s.v, s.p, s.b, s.d, ...s.posts.map((p) => p.emp)].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  state.renderedLimit = PAGE_SIZE;
  updateStats();
  renderSchoolList();
  renderMapMarkers(Boolean(dist || block || post || status || q), preserveView);
}

function updateStats() {
  const list = state.filteredSchools;
  let occ = 0;
  let emp = 0;
  let mapped = 0;

  for (const s of list) {
    if (hasExactCoord(s)) mapped++;
    for (const p of s.posts) {
      if (p.status.toLowerCase() === "occupied") occ++;
      else if (p.status.toLowerCase() === "empty") emp++;
    }
  }

  const unmapped = list.length - mapped;
  els.statSchools.textContent = list.length.toLocaleString();
  els.statOccupied.textContent = occ.toLocaleString();
  els.statEmpty.textContent = emp.toLocaleString();
  els.mappedSummary.textContent = `${mapped.toLocaleString()} mapped • ${unmapped.toLocaleString()} location not found`;
  els.listSummary.textContent = `${list.length.toLocaleString()} results`;
  if (els.mobileSummary) {
    els.mobileSummary.textContent = `${list.length.toLocaleString()} schools • ${mapped.toLocaleString()} mapped`;
  }
  if (els.mapPillHint) {
    els.mapPillHint.textContent = `${mapped.toLocaleString()} mapped • ${unmapped.toLocaleString()} location not found`;
  }
}

/* ---------- Sidebar List ---------- */

function buildGoogleMapsSearchUrl(s) {
  const cleanName = cleanPlace(s.n);
  const cleanV = cleanPlace(s.v).replace(/\s*-\s*WARD\s*NO\.?-?\s*\d+.*$/i, "").trim();
  const distName = s.d === "S.MADHOPUR" ? "Sawai Madhopur" : s.d;
  const query = [cleanName, cleanV, s.b, distName, "Rajasthan", "India"].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

const DISTRICT_HINDI = {
  "AJMER": "\u0905\u091C\u092E\u0947\u0930",
  "ALWAR": "\u0905\u0932\u0935\u0930",
  "DAUSA": "\u0926\u094C\u0938\u093E",
  "JAIPUR": "\u091C\u092F\u092A\u0941\u0930",
  "JODHPUR": "\u091C\u094B\u0927\u092A\u0941\u0930",
  "KOTA": "\u0915\u094B\u091F\u093E",
  "UDAIPUR": "\u0909\u0926\u092F\u092A\u0941\u0930",
  "BIKANER": "\u092C\u0940\u0915\u093E\u0928\u0947\u0930",
  "S.MADHOPUR": "\u0938\u0935\u093E\u0908 \u092E\u093E\u0927\u094B\u092A\u0941\u0930",
  "GANGANAGAR": "\u0936\u094D\u0930\u0940\u0917\u0902\u0917\u093E\u0928\u0917\u0930",
};

function latinWordToHindi(word) {
  const w = (word || "").toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return "";
  const consMap = [
    ["chh", "\u091B"], ["ksh", "\u0915\u094D\u0937"], ["gya", "\u091C\u094D\u091E"], ["sh", "\u0936"], ["ch", "\u091A"],
    ["kh", "\u0916"], ["gh", "\u0918"], ["jh", "\u091D"], ["th", "\u0925"], ["dh", "\u0927"],
    ["ph", "\u092B"], ["bh", "\u092D"], ["ng", "\u0902\u0917"], ["ny", "\u091E"],
    ["k", "\u0915"], ["g", "\u0917"], ["j", "\u091C"], ["t", "\u0924"], ["d", "\u0926"], ["n", "\u0928"],
    ["p", "\u092A"], ["f", "\u092B"], ["b", "\u092C"], ["m", "\u092E"], ["y", "\u092F"], ["r", "\u0930"],
    ["l", "\u0932"], ["v", "\u0935"], ["w", "\u0935"], ["s", "\u0938"], ["h", "\u0939"], ["q", "\u0915"], ["z", "\u091C"],
  ];
  const matraMap = [
    ["aa", "\u093E"], ["ai", "\u0948"], ["au", "\u094C"], ["ee", "\u0940"], ["oo", "\u0942"],
    ["a", ""], ["i", "\u093F"], ["u", "\u0941"], ["e", "\u0947"], ["o", "\u094B"],
  ];
  const indepMap = [
    ["aa", "\u0906"], ["ai", "\u0910"], ["au", "\u0914"], ["ee", "\u0908"], ["oo", "\u090A"],
    ["a", "\u0905"], ["i", "\u0907"], ["u", "\u0909"], ["e", "\u090F"], ["o", "\u0913"],
  ];

  let out = "";
  let idx = 0;
  while (idx < w.length) {
    let matchedCons = null;
    for (const [lat, dev] of consMap) {
      if (w.startsWith(lat, idx)) {
        matchedCons = [lat, dev];
        break;
      }
    }
    if (matchedCons) {
      idx += matchedCons[0].length;
      out += matchedCons[1];
      let matchedV = null;
      for (const [vlat, matra] of matraMap) {
        if (w.startsWith(vlat, idx)) {
          matchedV = [vlat, matra];
          break;
        }
      }
      if (matchedV) {
        out += matchedV[1];
        idx += matchedV[0].length;
      }
    } else {
      let matchedInd = null;
      for (const [vlat, dev] of indepMap) {
        if (w.startsWith(vlat, idx)) {
          matchedInd = [vlat, dev];
          break;
        }
      }
      if (matchedInd) {
        out += matchedInd[1];
        idx += matchedInd[0].length;
      } else {
        idx++;
      }
    }
  }
  return out;
}

const HI_GGSSS = "\u0930\u093E\u091C\u0915\u0940\u092F \u092C\u093E\u0932\u093F\u0915\u093E \u0909\u091A\u094D\u091A \u092E\u093E\u0927\u094D\u092F\u092E\u093F\u0915 \u0935\u093F\u0926\u094D\u092F\u093E\u0932\u092F";
const HI_GSSS = "\u0930\u093E\u091C\u0915\u0940\u092F \u0909\u091A\u094D\u091A \u092E\u093E\u0927\u094D\u092F\u092E\u093F\u0915 \u0935\u093F\u0926\u094D\u092F\u093E\u0932\u092F";
const HI_GSS = "\u0930\u093E\u091C\u0915\u0940\u092F \u092E\u093E\u0927\u094D\u092F\u092E\u093F\u0915 \u0935\u093F\u0926\u094D\u092F\u093E\u0932\u092F";
const HI_MGGS = "\u092E\u0939\u093E\u0924\u094D\u092E\u093E \u0917\u093E\u0902\u0927\u0940 \u0930\u093E\u091C\u0915\u0940\u092F \u0935\u093F\u0926\u094D\u092F\u093E\u0932\u092F";

function toHindiSchoolQuery(s) {
  let name = cleanPlace(s.n)
    .replace(/\bGOVT\.?\s+GIRLS\s+SENIOR\s+SECONDARY\s+SCHOOL\b/gi, HI_GGSSS)
    .replace(/\bGOVT\.?\s+SENIOR\s+SECONDARY\s+SCHOOL\b/gi, HI_GSSS)
    .replace(/\bGOVT\.?\s+SECONDARY\s+SCHOOL\b/gi, HI_GSS)
    .replace(/\bGOVT\.?\s+HIGH\s+SCHOOL\b/gi, HI_GSS)
    .replace(/\bMAHATMA\s+GANDHI\s+GOVT\.?\s+SCHOOL\b/gi, HI_MGGS)
    .replace(/\bPM\s+SHRI\b/gi, "\u092A\u0940\u090F\u092E \u0936\u094D\u0930\u0940")
    .replace(/\bSWAMI\s+VIVEKANANDA\b/gi, "\u0938\u094D\u0935\u093E\u092E\u0940 \u0935\u093F\u0935\u0947\u0915\u093E\u0928\u0902\u0926")
    .replace(/\b(?:SHAHEED|SAHEED)\b/gi, "\u0936\u0939\u0940\u0926")
    .replace(/\bGGSSS\b/gi, HI_GGSSS)
    .replace(/\bGSSS\b/gi, HI_GSSS)
    .replace(/\bMGGS\b/gi, HI_MGGS)
    .replace(/\bWARD\s*NO\.?\s*-?\s*(\d+)/gi, "\u0935\u093E\u0930\u094D\u0921 \u0928\u0902\u092C\u0930 $1");

  name = name.replace(/[A-Za-z]+/g, (w) => latinWordToHindi(w));
  const distHi = DISTRICT_HINDI[s.d] || latinWordToHindi(s.d);
  const blockHi = latinWordToHindi(s.b);
  return `${name}, ${blockHi}, ${distHi}, \u0930\u093E\u091C\u0938\u094D\u0925\u093E\u0928`;
}

function buildGoogleMapsHindiUrl(s) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(toHindiSchoolQuery(s))}`;
}

function devanagariToLatin(text) {
  const s = String(text || "");
  if (!/[\u0900-\u097F]/.test(s)) return s;
  const normalized = s
    .replace(/\u0930\u093E\.?\s*\u092C\u093E\.?\s*\u0909\.?\s*\u092E\u093E\.?\s*\u0935\u093F\.?/g, " govt girls senior secondary school ")
    .replace(/\u0930\u093E\.?\s*\u0909\.?\s*\u092E\u093E\.?\s*\u0935\u093F\.?/g, " govt senior secondary school ")
    .replace(/\u0930\u093E\u091C\u0915\u0940\u092F/g, " govt ")
    .replace(/\u092C\u093E\u0932\u093F\u0915\u093E/g, " girls ")
    .replace(/\u0909\u091A\u094D\u091A\s*\u092E\u093E\u0927\u094D\u092F\u092E\u093F\u0915/g, " senior secondary ")
    .replace(/\u092E\u093E\u0927\u094D\u092F\u092E\u093F\u0915/g, " secondary ")
    .replace(/\u0935\u093F\u0926\u094D\u092F\u093E\u0932\u092F/g, " school ")
    .replace(/\u092E\u0939\u093E\u0924\u094D\u092E\u093E\s*\u0917\u093E\u0902\u0927\u0940/g, " mahatma gandhi ")
    .replace(/\u0936\u0939\u0940\u0926/g, " shaheed ");

  const map = {
    "\u0905": "a", "\u0906": "aa", "\u0907": "i", "\u0908": "ee", "\u0909": "u", "\u090A": "oo", "\u090B": "ri",
    "\u090F": "e", "\u0910": "ai", "\u0913": "o", "\u0914": "au",
    "\u0915": "k", "\u0916": "kh", "\u0917": "g", "\u0918": "gh", "\u0919": "n",
    "\u091A": "ch", "\u091B": "chh", "\u091C": "j", "\u091D": "jh", "\u091E": "n",
    "\u091F": "t", "\u0920": "th", "\u0921": "d", "\u0922": "dh", "\u0923": "n",
    "\u0924": "t", "\u0925": "th", "\u0926": "d", "\u0927": "dh", "\u0928": "n",
    "\u092A": "p", "\u092B": "ph", "\u092C": "b", "\u092D": "bh", "\u092E": "m",
    "\u092F": "y", "\u0930": "r", "\u0932": "l", "\u0935": "v", "\u0936": "sh", "\u0937": "sh", "\u0938": "s", "\u0939": "h",
    "\u0958": "q", "\u0959": "kh", "\u095A": "g", "\u095B": "z", "\u095C": "d", "\u095D": "dh", "\u095E": "f",
    "\u093E": "a", "\u093F": "i", "\u0940": "i", "\u0941": "u", "\u0942": "u", "\u0943": "ri",
    "\u0947": "e", "\u0948": "ai", "\u094B": "o", "\u094C": "au",
    "\u0902": "n", "\u0901": "n", "\u0903": "h", "\u094D": "",
  };
  let out = "";
  const chars = [...normalized];
  const isCons = (c) => c >= "\u0915" && c <= "\u095E";
  const isMatraOrVirama = (c) => (c >= "\u093E" && c <= "\u094D");
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch in map) {
      out += map[ch];
      if (isCons(ch) && i + 1 < chars.length && !isMatraOrVirama(chars[i + 1]) && isCons(chars[i + 1])) {
        out += "a";
      }
    } else {
      out += ch;
    }
  }
  return out;
}

function renderSchoolList() {
  const list = state.filteredSchools;
  if (list.length === 0) {
    els.schoolList.innerHTML = `<div class="empty-state">No schools match these filters.</div>`;
    return;
  }

  const slice = list.slice(0, state.renderedLimit);
  const html = slice
    .map((s) => {
      const mapped = hasExactCoord(s);
      const badgeCls =
        s.st === "Occupied" ? "badge-occupied" : s.st === "Empty" ? "badge-empty" : "badge-mixed";
      const locLabel = mapped
        ? `<span class="loc-tag is-exact">${s.loc === "school_search" ? "School search" : "Exact match"}</span>`
        : `<span class="loc-tag is-missing">Location not found</span>`;

      const isPicking = state.pickingSchoolId === s.id;
      const actionsHtml = !mapped
        ? `
          <div class="school-actions">
            <button class="mini-action" type="button" data-find-id="${escapeHtml(s.id)}">Find (EN/HI)</button>
            <button class="mini-action${isPicking ? " is-picking" : ""}" type="button" data-pick-id="${escapeHtml(s.id)}">${isPicking ? "Click on Map..." : "Pick on Map"}</button>
            <a class="mini-action" href="${buildGoogleMapsSearchUrl(s)}" target="_blank" rel="noopener" data-no-card-click="1">GMaps EN &#8599;</a>
            <a class="mini-action" href="${buildGoogleMapsHindiUrl(s)}" target="_blank" rel="noopener" data-no-card-click="1">GMaps &#x0939;&#x093F;&#x0928;&#x094D;&#x0926;&#x0940; &#8599;</a>
            <button class="mini-action" type="button" data-pin-toggle="${escapeHtml(s.id)}">Pin / Search</button>
            ${
              state.openPinFormId === s.id
                ? `<div class="pin-form" data-no-card-click="1">
                    <input type="text" placeholder="Paste coords, Maps URL, or Hindi/EN school name" data-pin-input="${escapeHtml(s.id)}" />
                    <button class="mini-action" type="button" data-pin-save="${escapeHtml(s.id)}">Apply</button>
                  </div>`
                : ""
            }
          </div>`
        : "";

      return `
        <div class="school-item${mapped ? "" : " is-unmapped"}" data-id="${escapeHtml(s.id)}">
          <div class="school-item-top">
            <div class="school-name">${escapeHtml(s.n)}</div>
            <span class="badge ${badgeCls}">${escapeHtml(s.st)}</span>
          </div>
          <div class="school-sub">
            <span>${escapeHtml(s.d)} &bull; ${escapeHtml(s.b)} &bull; ${escapeHtml(cleanPlace(s.v) || "—")}</span>
            ${locLabel}
          </div>
          ${actionsHtml}
        </div>
      `;
    })
    .join("");

  const showMore =
    list.length > state.renderedLimit
      ? `<button id="showMoreBtn" class="show-more-btn" type="button">Show more (${(list.length - state.renderedLimit).toLocaleString()} remaining)</button>`
      : "";

  els.schoolList.innerHTML = html + showMore;

  const moreBtn = document.getElementById("showMoreBtn");
  if (moreBtn) {
    moreBtn.addEventListener("click", () => {
      state.renderedLimit += PAGE_SIZE;
      renderSchoolList();
    });
  }
}

/* ---------- Google Maps ---------- */

function loadGoogleMaps() {
  if (window.google && window.google.maps) {
    window.initGoogleMap();
    return;
  }
  const s = document.createElement("script");
  s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GMAPS_API_KEY)}&callback=initGoogleMap`;
  s.async = true;
  s.defer = true;
  document.head.appendChild(s);
}

window.initGoogleMap = function initGoogleMap() {
  state.map = new google.maps.Map(document.getElementById("map"), {
    center: RAJASTHAN_CENTER,
    zoom: 7,
    zoomControl: false,
    mapTypeControl: true,
    streetViewControl: true,
    fullscreenControl: true,
    styles: [
      { featureType: "poi.business", stylers: [{ visibility: "off" }] },
      { featureType: "transit", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
    ],
  });
  state.geocoder = new google.maps.Geocoder();
  state.infoWindow = new google.maps.InfoWindow();
  state.map.addListener("click", (ev) => {
    if (!state.pickingSchoolId) return;
    const school = state.schoolById.get(state.pickingSchoolId);
    if (!school) {
      cancelPickMode();
      return;
    }
    const lat = ev.latLng.lat();
    const lng = ev.latLng.lng();
    const range = checkWithinBlockRange(lat, lng, school);
    if (!range.ok) {
      showToast(`Rejected: ${range.km.toFixed(1)} km away — outside ${school.b} block range (<= ${BLOCK_RANGE_KM} km).`, 4500);
      return;
    }
    saveSchoolCoord(school, lat, lng, "manual");
    cancelPickMode();
    applyFilters(true);
    focusSchool(school.id);
    showToast(`Pinned ${school.n} (${range.km.toFixed(1)} km from ${school.b} center).`);
  });
  state.mapReady = true;
  if (state.schools.length > 0) {
    renderMapMarkers(false);
  }
};

function startPickMode(school) {
  state.pickingSchoolId = school.id;
  if (state.map) state.map.setOptions({ draggableCursor: "crosshair" });
  const bc = getBlockCenter(school);
  if (state.mapReady) {
    if (hasExactCoord(school)) {
      state.map.panTo({ lat: school.lat, lng: school.lng });
      state.map.setZoom(15);
    } else {
      state.map.panTo(bc);
      state.map.setZoom(12);
    }
  }
  if (els.mapPillHint) {
    els.mapPillHint.textContent = `Click the exact school location on map for ${school.n}`;
  }
  renderSchoolList();
  closeDrawer();
  showToast(`Click on the Google Map to mark ${school.n} (must be within ${BLOCK_RANGE_KM} km of ${school.b}).`, 5000);
}

function cancelPickMode() {
  state.pickingSchoolId = null;
  if (state.map) state.map.setOptions({ draggableCursor: null });
  updateStats();
}

function makeMarkerIcon(status) {
  const fill = status === "Occupied" ? "#159447" : status === "Empty" ? "#dc3545" : "#d97706";
  return {
    path: google.maps.SymbolPath.CIRCLE,
    fillColor: fill,
    fillOpacity: 0.92,
    strokeColor: "#ffffff",
    strokeWeight: 1.5,
    scale: 6.5,
  };
}

function buildPopupHtml(s) {
  const badgeCls =
    s.st === "Occupied" ? "badge-occupied" : s.st === "Empty" ? "badge-empty" : "badge-mixed";
  const precisionLabel =
    s.loc === "school_search"
      ? "School Search"
      : s.loc === "manual"
      ? "Manual Pin"
      : s.loc === "village_exact"
      ? "Exact Spelling"
      : "Verified Village";
  const postsHtml = s.posts
    .map(
      (p) => `
      <div class="popup-post">
        <div><strong>${escapeHtml(p.post || "Post")}</strong> &mdash; <strong>${escapeHtml(p.status)}</strong></div>
        <div>Employee: ${escapeHtml(p.emp && p.emp !== "EMPTY" ? p.emp : "Vacant")}</div>
        ${p.cur ? `<div>Type: ${escapeHtml(p.cur)}</div>` : ""}
      </div>`
    )
    .join("");

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lng}`;
  const isCustomPin = s.loc === "manual" || s.loc === "school_search";
  const leftAction = isCustomPin
    ? `<button class="iw-btn" type="button" onclick="window.__clearSchoolPin('${escapeHtml(s.id)}')">Remove pin</button>`
    : `<button class="link-btn" type="button" onclick="window.__repickSchoolPin('${escapeHtml(s.id)}')">Adjust pin</button>`;

  return `
    <div class="popup">
      <h3>${escapeHtml(s.n)}</h3>
      <div class="popup-badges">
        <span class="badge ${badgeCls}">${escapeHtml(s.st)}</span>
        <span class="badge loc-pill">${escapeHtml(precisionLabel)}</span>
      </div>
      <div class="details">
        <div class="k">School ID</div><div class="v">${escapeHtml(s.id)}</div>
        <div class="k">District / Block</div><div class="v">${escapeHtml(s.d)} / ${escapeHtml(s.b)}</div>
        <div class="k">Village</div><div class="v">${escapeHtml(cleanPlace(s.v) || "—")}</div>
        <div class="k">Panchayat</div><div class="v">${escapeHtml(cleanPlace(s.p) || "—")}</div>
        <div class="k">Coordinates</div><div class="v">${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}</div>
      </div>
      <div class="popup-posts">${postsHtml}</div>
      <div class="popup-foot">
        ${leftAction}
        <a href="${mapsUrl}" target="_blank" rel="noopener">Open in Google Maps &rarr;</a>
      </div>
    </div>
  `;
}

window.__clearSchoolPin = function (id) {
  const s = state.schoolById.get(id);
  if (!s) return;
  clearSchoolCoord(s);
  applyFilters(true);
  showToast(`Removed pin for ${s.n}`);
};

window.__repickSchoolPin = function (id) {
  const s = state.schoolById.get(id);
  if (!s) return;
  if (state.infoWindow) state.infoWindow.close();
  startPickMode(s);
};

function renderMapMarkers(isFiltered, preserveView = false) {
  if (!state.mapReady) return;

  if (state.infoWindow) state.infoWindow.close();
  if (state.clusterer) state.clusterer.clearMarkers();
  for (const m of state.markersById.values()) {
    m.setMap(null);
  }
  state.markersById.clear();

  const markers = [];
  const bounds = new google.maps.LatLngBounds();

  for (const s of state.filteredSchools) {
    if (!hasExactCoord(s)) continue;
    const pos = { lat: s.lat, lng: s.lng };
    const marker = new google.maps.Marker({
      position: pos,
      title: s.n,
      icon: makeMarkerIcon(s.st),
    });

    marker.addListener("click", () => {
      state.infoWindow.setContent(buildPopupHtml(s));
      state.infoWindow.open(state.map, marker);
    });

    state.markersById.set(s.id, marker);
    markers.push(marker);
    bounds.extend(pos);
  }

  if (window.markerClusterer && window.markerClusterer.MarkerClusterer) {
    const opts = { map: state.map, markers };
    if (window.markerClusterer.SuperClusterAlgorithm) {
      opts.algorithm = new window.markerClusterer.SuperClusterAlgorithm({ maxZoom: 14 });
    }
    state.clusterer = new window.markerClusterer.MarkerClusterer(opts);
  } else {
    for (const m of markers) m.setMap(state.map);
  }

  if (preserveView) return;

  if (markers.length === 1) {
    state.map.panTo(markers[0].getPosition());
    state.map.setZoom(15);
  } else if (markers.length > 1) {
    state.map.fitBounds(bounds);
  } else if (isFiltered && els.districtFilter.value && DISTRICT_CENTERS[els.districtFilter.value]) {
    state.map.panTo(DISTRICT_CENTERS[els.districtFilter.value]);
    state.map.setZoom(10);
  } else {
    state.map.panTo(RAJASTHAN_CENTER);
    state.map.setZoom(7);
  }
}

function focusSchool(schoolId) {
  const s = state.schoolById.get(schoolId);
  if (!s || !state.mapReady) return;

  if (!hasExactCoord(s)) {
    const bc = getBlockCenter(s);
    state.map.panTo(bc);
    state.map.setZoom(11);
    showToast(`Location not found for ${s.n}. Click "Find School" or "Google Maps" to locate.`);
    closeDrawer();
    return;
  }

  state.map.panTo({ lat: s.lat, lng: s.lng });
  state.map.setZoom(15);

  const marker = state.markersById.get(schoolId);
  if (marker) {
    state.infoWindow.setContent(buildPopupHtml(s));
    state.infoWindow.open(state.map, marker);
  }
  closeDrawer();
}

/* ---------- Manual School Search (Strict School + Block-Range Verified) ---------- */

function getDistinctWords(school) {
  const distSet = new Set(
    `${school.b} ${school.d}`.toLowerCase().match(/[a-z]+/g) || []
  );
  const cleanN = cleanPlace(school.n);
  const cleanV = cleanPlace(school.v).replace(/\s*-\s*WARD\s*NO\.?-?\s*\d+.*$/i, "");
  const words = `${cleanN} ${cleanV}`.toLowerCase().match(/[a-z]{3,}/g) || [];
  return [...new Set(words.filter((w) => !STOPWORDS.has(w) && !distSet.has(w)))];
}

function addressMatchesSchoolTokens(addr, school, allowLooseHindi = false) {
  const latin = devanagariToLatin(addr || "");
  const low = latin.toLowerCase();
  const isSchoolPoi = /school|vidyalaya|vidhyalaya|balika|madhyamik|sr\.?\s*sec|secondary|high/i.test(low);
  if (!isSchoolPoi) return false;
  const tokens = getDistinctWords(school);
  if (tokens.length === 0) return true;
  return tokens.some((tok) => {
    const safe = allowLooseHindi
      ? tok.replace(/w/g, "[wv]").replace(/v/g, "[wv]").replace(/ee/g, "(?:ee|i)").replace(/oo/g, "(?:oo|u)").replace(/u/g, "(?:oo|u)").replace(/i/g, "(?:ee|i)").replace(/aa/g, "(?:aa|a)")
      : tok;
    return new RegExp(`\\b${safe}\\b`, "i").test(low);
  });
}

async function fetchPhotonCandidates(query, center) {
  try {
    const params = new URLSearchParams({
      q: query,
      lat: String(center.lat),
      lon: String(center.lng),
      limit: "6",
    });
    const resp = await fetch(`https://photon.komoot.io/api/?${params.toString()}`);
    if (!resp.ok) return [];
    const data = await resp.json();
    return data.features || [];
  } catch {
    return [];
  }
}

function villageAnchorMatches(addr, villageText) {
  const low = (addr || "").toLowerCase();
  const words = (villageText || "").toLowerCase().match(/[a-z]{3,}/g) || [];
  if (words.length === 0) return false;
  return words.some((w) => {
    const safe = w
      .replace(/w/g, "[wv]")
      .replace(/v/g, "[wv]")
      .replace(/ee/g, "(?:ee|i)")
      .replace(/oo/g, "(?:oo|u)")
      .replace(/u/g, "(?:oo|u)")
      .replace(/i/g, "(?:ee|i)")
      .replace(/aa/g, "(?:aa|a)");
    return new RegExp(`\\b${safe}\\b`, "i").test(low);
  });
}

async function fetchArcgisCandidates(query, center, distanceMeters) {
  const params = new URLSearchParams({
    SingleLine: query,
    countryCode: "IND",
    location: `${center.lng},${center.lat}`,
    distance: String(distanceMeters),
    maxLocations: "5",
    outFields: "Match_addr,Addr_type,PlaceName",
    f: "json",
  });
  const resp = await fetch(
    `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?${params.toString()}`
  );
  if (!resp.ok) return [];
  const data = await resp.json();
  return data.candidates || [];
}

function geocodeGoogleSchool(query) {
  return new Promise((resolve) => {
    if (!state.geocoder || state.googleGeocodingDenied) {
      resolve({ ok: false, status: "DENIED" });
      return;
    }
    state.geocoder.geocode({ address: query, componentRestrictions: { country: "IN" } }, (results, status) => {
      if (status === "OK" && results && results[0]) {
        const loc = results[0].geometry.location;
        resolve({
          ok: true,
          lat: loc.lat(),
          lng: loc.lng(),
          addr: results[0].formatted_address || "",
          types: results[0].types || [],
        });
      } else {
        if (status === "REQUEST_DENIED") state.googleGeocodingDenied = true;
        resolve({ ok: false, status });
      }
    });
  });
}

async function searchSchoolInBlock(school, customQuery = "") {
  const bc = getBlockCenter(school);
  const cleanName = cleanPlace(school.n);
  const cleanV = cleanPlace(school.v)
    .replace(/\s*-\s*WARD\s*NO\.?-?\s*\d+.*$/i, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/_[A-Z]+$/i, "")
    .trim();
  const distName = school.d === "S.MADHOPUR" ? "SAWAI MADHOPUR" : school.d;
  const query = customQuery.trim() || [cleanName, cleanV, school.b, distName, "Rajasthan, India"].filter(Boolean).join(", ");
  const hindiQuery = toHindiSchoolQuery(school);

  // 1. Try Google Geocoder first (if billing enabled on key)
  if (!state.googleGeocodingDenied && state.geocoder) {
    for (const q of [query, hindiQuery]) {
      const gRes = await geocodeGoogleSchool(q);
      if (gRes.ok) {
        const range = checkWithinBlockRange(gRes.lat, gRes.lng, school);
        const isSpecific = !gRes.types.includes("administrative_area_level_2") && !gRes.types.includes("administrative_area_level_3");
        if (range.ok && isSpecific && addressMatchesSchoolTokens(gRes.addr, school, true)) {
          return { ok: true, lat: gRes.lat, lng: gRes.lng, km: range.km };
        }
      }
    }
  }

  // 2. Block-bounded ArcGIS school POI search (strictly <= 35 km of Block center)
  const poiCands = await fetchArcgisCandidates(query, bc, BLOCK_RANGE_KM * 1000);
  for (const cand of poiCands) {
    const attrs = cand.attributes || {};
    const atype = attrs.Addr_type || "";
    const loc = cand.location;
    if (!loc || cand.score < 85) continue;
    if (!["POI", "PointAddress", "StreetAddress"].includes(atype)) continue;

    const fullAddr = `${attrs.PlaceName || ""} ${attrs.Match_addr || cand.address || ""}`;
    if (!addressMatchesSchoolTokens(fullAddr, school, false)) continue;

    const range = checkWithinBlockRange(loc.y, loc.x, school);
    if (range.ok) {
      return { ok: true, lat: loc.y, lng: loc.x, km: range.km };
    }
  }

  // 2b. Hindi + English school search on OpenStreetMap Photon within block range (<= 35 km)
  for (const hq of customQuery.trim() ? [customQuery.trim(), hindiQuery] : [hindiQuery]) {
    const feats = await fetchPhotonCandidates(hq, bc);
    for (const f of feats) {
      const coords = f.geometry && f.geometry.coordinates;
      const props = f.properties || {};
      if (!coords || coords.length < 2) continue;
      const [lng, lat] = coords;
      const range = checkWithinBlockRange(lat, lng, school);
      if (!range.ok) continue;
      const label = [props.name, props.street, props.locality, props.district, props.city].filter(Boolean).join(" ");
      const isSchool =
        props.osm_value === "school" ||
        /school|vidyalaya|\u0935\u093F\u0926\u094D\u092F\u093E\u0932\u092F|\u0930\u093E\.|\u0909\.\u092E\u093E\.\u0935\u093F/i.test(label);
      if (isSchool && addressMatchesSchoolTokens(label, school, true)) {
        return { ok: true, lat, lng, km: range.km };
      }
    }
  }

  // 3. When school POI omits village name in Match_addr, verify village or school-name place
  //    within block range and match a school POI within 3.5 km of that verified anchor
  const anchorCandidates = [];
  if (cleanV && cleanV.length >= 3) anchorCandidates.push(cleanV);
  for (const w of getDistinctWords(school)) {
    if (!anchorCandidates.some((x) => x.toLowerCase() === w)) anchorCandidates.push(w);
  }

  let anchor = null;
  for (const candName of anchorCandidates.slice(0, 3)) {
    const vQuery = `${candName}, ${school.b}, ${distName}, Rajasthan, India`;
    const vCands = await fetchArcgisCandidates(vQuery, bc, BLOCK_RANGE_KM * 1000);
    for (const vc of vCands) {
      const vattrs = vc.attributes || {};
      const vtype = vattrs.Addr_type || "";
      const vloc = vc.location;
      if (!vloc || vc.score < 88) continue;
      if (!["Locality", "Neighborhood", "PopulatedPlace", "POI", "PointAddress", "StreetAddress"].includes(vtype)) continue;
      const vaddr = `${vattrs.PlaceName || ""} ${vattrs.Match_addr || vc.address || ""}`;
      if (!villageAnchorMatches(vaddr, candName)) continue;
      const vrange = checkWithinBlockRange(vloc.y, vloc.x, school);
      if (vrange.ok) {
        anchor = { lat: vloc.y, lng: vloc.x, km: vrange.km };
        break;
      }
    }
    if (anchor) break;
  }

  if (anchor) {
    for (const cand of poiCands) {
      const attrs = cand.attributes || {};
      const atype = attrs.Addr_type || "";
      const loc = cand.location;
      if (!loc || cand.score < 85) continue;
      if (!["POI", "PointAddress", "StreetAddress"].includes(atype)) continue;
      const fullAddr = `${attrs.PlaceName || ""} ${attrs.Match_addr || cand.address || ""}`;
      if (!/school|vidyalaya|vidhyalaya|balika|madhyamik|secondary|high/i.test(fullAddr)) continue;
      if (haversineKm(loc.y, loc.x, anchor.lat, anchor.lng) <= 3.5) {
        const range = checkWithinBlockRange(loc.y, loc.x, school);
        if (range.ok) return { ok: true, lat: loc.y, lng: loc.x, km: range.km };
      }
    }
  }

  return { ok: false, reason: `No verified school location found within ${school.b} range` };
}

function parseManualLatLng(raw) {
  const str = String(raw || "").trim();
  const pin3d4d = str.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (pin3d4d) return { lat: parseFloat(pin3d4d[1]), lng: parseFloat(pin3d4d[2]) };
  const qMatch = str.match(/[?&](?:q|ll|destination|center)=(-?\d+\.\d+)(?:,|%2C|\s)+(-?\d+\.\d+)/i);
  if (qMatch) return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2]) };
  const atMatch = str.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
  if (atMatch) return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) };
  const pairMatch = str.match(/^(-?\d+\.\d+)[,\s]+(-?\d+\.\d+)$/);
  if (pairMatch) return { lat: parseFloat(pairMatch[1]), lng: parseFloat(pairMatch[2]) };
  return null;
}

/* ---------- Drawer & Events ---------- */

function openDrawer() {
  els.sidebar.classList.add("is-open");
  els.drawerBackdrop.hidden = false;
}

function closeDrawer() {
  els.sidebar.classList.remove("is-open");
  els.drawerBackdrop.hidden = true;
}

els.drawerToggleBtn.addEventListener("click", () => {
  if (els.sidebar.classList.contains("is-open")) closeDrawer();
  else openDrawer();
});
els.drawerCloseBtn.addEventListener("click", closeDrawer);
els.drawerBackdrop.addEventListener("click", closeDrawer);

els.districtFilter.addEventListener("change", () => {
  updateBlockOptions();
  applyFilters();
});
els.blockFilter.addEventListener("change", applyFilters);
els.postFilter.addEventListener("change", applyFilters);
els.statusFilter.addEventListener("change", applyFilters);
els.locationFilter.addEventListener("change", applyFilters);

let searchTimer;
els.searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(applyFilters, 160);
});

els.exportStaticBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state.schools)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "schools_static.json";
  a.click();
  URL.revokeObjectURL(url);
  showToast("Exported schools_static.json");
});

if (els.zoomInBtn) {
  els.zoomInBtn.addEventListener("click", () => {
    if (!state.mapReady) return;
    state.map.setZoom((state.map.getZoom() || 7) + 1);
  });
}

if (els.zoomOutBtn) {
  els.zoomOutBtn.addEventListener("click", () => {
    if (!state.mapReady) return;
    state.map.setZoom(Math.max(4, (state.map.getZoom() || 7) - 1));
  });
}

if (els.zoomFitBtn) {
  els.zoomFitBtn.addEventListener("click", () => {
    if (!state.mapReady) return;
    const isFiltered = Boolean(
      els.districtFilter.value ||
        els.blockFilter.value ||
        els.postFilter.value ||
        els.statusFilter.value ||
        els.searchInput.value.trim()
    );
    renderMapMarkers(isFiltered, false);
  });
}

els.schoolList.addEventListener("click", async (e) => {
  const findBtn = e.target.closest("[data-find-id]");
  if (findBtn) {
    e.stopPropagation();
    const id = findBtn.getAttribute("data-find-id");
    const school = state.schoolById.get(id);
    if (!school) return;
    findBtn.disabled = true;
    findBtn.textContent = "Searching...";
    try {
      const res = await searchSchoolInBlock(school);
      if (res.ok) {
        saveSchoolCoord(school, res.lat, res.lng, "school_search");
        applyFilters(true);
        focusSchool(id);
        showToast(`Marked school within ${school.b} range (${res.km.toFixed(1)} km from block center).`);
      } else {
        showToast(res.reason || "Location not found");
        findBtn.disabled = false;
        findBtn.textContent = "Find (EN/HI)";
      }
    } catch {
      showToast("Search failed — kept as Location not found.");
      findBtn.disabled = false;
      findBtn.textContent = "Find (EN/HI)";
    }
    return;
  }

  const pickBtn = e.target.closest("[data-pick-id]");
  if (pickBtn) {
    e.stopPropagation();
    const id = pickBtn.getAttribute("data-pick-id");
    const school = state.schoolById.get(id);
    if (!school) return;
    if (state.pickingSchoolId === id) {
      cancelPickMode();
      renderSchoolList();
    } else {
      startPickMode(school);
    }
    return;
  }

  const pinToggle = e.target.closest("[data-pin-toggle]");
  if (pinToggle) {
    e.stopPropagation();
    const id = pinToggle.getAttribute("data-pin-toggle");
    state.openPinFormId = state.openPinFormId === id ? null : id;
    renderSchoolList();
    return;
  }

  const pinSave = e.target.closest("[data-pin-save]");
  if (pinSave) {
    e.stopPropagation();
    const id = pinSave.getAttribute("data-pin-save");
    const school = state.schoolById.get(id);
    const input = els.schoolList.querySelector(`[data-pin-input="${CSS.escape(id)}"]`);
    const rawVal = (input ? input.value : "").trim();
    if (!school || !rawVal) return;

    const coords = parseManualLatLng(rawVal);
    if (coords) {
      const range = checkWithinBlockRange(coords.lat, coords.lng, school);
      if (!range.ok) {
        showToast(`Rejected: ${range.km.toFixed(1)} km away — outside ${school.b} block range (<= ${BLOCK_RANGE_KM} km).`, 4500);
        return;
      }
      saveSchoolCoord(school, coords.lat, coords.lng, "manual");
      state.openPinFormId = null;
      applyFilters(true);
      focusSchool(id);
      showToast(`Pinned ${school.id} (${range.km.toFixed(1)} km from ${school.b} center).`);
      return;
    }

    if (/https?:\/\/|cid=|goo\.gl/i.test(rawVal)) {
      showToast("This Google Maps link has only a Place CID, not lat/lng. Right-click the pin on Google Maps to copy lat, lng or use Pick on Map.", 5500);
      return;
    }

    pinSave.disabled = true;
    pinSave.textContent = "...";
    try {
      const res = await searchSchoolInBlock(school, rawVal);
      if (res.ok) {
        saveSchoolCoord(school, res.lat, res.lng, "school_search");
        state.openPinFormId = null;
        applyFilters(true);
        focusSchool(id);
        showToast(`Matched Hindi/EN search within ${school.b} range (${res.km.toFixed(1)} km from block center).`);
      } else {
        showToast(res.reason || "No verified school location found within block range.");
        pinSave.disabled = false;
        pinSave.textContent = "Apply";
      }
    } catch {
      showToast("Search failed — kept as Location not found.");
      pinSave.disabled = false;
      pinSave.textContent = "Apply";
    }
    return;
  }

  if (e.target.closest("[data-no-card-click]")) return;

  const item = e.target.closest("[data-id]");
  if (!item) return;
  focusSchool(item.getAttribute("data-id"));
});

/* ---------- Boot ---------- */

async function boot() {
  loadGoogleMaps();
  try {
    const [schoolsRes, blocksRes] = await Promise.all([
      fetch("data/schools_static.json"),
      fetch("data/block_centers.json").catch(() => null),
    ]);
    if (!schoolsRes.ok) throw new Error(`HTTP ${schoolsRes.status}`);
    const data = await schoolsRes.json();
    if (blocksRes && blocksRes.ok) {
      state.blockCenters = await blocksRes.json();
    }

    const saved = loadSavedCoords();
    for (const s of data) {
      state.origSchoolsById.set(s.id, { lat: s.lat, lng: s.lng, loc: s.loc });
      if (s.lat == null && saved[s.id]) {
        s.lat = saved[s.id].lat;
        s.lng = saved[s.id].lng;
        s.loc = saved[s.id].loc || "school_search";
      }
    }

    state.schools = data;
    state.schoolById = new Map(data.map((s) => [s.id, s]));
    populateFilters();
    applyFilters();
  } catch {
    els.schoolList.innerHTML = `<div class="empty-state">Failed to load static dataset (data/schools_static.json).</div>`;
    showToast("Could not load static school dataset.", 4500);
  }
}

boot();
