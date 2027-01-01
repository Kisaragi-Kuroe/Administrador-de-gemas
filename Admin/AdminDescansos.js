// Descansos colectivos del DM: solo cuentas autorizadas de /members,
// excluyendo la cuenta administrativa. Nunca escribe en /adminNpcs.
import { auth, database, ref, get, runTransaction } from "../Firebase.js";
import { activityFor } from "../Actividad.js";

const tipos = { largo: { coste: 10, motivo: "Descanso largo" }, corto: { coste: 5, motivo: "Descanso corto" } };
const entero = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;

function leerCuenta(record) {
    if (record?.schema !== 2 || !entero(record.version,1,Number.MAX_SAFE_INTEGER-1) ||
        typeof record.revision !== "string" || typeof record.state !== "string") return null;
    try {
        const data = JSON.parse(record.state);
        if (!Array.isArray(data?.profiles)) return null;
        const ids = new Set();
        for (const p of data.profiles) {
            if (!p || typeof p.id !== "string" || !p.id || ids.has(p.id) ||
                !entero(p.max,1,99999) || !entero(p.pga,0,p.max) || !Array.isArray(p.log)) return null;
            ids.add(p.id);
        }
        return data;
    } catch { return null; }
}

// Operación pura, reutilizable en la vista previa y en la transacción.
export function construirDescanso(record, tipo, meta) {
    if (!Object.hasOwn(tipos, tipo)) return;
    const data = leerCuenta(record);
    if (!data) return;
    const { coste, motivo } = tipos[tipo];
    let afectados = 0, perdida = 0, criticos = 0;
    for (const p of data.profiles) {
        const restar = Math.min(coste, p.pga);
        if (!restar) continue;
        p.pga -= restar;
        p.log = [meta.label + " · [DM] -" + restar + " PGA Motivo: " + motivo, ...p.log].slice(0,100);
        afectados++;
        perdida += restar;
        if (!p.pga) criticos++;
    }
    if (!afectados) return;
    const next = {...record, state:JSON.stringify(data), version:record.version+1,
        revision:meta.revision, updatedAt:{".sv":"timestamp"}};
    next.activity = activityFor(record, next, {source:"admin", actorUid:meta.actorUid});
    return {next, afectados, perdida, criticos};
}

function mismoRegistro(actual, esperado) {
    return actual?.schema === 2 && actual.revision === esperado.revision &&
        actual.version === esperado.version;
}

export function planificarDescanso(members, monitor, adminUid, tipo, meta) {
    const plan = [], omitidos = [];
    for (const [uid, record] of Object.entries(monitor || {})) {
        if (uid === adminUid || members?.[uid] !== true) continue;
        const data = leerCuenta(record);
        if (!data) { omitidos.push(uid); continue; }
        const nombres = data.profiles.filter(p=>p.pga>0).map(p=>String(p.name||"Sin nombre"));
        const preview = construirDescanso(record, tipo, meta);
        if (preview) plan.push({uid, record, nombres, ...preview});
    }
    return {plan, omitidos};
}

