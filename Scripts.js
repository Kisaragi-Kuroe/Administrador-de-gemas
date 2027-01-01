import { formasEspeciales, alturaSombraForma, aplicarOrnamentos } from "./FormasEspeciales.js";
import { actualizarCorrupcion } from "./Corrupcion.js";
import { iniciarSincronizacion } from "./Sincronizacion.js";
import { crearDetectorPurificacionRemota } from "./PurificacionRemota.js";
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
const colors = [
	"#398ce8",
	"#1249a5",
	"#00b9ed",
	"#77d9f4",
	"#284c73",
	"#5140b8",
	"#8654d9",
	"#b341df",
	"#d9b1ff",
	"#69256e",
	"#e74661",
	"#a71936",
	"#ff829b",
	"#e98bc6",
	"#a82c70",
	"#f6a13b",
	"#e56825",
	"#b76b39",
	"#e8d277",
	"#ffe45e",
	"#b89b43",
	"#27b78d",
	"#087e66",
	"#62d36d",
	"#9cce37",
	"#006d35",
	"#9ae8c7",
	"#007e91",
	"#b9f2f0",
	"#c9d9e9",
	"#ffffff",
	"#8c95a4",
	"#414651",
	"#211c2d",
	"#77594a",
	"#f1d4ad",
];
const $ = (id) => document.getElementById(id),
	key = "soul-gem-manager-v1:" + document.getElementById("managerView").dataset.uid;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
function fresh(name = "Nuevo personaje") {
	return {
		id: uid(),
		name,
		wish: "",
		max: 20,
		pga: 20,
		shape: "Mariposa",
		color: "#398ce8",
		skills: [],
		log: [],
		seeds: Array(9).fill(null),
		selectedSeed: null,
	};
}
let initial = fresh("Makoto Yuki");
initial.wish = "Quiero descubrir una razón para seguir viviendo";
initial.skills = [
	["Resonancia del alma", 1, 0],
	["Vínculo social", 2, 0],
	["Wild Card", 4, 0],
	["Un motivo para luchar", 3, 0],
	["One More", 2, 0],
	["Orpheus", 3, 0],
	["Thanatos", 5, 1],
	["Mariposa del destino", 2, 0],
	["Instinto de supervivencia", 2, 0],
	["Todavía tengo cosas por hacer", 5, 1],
	["El Arcano del Universo", 8, 1],
].map(([name, cost, limit]) => ({
	id: uid(),
	name,
	cost,
	limit,
	used: 0,
	description: "",
}));
let data = { profiles: [initial], active: initial.id },
	editing = null;
let cloud = null, applying = false, hasLocal = false;
const int = (x, min, max) =>
	Math.max(min, Math.min(max, Math.floor(Number(x) || 0)));
