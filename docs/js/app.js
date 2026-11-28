'use strict';
// Sternenhimmel: Himmelskarte zum Hochhalten, Vorlesen, Suchspiel und Weltall-Wissen.
const VERSION = '1.3.8';
const A = window.Astronomy;
const RAD = Math.PI / 180, DEG = 180 / Math.PI;
const $ = (id) => document.getElementById(id);

// ---------- Einstellungen und Fortschritt (nur lokal auf dem Gerät) ----------
const SPEICHER = 'sternenhimmel-v1';
const E = Object.assign({
  modus: null, name: '', auto: true, stimme: '', tempo: 0.92, rot: false, linien: true,
  lat: null, lon: null, nordKorrektur: 0, gefunden: {}, gelernt: {},
}, JSON.parse(localStorage.getItem(SPEICHER) || '{}'));
const URL_P = new URLSearchParams(location.search);
const ZEIT_VERSATZ = URL_P.get('zeit') ? new Date(URL_P.get('zeit')).getTime() - Date.now() : 0;
const jetzt = () => new Date(Date.now() + ZEIT_VERSATZ);
const sichern = () => localStorage.setItem(SPEICHER, JSON.stringify(E));
const istKind = () => E.modus !== 'gross';

// ---------- Vorlesen ----------
const Sprache = {
  stimmen: [],
  laden() {
    this.stimmen = speechSynthesis.getVoices().filter((v) => v.lang && v.lang.toLowerCase().startsWith('de'));
    const sel = $('e-stimme'); if (!sel) return;
    sel.innerHTML = (this.stimmen.length ? '<option value="">automatisch</option>' : '<option value="">Stimme aus den iPad-Einstellungen</option>') + this.stimmen.map((v) => `<option value="${v.voiceURI}">${v.name}</option>`).join('');
    sel.value = E.stimme;
  },
  waehlen() {
    if (!this.stimmen.length) this.laden(); // iOS meldet geladene Stimmen oft nicht von selbst
    if (E.stimme) { const v = this.stimmen.find((s) => s.voiceURI === E.stimme); if (v) return v; }
    const rang = (v) => (/premium/i.test(v.name + v.voiceURI) ? 0 : /enhanced|verbessert/i.test(v.name + v.voiceURI) ? 2 : 4) + (/anna|petra|helena/i.test(v.name) ? 0 : 1) + (v.lang === 'de-DE' ? 0 : 1);
    return this.stimmen.slice().sort((a, b) => rang(a) - rang(b))[0] || null;
  },
  sag(text, wennFertig) {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const saetze = text.match(/[^.!?]+[.!?]*/g) || [text];
    const stimme = this.waehlen();
    saetze.forEach((s, i) => {
      const u = new SpeechSynthesisUtterance(s.trim());
      u.lang = 'de-DE'; if (stimme) u.voice = stimme;
      u.rate = E.tempo; u.pitch = istKind() ? 1.08 : 1;
      if (i === saetze.length - 1 && wennFertig) u.onend = wennFertig;
      speechSynthesis.speak(u);
    });
  },
  stopp() { if ('speechSynthesis' in window) speechSynthesis.cancel(); },
};
if ('speechSynthesis' in window) {
  speechSynthesis.onvoiceschanged = () => Sprache.laden();
  // iOS liefert die Liste oft erst nach einer Weile und meldet sich nicht: einige Sekunden nachfragen
  let versuche = 0;
  const nachfragen = () => { Sprache.laden(); if (!Sprache.stimmen.length && ++versuche < 40) setTimeout(nachfragen, 250); };
  nachfragen();
}

// ---------- Kleine Klänge ----------
let audio = null;
function klang(art) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const toene = art === 'hurra' ? [523, 659, 784, 1047] : art === 'richtig' ? [659, 880] : [330, 262];
    toene.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const t = audio.currentTime + i * 0.12;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.55);
    });
  } catch (e) { /* ohne Ton weiter */ }
}

// iOS gibt Ton erst nach einer Berührung frei
document.addEventListener('pointerdown', () => {
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch (e) { }
}, { passive: true });
const geraet = /iPhone|Android.+Mobile/.test(navigator.userAgent) ? 'das Handy' : 'das iPad';

// ---------- Konfetti ----------
const Konfetti = {
  teile: [], c: null, ctx: null,
  los() {
    this.c = $('konfetti'); this.ctx = this.c.getContext('2d');
    this.c.width = innerWidth * devicePixelRatio; this.c.height = innerHeight * devicePixelRatio;
    const farben = ['#ffd36b', '#7aa8ff', '#ff7ac8', '#7affc1', '#ffffff'];
    for (let i = 0; i < 140; i++) this.teile.push({ x: this.c.width / 2, y: this.c.height / 2, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.9) * 30,
      s: (4 + Math.random() * 6) * devicePixelRatio, f: farben[i % farben.length], l: 90 + Math.random() * 40, stern: Math.random() < 0.4 });
    if (this.teile.length === 140) requestAnimationFrame(() => this.schritt());
  },
  schritt() {
    const { ctx, c } = this; ctx.clearRect(0, 0, c.width, c.height);
    this.teile = this.teile.filter((p) => p.l-- > 0);
    for (const p of this.teile) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.9; p.vx *= 0.98;
      ctx.fillStyle = p.f; ctx.globalAlpha = Math.min(1, p.l / 30);
      if (p.stern) { ctx.font = `${p.s * 3}px sans-serif`; ctx.fillText('⭐', p.x, p.y); } else ctx.fillRect(p.x, p.y, p.s, p.s * 0.6);
    }
    ctx.globalAlpha = 1;
    if (this.teile.length) requestAnimationFrame(() => this.schritt()); else ctx.clearRect(0, 0, c.width, c.height);
  },
};

// ---------- Vektorhelfer ----------
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const vonAzAlt = (az, alt) => [Math.cos(alt * RAD) * Math.sin(az * RAD), Math.cos(alt * RAD) * Math.cos(az * RAD), Math.sin(alt * RAD)];
const azAltVon = (v) => [((Math.atan2(v[0], v[1]) * DEG) + 360) % 360, Math.asin(Math.max(-1, Math.min(1, v[2]))) * DEG];
const RICHTUNGEN = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
const KURZ = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
const richtungWort = (az) => RICHTUNGEN[Math.round(az / 45) % 8];
function hoeheWort(alt) {
  if (alt < 0) return 'gerade unter dem Horizont, also nicht zu sehen';
  if (alt < 15) return 'ganz tief über dem Boden';
  if (alt < 35) return 'nicht sehr hoch';
  if (alt < 60) return 'halb hoch am Himmel';
  return 'hoch oben, fast über deinem Kopf';
}

// ---------- Himmel berechnen ----------
const H = {
  zeit: jetzt(), obs: null, sterne: null, mw: null, linien: {}, mitten: {}, koerper: [], deep: [], sonneAlt: -90, sonne: [0, 0, -1],
  mondPhase: 0, mondWinkel: 0,
};
function setzeOrt(lat, lon) { E.lat = lat; E.lon = lon; sichern(); H.obs = new A.Observer(lat, lon, 100); berechne(); }
function enu(raDeg, decDeg, lst, sphi, cphi) {
  const h = (lst - raDeg) * RAD, d = decDeg * RAD, cd = Math.cos(d), sd = Math.sin(d), ch = Math.cos(h);
  return [-cd * Math.sin(h), cphi * sd - sphi * cd * ch, sphi * sd + cphi * cd * ch];
}
function berechne() {
  if (!H.obs) return;
  const d = H.zeit;
  const lst = (A.SiderealTime(d) * 15 + E.lon + 360) % 360;
  const sphi = Math.sin(E.lat * RAD), cphi = Math.cos(E.lat * RAD);
  if (!H.sterne) H.sterne = new Float32Array(SKY_STARS.length * 3);
  SKY_STARS.forEach((s, i) => { const v = enu(s[0], s[1], lst, sphi, cphi); H.sterne.set(v, i * 3); });
  if (!H.mw) H.mw = new Float32Array(SKY_MW.length * 3);
  SKY_MW.forEach((p, i) => { const v = enu(p[0], p[1], lst, sphi, cphi); H.mw.set(v, i * 3); });
  for (const [id, c] of Object.entries(SKY_CONS)) {
    H.linien[id] = c.lines.map((seg) => seg.map(([ra, de]) => enu(ra, de, lst, sphi, cphi)));
    H.mitten[id] = enu(c.ra, c.dec, lst, sphi, cphi);
  }
  H.deep = DEEPSKY.map((o) => ({ ...o, v: enu(o.ra, o.dec, lst, sphi, cphi) }));
  H.koerper = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'].map((b) => {
    const eq = A.Equator(b, d, H.obs, false, true);
    const v = enu(eq.ra * 15, eq.dec, lst, sphi, cphi);
    let mag = -26.7;
    if (b !== 'Sun') { try { mag = A.Illumination(b, d).mag; } catch (e) { mag = 5; } }
    return { id: b, v, mag, dist: eq.dist };
  });
  const sonne = H.koerper[0];
  H.sonne = sonne.v; H.sonneAlt = azAltVon(sonne.v)[1];
  H.mondPhase = A.MoonPhase(d);
  H.mondWinkel = A.Illumination('Moon', d).phase_angle;
  zeichneNeu = true;
}

// ---------- Blickrichtung ----------
const B = { az: 180, alt: 35, fov: 90, sensor: false, f: vonAzAlt(180, 35), u: null, r: null, nord: null, nordProben: 0 };
function kameraAusAzAlt() {
  B.f = vonAzAlt(B.az, B.alt);
  B.r = [Math.cos(B.az * RAD), -Math.sin(B.az * RAD), 0];
  B.u = cross(B.r, B.f);
}
kameraAusAzAlt();

function drehZ(v, grad) { const c = Math.cos(grad * RAD), s = Math.sin(grad * RAD); return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c, v[2]]; }
const deklination = () => (E.lat > 45 && E.lat < 56 && E.lon > 4 && E.lon < 17 ? 3.5 : 0);
const winkelDiff = (a, b) => ((a - b + 540) % 360) - 180;

