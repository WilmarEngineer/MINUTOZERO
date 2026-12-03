const MINUTOS_DIA = 1440;

let compromisos = [
  { id: 1, nombre: "Transporte / Alimentación", minutos: 120 }
];

let prioridades = [
  { id: 1, nombre: "Desarrollo Proyecto Web", meta: 600 },
  { id: 2, nombre: "Estudio / Repaso", meta: 300 }
];

let actividades = [];

// Referencias DOM
const inputSueno = document.getElementById("horas-sueno");
const spanDisponibles = document.getElementById("minutos-disponibles");
const alertaPrioridades = document.getElementById("alerta-prioridades");
const alertaColision = document.getElementById("alerta-colision");

function escaparHTML(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// 1. CÁLCULO DE PRESUPUESTO DIARIO (1440 MIN)
function actualizarPresupuesto() {
  const minSueno = (parseFloat(inputSueno.value) || 0) * 60;
  const minCompromisos = compromisos.reduce((acc, item) => acc + item.minutos, 0);
  const disponibles = MINUTOS_DIA - minSueno - minCompromisos;

  spanDisponibles.textContent = `${disponibles} min`;
  spanDisponibles.style.color = disponibles < 0 ? "#f87171" : "var(--success)";

  const lista = document.getElementById("lista-compromisos");
  lista.innerHTML = compromisos.map(c => `
    <li>
      <span>${escaparHTML(c.nombre)} — <strong>${c.minutos} min</strong></span>
      <button type="button" class="btn-danger" aria-label="Quitar compromiso ${escaparHTML(c.nombre)}" onclick="eliminarCompromiso(${c.id})">Quitar</button>
    </li>
  `).join("");
}

document.getElementById("form-compromiso").addEventListener("submit", (e) => {
  e.preventDefault();
  const nombre = document.getElementById("comp-nombre").value.trim();
  const minutos = parseInt(document.getElementById("comp-minutos").value, 10);
  if (!nombre || isNaN(minutos) || minutos <= 0) return;

  compromisos.push({ id: Date.now() + Math.random(), nombre, minutos });
  e.target.reset();
  actualizarPresupuesto();
});

window.eliminarCompromiso = (id) => {
  compromisos = compromisos.filter(c => c.id !== id);
  actualizarPresupuesto();
};

inputSueno.addEventListener("input", actualizarPresupuesto);

// 2. GESTIÓN DE PRIORIDADES (MÍNIMO 2, MÁXIMO 4)
function renderizarPrioridades() {
  const tbody = document.getElementById("tabla-prioridades");
  const selectPrio = document.getElementById("act-prioridad");

  if (prioridades.length < 2) {
    alertaPrioridades.textContent = "Requerimiento: Debes mantener al menos 2 prioridades activas.";
  } else if (prioridades.length === 4) {
    alertaPrioridades.textContent = "Límite alcanzado: Máximo 4 prioridades activas simultáneamente.";
  } else {
    alertaPrioridades.textContent = "";
  }

  tbody.innerHTML = prioridades.map(p => {
    const ejecutado = actividades
      .filter(a => a.prioridadId === p.id)
      .reduce((sum, a) => sum + a.duracion, 0);

    return `
      <tr>
        <td><strong>${escaparHTML(p.nombre)}</strong></td>
        <td>${p.meta} min</td>
        <td>${ejecutado} min</td>
        <td>
          <button type="button" class="btn-danger" aria-label="Quitar prioridad ${escaparHTML(p.nombre)}" onclick="eliminarPrioridad(${p.id})">Quitar</button>
        </td>
      </tr>
    `;
  }).join("");

  selectPrio.innerHTML = `<option value="">Sin prioridad asociada</option>` +
    prioridades.map(p => `<option value="${p.id}">${escaparHTML(p.nombre)}</option>`).join("");
}