function validate(d) {
	if (!d || !Array.isArray(d.profiles) || !d.profiles.length)
		throw Error("Copia inválida");
	const profileIds = new Set();
	let profiles = d.profiles.map((x) => {
		let a = fresh(String(x.name || "Sin nombre"));
		if (typeof x.id === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(x.id) && !profileIds.has(x.id)) a.id = x.id;
		profileIds.add(a.id);
		a.wish = String(x.wish || "");
		a.max = int(x.max, 1, 99999);
		a.pga = int(x.pga, 0, a.max);
		a.shape = Object.hasOwn(shapes, x.shape) ? x.shape : "Mariposa";
		a.color = /^#[0-9a-f]{6}$/i.test(x.color) ? x.color : "#398ce8";
		const skillIds = new Set();
		a.skills = (Array.isArray(x.skills) ? x.skills : []).map((s) => {
			const id = typeof s.id === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(s.id) && !skillIds.has(s.id) ? s.id : uid();
			skillIds.add(id);
			return {
				id,
				name: String(s.name || "Habilidad"),
				cost: int(s.cost, 0, 99999),
				limit: int(s.limit, 0, 999),
				used: int(s.used, 0, int(s.limit, 0, 999)),
				description: String(s.description || ""),
			};
		});
		a.log = (Array.isArray(x.log) ? x.log : []).slice(0, 100).map(String);
		a.seeds = Array.from({ length: 9 }, (_, i) => {
			let t = x.seeds?.[i];
			return t && Number(t.uses) > 0
				? { name: String(t.name || "Grief Seed"), uses: int(t.uses, 1, 2) }
				: null;
		});
		a.selectedSeed =
			Number.isInteger(x.selectedSeed) && a.seeds[x.selectedSeed]
				? x.selectedSeed
				: null;
		return a;
	});
	let idx = d.profiles.findIndex((x) => x.id === d.active);
	return { profiles, active: profiles[Math.max(0, idx)].id };
}
try {
	let saved = localStorage.getItem(key);
	if (saved) { data = validate(JSON.parse(saved)); hasLocal = true; }
} catch (e) { }
const current = () => data.profiles.find((x) => x.id === data.active);
function cacheConfirmed() {
	try { localStorage.setItem(key, JSON.stringify(data)); }
	catch (e) { /* La copia principal se conserva en Firebase. */ }
}
function save() {
	if (!applying && cloud) cloud.publish(data);
}
function log(t) {
	current().log.unshift(
		new Date().toLocaleTimeString("es", {
			hour: "2-digit",
			minute: "2-digit",
		}) +
		" · " +
		t,
	);
	current().log = current().log.slice(0, 100);
}
function button(t, fn, disabled = false) {
	let b = document.createElement("button");
	b.textContent = t;
	b.onclick = fn;
	b.disabled = disabled;
	return b;
}
function animatePurification(corruption = 1) {

	const layer = $("purificationParticles");

	layer.replaceChildren();

	if (window.matchMedia(
		"(prefers-reduced-motion: reduce)"
	).matches) return;

	const namespace = "http://www.w3.org/2000/svg";

	const particleCount = Math.round(
		15 + 65 * corruption
	);

	for (let i = 0; i < particleCount; i++) {

		const particle = document.createElementNS(
			namespace,
			"circle"
		);

		const angle = Math.random() * Math.PI * 2;

		const distance = 35 + Math.random() * 85;

		const x = 90 + (Math.random() - 0.5) * 45;
		const y = 80 + (Math.random() - 0.5) * 60;

		const dx = Math.cos(angle) * distance;
		const dy = Math.sin(angle) * distance - 20;

		const size = 0.8 + Math.random() * 3.5;

		const duration = 2255 + Math.random() * 1845;
		const delay = Math.random() * 500;

		particle.setAttribute("cx", x);
		particle.setAttribute("cy", y);
		particle.setAttribute("r", size);

		particle.setAttribute(
			"fill",
			Math.random() > 0.25
				? "#08060d"
				: "#302438"
		);

		particle.setAttribute(
			"class",
			"purificationParticle"
		);

		particle.style.setProperty("--dx", dx + "px");
		particle.style.setProperty("--dy", dy + "px");

		particle.style.setProperty(
			"--duration",
			duration + "ms"
		);

		particle.style.setProperty(
			"--delay",
			delay + "ms"
		);

		layer.appendChild(particle);

		setTimeout(() => {
			particle.remove();
		}, duration + delay + 100);
	}
}
function updateGemTransformation(a) {

	const corrupted = a.pga <= 0;

	const soulGem = $("soulGemBody");
	const griefSeed = $("griefSeedForm");

	const wasTransformed =
		griefSeed.style.display === "inline";

	soulGem.style.display =
		corrupted ? "none" : "inline";

	griefSeed.style.display =
		corrupted ? "inline" : "none";

	if (corrupted && !wasTransformed) {

		griefSeed.classList.add("transformed");

	} else if (!corrupted) {

		griefSeed.classList.remove("transformed");
	}

	if (corrupted) {

		$("glow").setAttribute("opacity", 0);

		const sparkles = $("sparkles");

		if (sparkles) {
			sparkles.style.opacity = 0;
		}
	}
}
function render() {
	let a = current(),
		r = a.pga / a.max;
	$("heroName").textContent = a.name;
	$("amount").textContent = `${a.pga} / ${a.max} PGA`;
	$("status").textContent =
		`${Math.round((1 - r) * 100)}% de corrupción · ${r === 0 ? "Corrupción completa" : r <= 0.2 ? "Estado crítico" : r === 1 ? "Purificada" : "Activa"}`;
	$("status").className = r <= 0.2 ? "danger" : "";
	$("fill").style.width = r * 100 + "%";
	$("fill").style.background = a.color;
	$("mid").setAttribute("stop-color", a.color);
	$("haloColor").setAttribute("stop-color", a.color);
	$("glow").setAttribute("opacity", r);
	$("shapePath").setAttribute("d", shapes[a.shape][0]);
	$("clipShape").setAttribute("d", shapes[a.shape][0]);
	$("detail").setAttribute("d", shapes[a.shape][1]);
	$("shadow").setAttribute("height", alturaSombraForma(a.shape, r));
	$("detail").setAttribute("opacity", 0.65 * r);
	$("palette")
		.querySelectorAll("button")
		.forEach((b) => b.classList.toggle("active", b.dataset.color === a.color));
	document
		.querySelectorAll("[data-delta]")
		.forEach(
			(b) =>
			(b.disabled =
				Number(b.dataset.delta) < 0 ? a.pga === 0 : a.pga === a.max),
		);
	$("skills").replaceChildren();
	for (let s of a.skills) {
		let row = document.createElement("div");
		row.className = "skill";
		let info = document.createElement("div"),
			title = document.createElement("strong"),
			meta = document.createElement("p");
		title.textContent = s.name;
		meta.textContent =
			s.cost +
			" PGA · " +
			(s.limit ? `${s.limit - s.used}/${s.limit} usos` : "Ilimitada");
		info.append(title, meta);
		if (s.description) {
			let p = document.createElement("p");
			p.textContent = s.description;
			info.append(p);
		}
		row.append(
			info,
			button(
				"Usar",
				() => {
					if (a.pga < s.cost || (s.limit && s.used >= s.limit)) return;
					a.pga -= s.cost;
					if (s.limit) s.used++;
					log(s.name + " −" + s.cost + " PGA");
					render();
				},
				a.pga < s.cost || !!(s.limit && s.used >= s.limit),
			),
			button("Editar", () => {
				editing = s.id;
				$("formTitle").textContent = "Editar habilidad";
				$("skillName").value = s.name;
				$("cost").value = s.cost;
				$("limit").value = s.limit;
				$("description").value = s.description;
				$("skillName").focus();
			}),
			button("×", () => {
				if (confirm("¿Eliminar " + s.name + "?")) {
					log("Habilidad retirada: " + s.name);
					a.skills = a.skills.filter((x) => x.id !== s.id);
					resetForm();
					render();
				}
			}),
		);
		$("skills").append(row);
	}
	$("log").replaceChildren(
		...a.log.map((t) => {
			let d = document.createElement("div");
			d.textContent = t;
			return d;
		}),
	);
	if (!a.log.length) $("log").textContent = "Sin actividad.";
	renderSeeds();
	save();
	const glow = $("shapePath");

	glow.style.setProperty("--gem-glow", a.color);

	const glowColor =
		a.color +
		Math.round(r * 255)
			.toString(16)
			.padStart(2, "0");

	glow.style.filter =
		r > 0
			? `drop-shadow(0 0 ${6 * r}px ${glowColor})
       drop-shadow(0 0 ${16 * r}px ${glowColor})`
			: "none";

	$("gemDeep").setAttribute("stop-color", a.color);
	$("gemLight").style.visibility = r > 0 ? "visible" : "hidden";

	// Control de estrellas mágicas

	const sparkles = $("sparkles");

	sparkles.style.opacity = r;

	sparkles.style.setProperty("--sparkle-color", a.color);

	$("romboFacets").style.display =
		a.shape === "Rombo" ? "inline" : "none";

	$("romboFacets").style.opacity = r;

	aplicarOrnamentos(a.shape, $("shapePath"), a.color);

	updateGemTransformation(a);
	actualizarCorrupcion($("shadow"), r, a.color);
}
function renderSeeds() {
	let a = current(),
		grid = $("seeds");
	grid.replaceChildren();
	a.seeds.forEach((seed, i) => {
		let slot = document.createElement("div");
		slot.className = "seedSlot" + (a.selectedSeed === i ? " selected" : "");
		let label = document.createElement("div");
		label.className = "muted";
		label.textContent = "Espacio " + (i + 1);
		slot.append(label);
		if (!seed) {
			slot.append(
				button("+ Añadir", () => {
					let name = prompt("Nombre de la Grief Seed");
					if (name && name.trim()) {
						a.seeds[i] = { name: name.trim(), uses: 2 };
						a.selectedSeed = i;
						log("Grief Seed añadida: " + a.seeds[i].name);
						render();
					}
				}),
			);
		} else {
			let art = document.createElementNS("http://www.w3.org/2000/svg", "svg");
			art.setAttribute("viewBox", "0 0 40 60");
			art.innerHTML =
				'<path d="M20 2 L25 18 L33 30 L20 48 L7 30 L15 18 Z M20 48 V58" fill="#292236" stroke="#c8b58a" stroke-width="2"/><circle cx="20" cy="30" r="7" fill="#090810" stroke="#a89bb9"/>';
			slot.append(art);
			let name = document.createElement("strong");
			name.textContent = seed.name;
			let uses = document.createElement("div");
			uses.textContent = seed.uses + " / 2 usos";
			slot.append(
				name,
				uses,
				button(
					a.selectedSeed === i ? "Seleccionada" : "Seleccionar",
					() => {
						a.selectedSeed = i;
						render();
					},
					a.selectedSeed === i,
				),
				button("Renombrar", () => {
					let n = prompt("Nombre", seed.name);
					if (n && n.trim()) {
						log("Grief Seed renombrada: " + seed.name + " → " + n.trim());
						seed.name = n.trim();
						render();
					}
				}),
				button("Quitar", () => {
					if (confirm("¿Quitar esta Grief Seed?")) {
						log("Grief Seed retirada: " + seed.name);
						a.seeds[i] = null;
						if (a.selectedSeed === i) a.selectedSeed = null;
						render();
					}
				}),
			);
		}
		grid.append(slot);
	});
}
function sync() {
	let a = current();
	$("profiles").replaceChildren(
		...data.profiles.map((x) => new Option(x.name, x.id)),
	);
	$("profiles").value = a.id;
	$("name").value = a.name;
	$("wish").value = a.wish;
	$("max").value = a.max;
	$("shape").value = a.shape;
	$("color").value = a.color;
	resetForm();
	render();
}
function resetForm() {
	editing = null;
	$("formTitle").textContent = "Añadir habilidad";
	$("skillForm").reset();
}
for (let s of Object.keys(shapes)) $("shape").add(new Option(s, s));
for (let c of colors) {
	let b = button("", () => {
		if (current().color !== c) log("Color de la gema: " + c);
		current().color = c;
		$("color").value = c;
		render();
	});
	b.className = "swatch";
	b.style.background = c;
	b.dataset.color = c;
	b.title = c;
	b.setAttribute("aria-label", "Color " + c);
	$("palette").append(b);
}
$("profiles").onchange = () => {
	data.active = $("profiles").value;
	sync();
};
$("newProfile").onclick = () => {
	let n = prompt("Nombre del personaje");
	if (n && n.trim()) {
		let a = fresh(n.trim());
		data.profiles.push(a);
		data.active = a.id;
		log("Personaje creado");
		sync();
	}
};
$("deleteProfile").onclick = () => {
	if (confirm("¿Eliminar este personaje y su progreso?")) {
		data.profiles = data.profiles.filter((x) => x.id !== data.active);
		if (!data.profiles.length) data.profiles.push(fresh());
		data.active = data.profiles[0].id;
		sync();
	}
};
$("name").onchange = () => {
	const before = current().name;
	current().name = $("name").value.trim() || "Sin nombre";
	if (before !== current().name) log("Nombre: " + before + " → " + current().name);
	sync();
};
$("wish").onchange = () => {
	if (current().wish === $("wish").value) return;
	current().wish = $("wish").value;
	log("Deseo actualizado");
	save();
};
$("max").onchange = () => {
	let a = current();
	const previous = a.max;
	a.max = int($("max").value, 1, 99999);
	if (previous !== a.max) log("Capacidad máxima: " + previous + " → " + a.max);
	a.pga = Math.min(a.pga, a.max);
	$("max").value = a.max;
	render();
};
$("shape").onchange = () => {
	if (current().shape !== $("shape").value) log("Forma: " + current().shape + " → " + $("shape").value);
	current().shape = $("shape").value;
	render();
};
$("color").onchange = () => {
	if (current().color !== $("color").value) log("Color de la gema: " + $("color").value);
	current().color = $("color").value;
	render();
};
function pedirMotivoPGA(personaje, cambio) {
    if (document.querySelector(".pga-reason-dialog[open]")) {
        return Promise.resolve(null);
    }

    return new Promise(resolve => {
        const dialog = document.createElement("dialog");
        dialog.className = "pga-reason-dialog";

        dialog.innerHTML = `
            <form method="dialog">
                <h2>Justificar ajuste de PGA</h2>

                <p class="pga-reason-summary"></p>

                <label for="pgaReason">Motivo del ajuste</label>

                <textarea
                    id="pgaReason"
                    placeholder="Describe el motivo de la modificación..."
                    maxlength="200"
                    rows="4"
                    required
                ></textarea>

                <div class="pga-reason-buttons">
                    <button type="button" class="pga-reason-cancel">
                        Cancelar
                    </button>

                    <button type="submit" class="pga-reason-confirm">
                        Confirmar ajuste
                    </button>
                </div>
            </form>
        `;

        dialog.querySelector(".pga-reason-summary").textContent =
            personaje.name + " · " +
            (cambio > 0 ? "+" : "") + cambio + " PGA";

        const input = dialog.querySelector("textarea");

        dialog.querySelector("form").addEventListener("submit", e => {
            e.preventDefault();

            if (!input.value.trim()) {
                input.focus();
                return;
            }

            dialog.close("confirmar");
        });

        dialog.querySelector(".pga-reason-cancel")
            .addEventListener("click", () => {
                dialog.close("cancelar");
            });

        dialog.addEventListener("close", () => {
            const motivo = dialog.returnValue === "confirmar"
                ? input.value.trim()
                : null;

            dialog.remove();
            resolve(motivo);
        }, { once: true });

        document.body.appendChild(dialog);
        dialog.showModal();
        input.focus();
    });
}