function beiLage(e) {
  if (e.alpha == null) return;
  const a = e.alpha * RAD, b = e.beta * RAD, g = e.gamma * RAD;
  const cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b), cG = Math.cos(g), sG = Math.sin(g);
  // Spalten der Drehmatrix: Geräte-x, Geräte-y, Geräte-z in Erdkoordinaten (Ost, Nord, Oben)
  const X = [cA * cG - sA * sB * sG, cG * sA + cA * sB * sG, -cB * sG];
  const Y = [-cB * sA, cA * cB, sB];
  const Z = [cA * sG + cG * sA * sB, sA * sG - cA * cG * sB, cB * cG];
  // Bildschirmdrehung aus der Schwerkraft ableiten: Die Gerätekante, die nach oben zeigt, ist oben auf dem Bildschirm.
  // (Die Angabe screen.orientation passte auf manchen iPads nicht zu den Sensordaten.)
  // Zenit in Gerätekoordinaten = dritte Zeile der Drehmatrix
  const zx = X[2], zy = Y[2];
  if (Math.hypot(zx, zy) > 0.35) {
    const roh = Math.atan2(zx, zy) * DEG; // 0 = Oberkante oben, 90 = rechte Kante oben
    const kandidat = ((Math.round(roh / 90) * 90) % 360 + 360) % 360;
    // Nur umschalten, wenn klar gedreht (gegen Flattern an der Grenze)
    if (B.bildDreh == null || Math.abs(winkelDiff(roh, B.bildDreh)) > 60) B.bildDreh = kandidat;
  }
  const w = (B.bildDreh || 0) * RAD;
  B.diag = { a: e.alpha, b: e.beta, g: e.gamma, k: e.webkitCompassHeading, dreh: B.bildDreh, os: (screen.orientation && screen.orientation.angle) ?? window.orientation };
  const rechts = [X[0] * Math.cos(w) - Y[0] * Math.sin(w), X[1] * Math.cos(w) - Y[1] * Math.sin(w), X[2] * Math.cos(w) - Y[2] * Math.sin(w)];
  const hoch = [X[0] * Math.sin(w) + Y[0] * Math.cos(w), X[1] * Math.sin(w) + Y[1] * Math.cos(w), X[2] * Math.sin(w) + Y[2] * Math.cos(w)];
  let f = [-Z[0], -Z[1], -Z[2]];
  // Nordrichtung: iOS liefert webkitCompassHeading, Android absolute Werte
  if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) {
    const hz = Math.hypot(f[0], f[1]), hy = Math.hypot(Y[0], Y[1]);
    const achse = hz > hy ? f : Y;
    const roh = Math.atan2(achse[0], achse[1]) * DEG;
    const probe = winkelDiff(e.webkitCompassHeading + deklination(), roh);
    if (B.nord == null) B.nord = probe;
    else { const k = B.nordProben < 30 ? 0.2 : 0.03; B.nord += winkelDiff(probe, B.nord) * k; }
    B.nordProben++;
  } else if (e.absolute) { B.nord = deklination(); }
  const off = (B.nord || 0) + E.nordKorrektur;
  f = drehZ(f, off); let u = drehZ(hoch, off);
  // Glätten gegen Zittern
  if (B.sensor && B.u) { f = norm([B.f[0] * 0.75 + f[0] * 0.25, B.f[1] * 0.75 + f[1] * 0.25, B.f[2] * 0.75 + f[2] * 0.25]);
    u = norm([B.u[0] * 0.75 + u[0] * 0.25, B.u[1] * 0.75 + u[1] * 0.25, B.u[2] * 0.75 + u[2] * 0.25]); }
  B.f = norm(f); B.r = norm(cross(B.f, u)); B.u = cross(B.r, B.f);
  zeichneNeu = true;
}

async function sensorUmschalten() {
  if (B.sensor) { B.sensor = false; window.removeEventListener('deviceorientation', beiLage); const [az, alt] = azAltVon(B.f); B.az = az; B.alt = Math.max(-10, alt); kameraAusAzAlt(); zeigeSensorKnopf(); return; }
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      const r = await DeviceOrientationEvent.requestPermission();
      if (r !== 'granted') { hinweis('Ohne Erlaubnis für Bewegung kann ich nicht sehen, wohin du zeigst. Du kannst den Himmel aber mit dem Finger verschieben.', 6000); return; }
    }
  } catch (e) { hinweis('Bewegungssensor nicht verfügbar. Verschiebe den Himmel mit dem Finger.', 5000); return; }
  B.sensor = true; B.nordProben = 0;
  window.addEventListener('deviceorientation', beiLage);
  zeigeSensorKnopf();
  hinweis(istKind() ? `Halte ${geraet} hoch zum Himmel!` : 'Gerät zum Himmel halten. Kompass einmal in Achterform schwenken, falls die Richtung nicht stimmt.', 4000);
}
function zeigeSensorKnopf() {
  const k = $('knopf-zeigen');
  k.classList.toggle('an', B.sensor);
  k.textContent = B.sensor ? '✋ Mit dem Finger schieben' : (istKind() ? '📱 Zum Himmel halten' : '📱 Sensor-Modus');
}

// ---------- Satelliten und ISS ----------
const ERDRADIUS = 6371;
const Sat = {
  liste: [], stand: null, ueberfluege: [], letzteSuche: 0, gemeldet: {},
  async laden() {
    try {
      const t = await (await fetch('data/tle.txt', { cache: 'no-cache' })).text();
      const z = t.split('\n').map((x) => x.trim()).filter(Boolean);
      const liste = [];
      for (let i = 0; i + 2 < z.length + 0; i += 3) {
        if (!z[i + 1] || !z[i + 1].startsWith('1 ')) continue;
        const rec = satellite.twoline2satrec(z[i + 1], z[i + 2]);
        const nr = +z[i + 1].slice(2, 7);
        liste.push({ rec, nr, tleName: z[i].replace(/^0 /, ''), v: null, alt: -90, hell: false });
      }
      // ISS-Bahn möglichst frisch: direkt abrufen, sonst die zuletzt gemerkte nehmen
      let frisch = null;
      try {
        const ctl = new AbortController(); setTimeout(() => ctl.abort(), 5000);
        const r = await fetch('https://api.wheretheiss.at/v1/satellites/25544/tles?format=text', { signal: ctl.signal });
        if (r.ok) { frisch = (await r.text()).trim().split('\n').map((x) => x.trim()); localStorage.setItem('sterne-iss-tle', JSON.stringify(frisch)); }
      } catch (e) { }
      if (!frisch) { try { frisch = JSON.parse(localStorage.getItem('sterne-iss-tle') || 'null'); } catch (e) { } }
      if (frisch && frisch.length >= 3 && frisch[1].startsWith('1 25544')) {
        const rec = satellite.twoline2satrec(frisch[1], frisch[2]); const alt = liste.find((x) => x.nr === 25544);
        if (!alt) liste.push({ rec, nr: 25544, tleName: 'ISS (ZARYA)', v: null, alt: -90, hell: false });
        else if (rec.jdsatepoch > alt.rec.jdsatepoch) alt.rec = rec;
      }
      this.liste = liste;
      const iss = liste.find((s) => s.nr === 25544);
      if (iss) { const r = iss.rec; this.stand = new Date(Date.UTC(2000 + r.epochyr, 0, 1) + (r.epochdays - 1) * 86400000); }
      this.sucheUeberfluege(); this.rechne(); zeigeHeute();
    } catch (e) { /* ohne Satelliten weiter */ }
  },
  beobachter() { return { latitude: E.lat * RAD, longitude: E.lon * RAD, height: 0.1 }; },
  sonneEci(d) { const g = A.GeoVector('Sun', d, true); const l = Math.hypot(g.x, g.y, g.z); return [g.x / l, g.y / l, g.z / l]; },
  lage(rec, d, beob, sonne) {
    const pv = satellite.propagate(rec, d); if (!pv || !pv.position) return null;
    const ecf = satellite.eciToEcf(pv.position, satellite.gstime(d));
    const look = satellite.ecfToLookAngles(beob, ecf);
    const p = pv.position, r = [p.x, p.y, p.z];
    const proj_ = dot(r, sonne); const quer = Math.hypot(r[0] - proj_ * sonne[0], r[1] - proj_ * sonne[1], r[2] - proj_ * sonne[2]);
    const hell = proj_ > 0 || quer > ERDRADIUS;
    const az = look.azimuth * DEG, alt = look.elevation * DEG;
    return { v: vonAzAlt(az, alt), az, alt, hell, km: look.rangeSat, hoehe: Math.hypot(...r) - ERDRADIUS };
  },
  rechne() {
    if (!this.liste.length || E.lat == null) return;
    const d = H.zeit, beob = this.beobachter(), sonne = this.sonneEci(d);
    for (const s of this.liste) { const l = this.lage(s.rec, d, beob, sonne); if (l) Object.assign(s, l); else s.alt = -90; }
    // Meldung, sobald die ISS sichtbar über uns fliegt
    const iss = this.iss();
    if (iss && iss.alt > 10 && iss.hell && H.sonneAlt < -3 && this.letzteSuche) {
      const u = this.ueberfluege.find((x) => x.start <= d && x.ende >= d);
      const k = u ? u.start.getTime() : Math.floor(d / 600000);
      if (!this.gemeldet[k]) { this.gemeldet[k] = true; hinweis('🛰️ Die ISS fliegt gerade über uns!', 8000);
        if (E.auto) Sprache.sag(`Schnell, schau nach draußen! Die Raumstation ISS fliegt gerade über uns. Schau nach ${richtungWort(iss.az)}, ${hoeheWort(iss.alt)}.`); zeigeHeute(); }
    }
  },
  iss() { return this.liste.find((s) => s.nr === 25544); },
  // Sichtbare ISS-Überflüge der nächsten drei Tage
  sucheUeberfluege() {
    const iss = this.iss(); if (!iss || E.lat == null) return;
    const beob = this.beobachter(), start = H.zeit.getTime(), schritt = 20000, liste = [];
    let akt = null;
    for (let t = start - 15 * 60000; t < start + 3 * 86400000; t += schritt) {
      const d = new Date(t); const pv = satellite.propagate(iss.rec, d); if (!pv || !pv.position) continue;
      const look = satellite.ecfToLookAngles(beob, satellite.eciToEcf(pv.position, satellite.gstime(d)));
      const el = look.elevation * DEG; let gut = false;
      if (el > 10) {
        const l = this.lage(iss.rec, d, beob, this.sonneEci(d));
        const so = A.Horizon(d, H.obs, ...(() => { const e = A.Equator('Sun', d, H.obs, true, true); return [e.ra, e.dec]; })()).altitude;
        gut = l.hell && so < -3;
        if (gut) { if (!akt) akt = { start: d, azStart: l.az, max: 0 }; if (el > akt.max) { akt.max = el; akt.azMax = l.az; akt.zeitMax = d; } akt.ende = d; akt.azEnde = l.az; }
      }
      if (!gut && akt) { liste.push(akt); akt = null; if (liste.length >= 6) break; }
    }
    if (akt) liste.push(akt);
    this.ueberfluege = liste.filter((u) => u.ende.getTime() > start); this.letzteSuche = start;
  },
  naechster() { return this.ueberfluege.find((u) => u.ende >= H.zeit) || null; },
};
function uhrzeit(d) { const h = d.getHours(), m = d.getMinutes(); return m ? `${h} Uhr ${m}` : `${h} Uhr`; }
function tagWort(d) {
  const heute = new Date(H.zeit); heute.setHours(0, 0, 0, 0);
  const t = Math.round((new Date(d).setHours(0, 0, 0, 0) - heute) / 86400000);
  return t === 0 ? (d.getHours() < 5 ? 'heute Nacht' : 'heute') : t === 1 ? 'morgen' : t === 2 ? 'übermorgen' : d.toLocaleDateString('de-DE', { weekday: 'long' });
}
function ueberflugSatz(u) {
  if (!u) return 'In den nächsten drei Tagen fliegt sie leider nicht sichtbar über uns.';
  if (u.start <= H.zeit) return 'Gerade jetzt kannst du sie sehen! Sie sieht aus wie ein heller Stern, der ruhig und ohne zu blinken über den Himmel zieht.';
  return `Das nächste Mal kannst du sie ${tagWort(u.start)} um ${uhrzeit(u.start)} sehen. Sie kommt aus dem ${richtungWort(u.azStart)}, fliegt ${u.max > 50 ? 'hoch über uns hinweg' : u.max > 25 ? 'halb hoch am Himmel' : 'ziemlich tief'} und verschwindet im ${richtungWort(u.azEnde)}.`;
}

