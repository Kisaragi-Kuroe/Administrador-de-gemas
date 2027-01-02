import { instalarHistorialGlobal } from "./AdminHistorial.js";
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const label = { PGA: "PGA", semillas: "Grief Seeds", alerta: "Alerta", ficha: "Ficha", registro: "Personaje", habilidades: "Habilidades" };
const btn = (text, action) => { const b = el("button", "button", text); b.type = "button"; b.onclick = action; return b; };
export function createActivityPanel(openCharacter) {
    const alerts = el("section", "activity-alerts");
    const aHead = el("div", "activity-heading");
    const aTitle = el("h3", "", "Alertas de corrupción");
    const aCount = el("span", "activity-count", "");
    aHead.append(aTitle, aCount);
    const aList = el("div", "activity-alert-list");
    alerts.append(aHead, aList);
    const cards = $("cards");
    cards.parentNode.insertBefore(alerts, cards.previousElementSibling || cards);
    const section = el("section", "panel global-activity");
    const header = el("div", "activity-heading");
    const titles = el("div"); titles.append(el("h2", "", "Actividad global"), el("p", "note", "Operaciones registradas desde esta actualización · hasta 150 eventos por cuenta."));
    const exportBtn = btn("Exportar JSON", () => {
        const blob = new Blob([JSON.stringify(all, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob); const a = el("a"); a.href = url; a.download = "Feathers_of_Hope_Actividad.json"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    header.append(titles, exportBtn);
    const filters = el("div", "activity-filters");
    const search = el("input"); search.type = "search"; search.placeholder = "Buscar personaje o evento"; search.setAttribute("aria-label", "Buscar en actividad");
    const kind = el("select"); kind.setAttribute("aria-label", "Tipo de evento");
    kind.add(new Option("Todos los eventos", "")); for (const [k, v] of Object.entries(label)) kind.add(new Option(v, k));
    const origin = el("select"); origin.setAttribute("aria-label", "Origen");
    origin.add(new Option("Todos los orígenes", "")); origin.add(new Option("Panel del DM", "admin")); origin.add(new Option("Gestor", "gestor"));
    filters.append(search, kind, origin);
    const counter = el("p", "note");
    const rows = el("div", "activity-rows");
    const more = btn("Mostrar más", () => { limit += 50; drawRows(); });
    section.append(header, filters, counter, rows, more);
    $("details").after(section);
    let all = [], limit = 50, currentRecords = [];
    const historial = instalarHistorialGlobal(header, exportBtn);
    function setFilters() { limit = 50; drawRows(); }
    search.oninput = setFilters; kind.onchange = setFilters; origin.onchange = setFilters;
    function drawRows() {
        const q = search.value.toLocaleLowerCase().trim();
        const filtered = all.filter(e => (!kind.value || kind.value === e.kind) && (!origin.value || origin.value === e.origin) && (!q || (e.character + " " + e.description).toLocaleLowerCase().includes(q)));
        rows.replaceChildren();
        counter.textContent = filtered.length + " eventos · " + Math.min(limit, filtered.length) + " visibles";
        for (const e of filtered.slice(0, limit)) {
            const row = el("div", "activity-row" + (e.kind === "alerta" ? " alert-event" : ""));
            const date = el("time", "activity-time", new Date(e.at).toLocaleString("es")); date.dateTime = new Date(e.at).toISOString();
            const main = el("div", "activity-main"); main.append(el("strong", "", e.character), el("span", "", e.description));
            const badges = el("div", "activity-badges"); badges.append(el("span", "activity-tag", label[e.kind] || "Evento"), el("span", e.origin === "admin" ? "activity-tag dm-tag" : "activity-tag", e.origin === "admin" ? "DM" : "Gestor"));
            row.append(date, main, badges);
            if (currentRecords.some(p => p.key === e.ownerUid + "/" + e.characterId)) row.append(btn("Ver", () => openCharacter(e.ownerUid + "/" + e.characterId)));
            rows.append(row);
        }
        if (!filtered.length) rows.append(el("p", "activity-empty", all.length ? "No hay resultados con estos filtros." : "Aún no hay actividad global registrada. Se añadirá cuando una ficha cambie."));
        more.hidden = limit >= filtered.length; exportBtn.disabled = !all.length;
    }
    function drawAlerts(records, connected) {
        historial.actualizar(connected, all.length);
        const critical = records.filter(p => p.pga / p.max <= .2).sort((a, b) => a.pga / a.max - b.pga / b.max);
        aCount.textContent = critical.length + " " + (critical.length === 1 ? "gema" : "gemas");
        aList.replaceChildren();
        if (!connected) aList.append(el("p", "activity-empty", "Sin conexión · las alertas pueden estar desactualizadas."));
        if (!critical.length) aList.append(el("p", "activity-empty", "No hay gemas en estado crítico."));
        for (const p of critical) {
            const line = el("div", "activity-alert" + (p.pga === 0 ? " corruption-full" : ""));
            const info = el("div"); info.append(el("strong", "", p.name), el("small", "", p.pga === 0 ? "Corrupción completa" : Math.round((1 - p.pga / p.max) * 100) + "% de corrupción · " + p.pga + "/" + p.max + " PGA"));
            line.append(info, btn("Ver gema", () => openCharacter(p.key))); aList.append(line);
        }
    }
    return {
        update(records, events, connected) {
            currentRecords = records;
            all = events.filter(e => Number.isFinite(e?.at) && e.at >= 0 && e.at < 8640000000000000 && typeof e.character === "string" && typeof e.description === "string")
                .sort((a, b) => b.at - a.at || b.version - a.version || b.order - a.order);
            drawAlerts(records, connected); drawRows();
        }, connection(records, connected) { drawAlerts(records, connected); }
    };
}
