import {
    auth, database, googleProvider, signInWithEmailAndPassword,
    signInWithPopup, onAuthStateChanged, signOut, sendPasswordResetEmail,
    setPersistence, browserSessionPersistence, ref, get
} from "./Firebase.js";

function normalizarIdentificador(valor) {
    const identificador = valor.trim();

    if (identificador.includes("@")) {
        return identificador;
    }

    return identificador.toLowerCase() + "@example.com";
}

const $ = id => document.getElementById(id);
const login = $("loginView");
const manager = $("managerView");
let generation = 0;
let loadedUID = null;
let busy = false;

function status(message, error = false) {
    $("loginStatus").textContent = message;
    $("loginStatus").classList.toggle("error", error);
}
function lock(value) {
    busy = value;
    $("loginFields").disabled = value;
}
function errorMessage(e) {
    switch (e?.code) {
        case "auth/invalid-email": return "El correo electrónico no es válido.";
        case "auth/invalid-credential":
        case "auth/wrong-password":
        case "auth/user-not-found": return "No se pudo iniciar sesión. Revisa tu correo y contraseña.";
        case "auth/unauthorized-domain": return "Este dominio no está autorizado en Firebase Authentication. Revisa Configuración → Dominios autorizados.";
        case "auth/popup-closed-by-user":
        case "auth/cancelled-popup-request": return "Se canceló el acceso con Google.";
        case "auth/popup-blocked": return "El navegador bloqueó la ventana de Google. Permite las ventanas emergentes.";
        case "auth/network-request-failed": return "No se pudo conectar. Comprueba tu conexión a Internet.";
        case "auth/too-many-requests": return "Demasiados intentos. Espera un momento y vuelve a probar.";
        case "auth/user-disabled": return "Esta cuenta está deshabilitada.";
        case "auth/account-exists-with-different-credential": return "Este correo ya tiene una cuenta con otro método. Utiliza el método original.";
        default: return "No se pudo completar la operación. Revisa la conexión o la consola del navegador.";
    }
}
async function authenticate(action) {
    if (busy) return;
    lock(true);
    status("Iniciando sesión…");
    try { await action(); }
    catch (e) { status(errorMessage(e), true); lock(false); }
}
$("loginForm").addEventListener("submit", e => {
    e.preventDefault();
    authenticate(() => signInWithEmailAndPassword(auth, normalizarIdentificador($("loginEmail").value), $("loginPassword").value));
});
$("googleLogin").onclick = () => authenticate(() => signInWithPopup(auth, googleProvider));
$("resetPassword").onclick = async () => {
    if (busy) return;
    const email = $("loginEmail");
    if (!email.value.trim() || !email.checkValidity()) {
        status("Introduce tu correo electrónico para recuperar la contraseña.", true);
        email.focus();
        return;
    }
    lock(true);
    try {
        await sendPasswordResetEmail(auth, email.value.trim());
        status("Si existe una cuenta con ese correo, recibirás instrucciones para restablecer tu contraseña.");
    } catch (e) {
        status(e?.code === "auth/user-not-found" ? "Si existe una cuenta con ese correo, recibirás instrucciones para restablecer tu contraseña." : errorMessage(e), e?.code !== "auth/user-not-found");
    } finally { lock(false); }
};

async function verify(user) {
    const ticket = ++generation;
    manager.hidden = true;
    login.hidden = false;
    $("retryAccess").hidden = true;
    $("logoutBlocked").hidden = !user;
    $("loginPassword").value = "";
    if (!user) {
        // El módulo de personajes solo puede iniciarse una vez por documento.
        if (loadedUID) { location.reload(); return; }
        status("Ingresa con tu cuenta autorizada.");
        lock(false);
        return;
    }
    lock(true);
    status("Verificando los permisos de la cuenta…");
    try {
        let role = "jugador";
        let timeout;
        try {
            role = await Promise.race([
                (async () => {
                    try {
                        await get(ref(database, "adminAccess"));
                        return "administrador";
                    } catch (e) {
                        const denied = /permission.denied|permission_denied/i.test(String(e?.code || "") + " " + String(e?.message || ""));
                        if (!denied) throw e;
                        const member = await get(ref(database, "members/" + user.uid));
                        if (member.val() !== true) throw new Error("permission_denied");
                        return "jugador";
                    }
                })(),
                new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error("timeout")), 15000); })
            ]);
        } finally { clearTimeout(timeout); }
        if (ticket !== generation || auth.currentUser?.uid !== user.uid) return;
        if (loadedUID && loadedUID !== user.uid) { location.reload(); return; }
        if (!loadedUID) {
            manager.dataset.uid = user.uid;
            manager.dataset.role = role;
            loadedUID = user.uid;
            await import("./Scripts.js");
        }
        if (ticket !== generation || auth.currentUser?.uid !== user.uid) return;
        $("accountEmail").textContent = user.email || user.uid;
        $("accountRole").textContent = role === "administrador" ? "Administrador" : "Jugador autorizado";
        login.hidden = true;
        manager.hidden = false;
        $("logoutBlocked").hidden = true;
    } catch (e) {
        if (ticket !== generation) return;
        const denied = String(e?.code || "").toLowerCase().includes("permission") ||
            String(e?.message || "").toLowerCase().includes("permission_denied");
        status(denied
            ? "Tu cuenta está autenticada, pero todavía no tiene autorización para entrar. El DM debe habilitarla."
            : "No se pudo verificar el acceso. Revisa la conexión y las reglas de Firebase.", true);
        $("retryAccess").hidden = false;
        $("logoutBlocked").hidden = false;
        console.warn("Verificación de acceso:", e?.code || String(e));
    }
}
$("retryAccess").onclick = () => loadedUID ? location.reload() : verify(auth.currentUser);
async function logout() {
    const wasManager = !manager.hidden;
    manager.hidden = true;
    login.hidden = false;
    status("Cerrando sesión…");
    lock(true);
    $("logoutBlocked").disabled = true;
    try { await signOut(auth); }
    catch (e) {
        if (wasManager) { login.hidden = true; manager.hidden = false; alert("No se pudo cerrar sesión. Inténtalo nuevamente."); }
        else status(errorMessage(e), true);
    } finally { $("logoutBlocked").disabled = false; }
}
$("logout").onclick = logout;
$("logoutBlocked").onclick = logout;

try {
    await setPersistence(auth, browserSessionPersistence);
    onAuthStateChanged(auth, verify, e => { status(errorMessage(e), true); });
} catch (e) {
    status("No se pudo preparar la sesión del navegador. Comprueba la configuración de almacenamiento y recarga.", true);
}