// ---------- Zeichnen ----------
const cv = $('himmel'), ctx = cv.getContext('2d');
let mwCv = null, mwCtx = null;
let W = 0, Hh = 0, dpr = 1, zeichneNeu = true, treffer = [], linienTreffer = [], mwTreffer = [];
function groesse() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; Hh = innerHeight; cv.width = W * dpr; cv.height = Hh * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); zeichneNeu = true; }
addEventListener('resize', groesse);

let skala = 1;
function proj(v, grenze = -0.2) {
  const z = dot(v, B.f); if (z < grenze) return null;
  const k = skala * 2 / (1 + z);
  return [W / 2 + dot(v, B.r) * k, Hh / 2 - dot(v, B.u) * k, z];
}
const imBild = (p, rand = 20) => p && p[0] > -rand && p[0] < W + rand && p[1] > -rand && p[1] < Hh + rand;

function sternFarbe(bv) {
  if (bv < 0) return [170, 195, 255];
  if (bv < 0.3) return [215, 225, 255];
  if (bv < 0.6) return [250, 248, 240];
  if (bv < 1.0) return [255, 238, 200];
  if (bv < 1.4) return [255, 210, 160];
  return [255, 180, 130];
}
function mischen(a, b, t) { return a.map((x, i) => Math.round(x + (b[i] - x) * t)); }

