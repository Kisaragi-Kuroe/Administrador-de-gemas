// Feathers of Hope · NPC (independiente de los personajes de jugadores).
import { formasEspeciales, alturaSombraForma, aplicarOrnamentos } from "../FormasEspeciales.js";
import { auth, database, ref, get, onValue, onAuthStateChanged, runTransaction } from "../Firebase.js";
import { actualizarCorrupcion } from "../Corrupcion.js";
import { animarPurificacion } from "../Purificacion.js";
const shapes = {
    ...formasEspeciales,
    Mariposa: [
        "M50 59 C35 5 1 10 9 39 C12 54 25 59 37 64 C7 63 10 100 29 99 C43 98 48 78 50 70 C52 78 57 98 71 99 C90 100 93 63 63 64 C75 59 88 54 91 39 C99 10 65 5 50 59 Z",
        "M50 47 L56 64 L50 87 L44 64 Z",
    ],
    Diamante: [
        "M50 5 L91 45 L50 108 L9 45 Z",
        "M9 45 H91 M50 5 L30 45 L50 108 L70 45 Z",
    ],
    Óvalo: ["M50 7 C105 7 105 108 50 108 C-5 108 -5 7 50 7 Z", ""],
    Corazón: ["M50 105 L13 63 C-12 24 28 -1 50 31 C72 -1 112 24 87 63 Z", ""],
    Estrella: [
        "M50 5 L64 39 L98 42 L73 66 L81 104 L50 84 L19 104 L27 66 L2 42 L36 39 Z",
        "M50 5 L50 56 L98 42 M50 56 L81 104 M50 56 L19 104 M50 56 L2 42",
    ],
    Lágrima: [
        "M50 5 C42 28 12 56 12 77 A38 38 0 0 0 88 77 C88 56 58 28 50 5 Z",
        "",
    ],
    "Libro abierto": [
        "M50 26 Q25 10 5 20 L5 91 Q28 82 50 101 Q72 82 95 91 L95 20 Q75 10 50 26 Z",
        "M50 26 V101 M14 35 Q30 30 42 40 M14 50 Q30 45 42 55 M58 40 Q70 30 86 35 M58 55 Q70 45 86 50",
    ],
    Rombo: [
        "M50 4 L85 56 L50 108 L15 56 Z",
        "M50 28 L69 56 L50 84 L31 56 Z M50 4 L50 28 M85 56 L69 56 M50 108 L50 84 M15 56 L31 56",
    ],
    "Media luna": ["M78 8 A50 50 0 1 0 92 87 A43 43 0 0 1 78 8 Z", ""],
    Sol: [
        "M50 3 L60 25 L79 12 L78 36 L98 40 L83 56 L98 74 L77 77 L79 101 L60 88 L50 109 L40 88 L21 101 L23 77 L2 74 L17 56 L2 40 L22 36 L21 12 L40 25 Z",
        "M50 29 A27 27 0 1 0 50 83 A27 27 0 1 0 50 29",
    ],
    "Rectángulo redondeado": [
        "M29 5 H71 Q87 5 87 21 V92 Q87 108 71 108 H29 Q13 108 13 92 V21 Q13 5 29 5 Z",
        "M29 13 H71 L79 23 V90 L71 100 H29 L21 90 V23 Z",
    ],
    Moño: [
        "M42 45 Q7 9 5 34 L5 76 Q7 98 42 65 L34 105 L49 88 L65 105 L58 65 Q93 98 95 76 L95 34 Q93 9 58 45 Z",
        "M42 45 Q50 40 58 45 V65 Q50 70 42 65 Z M42 50 L15 35 M58 50 L85 35",
    ],
    Corona: [
        "M6 30 L29 49 L50 9 L71 49 L94 30 L82 88 H18 Z M18 94 H82 V105 H18 Z",
        "M18 78 H82 M50 49 L58 61 L50 73 L42 61 Z",
    ],
    "Clave de sol": [
        "M53 5 C82 3 80 31 57 51 L61 63 C94 57 100 96 69 103 L71 110 L61 110 L59 104 C17 108 6 72 38 47 L48 39 C39 14 42 5 53 5 Z M55 15 C49 15 51 25 55 32 C67 21 66 13 55 15 Z M51 53 C23 73 32 96 57 94 L54 81 C39 82 38 68 52 65 Z M64 74 L68 92 C85 85 78 70 64 74 Z",
        "",
    ],
    Corchea: [
        "M54 7 L65 7 C65 25 92 25 92 48 C92 58 87 65 80 70 C85 51 76 43 65 38 L65 83 C65 98 48 109 32 105 C12 101 12 83 28 75 C37 70 46 71 54 75 Z",
        "M54 12 V78 M25 89 Q37 78 49 82",
    ],
    Flama: [
        "M53 4 C66 30 46 36 65 49 C78 42 78 31 77 25 C111 66 94 108 50 108 C9 108 -4 72 23 41 C19 62 35 67 36 49 C37 31 55 25 53 4 Z",
        "M50 104 C29 90 39 77 51 62 C48 82 69 81 50 104 Z",
    ],
};


