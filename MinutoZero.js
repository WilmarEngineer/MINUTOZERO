// 1. Valores iniciales del presupuesto
let saldoDisponible = 600; // 1440 min totales - 840 min fijos
let appsExcedentes = [];   // Lista donde se guardan las apps agregadas

// 2. Función para sumar el tiempo de una app o actividad extra
function agregarApp(nombre, minutos) {
    appsExcedentes.push({ nombre: nombre, minutos: minutos });
    saldoDisponible = saldoDisponible - minutos;
    actualizarTarjeta();
}

// 3. Función para quitar una app y recuperar sus minutos
function quitarApp(posicion) {
    saldoDisponible = saldoDisponible + appsExcedentes[posicion].minutos;
    appsExcedentes.splice(posicion, 1); // Elimina la app de la lista
    actualizarTarjeta();
}