function zeichne() {
  skala = Math.max(W, Hh) / 2 / (2 * Math.tan(B.fov / 4 * RAD));
  treffer = []; linienTreffer = []; mwTreffer = [];
  // Hintergrund nach Sonnenstand
  const s = H.sonneAlt;
  const nacht = [5, 7, 15], daemm = [22, 34, 78], tag = [70, 130, 200];
  const farbe = s > 0 ? tag : s > -6 ? mischen(daemm, tag, (s + 6) / 6) : s > -18 ? mischen(nacht, daemm, (s + 18) / 12) : nacht;
  ctx.fillStyle = `rgb(${farbe})`; ctx.fillRect(0, 0, W, Hh);
  const dunkel = Math.max(0, Math.min(1, (-s - 4) / 10)); // 0 bei Dämmerung, 1 in der Nacht
  const grenzMag = s > 0 ? 0.5 : 1.5 + dunkel * 4.1;
  const zoomF = Math.min(2.2, Math.sqrt(90 / B.fov));

  // Milchstraße: weich gezeichnet in kleiner Auflösung, dann hochskaliert
  if (s < -10) {
    const a0 = Math.min(1, (-s - 10) / 8) * 0.024;
    const f = 12; if (!mwCv) { mwCv = document.createElement('canvas'); mwCtx = mwCv.getContext('2d'); }
    if (mwCv.width !== Math.ceil(W / f)) { mwCv.width = Math.ceil(W / f); mwCv.height = Math.ceil(Hh / f); }
    mwCtx.clearRect(0, 0, mwCv.width, mwCv.height);
    const pix = 2.2 * RAD * skala;
    for (let i = 0; i < SKY_MW.length; i++) {
      const v = [H.mw[i * 3], H.mw[i * 3 + 1], H.mw[i * 3 + 2]];
      if (v[2] < -0.05) continue;
      const p = proj(v, 0); if (!imBild(p, pix * 2)) continue;
      const lvl = SKY_MW[i][2]; const gr = pix * (2 / (1 + p[2]));
      mwCtx.fillStyle = `rgba(185,198,255,${a0 * lvl})`;
      mwCtx.beginPath(); mwCtx.arc(p[0] / f, p[1] / f, Math.max(1.2, gr * 1.1 / f), 0, 7); mwCtx.fill();
      if (i % 2 === 0) mwTreffer.push([p[0], p[1], lvl]);
    }
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(mwCv, 0, 0, W, Hh);
  }

  // Sternbild-Linien
  const ziel = Spiel.ziel;
  if (E.linien && s < -3) {
    ctx.lineWidth = istKind() ? 1.6 : 1.1;
    for (const [id, segs] of Object.entries(H.linien)) {
      const hervor = (ziel && ziel.art === 'sternbild' && ziel.id === id) || (Karte.offen && Karte.offen.art === 'sternbild' && Karte.offen.id === id);
      ctx.strokeStyle = hervor ? 'rgba(255,211,107,0.9)' : `rgba(120,160,255,${0.32 * dunkel + 0.08})`;
      ctx.lineWidth = hervor ? 2.5 : (istKind() ? 1.6 : 1.1);
      ctx.beginPath();
      for (const seg of segs) {
        let vorher = null;
        for (const v of seg) {
          const p = v[2] > -0.03 ? proj(v, 0.05) : null;
          if (p && vorher) { ctx.moveTo(vorher[0], vorher[1]); ctx.lineTo(p[0], p[1]); if (imBild(p) || imBild(vorher)) linienTreffer.push([vorher[0], vorher[1], p[0], p[1], id]); }
          vorher = p;
        }
      }
      ctx.stroke();
    }
  }

  // Sterne
  for (let i = 0; i < SKY_STARS.length; i++) {
    const st = SKY_STARS[i]; if (st[2] > grenzMag) break; // nach Helligkeit sortiert
    const v = [H.sterne[i * 3], H.sterne[i * 3 + 1], H.sterne[i * 3 + 2]];
    if (v[2] < -0.02) continue;
    const p = proj(v, 0.05); if (!imBild(p, 5)) continue;
    const r = Math.max(0.55, (5.8 - st[2]) * 0.62) * zoomF;
    const [cr, cg, cb] = sternFarbe(st[3]);
    const alpha = Math.min(1, 0.35 + (grenzMag - st[2]) * 0.35);
    if (r > 2.4) {
      const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 2.6);
      g.addColorStop(0, `rgba(${cr},${cg},${cb},${alpha})`); g.addColorStop(0.35, `rgba(${cr},${cg},${cb},${alpha * 0.55})`); g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], r * 2.6, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha})`; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill();
    }
    if (st[2] < 4.5) treffer.push({ x: p[0], y: p[1], art: 'stern', idx: i, vorrang: (5 - st[2]) * 3 });
  }

  // Nebel und Galaxien
  if (s < -8) for (const o of H.deep) {
    if (o.v[2] < 0) continue; const p = proj(o.v, 0.05); if (!imBild(p)) continue;
    ctx.strokeStyle = 'rgba(200,210,255,0.5)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(p[0], p[1], 9 * zoomF, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    beschrifte(o.name, p[0], p[1] + 9 * zoomF + 12, 'rgba(210,215,255,0.7)', 11);
    treffer.push({ x: p[0], y: p[1], art: 'deep', id: o.id, vorrang: 12 });
  }

  // Planeten, Mond, Sonne
  for (const k of H.koerper) {
    if (k.v[2] < -0.02) continue;
    const p = proj(k.v, 0.05); if (!imBild(p, 40)) continue;
    if (k.id === 'Sun') { zeichneSonne(p); treffer.push({ x: p[0], y: p[1], art: 'koerper', id: k.id, vorrang: 30 }); continue; }
    if (k.id === 'Moon') { zeichneMond(p, k.v); treffer.push({ x: p[0], y: p[1], art: 'koerper', id: k.id, vorrang: 40 }); continue; }
    if ((k.id === 'Uranus' || k.id === 'Neptune') && istKind()) continue;
    if (k.mag > grenzMag + 0.5 && k.mag > 6) continue;
    const farben = { Mercury: '#d8c7b0', Venus: '#fff6dc', Mars: '#ff8a5c', Jupiter: '#ffe2b8', Saturn: '#f4dc9c', Uranus: '#a8f0ff', Neptune: '#8fb0ff' };
    const r = Math.max(2.5, (3 - k.mag) * 1.3 + 2) * zoomF;
    const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 3);
    g.addColorStop(0, farben[k.id]); g.addColorStop(0.3, farben[k.id] + 'aa'); g.addColorStop(1, farben[k.id] + '00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], r * 3, 0, 7); ctx.fill();
    beschrifte(KOERPER_INFO[k.id].name, p[0], p[1] + r + 16, '#ffe9b0', istKind() ? 15 : 13);
    treffer.push({ x: p[0], y: p[1], art: 'koerper', id: k.id, vorrang: 25 });
  }

  // Satelliten: nur wenn sie von der Sonne angestrahlt werden und es dunkel ist, die ISS immer
  if (E.satelliten !== false) for (const st of Sat.liste) {
    if (st.alt < 0 || !st.v) continue;
    const istIss = st.nr === 25544, sichtbar = st.hell && s < (istIss ? -3 : -5);
    if (!istIss && !sichtbar) continue;
    const p = proj(st.v, 0.05); if (!imBild(p, 20)) continue;
    if (istIss) {
      ctx.fillStyle = sichtbar ? '#fff' : 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(p[0], p[1], sichtbar ? 4.5 * zoomF : 3, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,211,107,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p[0], p[1], 11, 0, 7); ctx.stroke();
      beschrifte(sichtbar ? '🛰️ ISS' : 'ISS (im Erdschatten)', p[0], p[1] - 20, '#ffd36b', istKind() ? 15 : 13);
      treffer.push({ x: p[0], y: p[1], art: 'sat', nr: st.nr, vorrang: 38 });
    } else {
      ctx.fillStyle = 'rgba(235,240,255,0.85)'; ctx.beginPath(); ctx.arc(p[0], p[1], 2.2, 0, 7); ctx.fill();
      if (!istKind() && st.nr === 48274) beschrifte('Tiangong', p[0], p[1] - 14, '#cfe0ff', 12);
      treffer.push({ x: p[0], y: p[1], art: 'sat', nr: st.nr, vorrang: 8 });
    }
  }

  // Beschriftungen helle Sterne und Sternbilder
  if (s < -3) {
    const grenzeName = istKind() ? 1.3 : 2.2;
    for (let i = 0; i < SKY_STARS.length && SKY_STARS[i][2] < grenzeName; i++) {
      const st = SKY_STARS[i]; const info = STERN_INFO[st[4]]; if (!info) continue;
      const v = [H.sterne[i * 3], H.sterne[i * 3 + 1], H.sterne[i * 3 + 2]]; if (v[2] < 0) continue;
      const p = proj(v, 0.1); if (imBild(p)) beschrifte(info.name, p[0] + 8, p[1] - 8, 'rgba(230,235,255,0.75)', 12, 'left');
    }
    if (E.linien && B.fov < 140) for (const [id, v] of Object.entries(H.mitten)) {
      const c = SKY_CONS[id]; if (v[2] < 0.05 || (istKind() && !STERNBILD_INFO[id])) continue;
      if (c.rank > 2 && B.fov > 70) continue;
      const p = proj(v, 0.2); if (imBild(p, -10)) beschrifte(c.de.toUpperCase(), p[0], p[1], 'rgba(140,170,255,0.55)', istKind() ? 12 : 11, 'center', 1.5);
    }
  }

  zeichneBoden();
  zeichneZiel();
}

function beschrifte(t, x, y, farbe, gr, ausr = 'center', abstand = 0) {
  ctx.font = `600 ${gr}px ui-rounded, -apple-system, sans-serif`; ctx.textAlign = ausr; ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) ctx.letterSpacing = abstand + 'px';
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillText(t, x + 1, y + 1);
  ctx.fillStyle = farbe; ctx.fillText(t, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

function zeichneSonne(p) {
  const r = Math.max(14, 0.27 * RAD * skala * 2);
  const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 4);
  g.addColorStop(0, '#fffbe6'); g.addColorStop(0.25, '#ffe27a'); g.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], r * 4, 0, 7); ctx.fill();
  beschrifte('Sonne, nicht hineinschauen!', p[0], p[1] + r * 2 + 14, '#fff3c4', 14);
}

function zeichneMond(p, v) {
  const r = Math.max(istKind() ? 24 : 14, 0.26 * RAD * skala * 2);
  // Richtung zur Sonne in Bildschirmkoordinaten
  const d = [H.sonne[0] - v[0], H.sonne[1] - v[1], H.sonne[2] - v[2]];
  const wink = Math.atan2(-dot(d, B.u), dot(d, B.r));
  const pa = H.mondWinkel * RAD; const rx = r * Math.cos(pa);
  ctx.save(); ctx.translate(p[0], p[1]);
  const g = ctx.createRadialGradient(0, 0, r, 0, 0, r * 3); g.addColorStop(0, 'rgba(220,230,255,0.25)'); g.addColorStop(1, 'rgba(220,230,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 3, 0, 7); ctx.fill();
  ctx.rotate(wink);
  ctx.fillStyle = 'rgba(60,64,80,0.9)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2efe4'; ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
  if (rx >= 0) ctx.ellipse(0, 0, Math.abs(rx), r, 0, Math.PI / 2, Math.PI * 1.5, false);
  else ctx.ellipse(0, 0, Math.abs(rx), r, 0, Math.PI / 2, -Math.PI / 2, true);
  ctx.fill();
  ctx.restore();
  beschrifte('Mond', p[0], p[1] + r + 16, '#fff', istKind() ? 15 : 13);
}

// Horizont: in der stereografischen Projektion ist er ein Kreis (oder eine Gerade)
function zeichneBoden() {
  const pkt = [];
  for (let az = 0; az < 360; az += 3) { const p = proj(vonAzAlt(az, 0), -0.9); if (p) pkt.push(p); }
  const unten = proj([0, 0, -1], -0.9) || proj(vonAzAlt(azAltVon(B.f)[0], -40), -0.9);
  ctx.fillStyle = 'rgb(9,14,10)';
  if (pkt.length < 3) { if (B.f[2] < 0) ctx.fillRect(0, 0, W, Hh); return; }
  const a = pkt[0], b = pkt[Math.floor(pkt.length / 3)], c = pkt[Math.floor(pkt.length * 2 / 3)];
  const dd = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  ctx.beginPath();
  if (Math.abs(dd) > 1e-3) {
    const ux = ((a[0] ** 2 + a[1] ** 2) * (b[1] - c[1]) + (b[0] ** 2 + b[1] ** 2) * (c[1] - a[1]) + (c[0] ** 2 + c[1] ** 2) * (a[1] - b[1])) / dd;
    const uy = ((a[0] ** 2 + a[1] ** 2) * (c[0] - b[0]) + (b[0] ** 2 + b[1] ** 2) * (a[0] - c[0]) + (c[0] ** 2 + c[1] ** 2) * (b[0] - a[0])) / dd;
    const rr = Math.hypot(a[0] - ux, a[1] - uy);
    const drin = unten ? Math.hypot(unten[0] - ux, unten[1] - uy) < rr : B.f[2] < 0;
    if (rr < 1e6) {
      if (drin) { ctx.arc(ux, uy, rr, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.rect(0, 0, W, Hh); ctx.moveTo(ux + rr, uy); ctx.arc(ux, uy, rr, 0, Math.PI * 2, true); ctx.fill('evenodd'); }
      ctx.strokeStyle = 'rgba(120,200,120,0.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(ux, uy, rr, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // Himmelsrichtungen
  for (let i = 0; i < 8; i++) {
    const p = proj(vonAzAlt(i * 45, 0), 0.1);
    if (imBild(p)) { const gross = i % 2 === 0;
      beschrifte(istKind() ? (gross ? RICHTUNGEN[i] : KURZ[i]) : KURZ[i], p[0], p[1] + 16, i === 0 ? '#ff9b9b' : '#bfe8bf', gross ? 16 : 12); }
  }
}

// ---------- Suchspiel ----------
const Spiel = {
  ziel: null, seit: 0,
  starte(obj) {
    if (obj.art === 'koerper' && obj.id === 'Sun') { Sprache.sag('Die Sonne suchen wir lieber nicht. Schau niemals direkt in die Sonne!'); return; }
    this.ziel = obj; this.seit = 0; Karte.zu();
    const [az, alt] = azAltVon(vZiel(obj));
    $('fadenkreuz').hidden = false;
    const n = obj.name;
    if (alt < 0) { Sprache.sag(`${n} ist gerade unter dem Horizont. Da können wir ${n} leider nicht sehen.`); this.ende(); return; }
    const satz = `Suche ${nennung(obj)}! Schau nach ${richtungWort(az)}, ${hoeheWort(alt)}. ${B.sensor ? 'Folge dem Pfeil, bis es im Kreis ist.' : 'Schiebe den Himmel, bis es im Kreis ist.'}`;
    hinweis(`🔎 Suche: ${n}`, 0);
    Sprache.sag(satz);
    markiereChips();
  },
  pruefe(dt) {
    if (!this.ziel) return;
    const v = vZiel(this.ziel);
    const winkel = Math.acos(Math.max(-1, Math.min(1, dot(v, B.f)))) * DEG;
    const grenze = this.ziel.art === 'sternbild' ? 16 : 8;
    if (winkel < grenze) { this.seit += dt; if (this.seit > 700) this.gefunden(); } else this.seit = 0;
  },
  gefunden() {
    const z = this.ziel; this.ende();
    E.gefunden[z.schluessel] = { name: z.name, emoji: z.emoji, wann: new Date().toISOString().slice(0, 10) }; sichern();
    klang('hurra'); Konfetti.los();
    const lob = ['Hurra', 'Super', 'Toll gemacht', 'Juhu', 'Spitze'][Math.floor(Math.random() * 5)];
    Sprache.sag(`${lob}${E.name ? ', ' + E.name : ''}! Du hast ${nennung(z)} gefunden!`, () => Karte.zeige(z, true));
    hinweis(`🎉 ${z.name} gefunden!`, 3000);
  },
  ende() { this.ziel = null; $('fadenkreuz').hidden = true; $('pfeil').hidden = true; hinweis('', -1); markiereChips(); },
};
// Wie man ein Objekt im Satz nennt ("den Mond", "das Sternbild Orion", ...)
const ARTIKEL = { Moon: 'den', Mercury: 'den', Venus: 'die', Mars: 'den', Jupiter: 'den', Saturn: 'den', Uranus: 'den', Neptune: 'den', Sun: 'die',
  M45: 'das', M31: 'die', M42: 'den', M44: 'die' };
function nennung(o) {
  if (o.art === 'koerper' || o.art === 'deep') return `${ARTIKEL[o.id] || 'das'} ${o.name}`;
  if (o.art === 'sternbild') return `das Sternbild ${o.name}`;
  if (o.art === 'stern') return o.id === 11767 ? 'den Polarstern' : `den Stern ${o.name}`;
  if (o.art === 'milchstrasse') return 'die Milchstraße';
  if (o.art === 'sat') return o.nr === 25544 ? 'die Raumstation ISS' : o.nr === 48274 ? 'die Raumstation Tiangong' : 'den Satelliten';
  return o.name;
}
function vZiel(o) {
  if (o.art === 'koerper') return H.koerper.find((k) => k.id === o.id).v;
  if (o.art === 'sternbild') return H.mitten[o.id];
  if (o.art === 'deep') return H.deep.find((d) => d.id === o.id).v;
  if (o.art === 'stern') return [H.sterne[o.idx * 3], H.sterne[o.idx * 3 + 1], H.sterne[o.idx * 3 + 2]];
  if (o.art === 'milchstrasse') return o.v;
  if (o.art === 'sat') { const st = Sat.liste.find((x) => x.nr === o.nr); return st && st.v ? st.v : [0, 0, -1]; }
  return B.f;
}
function zeichneZiel() {
  const pf = $('pfeil');
  if (!Spiel.ziel) { pf.hidden = true; return; }
  const v = vZiel(Spiel.ziel);
  const p = proj(v, 0.0);
  if (p && p[0] > 40 && p[0] < W - 40 && p[1] > 80 && p[1] < Hh - 140) {
    pf.hidden = true;
    ctx.strokeStyle = '#ffd36b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p[0], p[1], 26 + 4 * Math.sin(performance.now() / 200), 0, 7); ctx.stroke();
    return;
  }
  const x = dot(v, B.r), y = dot(v, B.u);
  const w = Math.atan2(-y, x);
  const rx = W / 2 - 50, ry = Hh / 2 - 130;
  const t = Math.min(rx / Math.abs(Math.cos(w) || 1e-6), ry / Math.abs(Math.sin(w) || 1e-6));
  pf.hidden = false;
  pf.style.transform = `translate(${W / 2 + Math.cos(w) * t - 30}px, ${Hh / 2 + Math.sin(w) * t - 30}px) rotate(${w}rad)`;
}

// ---------- Tippen und Schieben ----------
const zeiger = new Map(); let ziehStart = null, pinchStart = null, bewegt = false;
cv.addEventListener('pointerdown', (e) => {
  cv.setPointerCapture(e.pointerId); zeiger.set(e.pointerId, [e.clientX, e.clientY]); bewegt = false;
  if (zeiger.size === 1) ziehStart = { x: e.clientX, y: e.clientY, az: B.az, alt: B.alt, nord: E.nordKorrektur };
  if (zeiger.size === 2) { const [a, b] = [...zeiger.values()]; pinchStart = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), fov: B.fov }; }
});
cv.addEventListener('pointermove', (e) => {
  if (!zeiger.has(e.pointerId)) return; zeiger.set(e.pointerId, [e.clientX, e.clientY]);
  if (zeiger.size === 2 && pinchStart) {
    const [a, b] = [...zeiger.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    B.fov = Math.max(20, Math.min(150, pinchStart.fov * pinchStart.d / d)); bewegt = true; zeichneNeu = true; return;
  }
  if (!ziehStart) return;
  const dx = e.clientX - ziehStart.x, dy = e.clientY - ziehStart.y;
  if (Math.hypot(dx, dy) > 8) bewegt = true;
  if (!bewegt) return;
  const gradProPx = B.fov / Math.max(W, Hh);
  if (B.sensor) { if (!istKind()) { E.nordKorrektur = ziehStart.nord + dx * gradProPx; } return; }
  B.az = (ziehStart.az - dx * gradProPx / Math.max(0.3, Math.cos(B.alt * RAD)) + 360) % 360;
  B.alt = Math.max(-15, Math.min(90, ziehStart.alt + dy * gradProPx));
  kameraAusAzAlt(); zeichneNeu = true;
});
const loslassen = (e) => {
  const warEiner = zeiger.size === 1;
  zeiger.delete(e.pointerId); if (zeiger.size < 2) pinchStart = null;
  if (warEiner && !bewegt && e.type === 'pointerup') tippen(e.clientX, e.clientY);
  if (zeiger.size === 0) { ziehStart = null; if (B.sensor && !istKind()) sichern(); }
};
cv.addEventListener('pointerup', loslassen); cv.addEventListener('pointercancel', loslassen);
cv.addEventListener('wheel', (e) => { B.fov = Math.max(20, Math.min(150, B.fov * (1 + e.deltaY * 0.001))); zeichneNeu = true; }, { passive: true });

function tippen(x, y) {
  let best = null, bd = istKind() ? 46 : 34;
  for (const t of treffer) { const d = Math.hypot(t.x - x, t.y - y) - t.vorrang * 0.6; if (d < bd) { bd = d; best = t; } }
  if (best) return Karte.zeige(objektVon(best));
  let lb = null, ld = 22;
  for (const [x1, y1, x2, y2, id] of linienTreffer) {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1; const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l2));
    const d = Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)); if (d < ld) { ld = d; lb = id; }
  }
  if (lb) return Karte.zeige(objektVon({ art: 'sternbild', id: lb }));
  let mw = null;
  for (const [mx, my, l] of mwTreffer) if (l >= 2 && Math.hypot(mx - x, my - y) < 18) { mw = true; break; }
  if (mw) { return Karte.zeige({ art: 'milchstrasse', name: MILCHSTRASSE_INFO.name, emoji: '🌌', schluessel: 'mw', v: rueckProj(x, y) }); }
  Karte.zu();
  if (istKind()) Sprache.sag('Tippe genau auf einen Stern oder auf den Mond.');
}
function rueckProj(x, y) {
  const sx = (x - W / 2) / skala, sy = -(y - Hh / 2) / skala; const q = (sx * sx + sy * sy) / 4;
  const z = (1 - q) / (1 + q), k = (1 + z) / 2;
  return norm([B.r[0] * sx * k + B.u[0] * sy * k + B.f[0] * z, B.r[1] * sx * k + B.u[1] * sy * k + B.f[1] * z, B.r[2] * sx * k + B.u[2] * sy * k + B.f[2] * z]);
}

function objektVon(t) {
  if (t.art === 'koerper') { const i = KOERPER_INFO[t.id]; return { art: 'koerper', id: t.id, name: i.name, emoji: t.id === 'Moon' ? mondEmoji() : i.emoji, schluessel: 'k-' + t.id }; }
  if (t.art === 'deep') { const o = DEEPSKY.find((d) => d.id === t.id); return { art: 'deep', id: o.id, name: o.name, emoji: o.emoji, schluessel: 'd-' + o.id }; }
  if (t.art === 'sternbild') { const c = SKY_CONS[t.id]; return { art: 'sternbild', id: t.id, name: c.de, emoji: '✨', schluessel: 'c-' + t.id }; }
  if (t.art === 'sat') {
    const st = Sat.liste.find((x) => x.nr === t.nr);
    const rb = /R\/B/.test(st.tleName);
    const name = t.nr === 25544 ? 'ISS' : t.nr === 48274 ? 'Tiangong' : istKind() ? (rb ? 'Alte Raketenstufe' : 'Satellit') : st.tleName;
    return { art: 'sat', nr: t.nr, id: 'sat' + t.nr, name, emoji: '🛰️', schluessel: t.nr === 25544 ? 'iss' : t.nr === 48274 ? 'tiangong' : 'satellit' };
  }
  if (t.art === 'stern') {
    const st = SKY_STARS[t.idx]; const info = STERN_INFO[st[4]];
    const name = sternName(st);
    return { art: 'stern', idx: t.idx, id: st[4], name, emoji: '⭐', schluessel: info || st[5] ? 's-' + st[4] : null };
  }
  return t;
}
// Deutsche Schreibweise bekannter Sternnamen
const DEUTSCH = { Capella: 'Kapella', Procyon: 'Prokyon', Spica: 'Spika', Arcturus: 'Arktur', Vega: 'Wega', Altair: 'Atair', Polaris: 'Polarstern',
  Castor: 'Kastor', Phecda: 'Phekda', Eltanin: 'Etamin', Betelgeuse: 'Beteigeuze', Alcor: 'Alkor', Alphecca: 'Gemma', Shedar: 'Schedar', Canopus: 'Kanopus' };
function sternName(st) {
  const info = STERN_INFO[st[4]]; if (info) return info.name;
  if (st[5]) return DEUTSCH[st[5]] || st[5];
  const c = SKY_CONS[st[7]];
  if (istKind()) return c ? `Stern im Sternbild ${c.de}` : 'Ein Stern';
  return st[6] ? `${st[6]} ${c ? c.la : ''}`.trim() : 'Ein Stern';
}
function mondEmoji() { const p = H.mondPhase; return ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'][Math.round(p / 45) % 8]; }
function mondPhaseSatz() {
  const p = H.mondPhase;
  if (p < 10 || p > 350) return 'Gerade ist Neumond. Da sehen wir den Mond fast gar nicht, weil seine helle Seite von uns weg zeigt.';
  if (p < 80) return 'Gerade ist der Mond eine schmale Sichel, und er wird jeden Abend ein bisschen dicker. Man sagt, er nimmt zu.';
  if (p < 100) return 'Gerade ist Halbmond, und der Mond wird jeden Abend dicker.';
  if (p < 170) return 'Der Mond ist schon fast rund und wird bald Vollmond.';
  if (p < 190) return 'Gerade ist Vollmond! Der Mond ist ganz rund.';
  if (p < 260) return 'Der Mond war gerade voll und wird jetzt jeden Tag ein bisschen dünner. Man sagt, er nimmt ab.';
  if (p < 280) return 'Gerade ist Halbmond, und der Mond wird jeden Tag dünner.';
  return 'Der Mond ist nur noch eine dünne Sichel. Bald ist Neumond.';
}
function farbSatz(bv) {
  if (bv > 1.2) return 'Er leuchtet rötlich. Rötliche Sterne sind etwas kühler als andere.';
  if (bv > 0.6) return 'Er leuchtet gelblich, so ähnlich wie unsere Sonne.';
  if (bv < 0) return 'Er leuchtet bläulich. Bläuliche Sterne sind besonders heiß.';
  return 'Er leuchtet weiß.';
}
const zahl = (x, n = 0) => x.toLocaleString('de-DE', { maximumFractionDigits: n, minimumFractionDigits: n });
function zeitText(t) { return t ? t.date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : 'nicht heute'; }

// ---------- Bilder ----------
const BILD_FUER = { Sun: 'sonne2', Moon: 'mond', Mercury: 'merkur', Venus: 'venus', Mars: 'mars', Jupiter: 'jupiter', Saturn: 'saturn',
  Uranus: 'uranus', Neptune: 'neptun', M42: 'orion', M45: 'plejaden', M31: 'andromeda2', mw: 'milchstrasse', Ori: 'orion', Tau: 'krebsnebel',
  Sgr: 'milchstrasse', Cyg: 'schwarzesloch', CVn: 'strudel' };
const LEKTION_FOTOS = {
  stern: { 0: 'sonne2' }, sonne: { 0: 'sonne2', 1: 'erde' }, tagnacht: { 0: 'erde', 1: 'erdaufgang' }, mond: { 0: 'mond', 2: 'fussspur' },
  planeten: { 0: 'mars', 1: 'jupiter', 2: 'saturn', 3: 'rover' }, sternleben: { 0: 'saeulen', 1: 'carina', 3: 'krebsnebel' },
  milchstrasse: { 0: 'milchstrasse', 3: 'sternschnuppe' }, galaxien: { 0: 'andromeda2', 2: 'deepfield2', 3: 'strudel' },
  urknall: { 3: 'cmb', 4: 'deepfield2' }, erde: { 2: 'erde', 3: 'erdaufgang' }, licht: { 3: 'voyager' },
  sternschnuppen: { 0: 'sternschnuppe' }, schwarzeloecher: { 0: 'schwarzesloch' }, iss: { 0: 'iss', 2: 'schlafsack' },
};
function zeigeFoto(fig, schluessel) {
  const b = schluessel && BILDER[schluessel];
  fig.hidden = !b; if (!b) return;
  fig.querySelector('img').src = b.datei;
  fig.querySelector('figcaption').innerHTML = `<b>${b.zeichnung ? '🎨 Zeichnung' : '📷 Echtes Foto'}:</b> ${b.text}<br>Bild: ${b.quelle}`;
  fig.onclick = () => Sprache.sag(b.text);
}
// Name zuerst vorlesen, außer der Text nennt ihn schon im ersten Satz
function mitName(name, text) {
  const erster = (text.match(/^[^.!?]*[.!?]/) || [text])[0];
  return erster.includes(name) ? text : `${name}. ${text}`;
}

// ---------- Infokarte ----------
const Karte = {
  offen: null,
  zeige(o, ohneSprache = false) {
    this.offen = o;
    let kind = '', mehr = '', daten = '', unter = '', bild = null;
    const v = vZiel(o); const [az, alt] = azAltVon(v);
    const wo = alt > 0 ? `Gerade findest du das im ${richtungWort(az)}, ${hoeheWort(alt)}.` : 'Gerade ist das unter dem Horizont, darum kannst du es jetzt nicht sehen.';
    if (o.art === 'koerper') {
      const i = KOERPER_INFO[o.id]; kind = i.kind; mehr = i.mehr; bild = BILD_FUER[o.id];
      if (o.id === 'Moon') kind = mondPhaseSatz() + ' ' + kind;
      const k = H.koerper.find((x) => x.id === o.id);
      unter = o.id === 'Sun' ? 'unser Stern' : o.id === 'Moon' ? 'Begleiter der Erde' : 'Planet';
      const dist = o.id === 'Moon' ? `${zahl(k.dist * 149597870.7)} km` : `${zahl(k.dist, 2)} AE (${zahl(k.dist * 149.6)} Mio. km)`;
      let auf = '', ab = '';
      try { auf = zeitText(A.SearchRiseSet(o.id, H.obs, +1, H.zeit, 1)); ab = zeitText(A.SearchRiseSet(o.id, H.obs, -1, H.zeit, 1)); } catch (e) { }
      daten = `Entfernung jetzt: ${dist}` + (o.id !== 'Sun' ? `, Helligkeit ${zahl(k.mag, 1)} mag` : '') + `\nNächster Aufgang ${auf}, Untergang ${ab}`;
      if (o.id === 'Moon') daten += `\nBeleuchtet: ${zahl((1 + Math.cos(H.mondWinkel * RAD)) / 2 * 100)} %`;
    } else if (o.art === 'deep') {
      const d = DEEPSKY.find((x) => x.id === o.id); kind = d.kind; mehr = d.mehr; unter = o.id; bild = BILD_FUER[o.id];
    } else if (o.art === 'sternbild') {
      const c = SKY_CONS[o.id]; const i = STERNBILD_INFO[o.id];
      kind = i ? i.kind : `Das ist das Sternbild ${c.de}. Die Menschen haben sich schon vor tausenden Jahren Bilder zwischen den Sternen ausgedacht, damit sie sich am Himmel zurechtfinden.`;
      mehr = i ? i.mehr : ''; daten = `Lateinisch: ${c.la}`; unter = 'Sternbild'; bild = BILD_FUER[o.id];
    } else if (o.art === 'stern') {
      const st = SKY_STARS[o.idx]; const i = STERN_INFO[st[4]]; const c = SKY_CONS[st[7]];
      const cd = c ? c.de : '';
      const hell = st[2] < 1.5 ? ' Er gehört zu den hellsten Sternen am ganzen Himmel.' : st[2] < 2.5 ? ' Er ist einer der helleren Sterne am Himmel.' : '';
      if (i) kind = i.kind;
      else if (st[5]) kind = `Das ist ${sternName(st)}, ein Stern im Sternbild ${cd}.${hell} ${farbSatz(st[3])} Jeder Stern ist eine Sonne, nur ganz, ganz weit weg.`;
      else kind = `Dieser Stern hat keinen eigenen Namen, nur eine Nummer im Sternkatalog. Er gehört zum Sternbild ${cd}.${hell} ${farbSatz(st[3])} Jeder Stern ist eine Sonne, nur ganz, ganz weit weg.`;
      if (i && i.ly && !/Licht/.test(i.kind)) kind += ` Sein Licht war ${i.ly < 100 ? zahl(i.ly) + ' Jahre' : i.ly < 1000 ? 'viele hundert Jahre' : 'über tausend Jahre'} unterwegs, bis es in deinem Auge angekommen ist.`;
      mehr = i ? i.mehr : '';
      unter = `Stern${c ? ' im Sternbild ' + c.de : ''}` + (i && i.ly ? `, ${zahl(i.ly)} Lichtjahre entfernt` : '');
      daten = `Helligkeit ${zahl(st[2], 2)} mag, Farbindex B−V ${zahl(st[3], 2)}` + (st[5] ? `\nInternationaler Name: ${st[5]}` : '') + `\nHIP ${st[4]}`;
    } else if (o.art === 'sat') {
      const st = Sat.liste.find((x) => x.nr === o.nr) || {};
      if (o.nr === 25544) {
        kind = 'Das ist die Raumstation ISS. Dort oben wohnen gerade Astronautinnen und Astronauten. Sie fliegt so schnell, dass sie in eineinhalb Stunden einmal um die ganze Erde kommt. ' + ueberflugSatz(Sat.naechster());
        mehr = LEKTIONEN.find((l) => l.id === 'iss').mehr; bild = 'iss'; unter = 'Internationale Raumstation';
        daten = Sat.ueberfluege.map((u) => `${u.start.toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' })} bis ${u.ende.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}, max. ${zahl(u.max)}°, ${KURZ[Math.round(u.azStart / 45) % 8]} → ${KURZ[Math.round(u.azEnde / 45) % 8]}`).join('\n');
        daten = (daten ? 'Sichtbare Überflüge:\n' + daten : 'Keine sichtbaren Überflüge in den nächsten 3 Tagen') + '\n';
      } else if (o.nr === 48274) {
        kind = 'Das ist Tiangong, die Raumstation von China. Der Name bedeutet Himmelspalast. Auch dort oben wohnen Astronauten, die man in China Taikonauten nennt.';
        unter = 'Chinesische Raumstation'; bild = 'iss';
      } else if (/R\/B/.test(st.tleName || '')) {
        kind = 'Das ist eine alte Raketenstufe. Sie hat vor vielen Jahren einen Satelliten ins Weltall gebracht und kreist seitdem leer um die Erde. Sie leuchtet, weil die Sonne sie anscheint, obwohl es bei uns schon dunkel ist. Manche Raketenstufen drehen sich und blinken deshalb langsam.';
        unter = 'Raketenstufe (Weltraumschrott)';
      } else {
        kind = 'Das ist ein Satellit, eine Maschine, die um die Erde kreist. Er leuchtet nicht selbst. Die Sonne scheint ihn an, obwohl es bei uns schon dunkel ist, weil er so hoch oben ist. Bald fliegt er in den Schatten der Erde und verschwindet einfach.';
        unter = 'Satellit';
      }
      if (st.hoehe) daten += `Höhe ${zahl(st.hoehe)} km, Entfernung ${zahl(st.km)} km${st.hell ? '' : ', im Erdschatten'}\nBahndaten vom ${Sat.stand ? Sat.stand.toLocaleDateString('de-DE') : '?'}`;
    } else if (o.art === 'milchstrasse') { kind = MILCHSTRASSE_INFO.kind; mehr = MILCHSTRASSE_INFO.mehr; unter = 'unsere Galaxie'; bild = BILD_FUER.mw; }
    daten += `\nPosition: Azimut ${zahl(az)}°, Höhe ${zahl(alt, 1)}°`;
    $('karte-emoji').textContent = o.emoji || '⭐';
    $('karte-titel').textContent = o.name; $('karte-unter').textContent = unter;
    $('karte-text').textContent = kind + ' ' + wo;
    zeigeFoto($('karte-bild'), bild);
    // Noch mehr wissen: Erwachsene sehen es gleich, Kinder per Knopf
    $('karte-mehr').textContent = mehr;
    $('karte-mehr').hidden = !mehr || istKind();
    $('karte-mehr-knopf').hidden = !mehr || !istKind();
    $('karte-daten').textContent = daten.trim();
    $('karte-suchen').hidden = alt < 0 || o.id === 'Sun' || !o.schluessel;
    $('karte').hidden = false; $('karte').scrollTop = 0;
    this.vorlesetext = (o.art === 'stern' && !STERN_INFO[o.id] ? kind : mitName(o.name, kind)) + ' ' + wo;
    this.mehrtext = mehr;
    if (o.schluessel && Spiel.ziel && Spiel.ziel.schluessel === o.schluessel) Spiel.gefunden();
    else if (E.auto && !ohneSprache) Sprache.sag(this.vorlesetext);
    zeichneNeu = true;
  },
  zu() { $('karte').hidden = true; this.offen = null; zeichneNeu = true; },
};
$('karte-mehr-knopf').onclick = () => { $('karte-mehr').hidden = false; $('karte-mehr-knopf').hidden = true; Sprache.sag(Karte.mehrtext); };
$('karte-zu').onclick = () => { Karte.zu(); Sprache.stopp(); };
$('karte-vorlesen').onclick = () => Sprache.sag(Karte.vorlesetext);
$('karte-suchen').onclick = () => Karte.offen && Spiel.starte(Karte.offen);

