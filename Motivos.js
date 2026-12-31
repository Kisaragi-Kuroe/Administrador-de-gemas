export function pedirMotivoPGA(personaje, cambio) {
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