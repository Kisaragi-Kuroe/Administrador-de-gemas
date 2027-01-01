// Efecto visual compartido de Feathers of Hope.
// No modifica PGA, inventarios ni Firebase.
const NS = "http://www.w3.org/2000/svg";
const active = new WeakMap();
const STYLE_ID = "foh-purification-style";

function installStyles(doc) {
    if (doc.getElementById(STYLE_ID)) return;
    const css = doc.createElement("style");
    css.id = STYLE_ID;
    css.textContent = `
.foh-purification-host { position: relative; }
.foh-purification-overlay {
    position: absolute; inset: 0; width: 100%; height: 100%;
    overflow: visible; pointer-events: none; z-index: 2;
}
.foh-purification-layer { pointer-events: none; }
.foh-purification-particle {
    transform-box: fill-box; transform-origin: center;
    pointer-events: none;
    animation: fohPurificationBurst var(--duration) ease-out var(--delay) both;
}
@keyframes fohPurificationBurst {
    0% { opacity: 0; transform: translate(0,0) scale(.5); }
    15% { opacity: 1; transform: translate(0,0) scale(1); }
    60% { opacity: .8; }
    100% { opacity: 0; transform: translate(var(--dx),var(--dy)) scale(.1); }
}
@media (prefers-reduced-motion: reduce) {
    .foh-purification-particle { animation: none; opacity: 0; }
}`;
    doc.head.append(css);
}

export function animarPurificacion(target, corruption = 1) {
    if (!target || !Number.isFinite(corruption) || corruption <= 0) return;
    const doc = target.ownerDocument;
    if (!doc || doc.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    const level = Math.min(1, corruption);
    const previous = active.get(target);
    if (previous) {
        clearTimeout(previous.timer);
        previous.node.remove();
        active.delete(target);
    }
    installStyles(doc);

    // SVG directo para el gestor personal. Contenedor HTML estable para tarjetas
    // cuyo SVG puede ser reemplazado mientras se sincroniza la ficha.
    const isSvg = target.namespaceURI === NS && target.localName === "svg";
    const layer = doc.createElementNS(NS, "g");
    layer.setAttribute("class", "foh-purification-layer");
    layer.setAttribute("aria-hidden", "true");

    let node = layer;
    if (!isSvg) {
        target.classList.add("foh-purification-host");
        node = doc.createElementNS(NS, "svg");
        node.setAttribute("viewBox", "0 0 180 160");
        node.setAttribute("preserveAspectRatio", "xMidYMid meet");
        node.setAttribute("class", "foh-purification-overlay");
        node.setAttribute("aria-hidden", "true");
        node.append(layer);
    }

    const count = Math.round(15 + 65 * level);
    for (let i = 0; i < count; i++) {
        const particle = doc.createElementNS(NS, "circle");
        const angle = Math.random() * Math.PI * 2;
        const distance = 35 + Math.random() * 85;
        const duration = 2255 + Math.random() * 1845;
        const delay = Math.random() * 500;
        particle.setAttribute("cx", 90 + (Math.random() - .5) * 45);
        particle.setAttribute("cy", 80 + (Math.random() - .5) * 60);
        particle.setAttribute("r", .8 + Math.random() * 3.5);
        particle.setAttribute("fill", Math.random() > .25 ? "#08060d" : "#302438");
        particle.setAttribute("class", "foh-purification-particle");
        particle.style.setProperty("--dx", Math.cos(angle) * distance + "px");
        particle.style.setProperty("--dy", (Math.sin(angle) * distance - 20) + "px");
        particle.style.setProperty("--duration", duration + "ms");
        particle.style.setProperty("--delay", delay + "ms");
        layer.append(particle);
    }
    target.append(node);
    const timer = setTimeout(() => {
        node.remove();
        if (active.get(target)?.node === node) active.delete(target);
    }, 4750);
    active.set(target, {node, timer});
}