// ---------- Heute zu sehen ----------
const LIEBLINGE = ['UMa', 'Cas', 'Ori', 'Cyg', 'Lyr', 'Leo', 'Tau', 'Gem', 'Boo', 'Peg', 'CMa', 'Aql', 'Sco', 'Per', 'And', 'Aur', 'UMi'];
function heuteListe() {
  const l = []; const s = H.sonneAlt;
  for (const k of H.koerper) {
    const alt = azAltVon(k.v)[1];
    if (k.id === 'Sun' || alt < 3) continue;
    if (k.id === 'Moon') { if (H.mondPhase > 12 && H.mondPhase < 348) l.push(objektVon({ art: 'koerper', id: 'Moon' })); continue; }
    if (k.mag > 2.5 || s > -3) continue;
    if (k.id === 'Mercury' && s > -6) continue;
    l.push(objektVon({ art: 'koerper', id: k.id }));
  }
  if (s < -6) {
    const sb = LIEBLINGE.filter((id) => azAltVon(H.mitten[id])[1] > 18).sort((a, b) => azAltVon(H.mitten[b])[1] - azAltVon(H.mitten[a])[1]);
    sb.slice(0, 5).forEach((id) => l.push(objektVon({ art: 'sternbild', id })));
    const idx = SKY_STARS.findIndex((x) => x[4] === 11767); if (idx >= 0) l.push(objektVon({ art: 'stern', idx }));
    for (const id of ['M45', 'M31']) { const d = H.deep.find((x) => x.id === id); if (azAltVon(d.v)[1] > 20) l.push(objektVon({ art: 'deep', id })); }
  }
  const u = Sat.naechster();
  if (u && u.start - H.zeit < 24 * 3600000) {
    const o = objektVon({ art: 'sat', nr: 25544 });
    o.chip = u.start <= H.zeit ? '🛰️ ISS jetzt!' : `🛰️ ISS ${tagWort(u.start) === 'heute' ? '' : tagWort(u.start) + ' '}${u.start.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`;
    l.unshift(o);
  }
  return l.slice(0, 10);
}
let heuteCache = [];
function zeigeHeute() {
  heuteCache = heuteListe();
  const el = $('heute'); el.innerHTML = '';
  const t = document.createElement('span'); t.className = 'chip titel';
  t.textContent = H.sonneAlt > -3 ? (istKind() ? 'Noch hell. Suche:' : 'Tageslicht') : 'Heute zu sehen:'; el.appendChild(t);
  for (const o of heuteCache) {
    const b = document.createElement('button'); b.className = 'chip'; b.textContent = o.chip || `${o.emoji} ${o.name}`; b.dataset.s = o.schluessel;
    b.onclick = () => { const unten = azAltVon(vZiel(o))[1] < 0; if (B.sensor && !unten) Spiel.starte(o); else { if (!unten) schauAuf(o); Karte.zeige(o); } };
    el.appendChild(b);
  }
  markiereChips();
}
function markiereChips() { document.querySelectorAll('#heute .chip[data-s]').forEach((c) => c.classList.toggle('aktiv', !!(Spiel.ziel && Spiel.ziel.schluessel === c.dataset.s))); }
function schauAuf(o) {
  const [az, alt] = azAltVon(vZiel(o)); const start = { az: B.az, alt: B.alt }; const t0 = performance.now();
  const d = winkelDiff(az, start.az);
  const schritt = (t) => { const k = Math.min(1, (t - t0) / 700); const e = k * k * (3 - 2 * k);
    B.az = (start.az + d * e + 360) % 360; B.alt = start.alt + (Math.max(-5, alt) - start.alt) * e; kameraAusAzAlt(); zeichneNeu = true; if (k < 1) requestAnimationFrame(schritt); };
  requestAnimationFrame(schritt);
}

