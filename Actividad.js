// Registro operativo acotado. No sustituye una auditoría protegida por servidor.
export const MAX_ACTIVITY = 150;
const text = (v, n = 120) => String(v ?? "").slice(0, n);
const stable = v => JSON.stringify(v);
function profiles(raw) {
    try { const parsed = JSON.parse(raw); return Array.isArray(parsed.profiles) ? parsed.profiles : []; }
    catch { return []; }
}
const ratio = p => Number(p.max) > 0 ? Number(p.pga) / Number(p.max) : 1;
const level = p => ratio(p) <= 0 ? "corrupta" : ratio(p) <= .2 ? "crítica" : "normal";
function seedLabel(s) { return s ? text(s.name) + " (" + s.uses + "/2)" : "vacío"; }
export function activityFor(record, next, { source, actorUid }) {
    const previous = profiles(record?.state), after = profiles(next.state);
    const oldMap = new Map(previous.map(p => [p?.id, p]));
    const newMap = new Map(after.map(p => [p?.id, p]));
    const generated = [];
    const add = (p, type, description) => generated.push({
        characterId: text(p?.id, 128), character: text(p?.name || "Sin nombre"),
        kind: type, description: text(description, 350), origin: source === "admin" ? "admin" : "gestor",
        actorUid: text(actorUid, 128), version: next.version, order: generated.length, at: { ".sv": "timestamp" }
    });
    for (const p of after) {
        if (!p || !p.id) continue;
        const old = oldMap.get(p.id);
        if (!old) { add(p, "registro", record?.state ? "Personaje creado o importado" : "Ficha registrada o migrada"); }
        else {
            if (old.name !== p.name) add(p, "ficha", "Nombre: " + text(old.name) + " → " + text(p.name));
            if (old.max !== p.max) add(p, "PGA", "Capacidad: " + old.max + " → " + p.max + " PGA");
            if (old.pga !== p.pga) {
                const last = Array.isArray(p.log) && p.log[0] !== old.log?.[0] ? p.log[0] : "";
                const desc = typeof last === "string" && /purifi/i.test(last) ? "Purificación · " : "";
                add(p, "PGA", desc + old.pga + " → " + p.pga + " PGA");
            }
            if (old.shape !== p.shape || old.color !== p.color) add(p, "ficha", "Gema personalizada: " + text(p.shape) + " · " + text(p.color));
            if (old.wish !== p.wish) add(p, "ficha", "Deseo actualizado");
            for (let i = 0; i < 9; i++) {
                if (stable(old.seeds?.[i] ?? null) !== stable(p.seeds?.[i] ?? null)) add(p, "semillas", "Espacio " + (i + 1) + ": " + seedLabel(old.seeds?.[i]) + " → " + seedLabel(p.seeds?.[i]));
            }
            if (stable(old.skills) !== stable(p.skills)) add(p, "habilidades", "Habilidades o usos actualizados");
            if ((old.log?.length || 0) > 0 && p.log?.length === 0) add(p, "ficha", "Historial individual limpiado");
            if (stable(old.selectedSeed) !== stable(p.selectedSeed) && !generated.some(e => e.characterId === p.id && e.kind === "semillas")) add(p, "semillas", "Selección de Grief Seed modificada");
            if (!generated.some(e => e.characterId === p.id) && stable(old) !== stable(p)) add(p, "ficha", "Ficha actualizada");
        }
        if (level(p) !== "normal" && (!old || level(old) !== level(p))) add(p, "alerta", level(p) === "corrupta" ? "Corrupción completa (0 PGA)" : "Estado crítico · " + Math.round((1 - ratio(p)) * 100) + "% de corrupción");
        if (old && level(old) !== "normal" && level(p) === "normal") add(p, "alerta", "Salió del estado crítico");
    }
    for (const p of previous) if (p?.id && !newMap.has(p.id)) add(p, "registro", "Personaje retirado de esta cuenta");
    if (!generated.length) add({ id: "", name: "Cuenta" }, "ficha", "Ficha sincronizada");
    const kept = Object.entries(record?.activity?.entries || {}).filter(([k, v]) => /^e\d+_\d+$/.test(k) && v && Number.isSafeInteger(v.version) && v.version < next.version && Number.isFinite(v.at))
        .sort((a, b) => a[1].version - b[1].version || a[1].order - b[1].order);
    const appended = generated.map(e => ["e" + e.version + "_" + e.order, e]);
    return { lastVersion: next.version, entries: Object.fromEntries([...kept, ...appended].slice(-MAX_ACTIVITY)) };
}