async function aplicarAjustePGA(delta) {
    const a = current();

    if (!a || !Number.isSafeInteger(delta)) return false;

    const old = a.pga;
    const max = a.max;
    const nuevo = int(old + delta, 0, max);

    if (nuevo === old) return false;

    const motivo = await pedirMotivoPGA(a, nuevo - old);

    if (motivo === null) return false;

    if (current() !== a || a.pga !== old || a.max !== max) {
        alert("La ficha cambió. Vuelve a intentar el ajuste.");
        return false;
    }

    a.pga = nuevo;

    log(
        "Ajuste PGA: " + old + " → " + a.pga +
        " · Motivo: " + motivo
    );

    render();

    return true;
}

document.querySelectorAll("[data-delta]").forEach(b => {
    b.onclick = () => {
        aplicarAjustePGA(Number(b.dataset.delta));
    };
});

// Ajuste personalizado de PGA

$("customDelta").addEventListener("keydown", async (e) => {
    if (e.key !== "Enter") return;

    e.preventDefault();

    const field = $("customDelta");
    const value = field.value.trim();

    if (!/^[+-]?\d+$/.test(value)) {
        alert("Introduce un número positivo o negativo.");
        return;
    }

    const delta = Number(value);

    if (!Number.isSafeInteger(delta) || delta === 0) {
        alert("Introduce una cantidad válida distinta de cero.");
        return;
    }

    const aplicado = await aplicarAjustePGA(delta);

    if (aplicado && field.value.trim() === value) {
        field.value = "";
    }
});

