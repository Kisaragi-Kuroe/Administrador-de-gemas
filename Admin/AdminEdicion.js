import { activityFor } from "../Actividad.js";
// Operaciones puras sobre una ficha v2. No escriben en Firebase por sí mismas.
export function editableRecord(record) {
    return record?.schema === 2 && typeof record.state === "string" &&
        typeof record.revision === "string" && Number.isSafeInteger(record.version) &&
        record.version > 0 && record.version < Number.MAX_SAFE_INTEGER;
}
const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const validName = n => typeof n === "string" && n.trim().length > 0 && n.trim().length <= 120;
export function buildAdminRecord(record, target, command, meta) {
    // Se comprueba la versión de la cuenta completa. No se fusionan cambios a ciegas.
    if (!editableRecord(record) || record.revision !== target.revision || record.version !== target.version) return;
    let data;
    try { data = JSON.parse(record.state); } catch { return; }
    if (!Array.isArray(data?.profiles)) return;
    const matches = data.profiles.filter(p => p?.id === target.id);
    if (matches.length !== 1) return;
    const p = matches[0];
    if (!integer(p.max, 1, 99999) || !integer(p.pga, 0, p.max) || !Array.isArray(p.seeds) || p.seeds.length !== 9 || !Array.isArray(p.log)) return;
    let event = "";

    if (command.kind === "deleteProfile") {
        if (data.profiles.length <= 1) return;

        const remaining = data.profiles.filter(
            profile => profile.id !== target.id
        );

        data.profiles = remaining;

        if (!remaining.some(profile => profile.id === data.active)) {
            data.active = remaining[0].id;
        }

        event = "Personaje eliminado por el administrador: " + p.name;

    } else if (command.kind === "delta" || command.kind === "pga" || command.kind === "purify") {
        const old = p.pga;
        if (command.kind === "delta") {
            if (!integer(command.value, -99999, 99999)) return;
            p.pga = Math.max(0, Math.min(p.max, old + command.value));
        } else if (command.kind === "pga") {
            if (!integer(command.value, 0, p.max)) return;
            p.pga = command.value;
        } else p.pga = p.max;
        if (old === p.pga) return;
        event = command.kind === "purify" ? "Purificación administrativa (sin consumir Grief Seed): " + old + " → " + p.pga + " PGA" : "Ajuste PGA: " + old + " → " + p.pga;
    } else if (command.kind === "max") {
        if (!integer(command.value, 1, 99999) || p.max === command.value) return;
        const old = p.max, oldPga = p.pga;
        p.max = command.value; p.pga = Math.min(p.pga, p.max);
        event = "Capacidad máxima: " + old + " → " + p.max + " PGA" + (oldPga !== p.pga ? " · PGA: " + oldPga + " → " + p.pga : "");
    } else {
        const i = command.slot;
        if (!integer(i, 0, 8)) return;
        const seed = p.seeds[i];
        if (command.kind === "addSeed") {
            if (seed !== null || !validName(command.name)) return;
            p.seeds[i] = { name: command.name.trim(), uses: 2 };
            event = "Grief Seed entregada: " + p.seeds[i].name + " · espacio " + (i + 1) + " · 2 usos";
        } else {
            if (!seed || !integer(seed.uses, 1, 2) || typeof seed.name !== "string") return;
            if (command.kind === "editSeed") {
                if (!validName(command.name) || !integer(command.uses, 1, 2)) return;
                const n = command.name.trim();
                if (seed.name === n && seed.uses === command.uses) return;
                event = "Grief Seed editada (espacio " + (i + 1) + "): " + seed.name + " (" + seed.uses + " usos) → " + n + " (" + command.uses + " usos)";
                seed.name = n; seed.uses = command.uses;
            } else if (command.kind === "removeSeed") {
                event = "Grief Seed retirada: " + seed.name + " · espacio " + (i + 1);
                p.seeds[i] = null;
                if (p.selectedSeed === i) p.selectedSeed = null;
            } else return;
        }
    }
    if (command.kind !== "deleteProfile") {
      if (["delta", "pga", "max"].includes(command.kind)) {
    if (typeof command.reason !== "string") return;

    const motivo = command.reason.trim();

    if (!motivo || motivo.length > 200) return;

    event += " · Motivo: " + motivo;
}
        p.log = [meta.label + " · [DM] " + event, ...p.log].slice(0, 100);
    }
    const next = { ...record, schema: 2, version: record.version + 1, revision: meta.revision, state: JSON.stringify(data), updatedAt: { ".sv": "timestamp" } };
    return { ...next, activity: activityFor(record, next, { source: "admin", actorUid: meta.actorUid }) };
}