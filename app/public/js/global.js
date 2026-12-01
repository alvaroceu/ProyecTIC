/**
 * global.js
 * Archivo de scripts comunes para todo el proyecto ProyecTIC.
 */

document.addEventListener('DOMContentLoaded', () => {
    console.log("ProyecTIC: Frontend cargado correctamente.");

    document.querySelectorAll('.avatar-form input[type="file"]').forEach((input) => {
        input.addEventListener('change', () => {
            if (input.files.length) input.form.submit();
        });
    });
});