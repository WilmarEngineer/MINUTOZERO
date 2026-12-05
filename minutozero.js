const MINUTOS_DIA = 1440;

let perfilUsuario = {
  nombre: "",
  rol: "",
  metaGeneral: ""
};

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
const alertaAuditoria = document.getElementById("alerta-auditoria");
const alertaPresupuesto = document.getElementById("alerta-presupuesto");

let ultimoSuenoValido = inputSueno.value;

const filtroFecha = document.getElementById("filtro-fecha");
const filtroCategoria = document.getElementById("filtro-categoria");
const filtroPrioridad = document.getElementById("filtro-prioridad");
const botonTema = document.getElementById("btn-tema");

// 0. CAMBIO ENTRE TEMA CLARO Y OSCURO
function aplicarTema(tema) {
  const temaClaro = tema === "claro";
  document.body.classList.toggle("tema-claro", temaClaro);
  botonTema.textContent = temaClaro ? "Usar tema oscuro" : "Usar tema claro";
  botonTema.setAttribute("aria-pressed", String(temaClaro));
}

const temaGuardado = localStorage.getItem("temaMinutoZero") || "oscuro";
aplicarTema(temaGuardado);

botonTema.addEventListener("click", () => {
  const nuevoTema = document.body.classList.contains("tema-claro")
    ? "oscuro"
    : "claro";

  localStorage.setItem("temaMinutoZero", nuevoTema);
  aplicarTema(nuevoTema);
});

function escaparHTML(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// 1A. CONFIGURACIÓN INICIAL DEL PERFIL DE USUARIO (MÓDULO 1)
document.getElementById("form-perfil").addEventListener("submit", (e) => {
  e.preventDefault();
  const nombre = document.getElementById("perfil-nombre").value.trim();
  const rol = document.getElementById("perfil-rol").value;
  const metaGeneral = document.getElementById("perfil-meta").value.trim();

  const estadoPerfil = document.getElementById("estado-perfil");

  if (!nombre || !rol || !metaGeneral) {
    estadoPerfil.textContent = "Completa todos los campos del perfil.";
    return;
  }

  if (nombre.length > 60 || metaGeneral.length > 120) {
    estadoPerfil.textContent = "El nombre admite hasta 60 caracteres y la meta hasta 120.";
    return;
  }

  perfilUsuario = { nombre, rol, metaGeneral };

  document.getElementById("estado-perfil").textContent =
    `Perfil activo: ${nombre} (${rol}) — Meta semanal: "${metaGeneral}".`;
  document.getElementById("saludo-perfil").textContent =
    `Usuario: ${nombre} | Rol: ${rol} | Enfoque semanal: ${metaGeneral}`;
});

// 1B. CÁLCULO DE PRESUPUESTO DIARIO (1.440 MIN)
function actualizarPresupuesto() {
  const minSueno = (parseFloat(inputSueno.value) || 0) * 60;
  const minCompromisos = compromisos.reduce((acc, item) => acc + item.minutos, 0);
  const disponibles = MINUTOS_DIA - minSueno - minCompromisos;

  spanDisponibles.textContent = `${disponibles} min`;
  spanDisponibles.style.color = disponibles < 0 ? "#f87171" : "var(--success)";
  alertaPresupuesto.textContent = disponibles < 0
    ? "El presupuesto supera los 1.440 minutos diarios. Ajusta las horas de sueño o los compromisos."
    : "";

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

  const minSueno = (parseFloat(inputSueno.value) || 0) * 60;
  const minCompromisos = compromisos.reduce((acc, item) => acc + item.minutos, 0);

  if (minSueno + minCompromisos + minutos > MINUTOS_DIA) {
    alertaPresupuesto.textContent = "No se puede agregar el compromiso: se superarían los 1.440 minutos diarios.";
    return;
  }

  alertaPresupuesto.textContent = "";
  compromisos.push({ id: Date.now() + Math.random(), nombre, minutos });
  e.target.reset();
  actualizarPresupuesto();
});

window.eliminarCompromiso = (id) => {
  compromisos = compromisos.filter(c => c.id !== id);
  alertaPresupuesto.textContent = "";
  actualizarPresupuesto();
};

inputSueno.addEventListener("change", () => {
  const horas = Number(inputSueno.value);
  const minCompromisos = compromisos.reduce((acc, item) => acc + item.minutos, 0);

  if (!Number.isFinite(horas) || horas < 0 || horas > 24 ||
      (horas * 60) + minCompromisos > MINUTOS_DIA) {
    alertaPresupuesto.textContent = "Ese valor supera el presupuesto diario de 1.440 minutos o no es válido.";
    inputSueno.value = ultimoSuenoValido;
    actualizarPresupuesto();
    return;
  }

  ultimoSuenoValido = inputSueno.value;
  alertaPresupuesto.textContent = "";
  actualizarPresupuesto();
});