// ---------- Hinweise ----------
let hinweisTimer = null;
function hinweis(t, dauer = 4000) {
  const el = $('hinweis'); clearTimeout(hinweisTimer);
  if (dauer < 0 || !t) { if (!Spiel.ziel || dauer < 0) el.hidden = true; return; }
  el.textContent = t; el.hidden = false;
  if (dauer > 0) hinweisTimer = setTimeout(() => { if (Spiel.ziel) { el.textContent = `🔎 Suche: ${Spiel.ziel.name}`; } else el.hidden = true; }, dauer);
}

// ---------- Seiten ----------
function zeigeSeite(name) {
  for (const id of ['wissen', 'schaetze', 'einst', 'lektion', 'fragen', 'frage']) $(id).hidden = id !== name;
  document.querySelectorAll('.ansicht-himmel').forEach((el) => (el.hidden = name !== 'himmel'));
  document.querySelectorAll('nav#unten button').forEach((b) => b.classList.toggle('aktiv', b.dataset.seite === (name === 'lektion' ? 'wissen' : name === 'frage' ? 'fragen' : name === 'einst' ? '' : name)));
  if (name !== 'himmel') { Karte.zu(); }
  if (name === 'wissen') zeigeWissen();
  if (name === 'schaetze') zeigeSchaetze();
  if (name === 'einst') zeigeEinst();
  if (name === 'fragen') zeigeFragen();
  if (name !== 'fragen') Fragen.stopp();
  Sprache.stopp();
}
document.querySelectorAll('nav#unten button').forEach((b) => (b.onclick = () => zeigeSeite(b.dataset.seite)));
$('knopf-einst').onclick = () => zeigeSeite('einst');
$('einst-zu').onclick = () => zeigeSeite('himmel');
$('knopf-zeigen').onclick = sensorUmschalten;

