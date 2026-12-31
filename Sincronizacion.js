// Fuente única: /monitor/<UID>. La copia local es una recuperación, no la fuente de escritura.
import { auth, database, ref, onValue, get, runTransaction } from "./Firebase.js";
import { activityFor } from "./Actividad.js";

export function iniciarSincronizacion(ui) {
    const owner = auth.currentUser?.uid;
    const dest = ref(database, "monitor/" + owner);
    const recoveryKey = "soul-gem-recovery-v2:" + owner;
    const pendingKey = "soul-gem-pending-v2:" + owner;
    let connected = false, received = false, pending = false, ready = false, failed = false;
    let observed = null, base = null, baseline = "", migrationAsked = false;
    let message = "", messageError = false, recovery = null;
    const sameAuth = () => auth.currentUser?.uid === owner;
    const canonical = record => typeof record?.state === "string" && typeof record?.revision === "string" && Number.isSafeInteger(record?.version) && record.version > 0;
    const stateJSON = data => JSON.stringify({ profiles: data.profiles, active: data.active });
    const profileJSON = data => JSON.stringify(data.profiles);
    const same = (a, b) => a === b || (canonical(a) && canonical(b) && a.revision === b.revision) ||
        (!canonical(a) && !canonical(b) && JSON.stringify(a) === JSON.stringify(b));
    function say(text, error = false) { message = text; messageError = error; refresh(); }
    function refresh() {
        const lock = !ready || !connected || pending || failed || !sameAuth();
        ui.lock(lock, pending);
        ui.status(!connected ? (pending ? "Sin conexión · guardado pendiente; no cierres esta pestaña." : "Sin conexión · modificaciones suspendidas.") :
            pending ? "Sincronizando con Firebase…" : (message || "Conectando con Firebase…"), !connected || messageError);
    }
    function remember(raw) {
        recovery = raw;
        try { localStorage.setItem(recoveryKey, raw); } catch { }
        ui.onRecovery();
    }
    function clearPending(raw) {
        try { if (localStorage.getItem(pendingKey) === raw) localStorage.removeItem(pendingKey); } catch { }
    }
    function latest(a, b) { return canonical(a) && a.version > b.version ? a : b; }
    function accept(record, note = "Conectado · sincronización automática activa") {
        if (!canonical(record)) throw new Error("No hay una ficha válida en Firebase.");
        const decoded = ui.validate(JSON.parse(record.state));
        base = record;
        baseline = profileJSON(decoded);
        ready = true; failed = false;
        ui.apply(decoded);
        say(note, note.startsWith("Conflicto") || note.startsWith("No se"));
    }
    async function write(data, expected) {
        if (pending || !connected || !sameAuth()) return;
        const raw = stateJSON(data);
        // El contenido ya se normalizó en el gestor. No incluir un reloj local como versión.
        const next = {
            schema: 2, revision: globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random(),
            version: canonical(expected) ? expected.version + 1 : 1, state: raw, updatedAt: { ".sv": "timestamp" }
        };
        pending = true;
        try { localStorage.setItem(pendingKey, raw); } catch { }
        refresh();
        try {
            const result = await runTransaction(dest, current => same(current, expected) ? { ...next, activity: activityFor(current, next, { source: "gestor", actorUid: owner }) } : undefined, { applyLocally: false });
            if (!sameAuth()) return;
            if (!result.committed) {
                remember(raw);
                // La transacción podría abortar antes de recibir el último estado del servidor.
                const fresh = (await get(dest)).val();
                if (!canonical(fresh)) throw new Error("No se pudo recuperar una versión válida de la ficha.");
                // Una actualización posterior puede haber llegado mientras esperábamos get().
                const candidate = latest(observed, fresh);
                accept(candidate, "Conflicto: otra pestaña guardó primero. Se cargó la ficha de Firebase; el cambio rechazado se puede descargar.");
            } else {
                const saved = result.snapshot.val();
                // Si llegó una modificación posterior mientras esperábamos la confirmación, no retroceder.
                const candidate = latest(observed, saved);
                accept(candidate);
                clearPending(raw);
            }
        } catch (e) {
            if (!sameAuth()) return;
            remember(raw);
            console.warn("Sincronización:", e?.code || e?.message);
            if (canonical(observed)) {
                try { accept(observed, "No se pudo confirmar el cambio. Se restauró la ficha de Firebase; puedes descargar el intento."); }
                catch { ready = false; failed = true; say("No se pudo leer la ficha. Descarga la recuperación y recarga.", true); }
            } else {
                ready = false; failed = true; say("No se pudo inicializar Firebase. Descarga la recuperación y recarga.", true);
            }
            // Tras un fallo de permisos o de conexión no permitir nuevos intentos ciegos.
            failed = true;
        } finally {
            clearPending(raw);
            pending = false;
            refresh();
        }
    }
    function ingest() {
        if (!received || !connected || pending || failed || !sameAuth()) return;
        if (canonical(observed)) {
            if (!ready || (observed.version >= base.version && !same(base, observed))) {
                try { accept(observed); }
                catch (e) { failed = true; ready = false; say("La ficha de Firebase no se pudo leer. No se sobrescribirá.", true); }
            } else refresh();
            return;
        }
        if (ready) {
            // No recrear una ficha eliminada o revertida al formato anterior por otro cliente.
            ready = false; failed = true;
            say("La ficha de Firebase cambió a un formato inesperado. No se sobrescribirá; recarga.", true);
            return;
        }
        if (migrationAsked) return;
        migrationAsked = true;
        if (observed && !ui.hasLocal) {
            failed = true;
            say("Hay una copia de monitoreo antigua pero no una ficha local completa. Abre el navegador original con tu ficha y migra desde allí.", true);
            return;
        }
        if (ui.hasLocal) {
            if (!confirm("Primera sincronización: ¿subir las fichas de ESTE navegador a Firebase? Al hacerlo, serán la copia principal. Confirma solo si son las fichas correctas y ya tienes un respaldo JSON.")) {
                failed = true;
                say("Migración pendiente. Puedes exportar tus fichas locales y recargar para intentarlo nuevamente.");
                return;
            }
        }
        write(ui.hasLocal ? ui.local() : ui.fresh(), observed);
    }
    try {
        recovery = localStorage.getItem(pendingKey) || localStorage.getItem(recoveryKey);
        if (recovery) ui.onRecovery();
    } catch { }
    ui.lock(true, false);
    if (!owner) { failed = true; say("Inicia sesión para sincronizar.", true); }
    else {
        onValue(ref(database, ".info/connected"), snapshot => {
            connected = snapshot.val() === true;
            refresh();
            if (connected) ingest();
        });
        onValue(dest, snapshot => {
            if (!sameAuth()) return;
            observed = snapshot.val(); received = true;
            ingest();
        }, error => {
            console.warn("Lectura de ficha:", error?.code || error?.message);
            failed = true; ready = false; say("Firebase no autorizó la lectura de esta ficha. Revisa la cuenta y las reglas.", true);
        });
        window.addEventListener("beforeunload", e => {
            if (pending) { e.preventDefault(); e.returnValue = ""; }
        });
    }
    refresh();
    return {
        canEdit: () => connected && ready && !pending && !failed && sameAuth(),
        recovery: () => recovery,
        publish(data) {
            if (!ready || pending || failed || !connected || !sameAuth()) return;
            if (profileJSON(data) === baseline) return;
            write(data, base);
        }
    };
}
