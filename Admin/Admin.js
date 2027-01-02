import { formasEspeciales, alturaSombraForma, aplicarOrnamentos } from "../FormasEspeciales.js";
import { instalarDescansos } from "./AdminDescansos.js";
import { actualizarCorrupcion } from "../Corrupcion.js";
import { get as getAdminBackup } from "../Firebase.js";
import { pedirMotivoPGA } from "../Motivos.js";
import { auth, database, ref, get, onValue, onAuthStateChanged, runTransaction } from "../Firebase.js";
import { editableRecord, buildAdminRecord } from "./AdminEdicion.js";
import { createActivityPanel } from "./AdminActividad.js";
import { prepararPurificaciones, gemaConPurificacion } from "./AdminPurificacion.js";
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
    if (text != null) e.textContent = text;
    return e;
};
const ns = "http://www.w3.org/2000/svg";
function svgNode(name, attrs, parent) {
    const n = document.createElementNS(ns, name);
    for (const [key, value] of Object.entries(attrs)) n.setAttribute(key, value);
    if (parent) parent.append(n);
    return n;
}
function list(v) { return v && typeof v === "object" ? Object.values(v) : []; }
let records = [], selected = null, listener, connectionListener, generation = 0, connected = false, received = false;
let adminUid = null, pending = false, editorKey = null, lastOperation = "", operationError = false;
let globalEvents = [];
const activityStyle = document.createElement("link");
activityStyle.rel = "stylesheet"; activityStyle.href = new URL("./AdminActividad.css", import.meta.url).href; document.head.append(activityStyle);
const activityPanel = createActivityPanel(key => {
    if (pending) return;
    const p = records.find(x => x.key === key);
    if (!p) return;
    if (selected !== key) showOperation("");
    selected = key; render(); $("details").scrollIntoView({ block: "nearest", behavior: "smooth" });
});
const editingStyle = document.createElement("link");
editingStyle.rel = "stylesheet"; editingStyle.href = new URL("./AdminEdicion.css", import.meta.url).href; document.head.append(editingStyle);
const editor = el("section", "admin-editor");
editor.setAttribute("aria-label", "Control remoto");
const editHeading = el("h3", "", "Control remoto · Dungeon Master");
const editorSummary = el("p", "editor-summary");
const editFields = el("fieldset");
const editStatus = el("p", "operation-status");
editStatus.setAttribute("role", "status"); editStatus.setAttribute("aria-live", "polite");
editor.append(editHeading, editorSummary, editFields, editStatus);
$("details").insertBefore(editor, $("details").querySelector(".details-grid"));
const note = document.querySelector("#dashboard > .note");
if (note) note.textContent = "Panel de administración · los ajustes se guardan en Firebase y se reflejan en la ficha del jugador. Las entradas [DM] identifican las operaciones del panel.";
function readyToEdit(p) {
    return connected && received && !pending && !!adminUid && auth.currentUser?.uid === adminUid &&
        !$("dashboard").hidden && !!p?.editable;
}
function showOperation(text, error = false) {
    lastOperation = text; operationError = error;
    editStatus.textContent = text; editStatus.classList.toggle("error", error);
}
function updateControls() {
    const p = records.find(x => x.key === selected);
    editFields.disabled = !readyToEdit(p);
    $("closeDetail").disabled = pending;
    $("detailSeeds").querySelectorAll("button").forEach(b => b.disabled = !readyToEdit(p));
    if (pending && !connected) showOperation("Sin conexión · operación pendiente de confirmación. No cierres esta pestaña.", true);
    panelDescansos.actualizar();
}
function control(label, action, cls = "") {
    const b = el("button", "button" + (cls ? " " + cls : ""), label);
    b.type = "button"; b.onclick = action; return b;
}
function numberField(label, min, max, value) {
    const group = el("div", "admin-group");
    const lab = el("label", "", label);
    const input = el("input"); input.type = "number"; input.step = "1";
    input.min = String(min); input.max = String(max); input.value = value;
    input.setAttribute("aria-label", label);
    const row = el("div", "admin-row"); row.append(input); group.append(lab, row);
    return { group, row, input };
}
function explicitInteger(input, min, max) {
    if (!/^[+-]?\d+$/.test(input.value.trim())) return null;
    const n = Number(input.value);
    return Number.isSafeInteger(n) && n >= min && n <= max ? n : null;
}
async function submit(p, command) {
    if (!readyToEdit(p)) { showOperation("La edición está suspendida. Revisa tu conexión.", true); return; }
    const actual = records.find(x => x.key === p.key);
    if (!actual || actual.revision !== p.revision || actual.version !== p.version) {
        showOperation("La ficha cambió. Revisa los valores y vuelve a intentar.", true); return;
    }
    if (p.pga > 0 && ((command.kind === "delta" && p.pga + command.value <= 0) || (command.kind === "pga" && command.value === 0))) {
        if (!confirm("Este ajuste dejará la gema de " + p.name + " totalmente corrompida (0 PGA). ¿Continuar?")) return;
    }
    if (["delta", "pga", "max"].includes(command.kind)) {
        let cambio;

        if (command.kind === "delta") {
            cambio = Math.max(0, Math.min(p.max,
                p.pga + command.value)) - p.pga;
        } else if (command.kind === "pga") {
            cambio = command.value - p.pga;
        } else {
            cambio = command.value - p.max;
        }

        if (cambio === 0) return;

        const sesion = generation;
        const motivo = await pedirMotivoPGA(p, cambio);

        if (motivo === null) return;

        if (sesion !== generation || !readyToEdit(p)) {
            showOperation("La edición ya no está disponible.", true);
            return;
        }

        command = { ...command, reason: motivo };
    }
    const ticket = generation;
    const meta = { revision: globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random(), label: new Date().toLocaleString("es"), actorUid: adminUid };
    const target = { id: p.characterId, version: p.version, revision: p.revision };
    pending = true; showOperation("Enviando ajuste a Firebase…"); updateControls();
    try {
        const result = await runTransaction(ref(database, "monitor/" + p.ownerUid),
            current => buildAdminRecord(current, target, command, meta), { applyLocally: false });
        if (ticket !== generation) return;
        if (result.committed) showOperation("Cambio confirmado por Firebase · " + p.name);
        else showOperation("No se aplicó el ajuste: la ficha cambió o el valor ya era el solicitado. Comprueba los datos y vuelve a intentar.", true);
    } catch (e) {
        if (ticket !== generation) return;
        console.warn("Edición administrativa", e?.code || e?.message);
        showOperation("No se pudo guardar el ajuste. Revisa la conexión y los permisos.", true);
    } finally {
        if (ticket === generation) { pending = false; render(); }
    }
}
function askPurify(p) {
    if (p.pga === p.max) { showOperation("La gema ya está purificada.", true); return; }
    const extra = p.pga === 0 ? " La gema está totalmente corrompida." : "";
    if (confirm("¿Purificar a " + p.name + " sin consumir una Grief Seed?" + extra)) submit(p, { kind: "purify" });
}
let deletionBackupKey = null;