const $ = id => document.getElementById(id);
const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
};
function svgNode(name, attrs, parent) {
    const n = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [key, value] of Object.entries(attrs)) n.setAttribute(key, value);
    if (parent) parent.append(n);
    return n;
}
function gem(p, idx) {
    if (!p.pga) {
        const img = el("img", "gem");
        img.src = "../grief_seed.png"; img.alt = "Corrupción completa";
        return img;
    }
    const ratio = p.pga / p.max, color = p.color;
    const svg = svgNode("svg", { viewBox: "0 0 180 160", class: "gem", "aria-hidden": "true" });
    const defs = svgNode("defs", {}, svg), id = "npc-gem-" + idx;
    const grad = svgNode("radialGradient", { id, cx: "45%", cy: "39%", r: "85%" }, defs);
    for (const [offset, c] of [["0%", "#ffffff"], ["12%", "#e8f7ff"], ["45%", color], ["75%", color], ["100%", "#080b1c"]]) svgNode("stop", { offset, "stop-color": c }, grad);
    const clip = svgNode("clipPath", { id: id + "-clip" }, defs);
    const paths = Object.hasOwn(shapes, p.shape) ? shapes[p.shape] : shapes.Mariposa;
    svgNode("path", { d: paths[0], "clip-rule": "evenodd", "fill-rule": "evenodd" }, clip);
    svgNode("circle", { cx: 90, cy: 80, r: 67, fill: "none", stroke: "#b9a575", "stroke-dasharray": "2 5" }, svg);
    svgNode("circle", { cx: 90, cy: 80, r: 61, fill: "none", stroke: "#b9a575", "stroke-width": ".5" }, svg);
    const g = svgNode("g", { transform: "translate(40 24)" }, svg);
    const body = svgNode("path", { d: paths[0], fill: "url(#" + id + ")", "fill-rule": "evenodd", stroke: "#d4bd89", "stroke-width": "2.4", "stroke-linejoin": "round" }, g);
    body.style.filter = "drop-shadow(0 0 " + (12 * ratio) + "px " + color + ")";
    svgNode("ellipse", { cx: 34, cy: 30, rx: 8, ry: 16, fill: "white", opacity: .45 * ratio, transform: "rotate(25 34 30)", "clip-path": "url(#" + id + "-clip)" }, g);
    const sombra = svgNode("rect", { width: 100, height: alturaSombraForma(p.shape, ratio), fill: "#100e17", opacity: ".96", "clip-path": "url(#" + id + "-clip)" }, g);
    actualizarCorrupcion(sombra, ratio, color, { compacta: true });
    svgNode("path", { d: paths[1], fill: "none", stroke: "#f3dfb1", "stroke-width": ".8", opacity: .65 * ratio, "clip-path": "url(#" + id + "-clip)" }, g);
    aplicarOrnamentos(p.shape, body, color);
    return svg;
}

