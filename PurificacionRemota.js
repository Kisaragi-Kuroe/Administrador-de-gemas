// Observa fichas confirmadas; no modifica ni escribe los datos del jugador.
import { animarPurificacion } from "./Purificacion.js";

export function crearDetectorPurificacionRemota() {
    let anteriores = new Map();
    return (data, svg) => {
        const nuevos = new Map();
        for (const p of data?.profiles || []) {
            nuevos.set(p.id, { pga: p.pga, max: p.max, log: p.log?.[0] });
        }
        const anterior = anteriores.get(data?.active);
        const actual = nuevos.get(data?.active);
        anteriores = nuevos;
        if (!anterior || !actual || anterior.max !== actual.max ||
            actual.max <= 0 || anterior.pga >= actual.pga ||
            actual.pga !== actual.max || anterior.log === actual.log ||
            typeof actual.log !== "string") return;
        const i = actual.log.indexOf(" · ");
        const accion = i < 0 ? actual.log : actual.log.slice(i + 3);
        if (accion.startsWith("[DM] Purificación administrativa (sin consumir Grief Seed):")) {
            animarPurificacion(svg, 1 - anterior.pga / anterior.max);
        }
    };
}