// 2. GESTIÓN DE PRIORIDADES (MÍNIMO 2, MÁXIMO 4)
function renderizarPrioridades() {
  const tbody = document.getElementById("tabla-prioridades");
  const selectPrio = document.getElementById("act-prioridad");
  const valorFiltroActual = filtroPrioridad.value;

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

  const opcionesPrio = prioridades
    .map(p => `<option value="${p.id}">${escaparHTML(p.nombre)}</option>`)
    .join("");

  selectPrio.innerHTML = `<option value="">Sin prioridad asociada</option>` + opcionesPrio;

  filtroPrioridad.innerHTML =
    `<option value="">Todas las prioridades</option>` +
    `<option value="sin-prioridad">Sin prioridad asociada</option>` +
    opcionesPrio;
  filtroPrioridad.value = valorFiltroActual;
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

  const nombreExiste = prioridades.some(p =>
    p.nombre.toLowerCase() === nombre.toLowerCase()
  );

  if (nombreExiste) {
    alertaPrioridades.textContent = "Ya existe una prioridad con ese nombre.";
    return;
  }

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

  actividades.forEach(a => {
    if (a.prioridadId === id) a.prioridadId = null;
  });

  if (filtroPrioridad.value === String(id)) {
    filtroPrioridad.value = "";
  }

  renderizarPrioridades();
  renderizarAgenda();
  renderizarResumenCategoriasM4();
  renderizarActividades();
};

// 3. ACTIVIDADES, VALIDACIÓN HORARIA, COLISIONES Y VISTA DE AGENDA (MÓDULO 3)
function horaAMinutos(horaStr) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(horaStr)) {
    return NaN;
  }

  const [h, m] = horaStr.split(":").map(Number);
  return h * 60 + m;
}

function renderizarAgenda() {
  const contenedorAgenda = document.getElementById("vista-agenda");
  const contadorAgenda = document.getElementById("contador-agenda");
  contadorAgenda.textContent = `${actividades.length} bloques registrados`;

  if (!actividades.length) {
    contenedorAgenda.innerHTML = `<p class="texto-vacio">No hay bloques programados en la agenda.</p>`;
    return;
  }

  const porFecha = {};
  actividades.forEach(a => {
    if (!porFecha[a.fecha]) porFecha[a.fecha] = [];
    porFecha[a.fecha].push(a);
  });

  const fechasOrdenadas = Object.keys(porFecha).sort();
  contenedorAgenda.innerHTML = fechasOrdenadas.map(fecha => {
    const bloquesDia = porFecha[fecha]
      .slice()
      .sort((a, b) => a.minInicio - b.minInicio)
      .map(b => {
        const prio = prioridades.find(p => p.id === b.prioridadId);
        return `
          <li class="agenda-bloque-item">
            <span class="agenda-bloque-hora">${escaparHTML(b.inicio)} - ${escaparHTML(b.fin)} (${b.duracion} min)</span>
            <strong>${escaparHTML(b.nombre)}</strong>
            <span class="agenda-bloque-meta">${escaparHTML(b.categoria)} • ${prio ? escaparHTML(prio.nombre) : "Sin prioridad"}</span>
          </li>
        `;
      }).join("");

    return `
      <article class="agenda-dia-card">
        <h4 class="agenda-dia-titulo">Fecha: ${escaparHTML(fecha)}</h4>
        <ul class="agenda-lista-bloques">${bloquesDia}</ul>
      </article>
    `;
  }).join("");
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

  if (Number.isNaN(minInicio) || Number.isNaN(minFin)) {
    alertaColision.textContent = "Ingresa una hora de inicio y finalización válida.";
    document.getElementById("act-inicio").focus();
    return;
  }

  if (minFin <= minInicio) {
    alertaColision.textContent = "Coherencia temporal: La hora final debe ser posterior a la hora inicial.";
    document.getElementById("act-fin").focus();
    return;
  }

  const hayColision = actividades.some(a =>
    a.fecha === fecha && (minInicio < a.minFin && minFin > a.minInicio)
  );

  if (hayColision) {
    alertaColision.textContent = "Cruce de horario detectado: Ya existe una actividad programada en ese rango.";
    document.getElementById("act-inicio").focus();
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
    metaReduccion: "",
    metaConfirmada: false
  });

  e.target.reset();
  renderizarPrioridades();
  renderizarAgenda();
  renderizarResumenCategoriasM4();
  renderizarActividades();

  if (!document.getElementById("contenedor-balance").classList.contains("oculto")) {
    generarBalanceSemanal();
  }
});