$("purify").onclick = () => {
	let a = current(),
		i = a.seeds[a.selectedSeed]
			? a.selectedSeed
			: a.seeds.findIndex((s) => s && s.uses > 0);
	if (i < 0) {
		alert("No posees una grief seed, sal a cazar unas brujas");
		return;
	}
	if (a.pga === a.max) {
		alert("La Gema del Alma ya está purificada.");
		return;
	}
	let seed = a.seeds[i];

	// Calcular la corrupción antes de purificar
	const previousCorruption = 1 - (a.pga / a.max);

	// Iniciar la expulsión de impurezas
	animatePurification(previousCorruption);

	// Restaurar los PGA
	a.pga = a.max;

	// Consumir un uso de la Grief Seed
	seed.uses--;
	log(
		"Gema purificada con " + seed.name + " · " + seed.uses + " usos restantes",
	);
	if (!seed.uses) {
		a.seeds[i] = null;
		a.selectedSeed = null;
	} else a.selectedSeed = i;
	render();
};
$("rest").onclick = () => {
	current().skills.forEach((s) => (s.used = 0));
	log("Descanso largo: usos restaurados");
	render();
};
$("skillForm").onsubmit = (e) => {
	e.preventDefault();
	let a = current(),
		s = a.skills.find((x) => x.id === editing),
		v = {
			id: s ? s.id : uid(),
			name: $("skillName").value.trim(),
			cost: int($("cost").value, 0, 99999),
			limit: int($("limit").value, 0, 999),
			description: $("description").value,
		};
	if (!v.name) return;
	v.used = Math.min(s ? s.used : 0, v.limit);
	log((s ? "Habilidad editada: " : "Habilidad añadida: ") + v.name);
	if (s) Object.assign(s, v);
	else a.skills.push(v);
	resetForm();
	render();
};
$("cancelEdit").onclick = resetForm;
$("clearLog").onclick = () => {
	current().log = [];
	render();
};
$("export").onclick = () => {
	let url = URL.createObjectURL(
		new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
	),
		a = document.createElement("a");
	a.href = url;
	a.download = "Soul_Gem_Backup.json";
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$("import").onclick = () => $("file").click();
$("file").onchange = async () => {
	try {
		const before = data;
		let d = validate(JSON.parse(await $("file").files[0].text()));
		if (before !== data || !cloud?.canEdit()) { alert("La ficha cambió o perdió conexión. Vuelve a intentar la importación."); $("file").value = ""; return; }
		if (confirm("¿Reemplazar los personajes actuales con esta copia?")) {
			data = d;
			sync();
		}
	} catch (e) {
		alert("No se pudo importar la copia JSON.");
	}
	$("file").value = "";
};
sync();
const manager = $("managerView");
const bar = manager.querySelector(".account-bar");
const accountStatus = bar.querySelector("div > span:last-child");
const controls = document.createElement("div");
controls.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;align-items:center";
bar.append(controls);
if (manager.dataset.role === "administrador") {
	const panel = button("Panel de administración", () => { location.href = "./Admin/Admin.html"; });
	panel.id = "openAdmin";
	controls.append(panel);
}
const recovery = button("Descargar cambio no confirmado", () => {
	const raw = cloud?.recovery();
	if (!raw) return;
	const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
	const a = document.createElement("a");
	a.href = url; a.download = "Soul_Gem_Cambio_No_Confirmado.json"; a.click();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
});
recovery.hidden = true;
controls.append(recovery);
const lock = (on, pending) => {
	manager.querySelector(".layout").inert = on;
	$("profiles").closest(".row").inert = on;
	$("import").disabled = on;
	$("file").disabled = on;
	if ($("openAdmin")) $("openAdmin").disabled = pending;
	$("logout").disabled = pending;
};
const detectarPurificacionRemota = crearDetectorPurificacionRemota();

cloud = iniciarSincronizacion({
	local: () => data,
	hasLocal,
	fresh: () => { const p = fresh(); return { profiles: [p], active: p.id }; },
	validate,
	apply: remote => {
		const preferred = data.active;
		applying = true;
		try {
			data = remote;
			if (data.profiles.some(p => p.id === preferred)) data.active = preferred;
			sync();
			cacheConfirmed();
			detectarPurificacionRemota(data, $("gem"));
		} finally { applying = false; }
	},
	status: (text, error) => {
		accountStatus.textContent = text;
		accountStatus.style.color = error ? "#ff8994" : "";
		$("saveStatus").textContent = text;
	},
	lock,
	onRecovery: () => { recovery.hidden = false; }
});