async function backupProfile(p) {
    deletionBackupKey = null;

    if (!readyToEdit(p)) {
        showOperation("La edición está suspendida.", true);
        return;
    }

    try {
        const snapshot = await getAdminBackup(
            ref(database, "monitor/" + p.ownerUid)
        );

        const record = snapshot.val();

        if (!record ||
            record.version !== p.version ||
            record.revision !== p.revision) {
            showOperation("La ficha cambió. Vuelve a seleccionarla.", true);
            return;
        }

        const data = JSON.parse(record.state);

        const profile = data.profiles.find(
            x => x.id === p.characterId
        );

        if (!profile) {
            showOperation("Personaje no encontrado.", true);
            return;
        }

        const backup = {
            profiles: [profile],
            active: profile.id
        };

        const blob = new Blob(
            [JSON.stringify(backup, null, 2)],
            { type: "application/json" }
        );

        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");

        const name = p.name.replace(/[^a-zA-Z0-9_-]/g, "_");

        a.href = url;
        a.download = "Respaldo_" + name + ".json";

        document.body.appendChild(a);
        a.click();
        a.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

        deletionBackupKey = JSON.stringify([
            p.key, p.version, p.revision
        ]);

        showOperation("Respaldo generado. Comprueba tu carpeta de descargas.");

    } catch (e) {
        showOperation("No se pudo generar el respaldo.", true);
    }
}