export function instalarDescansos(ui) {
    const dashboard = document.getElementById("dashboard");
    const cards = document.getElementById("cards");
    if (!dashboard || !cards?.parentNode) return {actualizar(){}};

    const panel = document.createElement("section");
    panel.id = "descansosColectivos";
    panel.className = "panel";
    panel.style.marginBottom = "18px";
    const titulo = document.createElement("h2");
    titulo.textContent = "Descansos colectivos";
    const controles = document.createElement("div");
    controles.style.cssText = "display:flex;flex-wrap:wrap;gap:10px;margin:12px 0;";
    const nota = document.createElement("p");
    nota.className = "note";
    nota.style.marginTop = "0";
    nota.textContent = "Solo personajes de jugadores autorizados. No afecta a los NPC ni a tu propia cuenta.";
    const estado = document.createElement("p");
    estado.className = "operation-status";
    estado.setAttribute("role","status");
    estado.setAttribute("aria-live","polite");
    estado.style.marginTop = "8px";
    estado.style.overflowWrap = "anywhere";

    let busy = false;
    let resumenPendiente = false;
    const botones = Object.entries(tipos).map(([tipo, info])=>{
        const b = document.createElement("button");
        b.type = "button";
        b.className = "button";
        b.textContent = info.motivo + " · -" + info.coste + " PGA";
        b.addEventListener("click", ()=>ejecutar(tipo));
        controles.append(b);
        return b;
    });
    panel.append(titulo,controles,nota,estado);
    const anchor = cards.previousElementSibling?.classList.contains("heading") ? cards.previousElementSibling : cards;
    cards.parentNode.insertBefore(panel, anchor);

    function decir(t, error=false) {
        estado.textContent = t;
        estado.classList.toggle("error",error);
        estado.style.color = error ? "var(--danger, #ff8994)" : "";
    }
    function actualizar() {
        for (const b of botones) b.disabled = busy || !ui.puedeIniciar();
    }
    async function ejecutar(tipo) {
        if (busy || !ui.puedeIniciar()) return;
        const owner = auth.currentUser?.uid;
        if (!owner) return;
        const ticket = ui.generacion();
        const vigente = ()=>ui.generacion()===ticket && auth.currentUser?.uid===owner;
        busy = true;
        ui.marcarOcupado(true);
        actualizar();
        const info = tipos[tipo];
        let exitos = 0, personajes = 0, fallos = [], procesando = null;
        try {
            decir("Preparando el descanso…");
            const [miembros, fichas] = await Promise.all([
                get(ref(database,"members")), get(ref(database,"monitor"))
            ]);
            if (!vigente()) return;
            if (!ui.conectado()) {decir("Se perdió la conexión. No se aplicó el descanso.",true);return;}
            const meta = {label:new Date().toLocaleString("es"),actorUid:owner,revision:"preview"};
            const {plan, omitidos} = planificarDescanso(miembros.val(), fichas.val(), owner, tipo, meta);
            if (!plan.length) {
                decir("No hay personajes elegibles con PGA para descontar."+(omitidos.length?" Registros no compatibles: "+omitidos.length+".":""),!!omitidos.length);
                return;
            }
            const total = plan.reduce((n,p)=>n+p.afectados,0);
            const perdida = plan.reduce((n,p)=>n+p.perdida,0);
            const criticos = plan.reduce((n,p)=>n+p.criticos,0);
            const advertencia = (criticos ? "\n"+criticos+" personaje(s) llegarán a 0 PGA." : "")+
                (omitidos.length ? "\n"+omitidos.length+" cuenta(s) con formato no compatible se omitirán." : "")+
                (resumenPendiente ? "\nADVERTENCIA: hubo fallos en un descanso anterior. Esta es una operación NUEVA; podría descontar otra vez a quienes sí recibieron el anterior." : "");
            if (!window.confirm(info.motivo+": restar hasta "+info.coste+" PGA a "+total+" personaje(s) de "+plan.length+" cuenta(s). Total: -"+perdida+" PGA.\nNo se restauran usos de habilidades." + advertencia + "\n¿Confirmar?")) {
                decir("Descanso cancelado."); return;
            }
            for (const item of plan) {
                procesando = item;
                const label = item.nombres.join(", ") || item.uid;
                if (!vigente() || !ui.conectado()) {fallos.push(label+" (sin conexión o sesión cambiada)"); continue;}
                const op = {...meta,revision:globalThis.crypto?.randomUUID?.() || Date.now()+"-"+Math.random()};
                try {
                    const result = await runTransaction(ref(database,"monitor/"+item.uid), actual=>{
                        if (!vigente() || !mismoRegistro(actual,item.record)) return;
                        return construirDescanso(actual,tipo,op)?.next;
                    },{applyLocally:false});
                    if(result.committed){exitos++;personajes+=item.afectados;}
                    else fallos.push(label+" (la ficha cambió)");
                } catch(e) {
                    fallos.push(label+" (no se pudo confirmar)");
                    console.warn("Descanso colectivo:",e?.code||e?.message);
                }
            }
            resumenPendiente = fallos.length>0 || omitidos.length>0;
            if(vigente()) {
                decir(info.motivo+": "+personajes+" personaje(s) actualizados en "+exitos+"/"+plan.length+" cuenta(s)."+
                    (fallos.length?" Sin confirmar: "+fallos.join("; ")+". No repitas el descanso completo; revisa esas fichas.":"")+
                    (omitidos.length?" Registros omitidos: "+omitidos.length+".":""),resumenPendiente);
            }
        } catch(e) {
            console.warn("Descansos:",e?.code||e?.message);
            if(procesando) resumenPendiente = true;
            if(vigente()) decir(procesando ? "Operación interrumpida. Revisa los historiales antes de volver a intentarlo." :
                "No se pudieron consultar los jugadores autorizados. No se aplicó el descanso.",true);
        } finally {
            busy = false;
            if(vigente()) ui.marcarOcupado(false);
            actualizar();
        }
    }
    actualizar();
    return {actualizar};
}