const MAX_PGA = 99999;
const SEED_SLOTS = 6, MAX_SEED_USES = 2;
const DEFAULT_COLOR = "#398ce8";
const DB_PATH = "adminNpcs";
const cards = new Map();
let records = new Map(), busy = new Set(), uid = null, connected = false, received = false, epoch = 0;
let stopData = null, stopConnection = null, deleteTarget = null, creating = false, serial = 0;
const dialog = $("npcDeleteDialog");
const seedDialog = $("npcSeedDialog");
let seedDraft = null;
const status = $("npcConnection"), message = $("npcMessage");
function inform(text, error = false) {
    message.textContent = text;
    message.classList.toggle("error", error);
}
function ready() {
    return !!uid && auth.currentUser?.uid === uid && received && connected && !$("npcDashboard").hidden;
}
function connectionStatus() {
    status.textContent = !connected ? "Sin conexión · los cambios están suspendidos." : !received ? "Conectado · cargando NPC…" : "Conectado · sincronización automática activa";
    status.classList.toggle("error", !connected);
    controls();
}
function controls() {
    $("npcAdd").disabled = !ready() || creating;
    for (const [id, card] of cards) {
        const disabled = !ready() || busy.has(id);
        card.root.querySelectorAll("button,input,select").forEach(e => e.disabled = disabled);
        const p = records.get(id);
        const hasSeed = !!p?.seeds?.[card.selectedSeed];
        card.purify.disabled = disabled || !hasSeed || p.pga === p.max;
        card.editSeed.disabled = disabled || !hasSeed;
    }
    $("npcDeleteAccept").disabled = !ready() || !deleteTarget || busy.has(deleteTarget) || !records.has(deleteTarget);
    const seedDisabled = !ready() || !seedDraft || busy.has(seedDraft.id) || !records.has(seedDraft.id);
    $("npcSeedSave").disabled = seedDisabled;
    $("npcSeedRemove").disabled = seedDisabled;
    $("npcSeedName").disabled = seedDisabled;
    $("npcSeedUses").disabled = seedDisabled;
}
function fail(text) {
    uid = null; received = false; connected = false; creating = false; busy.clear(); records.clear();
    stopData?.(); stopConnection?.(); stopData = null; stopConnection = null;
    if (dialog.open) dialog.close();
    if (seedDialog.open) seedDialog.close();
    $("npcDashboard").hidden = true;
    status.textContent = text; status.classList.add("error");
    for (const card of cards.values()) card.root.remove();
    cards.clear();
}
function normalizeSeeds(raw) {
    const seeds = {};
    for (let i = 0; i < SEED_SLOTS; i++) {
        const a = raw?.[i];
        if (!a || typeof a !== "object" || typeof a.name !== "string" || !a.name.trim() ||
            !Number.isInteger(a.uses) || a.uses < 1 || a.uses > MAX_SEED_USES) continue;
        seeds[i] = { id: typeof a.id === "string" && a.id ? a.id : "legacy-" + i, name: a.name.trim().slice(0, 120), uses: a.uses };
    }
    return seeds;
}
function uniqueSeedId() { return globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2); }
function sameSeed(a, b) { return !a && !b || !!a && !!b && a.id === b.id && a.name === b.name && a.uses === b.uses; }
function normalize(raw) {
    if (!raw || typeof raw !== "object") return null;
    if (!Number.isSafeInteger(raw.max) || raw.max < 1 || raw.max > MAX_PGA ||
        !Number.isSafeInteger(raw.pga) || raw.pga < 0 || raw.pga > raw.max) return null;
    const portrait = typeof raw.portrait === "string" && raw.portrait.length <= 50000 &&
        /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(raw.portrait) ? raw.portrait : "";
    return {
        name: typeof raw.name === "string" && raw.name.trim() ? raw.name.slice(0, 120) : "Nuevo NPC",
        max: raw.max, pga: raw.pga, shape: Object.hasOwn(shapes, raw.shape) ? raw.shape : "Óvalo",
        color: typeof raw.color === "string" && /^#[0-9a-f]{6}$/i.test(raw.color) ? raw.color : DEFAULT_COLOR,
        portrait, seeds: normalizeSeeds(raw.seeds)
    };
}
function npcRef(id) { return ref(database, DB_PATH + "/" + uid + "/" + id); }
function button(text, cls = "", fn) {
    const b = el("button", "button" + (cls ? " " + cls : ""), text); b.type = "button"; b.onclick = fn; return b;
}
function field(label, input, cls = "") {
    const lab = el("label", cls); lab.append(el("span", "", label), input); return lab;
}
function parseIntField(s, min, max) {
    if (!/^[+-]?\d+$/.test(s.trim())) return null;
    const n = Number(s); return Number.isSafeInteger(n) && n >= min && n <= max ? n : null;
}
function setInput(input, value, force = false) {
    if (force || document.activeElement !== input) input.value = String(value);
}
function updateCard(id, p, force = false) {
    const c = cards.get(id);
    if (!c) return;
    setInput(c.name, p.name, force); setInput(c.max, p.max, force);
    setInput(c.shape, p.shape, force); setInput(c.color, p.color, force);
    if (c.portraitValue !== p.portrait) {
        c.portraitValue = p.portrait;
        if (p.portrait) {
            const img = el("img"); img.src = p.portrait; img.alt = "Portrait";
            c.portrait.replaceChildren(img);
        } else c.portrait.textContent = "75 × 75";
    }
    const visualKey = [p.pga, p.max, p.color, p.shape].join("|");
    if (c.visualKey !== visualKey) {
        c.visualKey = visualKey;
        c.gem.replaceChildren(gem(p, c.serial));
        const ratio = p.pga / p.max;
        c.amount.textContent = p.pga + " / " + p.max + " PGA";
        c.fill.style.width = ratio * 100 + "%"; c.fill.style.background = p.color;
        c.meta.textContent = Math.round((1 - ratio) * 100) + "% corrupción · " + (!ratio ? "Transformada" : ratio <= .2 ? "Crítica" : ratio === 1 ? "Purificada" : "Activa");
        c.meta.classList.toggle("danger", ratio <= .2);
    }
    updateSeeds(id, p);
}
async function mutate(id, transform, success) {
    if (!ready() || busy.has(id) || !records.has(id)) { inform("La edición está suspendida. Revisa la conexión.", true); return false; }
    const ticket = epoch, owner = uid;
    busy.add(id); controls(); inform("Guardando…");
    try {
        const result = await runTransaction(npcRef(id), current => {
            if (epoch !== ticket || auth.currentUser?.uid !== owner) return;
            const p = normalize(current);
            if (!p) return; // No recrea un NPC eliminado en otra pestaña.
            const next = transform(p);
            if (next === null) return null;
            return next && normalize(next) ? next : undefined;
        }, { applyLocally: false });
        if (ticket !== epoch) return false;
        if (!result.committed) { inform("El NPC cambió o fue eliminado. Revisa los datos.", true); return false; }
        inform(success);
        return true;
    } catch (e) {
        if (ticket === epoch) { console.warn("NPC:", e?.code || e?.message); inform("No se pudo guardar. Revisa la conexión y los permisos.", true); }
        return false;
    } finally {
        if (ticket === epoch) { busy.delete(id); controls(); if (records.has(id)) updateCard(id, records.get(id), true); }
    }
}
function adjust(id, delta) {
    return mutate(id, p => ({ ...p, pga: Math.max(0, Math.min(p.max, p.pga + delta)) }), "PGA actualizados.");
}
// Inventario privado de seis espacios. Una transacción modifica juntos
// los PGA y los usos; nunca se consume una semilla de otro NPC.
function updateSeeds(id, p) {
    const c = cards.get(id); if (!c) return;
    if (!p.seeds[c.selectedSeed]) c.selectedSeed = Object.keys(p.seeds)[0] ?? null;
    for (let i = 0; i < SEED_SLOTS; i++) {
        const b = c.slots[i], a = p.seeds[i];
        const selected = !!a && String(i) === String(c.selectedSeed);
        b.classList.toggle("selected", selected);
        b.classList.toggle("occupied", !!a);
        b.setAttribute("aria-pressed", String(selected));
        b.setAttribute("aria-label", a ? "Espacio " + (i + 1) + ": " + a.name + ", " + a.uses + " de 2 usos" : "Espacio " + (i + 1) + ": añadir Grief Seed");
        b.title = a ? a.name + " · " + a.uses + "/2 usos" : "Añadir Grief Seed";
        if (a) {
            const img = el("img"); img.src = "../grief_seed.png"; img.alt = "";
            b.replaceChildren(img, el("span", "npc-seed-name", a.name), el("small", "", a.uses + " / 2 usos"));
        } else b.replaceChildren(el("span", "npc-seed-plus", "+"), el("small", "", "Vacío"));
    }
    const selected = p.seeds[c.selectedSeed];
    c.seedSummary.textContent = Object.keys(p.seeds).length + " / " + SEED_SLOTS + " espacios";
    c.seedHint.textContent = !selected ? "Sin Grief Seeds · pulsa un espacio vacío para añadir una." :
        "Seleccionada: " + selected.name + " · " + selected.uses + "/2 usos";
}
function openSeed(id, slot) {
    if (!ready() || busy.has(id) || !records.has(id) || !Number.isInteger(slot) || slot < 0 || slot >= SEED_SLOTS) return;
    const p = records.get(id), seed = p.seeds[slot] || null;
    seedDraft = { id, slot, original: seed ? { ...seed } : null };
    $("npcSeedTitle").textContent = seed ? "Editar Grief Seed" : "Añadir Grief Seed";
    $("npcSeedOwner").textContent = p.name + " · Espacio " + (slot + 1);
    $("npcSeedName").value = seed?.name || "";
    $("npcSeedUses").value = String(seed?.uses || MAX_SEED_USES);
    $("npcSeedRemove").hidden = !seed;
    $("npcSeedError").hidden = true;
    controls(); seedDialog.showModal(); $("npcSeedName").focus();
}
function seedSlotClick(id, slot) {
    if (!ready() || busy.has(id) || !records.has(id)) return;
    const p = records.get(id);
    if (!p.seeds[slot]) { openSeed(id, slot); return; }
    const c = cards.get(id);
    c.selectedSeed = String(slot); updateSeeds(id, p); controls();
}
$("npcSeedCancel").onclick = () => seedDialog.close();
seedDialog.addEventListener("close", () => { if (!seedDialog.open) seedDraft = null; controls(); });
$("npcSeedSave").onclick = async () => {
    const draft = seedDraft;
    if (!draft || !ready()) return;
    const name = $("npcSeedName").value.trim(), uses = Number($("npcSeedUses").value);
    if (!name || name.length > 120 || !Number.isInteger(uses) || uses < 1 || uses > MAX_SEED_USES) {
        $("npcSeedError").textContent = "Introduce un nombre y 1 o 2 usos.";
        $("npcSeedError").hidden = false; return;
    }
    const newSeed = { id: draft.original?.id || uniqueSeedId(), name, uses };
    seedDialog.close();
    const success = await mutate(draft.id, p => {
        if (!sameSeed(p.seeds[draft.slot], draft.original)) return;
        return { ...p, seeds: { ...p.seeds, [draft.slot]: newSeed } };
    }, draft.original ? "Grief Seed actualizada." : "Grief Seed añadida.");
    if (success && cards.has(draft.id) && records.has(draft.id)) {
        cards.get(draft.id).selectedSeed = String(draft.slot);
        updateSeeds(draft.id, records.get(draft.id)); controls();
    }
};
$("npcSeedRemove").onclick = async () => {
    const draft = seedDraft; if (!draft?.original || !ready()) return;
    if (!window.confirm("¿Retirar la Grief Seed " + draft.original.name + "?")) return;
    seedDialog.close();
    await mutate(draft.id, p => {
        if (!sameSeed(p.seeds[draft.slot], draft.original)) return;
        const seeds = { ...p.seeds }; delete seeds[draft.slot]; return { ...p, seeds };
    }, "Grief Seed retirada.");
};
function purifyRecord(p, slot, expectedId) {
    const a = p.seeds[slot];
    if (!a || a.id !== expectedId || p.pga === p.max || a.uses < 1) return;
    const seeds = { ...p.seeds };
    if (a.uses === 1) delete seeds[slot];
    else seeds[slot] = { ...a, uses: a.uses - 1 };
    return { ...p, pga: p.max, seeds };
}
async function purifyNpc(id) {
    if (!ready() || busy.has(id) || !records.has(id)) return;
    const p = records.get(id), slot = cards.get(id)?.selectedSeed, a = p.seeds[slot];
    if (!a || p.pga === p.max) { inform("La gema ya está purificada o no tiene una Grief Seed disponible.", true); return; }
    // Tomar la corrupción de la versión que realmente confirma Firebase.
    const ticket = epoch;
    let corruption = 0;
    const saved = await mutate(id, current => {
        const next = purifyRecord(current, slot, a.id);
        if (next) corruption = 1 - current.pga / current.max;
        return next;
    }, "Gema purificada con " + a.name + " · 1 uso consumido.");
    if (saved && ticket === epoch) {
        const host = cards.get(id)?.gemHost;
        if (host) animarPurificacion(host, corruption);
    }
}
async function resizePortrait(file) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024)
        throw new Error("Elige una imagen PNG, JPG o WEBP de hasta 10 MB.");
    const url = URL.createObjectURL(file);
    try {
        const img = new Image(); img.src = url; await img.decode();
        const min = Math.min(img.naturalWidth, img.naturalHeight);
        if (!min) throw new Error("No se pudo leer la imagen.");
        const canvas = document.createElement("canvas"); canvas.width = 75; canvas.height = 75;
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, (img.naturalWidth - min) / 2, (img.naturalHeight - min) / 2, min, min, 0, 0, 75, 75);
        return canvas.toDataURL("image/png");
    } finally { URL.revokeObjectURL(url); }
}
function createCard(id, p) {
    const root = el("article", "npc-card");
    const identity = el("div", "npc-identity");
    const portrait = button("75 × 75", "npc-portrait", () => file.click());
    portrait.setAttribute("aria-label", "Subir portrait de 75 por 75 píxeles");
    const person = el("div", "npc-person");
    const name = el("input", "npc-name"); name.type = "text"; name.maxLength = 120; name.setAttribute("aria-label", "Nombre del NPC");
    const file = el("input"); file.type = "file"; file.accept = "image/png,image/jpeg,image/webp"; file.hidden = true;
    const upload = button("Cambiar imagen", "", () => file.click());
    person.append(name, upload, file); identity.append(portrait, person);
    const gemArea = el("div", "npc-gem-area"), gemHost = el("div"), gemBox = el("div"), amount = el("strong", "amount"), track = el("div", "track"), fill = el("i"), meta = el("p", "meta");
    gemHost.append(gemBox); track.append(fill); gemArea.append(gemHost, amount, track, meta);
    const adjustRow = el("div", "npc-adjust"), custom = el("input");
    custom.type = "text"; custom.inputMode = "numeric"; custom.placeholder = "+/- PGA"; custom.setAttribute("aria-label", "Ajuste personalizado de PGA. Pulsa Enter.");
    adjustRow.append(button("−10", "", () => adjust(id, -10)), button("−5", "", () => adjust(id, -5)), custom, button("+5", "", () => adjust(id, 5)), button("+10", "", () => adjust(id, 10)));
    const max = el("input"); max.type = "number"; max.min = "1"; max.max = String(MAX_PGA); max.step = "1";
    const shape = el("select"); for (const s of Object.keys(shapes)) shape.add(new Option(s, s));
    const fields = el("div", "npc-fields"); fields.append(field("PGA máximos", max), field("Forma", shape));
    const color = el("input"); color.type = "color";
    const footer = el("div", "npc-footer");
    const del = button("Eliminar NPC", "npc-delete", () => askDelete(id));
    footer.append(field("Color", color, "npc-color"), del);
    const inventory = el("section", "npc-inventory"), inventoryHeader = el("div", "npc-inventory-heading");
    const seedSummary = el("small");
    inventoryHeader.append(el("h3", "", "Grief Seeds"), seedSummary);
    const seedGrid = el("div", "npc-seed-grid"), slots = [];
    for (let i = 0; i < SEED_SLOTS; i++) {
        const b = button("", "npc-seed", () => seedSlotClick(id, i));
        slots.push(b); seedGrid.append(b);
    }
    const seedHint = el("p", "npc-seed-hint");
    const seedActions = el("div", "npc-seed-actions");
    const editSeed = button("Editar seleccionada", "", () => { const i = cards.get(id)?.selectedSeed; if (i !== null && i !== undefined) openSeed(id, Number(i)); });
    const purify = button("Purificar gema", "npc-primary", () => purifyNpc(id));
    seedActions.append(editSeed, purify);
    inventory.append(inventoryHeader, seedGrid, seedHint, seedActions);
    root.append(identity, gemArea, adjustRow, fields, inventory, footer);
    $("npcCards").append(root);
    cards.set(id, { root, name, portrait, gem: gemBox, gemHost, amount, fill, meta, max, shape, color, serial: ++serial, visualKey: null, portraitValue: null, slots, seedSummary, seedHint, editSeed, purify, selectedSeed: null });
    name.onchange = () => {
        const v = name.value.trim();
        if (!v) { name.value = records.get(id)?.name || "Nuevo NPC"; inform("Introduce un nombre.", true); return; }
        if (v !== records.get(id)?.name) mutate(id, p => ({ ...p, name: v }), "Nombre actualizado.");
    };
    max.onchange = () => {
        const v = parseIntField(max.value, 1, MAX_PGA);
        if (v === null) { max.value = records.get(id)?.max || 100; inform("PGA máximos: introduce un entero entre 1 y " + MAX_PGA + ".", true); return; }
        if (v !== records.get(id)?.max) mutate(id, p => ({ ...p, max: v, pga: Math.min(p.pga, v) }), "Capacidad máxima actualizada.");
    };
    shape.onchange = () => { const v = shape.value; if (Object.hasOwn(shapes, v)) mutate(id, p => ({ ...p, shape: v }), "Forma actualizada."); };
    color.onchange = () => { const v = color.value; mutate(id, p => ({ ...p, color: v }), "Color actualizado."); };
    custom.onkeydown = async e => {
        if (e.key !== "Enter") return; e.preventDefault();
        const v = parseIntField(custom.value, -MAX_PGA, MAX_PGA);
        if (v === null || v === 0) { inform("Introduce un número positivo o negativo distinto de cero.", true); return; }
        if (await adjust(id, v)) custom.value = "";
    };
    file.onchange = async () => {
        const f = file.files[0]; file.value = ""; if (!f || !ready()) return;
        const ticket = epoch;
        try {
            const portraitData = await resizePortrait(f);
            if (ticket === epoch && records.has(id)) await mutate(id, p => ({ ...p, portrait: portraitData }), "Portrait actualizado.");
        } catch (e) { if (ticket === epoch) inform(e.message || "No se pudo cargar el portrait.", true); }
    };
    updateCard(id, p, true);
}
function render() {
    for (const [id, c] of cards) if (!records.has(id)) { c.root.remove(); cards.delete(id); }
    for (const [id, p] of records) if (cards.has(id)) updateCard(id, p); else createCard(id, p);
    $("npcEmpty").hidden = !received || records.size !== 0;
    controls();
}
function askDelete(id) {
    if (!ready() || busy.has(id) || !records.has(id)) return;
    deleteTarget = id;
    $("npcDeleteQuestion").textContent = "¿Estás seguro de que deseas eliminar a " + records.get(id).name + "?";
    controls(); dialog.showModal(); $("npcDeleteCancel").focus();
}
$("npcDeleteCancel").onclick = () => dialog.close();
dialog.addEventListener("close", () => { deleteTarget = null; controls(); });
$("npcDeleteAccept").onclick = async () => {
    const id = deleteTarget;
    if (!id || !ready()) return;
    dialog.close();
    await mutate(id, () => null, "NPC eliminado.");
};
$("npcAdd").onclick = async () => {
    if (!ready() || creating) return;
    const ticket = epoch, owner = uid, id = globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2);
    creating = true; controls(); inform("Creando NPC…");
    try {
        const result = await runTransaction(npcRef(id), current => {
            if (ticket !== epoch || auth.currentUser?.uid !== owner || current !== null) return;
            return { name: "Nuevo NPC", max: 100, pga: 100, shape: "Óvalo", color: DEFAULT_COLOR, portrait: "", seeds: {} };
        }, { applyLocally: false });
        if (ticket === epoch) inform(result.committed ? "NPC creado." : "No se pudo crear el NPC. Vuelve a intentarlo.", !result.committed);
    } catch (e) { if (ticket === epoch) { console.warn("NPC:", e?.code || e?.message); inform("No se pudo crear el NPC. Revisa los permisos.", true); } }
    finally { if (ticket === epoch) { creating = false; controls(); } }
};
window.addEventListener("beforeunload", e => {
    if (creating || busy.size) { e.preventDefault(); e.returnValue = ""; }
});
onAuthStateChanged(auth, async user => {
    const ticket = ++epoch;
    fail("Verificando acceso administrativo…"); status.classList.remove("error"); inform("");
    if (!user) { fail("Inicia sesión desde el gestor y regresa al panel."); return; }
    try {
        // Mismo control que usa el panel de jugadores. Las reglas de Firebase
        // deben reservar adminAccess y adminNpcs exclusivamente al DM.
        await get(ref(database, "adminAccess"));
        if (ticket !== epoch) return;
        uid = user.uid;
        $("npcDashboard").hidden = false;
        connectionStatus();
        stopConnection = onValue(ref(database, ".info/connected"), snap => {
            if (ticket !== epoch) return;
            connected = snap.val() === true; connectionStatus();
            if (!connected && (busy.size || creating)) inform("Sin conexión · esperando confirmación del servidor. No cierres esta página.", true);
        });
        stopData = onValue(ref(database, DB_PATH + "/" + uid), snap => {
            if (ticket !== epoch) return;
            const next = new Map();
            for (const [id, raw] of Object.entries(snap.val() || {})) {
                const p = normalize(raw); if (p) next.set(id, p);
            }
            records = next; received = true; connectionStatus(); render();
        }, () => { if (ticket === epoch) fail("No se puede leer el panel de NPC. Revisa las reglas de Firebase."); });
    } catch (e) { if (ticket === epoch) fail("Acceso administrativo no autorizado o conexión no disponible."); }
});
