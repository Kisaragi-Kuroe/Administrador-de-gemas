// Feathers of Hope · administración del registro global (v2.2).
import { auth, database, ref, get, runTransaction } from "../Firebase.js";
import { MAX_ACTIVITY } from "../Actividad.js";

const KINDS = new Set(["PGA", "semillas", "alerta", "ficha", "registro", "habilidades"]);
const FIELDS = ["characterId", "character", "kind", "description", "origin", "actorUid", "version", "order", "at"];
const object = v => v !== null && typeof v === "object" && !Array.isArray(v);
const uidOk = v => typeof v === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(v);
const keyFor = e => `e${e.version}_${e.order}`;
const validEvent = e => object(e) && typeof e.characterId === "string" && e.characterId.length <= 128 &&
    typeof e.character === "string" && e.character.length <= 120 &&
    typeof e.description === "string" && e.description.length <= 350 &&
    KINDS.has(e.kind) && ["admin", "gestor"].includes(e.origin) &&
    typeof e.actorUid === "string" && e.actorUid.length <= 128 &&
    Number.isSafeInteger(e.version) && e.version > 0 && Number.isSafeInteger(e.order) && e.order >= 0 &&
    Number.isFinite(e.at) && e.at >= 0 && e.at < 8640000000000000;
const eventCopy = e => Object.fromEntries(FIELDS.map(k => [k, e[k]]));
const equalEvent = (a, b) => object(a) && object(b) && FIELDS.every(k => a[k] === b[k]);
const validRecord = r => object(r) && r.schema === 2 && typeof r.state === "string" &&
    typeof r.revision === "string" && Number.isSafeInteger(r.version) && r.version > 0 && r.version < Number.MAX_SAFE_INTEGER;
const entriesOf = record => object(record?.activity?.entries) ? record.activity.entries : {};
const savedEntries = record => Object.entries(entriesOf(record)).filter(([k, e]) => validEvent(e) && k === keyFor(e));
const newest = (a, b) => b.version - a.version || b.order - a.order;

// El formato de importación es el array de eventos generado por Exportar JSON.
export function parseActivityBackup(raw) {
    const data = JSON.parse(raw);
    if (!Array.isArray(data) || data.length > 100000) throw Error("El archivo no es una copia de Actividad global válida.");
    const groups = new Map();
    for (const e of data) {
        if (!validEvent(e) || !uidOk(e.ownerUid)) throw Error("El archivo contiene un evento inválido. No se importó ningún dato.");
        if (!groups.has(e.ownerUid)) groups.set(e.ownerUid, new Map());
        const events = groups.get(e.ownerUid), key = keyFor(e), copy = eventCopy(e);
        if (events.has(key) && !equalEvent(events.get(key), copy)) throw Error("La copia contiene eventos contradictorios. No se importó ningún dato.");
        events.set(key, copy);
    }
    return groups;
}

// Las reglas exigen que activity.entries exista y que la versión avance.
// El marcador booleano _empty no se muestra como evento y Actividad.js lo descarta al registrar el siguiente cambio.
function nextRecord(record, entries, revision) {
    const version = record.version + 1;
    return { ...record, version, revision, updatedAt: { ".sv": "timestamp" },
        activity: { ...record.activity, lastVersion: version, entries: Object.keys(entries).length ? entries : { _empty: true } } };
}

export function planClear(record, target, revision) {
    if (!validRecord(record)) return { skipped: target.size };
    const entries = { ...entriesOf(record) };
    let removed = 0;
    // Conserva los eventos nuevos que aparecieron después de preparar la copia.
    for (const [key, event] of target) if (Object.hasOwn(entries, key) && equalEvent(entries[key], event)) {
        delete entries[key]; removed++;
    }
    if (!removed) return { removed: 0 };
    delete entries._empty;
    return { removed, next: nextRecord(record, entries, revision) };
}

export function planImport(record, target, revision) {
    if (!validRecord(record)) return { added: 0, skipped: target.size, duplicates: 0 };
    const entries = { ...entriesOf(record) };
    const existing = savedEntries(record).length;
    let added = 0, skipped = 0, duplicates = 0;
    for (const e of [...target.values()].sort(newest)) {
        const key = keyFor(e);
        if (Object.hasOwn(entries, key)) {
            if (equalEvent(entries[key], e)) duplicates++; else skipped++;
        } else if (e.version > record.version || existing + added >= MAX_ACTIVITY) skipped++;
        else { entries[key] = e; added++; }
    }
    if (!added) return { added, skipped, duplicates };
    delete entries._empty;
    return { added, skipped, duplicates, next: nextRecord(record, entries, revision) };
}

