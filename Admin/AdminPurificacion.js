// Adaptador visual del panel de supervisión. No escribe en Firebase.
import { animarPurificacion } from "../Purificacion.js";

let anteriores = new Map();
const tarjetas = new Map();
const porAnimar = new Map();

function ultimaEntrada(p) {
    const log = p?.log;
    return Array.isArray(log) ? log[0] : Object.values(log || {})[0];
}

function esPurificacion(entrada) {
    if (typeof entrada !== "string") return false;
    // El historial tiene un prefijo horario/fecha seguido de " · ".
    const separator = entrada.indexOf(" · ");
    const accion = separator < 0 ? entrada : entrada.slice(separator + 3);
    return accion.startsWith("Gema purificada con ") ||
        accion.startsWith("[DM] Purificación administrativa (sin consumir Grief Seed):");
}

// Llamar una vez al comienzo de render(), antes de reconstruir las tarjetas.
export function prepararPurificaciones(records) {
    const nuevos = new Map();
    for (const p of records) {
        const entrada = ultimaEntrada(p);
        const actual = { pga: p.pga, max: p.max, version: p.version, entrada };
        const anterior = anteriores.get(p.key);
        const versionNueva = !Number.isSafeInteger(anterior?.version) ||
            !Number.isSafeInteger(p.version) || p.version > anterior.version;

        if (anterior && versionNueva &&
            p.max > 0 && anterior.max === p.max &&
            anterior.pga < p.max && p.pga === p.max &&
            p.pga > anterior.pga &&
            entrada !== anterior.entrada && esPurificacion(entrada)) {
            porAnimar.set(p.key, 1 - anterior.pga / anterior.max);
        }
        if (p.pga !== p.max) porAnimar.delete(p.key);
        nuevos.set(p.key, actual);
    }
    for (const key of tarjetas.keys()) {
        if (!nuevos.has(key)) tarjetas.delete(key);
    }
    for (const key of porAnimar.keys()) {
        if (!nuevos.has(key)) porAnimar.delete(key);
    }
    anteriores = nuevos;
}

// Envolver la gema que ya produce Admin.js; no altera su forma ni su color.
// El contenedor de la animación se conserva aunque render() redibuje la tarjeta.
export function gemaConPurificacion(p, gema) {
    let tarjeta = tarjetas.get(p.key);
    if (!tarjeta) {
        const host = document.createElement("span");
        host.style.cssText = "display:block;position:relative;width:142px;height:126px;margin:10px auto;";
        const visual = document.createElement("span");
        visual.style.display = "block";
        host.append(visual);
        tarjeta = { host, visual, programada: false };
        tarjetas.set(p.key, tarjeta);
    }
    gema.style.margin = "0 auto";
    tarjeta.visual.replaceChildren(gema);

    if (porAnimar.has(p.key) && !tarjeta.programada) {
        tarjeta.programada = true;
        // Esperar a que render() termine y el nuevo contenedor esté en el DOM.
        requestAnimationFrame(() => {
            tarjeta.programada = false;
            if (tarjetas.get(p.key) !== tarjeta) return;
            const corruption = porAnimar.get(p.key);
            porAnimar.delete(p.key);
            if (tarjeta.host.isConnected && corruption > 0) {
                animarPurificacion(tarjeta.host, corruption);
            }
        });
    }
    return tarjeta.host;
}
