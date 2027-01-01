// Feathers of Hope · Formas ornamentales compartidas entre los gestores.
// Los trazados aquí representan SOLO la superficie mágica. Así el clip
// existente de la corrupción y los reflejos excluye todos los adornos.
const SVG = "http://www.w3.org/2000/svg";
export const formasEspeciales = Object.freeze({
    "Carrete de hilo": ["M30 18 L70 18 L64 96 L36 96 Z", ""],
    "Lupa": ["M40 10.5 A29.5 29.5 0 1 1 40 69.5 A29.5 29.5 0 1 1 40 10.5 Z", ""]
});
const limites = {
    "Carrete de hilo": { arriba:18, alto:78 },
    "Lupa": { arriba:10.5, alto:59 }
};

// La sombra sigue empezando en y=0: Corrupcion.js ya observa su altura.
// Las formas tradicionales conservan EXACTAMENTE su fórmula anterior.
export function alturaSombraForma(forma, ratio) {
    const r = Math.max(0, Math.min(1, Number(ratio) || 0));
    const area = Object.hasOwn(limites,forma) ? limites[forma] : null;
    if (!area) return 112 * (1-r);
    return r === 1 ? 0 : area.arriba + area.alto * (1-r);
}

const adornos = new WeakMap();
let serial = 0;
function nodo(doc, tipo, attrs, padre) {
    const el = doc.createElementNS(SVG,tipo);
    for (const [k,v] of Object.entries(attrs || {})) el.setAttribute(k,String(v));
    if (padre) padre.append(el);
    return el;
}
function gradiente(doc, defs, id, stops, horizontal=false) {
    const el = nodo(doc,"linearGradient",{id,x1:"0%",y1:"0%",x2:"100%",y2:horizontal?"0%":"100%"},defs);
    for (const [offset,color] of stops) nodo(doc,"stop",{offset,"stop-color":color},el);
    return el;
}
function restaurar(body, previo) {
    for (const e of previo.nodos) e.remove();
    for (const [attr,value] of Object.entries(previo.original)) {
        if (value === null) body.removeAttribute(attr);
        else body.setAttribute(attr,value);
    }
    adornos.delete(body);
}