function askDeleteProfile(p) {
    if (!readyToEdit(p)) {
        showOperation("La edición está suspendida.", true);
        return;
    }

    const key = JSON.stringify([
        p.key, p.version, p.revision
    ]);

    if (deletionBackupKey !== key) {
        showOperation(
            "Debes exportar una copia actualizada antes de eliminar el personaje.",
            true
        );
        return;
    }

    if (!confirm(
        "¿Eliminar permanentemente a " + p.name +
        "? Comprueba que has guardado su copia de seguridad. " +
        "Esta acción no eliminará su cuenta."
    )) return;

    deletionBackupKey = null;

    submit(p, { kind: "deleteProfile" });
}
function renderEditor(p) {
    const key = p.key + "/" + p.revision + "/" + p.version;
    editorSummary.textContent = p.editable ? p.pga + " / " + p.max + " PGA · Solo se modificará este personaje." :
        "Registro de la versión anterior · abre la ficha con el gestor actualizado antes de editarla.";
    if (editorKey !== key) {
        editorKey = key; editFields.replaceChildren();
        const managementRow = document.createElement("div");
        managementRow.className = "admin-row";

        const backupButton = document.createElement("button");
        backupButton.type = "button";
        backupButton.textContent = "Exportar personaje";
        backupButton.addEventListener("click", () => backupProfile(p));

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "admin-delete-button";
        deleteButton.textContent = "Eliminar personaje";
        deleteButton.addEventListener("click", () => askDeleteProfile(p));

        managementRow.append(backupButton, deleteButton);
        editFields.append(managementRow);
        const grid = el("div", "admin-grid");
        const delta = numberField("Ajuste de PGA", -99999, 99999, "");
        delta.input.placeholder = "+/− PGA";
        const quick = el("div", "admin-row"); quick.style.marginBottom = "8px";
        for (const value of [-10, -5, 5, 10]) quick.append(control(value > 0 ? "+" + value : String(value), () => submit(p, { kind: "delta", value })));
        delta.group.insertBefore(quick, delta.row);
        const applyDelta = () => { const value = explicitInteger(delta.input, -99999, 99999); if (value === null || value === 0) showOperation("Introduce un ajuste entero distinto de cero.", true); else submit(p, { kind: "delta", value }); };
        delta.row.append(control("Aplicar", applyDelta));
        delta.input.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); applyDelta(); } };
        const exact = numberField("PGA actuales", 0, p.max, String(p.pga));
        exact.row.append(control("Guardar", () => { const value = explicitInteger(exact.input, 0, p.max); if (value === null) showOperation("Introduce PGA entre 0 y " + p.max + ".", true); else submit(p, { kind: "pga", value }); }));
        const max = numberField("Capacidad máxima", 1, 99999, String(p.max));
        max.row.append(control("Guardar", () => {
            const value = explicitInteger(max.input, 1, 99999);
            if (value === null) { showOperation("La capacidad máxima debe ser un entero entre 1 y 99999.", true); return; }
            if (value < p.pga && !confirm("Reducir el máximo también reducirá los PGA actuales a " + value + ". ¿Continuar?")) return;
            submit(p, { kind: "max", value });
        }));
        const purify = el("div", "admin-group");
        purify.append(el("label", "", "Purificación sin consumir semillas"), control("Purificar gema", () => askPurify(p), "primary"));
        grid.append(delta.group, exact.group, max.group, purify);
        editFields.append(grid);
    }
    updateControls();
    editStatus.textContent = lastOperation; editStatus.classList.toggle("error", operationError);
}
function seedButtons(p, seed, i) {
    const buttons = el("div", "slot-controls");
    if (!seed) {
        buttons.append(control("+ Entregar", () => {
            const name = prompt("Nombre de la Grief Seed para " + p.name);
            if (name === null) return;
            if (!name.trim() || name.trim().length > 120) { showOperation("Escribe un nombre de 1 a 120 caracteres.", true); return; }
            submit(p, { kind: "addSeed", slot: i, name });
        }));
    } else {
        buttons.append(control("Editar / usos", () => {
            const name = prompt("Nombre de la Grief Seed", seed.name);
            if (name === null) return;
            if (!name.trim() || name.trim().length > 120) { showOperation("Escribe un nombre de 1 a 120 caracteres.", true); return; }
            const raw = prompt("Usos restantes (1 o 2). Para retirarla usa el botón Retirar.", String(seed.uses));
            if (raw === null) return;
            if (!/^[12]$/.test(raw.trim())) { showOperation("Los usos restantes deben ser 1 o 2.", true); return; }
            submit(p, { kind: "editSeed", slot: i, name, uses: Number(raw.trim()) });
        }), control("Retirar", () => {
            if (confirm("¿Retirar " + seed.name + " del inventario de " + p.name + "?")) submit(p, { kind: "removeSeed", slot: i });
        }, "remove"));
    }
    return buttons;
}
window.addEventListener("beforeunload", e => { if (pending) { e.preventDefault(); e.returnValue = ""; } });
function connectionStatus() {
    $("connection").classList.remove("error");
    $("connection").textContent = !connected ? "Sin conexión con Firebase · los últimos datos pueden estar desactualizados." :
        received ? "Conectado a Firebase · escuchando cambios en tiempo real" : "Conectado · esperando datos…";
    updateControls();
    activityPanel.connection(records, connected);
}
function gem(p, idx) {
    if (!p.pga) {
        const img = el("img", "gem");
        img.src = "../grief_seed.png"; img.alt = "Corrupción completa";
        return img;
    }
    const ratio = p.pga / p.max, color = p.color;
    const svg = svgNode("svg", { viewBox: "0 0 180 160", class: "gem", "aria-hidden": "true" });
    const defs = svgNode("defs", {}, svg), id = "gem-" + idx;
    const grad = svgNode("radialGradient", { id, cx: "45%", cy: "39%", r: "85%" }, defs);
    for (const [offset, c] of [["0%", "#ffffff"], ["12%", "#e8f7ff"], ["45%", color], ["75%", color], ["100%", "#080b1c"]]) svgNode("stop", { offset, "stop-color": c }, grad);
    const clip = svgNode("clipPath", { id: id + "-clip" }, defs);
    const paths = Object.hasOwn(shapes, p.shape) ? shapes[p.shape] : shapes.Mariposa;
    svgNode("path", { d: paths[0], "clip-rule": "evenodd" }, clip);
    svgNode("circle", { cx: 90, cy: 80, r: 67, fill: "none", stroke: "#b9a575", "stroke-dasharray": "2 5" }, svg);
    svgNode("circle", { cx: 90, cy: 80, r: 61, fill: "none", stroke: "#b9a575", "stroke-width": ".5" }, svg);
    const g = svgNode("g", { transform: "translate(40 24)" }, svg);
    const body = svgNode("path", { d: paths[0], fill: "url(#" + id + ")", "fill-rule": "evenodd", stroke: "#d4bd89", "stroke-width": "2.4", "stroke-linejoin": "round" }, g);
    body.style.filter = "drop-shadow(0 0 " + (12 * ratio) + "px " + color + ")";
    svgNode("ellipse", { cx: 34, cy: 30, rx: 8, ry: 16, fill: "white", opacity: .45 * ratio, transform: "rotate(25 34 30)", "clip-path": "url(#" + id + "-clip)" }, g);
    const sombra = svgNode("rect", {
        width: 100,
        height: alturaSombraForma(p.shape, ratio),
        fill: "#100e17",
        opacity: ".96",
        "clip-path": "url(#" + id + "-clip)"
    }, g);

    actualizarCorrupcion(sombra, ratio, color, {
        compacta: true
    });
    svgNode("path", { d: paths[1], fill: "none", stroke: "#f3dfb1", "stroke-width": ".8", opacity: .65 * ratio, "clip-path": "url(#" + id + "-clip)" }, g);
    aplicarOrnamentos(p.shape, body, color);
    return svg;
}
function render() {
    prepararPurificaciones(records);
    const cards = $("cards");
    cards.replaceChildren();
    let critical = 0, totalSeeds = 0, totalUses = 0;
    records.forEach((p, i) => {
        const r = p.pga / p.max, slots = list(p.seeds).filter(s => s && typeof s === "object" && Number(s.uses) > 0);
        if (r <= .2) critical++;
        totalSeeds += slots.length; totalUses += slots.reduce((a, s) => a + Number(s.uses || 0), 0);
        const card = el("button", "gem-card" + (selected === p.key ? " selected" : ""));
        card.type = "button";
        card.setAttribute("aria-pressed", String(selected === p.key));
        card.onclick = () => { if (pending) return; if (selected !== p.key) showOperation(""); selected = p.key; render(); $("details").scrollIntoView({ block: "nearest", behavior: "smooth" }); };
        card.append(
            el("span", "name", p.name),
            gemaConPurificacion(p, gem(p, i)),
            el("span", "amount", p.pga + " / " + p.max + " PGA")
        );
        const track = el("span", "track"), fill = el("i");
        fill.style.width = (r * 100) + "%"; fill.style.background = p.color; track.append(fill); card.append(track);
        card.append(el("span", "meta" + (r <= .2 ? " danger" : ""), Math.round((1 - r) * 100) + "% corrupción · " + (!r ? "Transformada" : r <= .2 ? "Crítica" : r === 1 ? "Purificada" : "Activa")),
            el("span", "meta", slots.length + " Grief Seeds · " + slots.reduce((a, s) => a + Number(s.uses || 0), 0) + " usos"),
            el("span", "meta", p.updatedAt ? "Copia: " + new Date(p.updatedAt).toLocaleString("es") : "Sin fecha"));
        cards.append(card);
    });
    for (let i = records.length; i < 6; i++) {
        const empty = el("div", "empty"); empty.append(el("span", "", "◇"), el("div", "", "Esperando personaje")); cards.append(empty);
    }
    $("total").textContent = records.length; $("critical").textContent = critical; $("seedsTotal").textContent = totalSeeds + " · " + totalUses;
    activityPanel.update(records, globalEvents, connected);
    const p = records.find(x => x.key === selected); $("details").hidden = !p;
    if (!p) { editorKey = null; return; }
    $("detailName").textContent = p.name;
    const inventory = $("detailSeeds"); inventory.replaceChildren();
    for (let i = 0; i < 9; i++) {
        const s = p.seeds?.[i], slot = el("div", "slot");
        slot.append(el("small", "", "Espacio " + (i + 1)));
        if (s) { const img = el("img"); img.src = "../grief_seed.png"; img.alt = ""; slot.append(img, el("strong", "", s.name), el("small", "", s.uses + " / 2 usos")); }
        else slot.append(el("small", "", "Vacío"));
        slot.append(seedButtons(p, s, i));
        inventory.append(slot);
    }
    const history = $("detailLog"); history.replaceChildren();
    for (const event of list(p.log)) history.append(el("div", "event", String(event)));
    if (!history.children.length) history.append(el("p", "meta", "Sin actividad registrada."));
    renderEditor(p);
}
$("closeDetail").onclick = () => { if (pending) return; selected = null; showOperation(""); render(); };
function fail(text) {
    adminUid = null;
    $("dashboard").hidden = true; $("connection").textContent = text; $("connection").classList.add("error");
}
const panelDescansos = instalarDescansos({
    puedeIniciar: () =>
        connected && received && !pending &&
        !!adminUid &&
        auth.currentUser?.uid === adminUid &&
        !$("dashboard").hidden,

    conectado: () =>
        connected && received &&
        !!adminUid &&
        auth.currentUser?.uid === adminUid &&
        !$("dashboard").hidden,

    generacion: () => generation,

    marcarOcupado: valor => {
        pending = valor;
        updateControls();
    }
});
onAuthStateChanged(auth, async user => {
    let ticket = ++generation;
    listener?.(); connectionListener?.(); received = false; connected = false; records = []; globalEvents = []; selected = null; adminUid = null; pending = false; editorKey = null;
    $("dashboard").hidden = true;
    if (!user) { fail("Inicia sesión desde el gestor y vuelve a abrir el panel."); return; }
    try {
        await get(ref(database, "adminAccess"));
        if (ticket !== generation) return;
        adminUid = user.uid;
        $("dashboard").hidden = false; render();
        connectionListener = onValue(ref(database, ".info/connected"), s => { connected = s.val() === true; connectionStatus(); });
        listener = onValue(ref(database, "monitor"), s => {
            if (ticket !== generation) return;
            records = []; globalEvents = [];
            for (const [uid, account] of Object.entries(s.val() || {})) {
                if (uid === adminUid) continue;
                for (const event of Object.values(account?.activity?.entries || {})) if (event && typeof event === "object") globalEvents.push({ ...event, ownerUid: uid });
                let source = account?.profiles || {};
                if (typeof account?.state === "string") {
                    try {
                        const decoded = JSON.parse(account.state);
                        if (!Array.isArray(decoded.profiles)) throw new Error("Formato inválido");
                        source = Object.fromEntries(decoded.profiles.filter(p => p && typeof p.id === "string").map(p => [p.id, p]));
                    } catch (e) { console.warn("Ficha no legible:", uid); continue; }
                }
                for (const [id, p] of Object.entries(source)) {
                    if (!p || typeof p !== "object") continue;
                    const max = Math.max(1, Number(p.max) || 1), pga = Math.min(max, Math.max(0, Number(p.pga) || 0));
                    const color = /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "#398ce8";
                    records.push({ ...p, key: uid + "/" + id, ownerUid: uid, characterId: id, editable: editableRecord(account), revision: account.revision, version: account.version, max, pga, color, name: String(p.name || "Sin nombre"), updatedAt: account.updatedAt });
                }
            }
            received = true; connectionStatus(); render();
        }, () => fail("No se puede leer el registro de monitoreo. Revisa las reglas de Firebase."));
    } catch (e) { if (ticket === generation) fail("Acceso administrativo no autorizado o conexión no disponible."); }
});