function download(events) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(events, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = "Feathers_of_Hope_Actividad_Respaldo_" + new Date().toISOString().replace(/[:.]/g, "-") + ".json";
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const num = (v = 0) => Number(v) || 0;
const newRevision = () => globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random();

export function instalarHistorialGlobal(header, exportBtn) {
    const group = document.createElement("div");
    Object.assign(group.style, { display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" });
    const makeButton = (name) => { const b = document.createElement("button"); b.type = "button"; b.className = "button"; b.textContent = name; return b; };
    const importBtn = makeButton("Importar JSON"), clearBtn = makeButton("Limpiar historial");
    Object.assign(clearBtn.style, { color: "#ff9ea9", borderColor: "#92545c" });
    const input = document.createElement("input"); input.type = "file"; input.accept = ".json,application/json"; input.hidden = true;
    group.append(exportBtn, importBtn, clearBtn, input); header.append(group);
    const status = document.createElement("p"); status.className = "note"; status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite"); status.hidden = true; header.after(status);
    let connected = false, count = 0, busy = false;
    function say(message, error = false) { status.textContent = message; status.style.color = error ? "#ff9ea9" : "#a6dfcb"; status.hidden = !message; }
    function refresh() { importBtn.disabled = busy || !connected; clearBtn.disabled = busy || !connected || !count; }
    function actualizar(isConnected, eventCount) { connected = !!isConnected; count = eventCount; refresh(); }
    window.addEventListener("beforeunload", e => { if (busy) { e.preventDefault(); e.returnValue = ""; } });
    const begin = () => { if (busy || !connected || !auth.currentUser?.uid) return null; busy = true; refresh(); return auth.currentUser.uid; };
    const finish = () => { busy = false; refresh(); };
    const canContinue = uid => connected && auth.currentUser?.uid === uid;

    async function apply(groups, mode, uid) {
        let removed = 0, added = 0, skipped = 0, duplicates = 0, failed = 0, unprocessed = 0;
        const jobs = [...groups];
        for (let i = 0; i < jobs.length; i++) {
            const [owner, target] = jobs[i];
            if (!canContinue(uid)) { unprocessed = jobs.length - i; break; }
            say(`Procesando cuenta ${i + 1} de ${jobs.length}… No cierres la página.`);
            const revision = newRevision(); let outcome;
            try {
                const result = await runTransaction(ref(database, "monitor/" + owner), current => {
                    if (auth.currentUser?.uid !== uid) { outcome = undefined; return; }
                    outcome = mode === "clear" ? planClear(current, target, revision) : planImport(current, target, revision);
                    return outcome.next;
                }, { applyLocally: false });
                if (!outcome || (!result.committed && outcome.next)) { failed++; continue; }
                if (result.committed) { removed += num(outcome.removed); added += num(outcome.added); }
                skipped += num(outcome.skipped); duplicates += num(outcome.duplicates);
            } catch (e) { failed++; console.warn("Actividad global:", e?.code || e?.message); }
        }
        return { removed, added, skipped, duplicates, failed, unprocessed };
    }
    const problems = s => s.failed || s.unprocessed || s.skipped;
    const suffix = s => (s.skipped ? ` · ${s.skipped} eventos omitidos` : "") +
         (s.failed ? ` · ${s.failed} cuentas con error` : "") + (s.unprocessed ? ` · ${s.unprocessed} cuentas sin procesar` : "");

    importBtn.onclick = () => { if (!busy && connected) input.click(); };
    input.onchange = async () => {
        const file = input.files?.[0]; input.value = ""; if (!file) return;
        const uid = begin(); if (!uid) return;
        try {
            if (file.size > 20 * 1024 * 1024) throw Error("La copia supera el límite de 20 MB.");
            const groups = parseActivityBackup(await file.text());
            const total = [...groups.values()].reduce((n, events) => n + events.size, 0);
            if (!total) { say("La copia no contiene eventos."); return; }
            // Comprueba el acceso administrativo antes de iniciar cualquier escritura.
            await get(ref(database, "adminAccess"));
            if (!canContinue(uid)) throw Error("Se perdió la conexión o cambió la sesión.");
            if (!confirm(`¿Importar ${total} eventos de ${groups.size} cuentas?\n\nNo se reemplazarán las fichas ni los eventos existentes. Se conservará el límite de ${MAX_ACTIVITY} eventos por cuenta.`)) { say("Importación cancelada."); return; }
            const s = await apply(groups, "import", uid);
            say(`Importación: ${s.added} eventos añadidos · ${s.duplicates} duplicados ignorados${suffix(s)}.`, !!problems(s));
        } catch (e) { say("No se pudo importar: " + e.message, true); }
        finally { finish(); }
    };

    clearBtn.onclick = async () => {
        const uid = begin(); if (!uid) return;
        try {
            say("Preparando una copia actualizada del historial…");
            const snapshot = await get(ref(database, "monitor"));
            if (!canContinue(uid)) throw Error("Se perdió la conexión o cambió la sesión.");
            const groups = new Map(), backup = [];
            for (const [owner, record] of Object.entries(snapshot.val() || {})) {
                if (!uidOk(owner)) continue;
                const list = savedEntries(record);
                if (!list.length) continue;
                if (!validRecord(record)) throw Error("Hay una cuenta con un formato antiguo o inválido. No se eliminó ningún evento.");
                groups.set(owner, new Map(list));
                for (const [, e] of list) backup.push({ ...eventCopy(e), ownerUid: owner });
            }
            if (!backup.length) { say("No hay eventos globales para eliminar."); return; }
            if (!confirm(`¿Eliminar ${backup.length} eventos del historial global de ${groups.size} cuentas?\n\nSe descargará una copia JSON de seguridad. No se modificarán personajes, PGA, habilidades, semillas ni historiales individuales. Los eventos nuevos posteriores a esta copia se conservarán.\n\nConfirma solo si ya tienes una copia de seguridad.`)) { say("Eliminación cancelada."); return; }
            download(backup.sort((a, b) => b.at - a.at || newest(a, b)));
            const s = await apply(groups, "clear", uid);
            say(`Historial global: ${s.removed} eventos eliminados${suffix(s)}. Los historiales individuales permanecen intactos.`, !!problems(s));
        } catch (e) { say("No se pudo completar la limpieza: " + e.message, true); }
        finally { finish(); }
    };
    refresh();
    return { actualizar };
}