// 4. AUDITORÍA SEMANAL, TABLERO DE CATEGORÍAS, FILTROS Y REGLA 6
function construirHtmlResumenCategorias() {
  const categoriasBase = ["Académico", "Laboral", "Personal", "Ocio / Distracción"];
  const totales = {};
  categoriasBase.forEach(c => { totales[c] = 0; });

  actividades.forEach(a => {
    totales[a.categoria] = (totales[a.categoria] || 0) + a.duracion;
  });

  return Object.entries(totales).map(([cat, min]) => `
    <div class="resumen-box">
      <span>${escaparHTML(cat)}</span>
      <strong>${min} min</strong>
    </div>
  `).join("");
}

function renderizarResumenCategoriasM4() {
  const contenedorM4 = document.getElementById("resumen-categorias-m4");
  contenedorM4.innerHTML = construirHtmlResumenCategorias();
}

function obtenerActividadesFiltradas() {
  const fFecha = filtroFecha.value;
  const fCat = filtroCategoria.value;
  const fPrio = filtroPrioridad.value;

  return actividades.filter(a => {
    const coincideFecha = !fFecha || a.fecha === fFecha;
    const coincideCat = !fCat || a.categoria === fCat;
    const coincidePrio =
      !fPrio ||
      (fPrio === "sin-prioridad" && !a.prioridadId) ||
      String(a.prioridadId) === fPrio;

    return coincideFecha && coincideCat && coincidePrio;
  });
}

function renderizarActividades() {
  const tbody = document.getElementById("tabla-actividades");
  const filtradas = obtenerActividadesFiltradas();
  document.getElementById("contador-actividades").textContent =
    `${filtradas.length} de ${actividades.length} actividades encontradas`;

  if (!filtradas.length) {
    const mensaje = actividades.length
      ? "No hay actividades que coincidan con los filtros seleccionados."
      : "Aún no hay actividades registradas.";
    tbody.innerHTML = `<tr><td colspan="6" class="texto-vacio">${mensaje}</td></tr>`;
    return;
  }

  tbody.innerHTML = filtradas.map(a => {
    const prio = prioridades.find(p => p.id === a.prioridadId);
    const selectId = `decision-act-${a.id}`;
    const inputMetaId = `meta-act-${a.id}`;

    const estadoMeta = a.metaConfirmada && a.metaReduccion
      ? `<span class="badge-meta-guardada">Meta: ${escaparHTML(a.metaReduccion)} min</span>`
      : "";

    const formReduccion = a.decision === "Reducir"
      ? `<form class="form-reduccion-inline" onsubmit="guardarMetaReduccion(event, ${a.id})">
           <label for="${inputMetaId}" class="sr-only">Meta en minutos para reducir ${escaparHTML(a.nombre)}</label>
           <input type="number" id="${inputMetaId}" class="meta-reducir" placeholder="Meta min" min="1" max="${a.duracion - 1 > 0 ? a.duracion - 1 : a.duracion}" value="${escaparHTML(a.metaReduccion)}" required>
           <button type="submit" class="btn-guardar-meta">Guardar</button>
           ${estadoMeta}
         </form>`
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
            ${formReduccion}
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

window.cambiarDecision = (id, valor) => {
  const act = actividades.find(a => a.id === id);
  if (!act) return;

  alertaAuditoria.textContent = "";

  if (valor === "Reducir" && act.duracion <= 1) {
    alertaAuditoria.textContent = "No es posible reducir esta actividad: su duración debe ser de al menos 2 minutos.";
    renderizarActividades();
    return;
  }

  act.decision = valor;
  if (valor !== "Reducir") {
    act.metaReduccion = "";
    act.metaConfirmada = false;
  } else {
    alertaAuditoria.textContent = `Define una meta de reducción en minutos y pulsa "Guardar" para "${act.nombre}".`;
  }
  renderizarActividades();
};

window.guardarMetaReduccion = (event, id) => {
  event.preventDefault();
  const act = actividades.find(a => a.id === id);
  if (!act) return;

  const inputEl = document.getElementById(`meta-act-${id}`);
  const valor = parseInt(inputEl.value, 10);

  if (isNaN(valor) || valor <= 0 || valor >= act.duracion) {
    alertaAuditoria.textContent = `La meta debe ser mayor a 0 y menor que la duración original (${act.duracion} min).`;
    inputEl.focus();
    return;
  }

  act.metaReduccion = String(valor);
  act.metaConfirmada = true;
  alertaAuditoria.textContent = `Meta de reducción guardada para "${act.nombre}": ${valor} min.`;
  renderizarActividades();
};

filtroFecha.addEventListener("change", renderizarActividades);
filtroCategoria.addEventListener("change", renderizarActividades);
filtroPrioridad.addEventListener("change", renderizarActividades);

document.getElementById("btn-limpiar-filtros").addEventListener("click", () => {
  filtroFecha.value = "";
  filtroCategoria.value = "";
  filtroPrioridad.value = "";
  renderizarActividades();
});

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
  const divCat = document.getElementById("resumen-categorias");
  divCat.innerHTML = construirHtmlResumenCategorias();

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
renderizarAgenda();
renderizarResumenCategoriasM4();
renderizarActividades();