function zeigeWissen() {
  const el = $('lektionen'); el.innerHTML = '';
  for (const l of LEKTIONEN) {
    const k = document.createElement('button'); k.className = 'kachel';
    k.innerHTML = `<span class="em">${l.emoji}</span><span class="t">${l.titel}</span>${E.gelernt[l.id] ? '<span class="fertig">⭐</span>' : ''}`;
    k.onclick = () => Lektion.starte(l); el.appendChild(k);
  }
}
const Lektion = {
  l: null, i: 0, quiz: null,
  starte(l) { this.l = l; this.i = 0; zeigeSeite('lektion'); this.zeige(); },
  zeige() {
    const l = this.l, n = l.seiten.length, istQuiz = this.i === n, letzte = this.i === n - 1;
    $('lektion-punkte').innerHTML = Array.from({ length: n + 1 }, (_, j) => `<i class="${j <= this.i ? 'an' : ''}"></i>`).join('');
    $('lektion-zurueck').style.visibility = this.i > 0 ? 'visible' : 'hidden';
    $('quiz').hidden = !istQuiz; $('lektion-text').hidden = istQuiz; $('lektion-weiter').hidden = istQuiz;
    $('lektion-mehr-knopf').hidden = istQuiz || !letzte || !l.mehr || !istKind();
    $('lektion-mehr').hidden = istQuiz || !letzte || !l.mehr || istKind();
    $('lektion-mehr').textContent = l.mehr || '';
    $('lektion').scrollTop = 0;
    if (!istQuiz) {
      const s = l.seiten[this.i]; const foto = (LEKTION_FOTOS[l.id] || {})[this.i];
      $('lektion-bild').textContent = s.bild; $('lektion-bild').hidden = !!foto;
      zeigeFoto($('lektion-foto'), foto);
      $('lektion-text').textContent = s.text;
      $('lektion-weiter').textContent = letzte ? 'Zum Rätsel ▶' : 'Weiter ▶';
      this.text = (this.i === 0 ? l.titel + '. ' : '') + s.text;
      if (E.auto) Sprache.sag(this.text);
    } else { $('lektion-bild').hidden = true; $('lektion-foto').hidden = true; this.zeigeQuiz(); }
  },
  zeigeQuiz() {
    const q = this.l.quiz;
    const reihe = q.antworten.map((a, j) => ({ a, richtig: j === q.richtig })).sort(() => Math.random() - 0.5);
    const el = $('quiz'); el.innerHTML = `<div class="start-emoji" style="text-align:center">🤔</div><h2>${q.frage}</h2>`;
    const buchst = ['Erstens', 'Zweitens', 'Drittens'];
    reihe.forEach((r, j) => {
      const b = document.createElement('button'); b.className = 'antwort';
      b.innerHTML = `<span class="em">${r.a[0]}</span><span>${r.a[1]}</span>`;
      b.onclick = () => {
        if (r.richtig) {
          b.classList.add('richtig'); klang('richtig'); Konfetti.los();
          const neu = !E.gelernt[this.l.id]; E.gelernt[this.l.id] = new Date().toISOString().slice(0, 10); sichern();
          Sprache.sag(q.erklaerung + (neu ? ' Dafür bekommst du einen Stern für deine Schatzkiste!' : ''));
          setTimeout(() => { const w = document.createElement('button'); w.className = 'gross-knopf haupt'; w.style.cssText = 'width:100%;margin-top:14px';
            w.textContent = 'Zurück zum Wissen ▶'; w.onclick = () => zeigeSeite('wissen'); el.appendChild(w); }, 600);
        } else { b.classList.add('falsch'); klang('falsch'); Sprache.sag('Hmm, das stimmt nicht ganz. Versuch es noch einmal!'); }
      };
      el.appendChild(b);
    });
    this.text = q.frage + ' ' + reihe.map((r, j) => `${buchst[j]}: ${r.a[1]}.`).join(' ');
    if (E.auto) Sprache.sag(this.text);
  },
};
$('lektion-weiter').onclick = () => { Lektion.i++; Lektion.zeige(); };
$('lektion-zurueck').onclick = () => { if (Lektion.i > 0) { Lektion.i--; Lektion.zeige(); } };
$('lektion-vorlesen').onclick = () => Sprache.sag(Lektion.text);
$('lektion-zu').onclick = () => zeigeSeite('wissen');
$('lektion-mehr-knopf').onclick = () => { $('lektion-mehr').hidden = false; $('lektion-mehr-knopf').hidden = true; Sprache.sag(Lektion.l.mehr); };

// ---------- Warum-Fragen ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function zeigeFragen() {
  const el = $('fragen-liste'); el.innerHTML = '';
  $('mikro').hidden = !SR || E.mikroGeht === false;
  $('mikro-status').textContent = $('mikro').hidden ? 'Tippe ins Feld und dann auf das 🎤 der Tastatur. Oder tippe unten auf eine Frage.' : '';
  for (const f of FRAGEN) {
    const b = document.createElement('button'); b.className = 'frage-kachel' + ((E.fragenGelesen || {})[f.id] ? ' gelesen' : '');
    b.innerHTML = `<span class="em">${f.emoji}</span><span>${f.frage}</span>`; b.onclick = () => Fragen.zeige(f); el.appendChild(b);
  }
}
const Fragen = {
  f: null, rec: null,
  zeige(f, gehoert) {
    this.f = f; zeigeSeite('frage');
    $('frage-emoji').textContent = f.emoji; $('frage-titel').textContent = f.frage; $('frage-text').textContent = f.antwort;
    zeigeFoto($('frage-foto'), f.foto); $('frage-emoji').hidden = !!f.foto;
    $('frage-mehr').textContent = f.mehr || ''; $('frage-mehr').hidden = !f.mehr || istKind(); $('frage-mehr-knopf').hidden = !f.mehr || !istKind();
    $('frage').scrollTop = 0;
    E.fragenGelesen = E.fragenGelesen || {}; E.fragenGelesen[f.id] = 1; sichern();
    if (E.auto || gehoert) Sprache.sag(f.frage + ' ' + f.antwort);
  },
  // Gesprochene Frage der passenden Antwort zuordnen
  finde(text) {
    const t = ' ' + text.toLowerCase().replace(/[?!.,]/g, ' ') + ' ';
    const woerter = t.split(/\s+/).filter((w) => w.length > 3);
    let best = null, bp = 0;
    for (const f of FRAGEN) {
      let p = 0, treffer = 0;
      for (const w of f.worte) if (t.includes(w)) { p += 2 + w.length / 3; treffer++; }
      const fw = f.frage.toLowerCase().replace(/[?!.,]/g, ' ');
      for (const w of woerter) if (fw.includes(w)) p += 1.5;
      if (treffer >= 1 && p > bp) { bp = p; best = f; }
    }
    return bp >= 5 ? best : null;
  },
  hoeren() {
    if (!SR) return;
    if (this.rec) { this.rec.stop(); return; }
    Sprache.stopp();
    const rec = new SR(); this.rec = rec;
    rec.lang = 'de-DE'; rec.interimResults = false; rec.maxAlternatives = 3;
    const knopf = $('mikro'); knopf.classList.add('hoert'); knopf.textContent = '👂 Ich höre zu …';
    $('mikro-status').textContent = 'Stell jetzt deine Frage!';
    let ergebnis = null;
    rec.onresult = (e) => { const alts = [...e.results[0]].map((a) => a.transcript); ergebnis = alts[0];
      for (const a of alts) { const f = this.finde(a); if (f) { ergebnis = a; break; } } };
    let fehler = null;
    rec.onerror = (e) => {
      fehler = e.error;
      const t = {
        'not-allowed': 'Das Mikrofon ist nicht erlaubt. Ein Erwachsener kann es in den iPad-Einstellungen unter Safari, Mikrofon freigeben.',
        'service-not-allowed': 'Die Spracherkennung ist hier nicht verfügbar. Auf dem iPad muss Siri eingeschaltet sein. Falls es trotzdem nicht geht: die Seite einmal in Safari öffnen statt vom Home-Bildschirm.',
        'no-speech': 'Ich habe nichts gehört. Drück noch einmal und sprich etwas lauter!',
        'audio-capture': 'Ich finde kein Mikrofon.',
        'network': 'Für die Spracherkennung braucht das Gerät Internet.',
      }[e.error] || 'Ich habe nichts verstanden. Versuch es noch einmal!';
      $('mikro-status').textContent = t + (istKind() ? '' : ` (Fehler: ${e.error})`);
      if (e.error !== 'no-speech' && e.error !== 'aborted') {
        if (e.error === 'service-not-allowed' || e.error === 'not-allowed' || e.error === 'audio-capture') { E.mikroGeht = false; sichern(); $('mikro').hidden = true; }
        $('mikro-status').textContent = 'Tippe oben ins Feld und dann auf das Mikrofon unten auf der Tastatur. Dann kannst du deine Frage sprechen.' + (istKind() ? '' : ` (Spracherkennung: ${e.error})`);
        Sprache.sag('Tippe oben in das Feld und dann auf das Mikrofon auf der Tastatur. Dann kannst du mir deine Frage sagen.');
      }
    };
    rec.onend = () => {
      this.rec = null; knopf.classList.remove('hoert'); knopf.textContent = '🎤 Frag mich etwas!';
      if (!ergebnis) { if (!fehler) $('mikro-status').textContent = 'Ich habe nichts gehört. Drück noch einmal und sprich deutlich!'; return; }
      this.beantworte(ergebnis);
    };
    try { rec.start(); } catch (e) { this.rec = null; knopf.classList.remove('hoert'); knopf.textContent = '🎤 Frag mich etwas!'; $('mikro-status').textContent = 'Das Zuhören konnte nicht starten' + (istKind() ? '.' : `: ${e.message}`); }
  },
  beantworte(text) {
    text = text.trim(); if (!text) return;
    const f = this.finde(text);
    if (f) { $('frage-eingabe').value = ''; this.zeige(f, true); return; }
    E.offeneFragen = E.offeneFragen || []; E.offeneFragen.push({ text, wann: new Date().toISOString().slice(0, 16).replace('T', ' ') }); sichern();
    $('mikro-status').textContent = `„${text}“: Darauf weiß ich noch keine Antwort.`;
    Sprache.sag('Das ist eine tolle Frage! Darauf weiß ich leider noch keine Antwort. Ich habe sie mir aufgeschrieben. Frag doch mal deine Eltern, und vielleicht lerne ich die Antwort bald.');
  },
  stopp() { if (this.rec) { try { this.rec.abort(); } catch (e) { } this.rec = null; } },
};
$('mikro').onclick = () => Fragen.hoeren();
$('frage-form').onsubmit = (e) => { e.preventDefault(); $('frage-eingabe').blur(); Fragen.beantworte($('frage-eingabe').value); };
$('frage-zu').onclick = () => zeigeSeite('fragen');
$('frage-neu').onclick = () => zeigeSeite('fragen');
$('frage-vorlesen').onclick = () => Fragen.f && Sprache.sag(Fragen.f.frage + ' ' + Fragen.f.antwort);
$('frage-mehr-knopf').onclick = () => { $('frage-mehr').hidden = false; $('frage-mehr-knopf').hidden = true; Sprache.sag(Fragen.f.mehr); };