// body: path mágico original (shapePath en el gestor, body en tarjeta).
// Colocar después de actualizarCorrupcion, sin alterar esa función.
export function aplicarOrnamentos(forma, body, color) {
    if (!body) return;
    const previo = adornos.get(body);
    if (previo?.forma === forma) {
        if (previo.cola) previo.cola.setAttribute("stroke",color);
        return;
    }
    if (previo) restaurar(body,previo);
    if (!Object.hasOwn(formasEspeciales,forma)) return;
    const svg = body.ownerSVGElement, grupo = body.parentNode, doc = body.ownerDocument;
    if (!svg || !grupo || !doc) return;
    let defs = Array.from(svg.children).find(x=>x.localName==="defs");
    if (!defs) {defs=nodo(doc,"defs",{});svg.prepend(defs);}
    let id;
    do {id="foh-ornamento-"+(++serial);} while(doc.getElementById(id+"-oro"));
    const oro = gradiente(doc,defs,id+"-oro",[
        ["0%","#fff0bb"],["40%","#e6d09b"],["72%","#c4a36b"],["100%","#917344"]
    ]);
    const gold = "url(#"+id+"-oro)";
    const base = nodo(doc,"g",{"pointer-events":"none","aria-hidden":"true"});
    const frente = nodo(doc,"g",{"pointer-events":"none","aria-hidden":"true"});
    grupo.insertBefore(base,body);
    grupo.append(frente);
    const registro = {forma,nodos:[base,frente,oro],original:{
        stroke:body.getAttribute("stroke"),
        "stroke-width":body.getAttribute("stroke-width")
    },cola:null};
    adornos.set(body,registro);

    if (forma === "Carrete de hilo") {
        nodo(doc,"path",{d:"M23 15 L77 15 L69 99 L31 99 Z",fill:gold,stroke:"#b69b65","stroke-width":1.1},base);
        body.setAttribute("stroke","#967457");
        body.setAttribute("stroke-width",".35");

        // Líneas del hilo detrás de la sombra, para que también se oscurezcan.
        const lineas = nodo(doc,"g",{"pointer-events":"none","aria-hidden":"true",
            fill:"none",stroke:"#f8ebd9","stroke-width":.62,opacity:.46});
        // El clip existente sigue siendo el trazado mágico.
        const clipId = id+"-hilo";
        const clip = nodo(doc,"clipPath",{id:clipId},defs);
        nodo(doc,"path",{d:formasEspeciales[forma][0]},clip);
        lineas.setAttribute("clip-path","url(#"+clipId+")");
        for(let i=0;i<17;i++){
            const y=21+i*4.4;
            nodo(doc,"path",{d:"M29 "+y+" Q50 "+(y+5)+" 71 "+y},lineas);
        }
        body.after(lineas);
        registro.nodos.push(clip,lineas);
        registro.cola = nodo(doc,"path",{d:"M66 70 C83 74 94 89 82 109",fill:"none",stroke:color,
            "stroke-width":1.7,"stroke-linecap":"round"},frente);
        nodo(doc,"ellipse",{cx:50,cy:13,rx:32,ry:9,fill:gold,stroke:"#b69b65","stroke-width":1.2},frente);
        nodo(doc,"ellipse",{cx:50,cy:13,rx:11,ry:3.8,fill:"#846a43",stroke:"#e8d7a0","stroke-width":.45},frente);
        nodo(doc,"ellipse",{cx:50,cy:101,rx:27,ry:8,fill:gold,stroke:"#b69b65","stroke-width":1.2},frente);
    } else {
        const mangoGrad = gradiente(doc,defs,id+"-mango",[
            ["0%","#15131a"],["22%","#24232c"],["42%","#57505a"],["65%","#28252e"],["100%","#0c0c13"]
        ],true);
        registro.nodos.push(mangoGrad);
        const mango = nodo(doc,"g",{transform:"translate(62 65) rotate(-41)"},base);
        nodo(doc,"path",{d:"M-6.8 5 Q-8 6 -7.5 12 L-7.5 45 Q-7.5 49 0 49 Q7.5 49 7.5 45 L7.5 12 Q8 6 6.8 5 Z",fill:"url(#"+id+"-mango)",stroke:"#d4bd89","stroke-width":1.3},mango);
        nodo(doc,"path",{d:"M-4.5 13 L-4.5 42",stroke:"#c2b6bc","stroke-opacity":.5,"stroke-width":.8,"stroke-linecap":"round"},mango);
        nodo(doc,"rect",{x:-9,y:-5,width:18,height:10,rx:2.8,fill:gold,stroke:"#a08453","stroke-width":.9},mango);
        nodo(doc,"rect",{x:-8.2,y:3,width:16.4,height:4,rx:1.8,fill:gold,stroke:"#a08453","stroke-width":.7},mango);
        nodo(doc,"path",{d:"M-7.6 44 Q0 41 7.6 44 L7.6 48 Q0 53 -7.6 48 Z",fill:gold,stroke:"#a08453","stroke-width":.8},mango);
        nodo(doc,"circle",{cx:40,cy:40,r:35,fill:gold,stroke:"#c4a36b","stroke-width":1.2},base);
        nodo(doc,"circle",{cx:40,cy:40,r:31.6,fill:"#a48550",stroke:"#fff1c0","stroke-width":.7},base);
        body.setAttribute("stroke","#80643d");
        body.setAttribute("stroke-width",".5");
        nodo(doc,"circle",{cx:40,cy:40,r:29.8,fill:"none",stroke:"#80643d","stroke-width":1.15},frente);
        nodo(doc,"circle",{cx:40,cy:40,r:33.8,fill:"none",stroke:"#f7e9bd","stroke-width":.6},frente);
        nodo(doc,"path",{d:"M13 22 A32 32 0 0 1 39 8",fill:"none",stroke:"#fff2c5","stroke-width":1.2,"stroke-linecap":"round"},frente);
    }
}
