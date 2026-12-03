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

document.getElementById("form-prioridad").addEventListener("submit", (e) => {
  e.preventDefault();
  if (prioridades.length >= 4) {
    alertaPrioridades.textContent = "Bloqueado: No puedes tener más de 4 prioridades activas.";
    return;
  }

  const nombre = document.getElementById("prio-nombre").value.trim();
  const meta = parseInt(document.getElementById("prio-meta").value, 10);
  if (!nombre || isNaN(meta) || meta <= 0) return;

  prioridades.push({ id: Date.now() + Math.random(), nombre, meta });
  e.target.reset();
  renderizarPrioridades();
});

window.eliminarPrioridad = (id) => {
  if (prioridades.length <= 2) {
    alertaPrioridades.textContent = "Bloqueado: El sistema exige mantener entre 2 y 4 prioridades activas.";
    return;
  }
  prioridades = prioridades.filter(p => p.id !== id);
  renderizarPrioridades();
  renderizarActividades();
};

// 3. ACTIVIDADES, VALIDACIÓN HORARIA Y DETECCIÓN DE COLISIONES
function horaAMinutos(horaStr) {
  const [h, m] = horaStr.split(":").map(Number);
  return h * 60 + m;
}

document.getElementById("form-actividad").addEventListener("submit", (e) => {
  e.preventDefault();
  alertaColision.textContent = "";

  const nombre = document.getElementById("act-nombre").value.trim();
  const fecha = document.getElementById("act-fecha").value;
  const inicio = document.getElementById("act-inicio").value;
  const fin = document.getElementById("act-fin").value;
  const categoria = document.getElementById("act-categoria").value;
  const prioridadId = Number(document.getElementById("act-prioridad").value) || null;

  if (!nombre || !fecha || !inicio || !fin || !categoria) {
    alertaColision.textContent = "Todos los campos obligatorios deben completarse.";
    return;
  }

  const minInicio = horaAMinutos(inicio);
  const minFin = horaAMinutos(fin);

  if (minFin <= minInicio) {
    alertaColision.textContent = "Coherencia temporal: La hora final debe ser posterior a la hora inicial.";
    return;
  }

  const hayColision = actividades.some(a =>
    a.fecha === fecha && (minInicio < a.minFin && minFin > a.minInicio)
  );

  if (hayColision) {
    alertaColision.textContent = "Cruce de horario detectado: Ya existe una actividad programada en ese rango.";
    return;
  }

  actividades.push({
    id: Date.now() + Math.random(),
    nombre,
    fecha,
    inicio,
    fin,
    minInicio,
    minFin,
    duracion: minFin - minInicio,
    categoria,
    prioridadId,
    decision: "Mantener",
    metaReduccion: ""
  });

  e.target.reset();
  renderizarPrioridades();
  renderizarActividades();
  if (!document.getElementById("contenedor-balance").classList.contains("oculto")) {
    generarBalanceSemanal();
  }
});

// 4. AUDITORÍA Y META DE REDUCCIÓN
function renderizarActividades() {
  const tbody = document.getElementById("tabla-actividades");
  tbody.innerHTML = actividades.map(a => {
    const prio = prioridades.find(p => p.id === a.prioridadId);
    const selectId = `decision-act-${a.id}`;
    const inputMetaId = `meta-act-${a.id}`;
    const inputMeta = a.decision === "Reducir"
      ? `<label for="${inputMetaId}" class="sr-only">Meta en minutos para reducir ${escaparHTML(a.nombre)}</label>
         <input type="number" id="${inputMetaId}" class="meta-reducir" placeholder="Meta min" min="1" value="${escaparHTML(a.metaReduccion)}" onchange="actualizarMeta(${a.id}, this.value)" required>`
      : "";

    return `
      <tr>
        <td>${escaparHTML(a.fecha)}<br><small>${escaparHTML(a.inicio)} - ${escaparHTML(a.fin)}</small></td>
        <td>${escaparHTML(a.nombre)}</td>
        <td>${escaparHTML(a.categoria)}</td>
        <td>${prio ? escaparHTML(prio.nombre) : "—"}</td>
        <td>${a.duracion} min</td>
        <td>
          <div class="decision-wrapper">
            <label for="${selectId}" class="sr-only">Decisión para ${escaparHTML(a.nombre)}</label>
            <select id="${selectId}" onchange="cambiarDecision(${a.id}, this.value)">
              <option value="Mantener" ${a.decision === "Mantener" ? "selected" : ""}>Mantener</option>
              <option value="Reducir" ${a.decision === "Reducir" ? "selected" : ""}>Reducir</option>
              <option value="Eliminar" ${a.decision === "Eliminar" ? "selected" : ""}>Eliminar</option>
            </select>
            ${inputMeta}
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

window.cambiarDecision = (id, valor) => {
  const act = actividades.find(a => a.id === id);
  if (act) {
    act.decision = valor;
    if (valor !== "Reducir") act.metaReduccion = "";
    renderizarActividades();
  }
};

window.actualizarMeta = (id, valor) => {
  const act = actividades.find(a => a.id === id);
  if (act) act.metaReduccion = valor;
};

// 5. BOTÓN DE BALANCE SEMANAL
document.getElementById("btn-ver-balance").addEventListener("click", (e) => {
  const contenedor = document.getElementById("contenedor-balance");
  const estaOculto = contenedor.classList.toggle("oculto");
  e.currentTarget.setAttribute("aria-expanded", String(!estaOculto));

  if (!estaOculto) {
    generarBalanceSemanal();
  }
});

function generarBalanceSemanal() {
  const categorias = {};
  actividades.forEach(a => {
    categorias[a.categoria] = (categorias[a.categoria] || 0) + a.duracion;
  });

  const divCat = document.getElementById("resumen-categorias");
  divCat.innerHTML = Object.keys(categorias).length
    ? Object.entries(categorias).map(([cat, min]) => `
        <div class="resumen-box">
          <span>${escaparHTML(cat)}</span>
          <strong>${min} min</strong>
        </div>
      `).join("")
    : "<p>Aún no hay actividades registradas en la semana.</p>";

  const tbodyBalance = document.getElementById("tabla-balance");
  tbodyBalance.innerHTML = prioridades.map(p => {
    const ejecutado = actividades
      .filter(a => a.prioridadId === p.id)
      .reduce((sum, a) => sum + a.duracion, 0);
    const diff = ejecutado - p.meta;
    const estado = ejecutado >= p.meta ? "Cumplida" : "Pendiente";

    return `
      <tr>
        <td><strong>${escaparHTML(p.nombre)}</strong></td>
        <td>${p.meta} min</td>
        <td>${ejecutado} min</td>
        <td>${diff >= 0 ? `+${diff}` : diff} min</td>
        <td>${estado}</td>
      </tr>
    `;
  }).join("");
}

// Inicialización
actualizarPresupuesto();
renderizarPrioridades();