function zeigeSchaetze() {
  const g = Object.entries(E.gefunden), w = Object.keys(E.gelernt);
  $('schatz-zahl').textContent = (E.name ? E.name + ', du' : 'Du') + ` hast schon ${g.length + w.length} ${g.length + w.length === 1 ? 'Schatz' : 'Schätze'} gesammelt!`;
  const hEl = $('schatz-himmel'); hEl.innerHTML = '';
  if (!g.length) hEl.innerHTML = '<div class="kachel leer"><span class="em">🔭</span><span class="t">Suche etwas am Himmel!</span></div>';
  for (const [, v] of g) hEl.insertAdjacentHTML('beforeend', `<div class="kachel"><span class="em">${v.emoji}</span><span class="t">${v.name}</span><span class="d">${new Date(v.wann).toLocaleDateString('de-DE')}</span></div>`);
  const wEl = $('schatz-wissen'); wEl.innerHTML = '';
  for (const l of LEKTIONEN) wEl.insertAdjacentHTML('beforeend', `<div class="kachel ${E.gelernt[l.id] ? '' : 'leer'}"><span class="em">${E.gelernt[l.id] ? l.emoji : '❔'}</span><span class="t">${l.titel}</span></div>`);
  if (E.auto) Sprache.sag($('schatz-zahl').textContent);
}

function zeigeEinst() {
  $('e-modus').value = E.modus || 'kind'; $('e-name').value = E.name; $('e-auto').checked = E.auto; $('e-tempo').value = E.tempo;
  $('e-rot').checked = E.rot; $('e-sat').checked = E.satelliten !== false; $('e-linien').checked = E.linien;
  $('e-ort').textContent = E.lat != null ? `${zahl(E.lat, 2)}° N, ${zahl(E.lon, 2)}° O` : 'unbekannt';
  $('e-nord').textContent = E.nordKorrektur ? `${zahl(E.nordKorrektur, 1)}° korrigiert` : 'automatisch';
  $('e-version').textContent = 'Version ' + VERSION;
  const offen = E.offeneFragen || []; $('e-offen-zahl').textContent = offen.length;
  $('e-offen').innerHTML = offen.map((o) => `<li>${o.wann}: ${o.text.replace(/</g, '&lt;')}</li>`).join('') || '<li>keine</li>';
  $('e-bilder').innerHTML = Object.values(BILDER).map((b) => `<li><a href="${b.link}" target="_blank" rel="noopener">${b.text.split('.')[0]}</a>: ${b.quelle}</li>`).join('');
  Sprache.laden();
}
$('e-modus').onchange = (e) => { E.modus = e.target.value; E.auto = istKind(); sichern(); wendeModusAn(); zeigeEinst(); };
$('e-name').oninput = (e) => { E.name = e.target.value.trim(); sichern(); };
$('e-auto').onchange = (e) => { E.auto = e.target.checked; sichern(); };
$('e-tempo').onchange = (e) => { E.tempo = +e.target.value; sichern(); Sprache.sag('So schnell spreche ich jetzt.'); };
$('e-stimme').onchange = (e) => { E.stimme = e.target.value; sichern(); Sprache.sag('Hallo, so klinge ich.'); };
$('e-rot').onchange = (e) => { E.rot = e.target.checked; sichern(); $('rotlicht').hidden = !E.rot; };
$('e-sat').onchange = (e) => { E.satelliten = e.target.checked; sichern(); };
$('e-linien').onchange = (e) => { E.linien = e.target.checked; sichern(); };
$('e-offen-leeren').onclick = () => { E.offeneFragen = []; sichern(); zeigeEinst(); };
$('e-ort-neu').onclick = () => ortBestimmen(true);
$('e-nord-neu').onclick = () => { E.nordKorrektur = 0; B.nord = null; B.nordProben = 0; sichern(); zeigeEinst(); };

function wendeModusAn() {
  document.body.classList.toggle('kind', istKind()); document.body.classList.toggle('gross', !istKind());
  zeigeSensorKnopf(); zeigeHeute(); zeichneNeu = true;
}

// ---------- Standort ----------
function ortBestimmen(laut) {
  if (!navigator.geolocation) { if (E.lat == null) setzeOrt(51.0, 10.0); return; }
  navigator.geolocation.getCurrentPosition(
    (p) => { setzeOrt(+p.coords.latitude.toFixed(3), +p.coords.longitude.toFixed(3)); zeigeHeute(); if (laut) { zeigeEinst(); hinweis('Standort aktualisiert.', 2500); } },
    () => { if (E.lat == null) { setzeOrt(51.0, 10.0); zeigeHeute(); } hinweis('Standort nicht freigegeben. Ich nehme die Mitte von Deutschland.', 5000); },
    { enableHighAccuracy: false, timeout: 15000, maximumAge: 6 * 3600 * 1000 });
}

// ---------- Start ----------
function startSeite() {
  $('start').hidden = false; let wahl = 'kind';
  const setz = (m) => { wahl = m; document.querySelectorAll('#start [data-modus]').forEach((b) => b.classList.toggle('gewaehlt', b.dataset.modus === m)); $('start-name-zeile').hidden = m !== 'kind'; };
  document.querySelectorAll('#start [data-modus]').forEach((b) => (b.onclick = () => setz(b.dataset.modus)));
  setz('kind');
  $('start-los').onclick = () => {
    E.modus = wahl; E.auto = wahl === 'kind'; E.name = wahl === 'kind' ? $('start-name').value.trim() : ''; sichern();
    $('start').hidden = true; wendeModusAn(); ortBestimmen();
    Sprache.laden();
    Sprache.sag(istKind() ? `Hallo${E.name ? ' ' + E.name : ''}! Willkommen am Sternenhimmel. Tippe auf einen Stern, dann erzähle ich dir, wie er heißt. Oder drücke unten auf den Knopf und halte ${geraet} zum Himmel.` : 'Willkommen. Tippe auf ein Objekt für Details.');
  };
}

let letzt = performance.now(), letzteRechnung = 0;
function schleife(t) {
  const dt = t - letzt; letzt = t;
  if (t - letzteRechnung > 5000) { H.zeit = jetzt(); berechne(); letzteRechnung = t;
    $('zeit-anzeige').textContent = istKind() ? '' : H.zeit.toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) + (E.lat != null ? ` · ${zahl(E.lat, 1)}° N` : ''); }
  if (B.sensor && !istKind() && B.diag && t - (B.diagZeit || 0) > 500) { B.diagZeit = t; const d = B.diag, [az, alt] = azAltVon(B.f);
    $('zeit-anzeige').textContent = `Blick ${KURZ[Math.round(az / 45) % 8]} ${zahl(az)}° Höhe ${zahl(alt)}° · α${zahl(d.a)} β${zahl(d.b)} γ${zahl(d.g)} Kompass ${d.k == null ? '–' : zahl(d.k)} Dreh ${d.dreh} (iOS ${d.os})`; }
  if (Math.floor(t / 60000) !== Math.floor((t - dt) / 60000)) zeigeHeute();
  if (t - (Sat.letzt || 0) > 1000) { Sat.letzt = t; H.zeit = jetzt(); Sat.rechne(); if (Date.now() - Sat.letzteSuche > 600000 && Sat.liste.length) Sat.sucheUeberfluege(); zeichneNeu = true; }
  Spiel.pruefe(dt);
  if (zeichneNeu || B.sensor || Spiel.ziel) { zeichne(); zeichneNeu = false; }
  requestAnimationFrame(schleife);
}

function init() {
  groesse(); $('rotlicht').hidden = !E.rot;
  if (URL_P.get('lat')) { E.lat = +URL_P.get('lat'); E.lon = +URL_P.get('lon'); }
  if (E.lat != null) setzeOrt(E.lat, E.lon); else setzeOrt(51.0, 10.0);
  wendeModusAn();
  // Anfangsblick: Richtung Süden, oder in Kindermodus zum Mond, wenn er da ist
  const mond = H.koerper.find((k) => k.id === 'Moon'); const ma = azAltVon(mond.v);
  if (ma[1] > 5 && H.sonneAlt < 0) { B.az = ma[0]; B.alt = Math.min(60, ma[1] + 5); kameraAusAzAlt(); }
  if (URL_P.get('modus')) { E.modus = URL_P.get('modus'); E.auto = istKind(); wendeModusAn(); }
  if (!E.modus) startSeite(); else if (!URL_P.get('lat')) ortBestimmen();
  zeigeHeute();
  Sat.laden();
  requestAnimationFrame(schleife);
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    const hatteAlten = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then((r) => r.update());
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hatteAlten && !window.__neuGeladen) { window.__neuGeladen = true; location.reload(); } });
  }
}
init();
