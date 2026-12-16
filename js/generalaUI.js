import { sonidos } from "./sonidos.js";

// Posiciones (1..9 en grilla 3x3) de los puntos de cada cara del dado
const CARAS_DADO = {
  1: Array.of(5),
  2: Array.of(1, 9),
  3: Array.of(1, 5, 9),
  4: Array.of(1, 3, 7, 9),
  5: Array.of(1, 3, 5, 7, 9),
  6: Array.of(1, 3, 4, 6, 7, 9)
};

export function crearGeneralaUI({ onAccion }) {
  const $ = (id) => document.getElementById(id);
  let ultimaFrase = "";
  let tirosPrevios = 3;

  $("btn-voz").onclick = () => {
    const mudo = sonidos.alternarSilencio();
    $("btn-voz").textContent = mudo ? "🔇 Mudo" : "🔊 Voz";
  };

  $("btn-tirar-dados").onclick = () => {
    sonidos.tirarCarta();
    onAccion({ tipo: "TIRAR_DADOS" });
  };

  $("btn-revancha").onclick = () => onAccion({ tipo: "REVANCHA" });

  function dibujarDadoHTML(valor, guardado, animar) {
    const activos = CARAS_DADO[valor] || Array.of(5);
    let celdas = "";
    for (let pos = 1; pos <= 9; pos++) {
      if (activos.includes(pos)) {
        const esRojo = valor === 1 || valor === 4;
        celdas += `<span class="punto-dado ${esRojo ? "rojo" : ""}"></span>`;
      } else {
        celdas += `<span></span>`;
      }
    }
    return `<div class="dado ${guardado ? "guardado" : ""} ${animar ? "animar" : ""}">${celdas}</div>`;
  }

  function renderizar(estado, miId, soyHost) {
    const esMiTurno = estado.turnoId === miId;
    const jugTurno = estado.jugadores.find((j) => j.id === estado.turnoId);

    if (estado.fraseVoz && estado.fraseVoz !== ultimaFrase) {
      ultimaFrase = estado.fraseVoz;
      sonidos.hablar(estado.fraseVoz);
    }

    $("lbl-turno-gen").textContent = esMiTurno ? "🟢 TU TURNO" : `Turno de ${jugTurno?.nombre || ""}`;
    $("aviso-gen").textContent = estado.ultimoAviso;

    // 1. Dados
    const huboTiroNuevo = estado.tirosRestantes < tirosPrevios;
    tirosPrevios = estado.tirosRestantes;

    const zonaDados = $("zona-dados");
    zonaDados.innerHTML = estado.dados
      .map((val, idx) => dibujarDadoHTML(val, estado.dadosGuardados[idx], huboTiroNuevo && !estado.dadosGuardados[idx]))
      .join("");

    if (esMiTurno && estado.tirosRestantes < 3 && estado.tirosRestantes > 0) {
      zonaDados.querySelectorAll(".dado").forEach((el, idx) => {
        el.onclick = () => {
          sonidos.seleccionar();
          onAccion({ tipo: "GUARDAR_DADO", indice: idx });
        };
      });
    }

    const btnTirar = $("btn-tirar-dados");
    btnTirar.disabled = !esMiTurno || estado.tirosRestantes <= 0;
    btnTirar.textContent = esMiTurno
      ? estado.tirosRestantes > 0
        ? `🎲 Tirar Dados (${estado.tirosRestantes} ${estado.tirosRestantes === 1 ? "tiro" : "tiros"})`
        : "👇 Elegí dónde anotar en la planilla"
      : `Esperando a ${jugTurno?.nombre}...`;

    // 2. Planilla de puntos
    const headers = `<tr><th>Categoría</th>${estado.jugadores.map((j) => `<th>${j.nombre}</th>`).join("")}</tr>`;

    const filas = estado.categorias
      .map((cat) => {
        const celdas = estado.jugadores
          .map((j) => {
            const val = j.planilla[cat.id];
            if (val !== null) {
              return val === 0 ? `<td class="celda-tachada">X</td>` : `<td><strong>${val}</strong></td>`;
            }
            if (j.id === miId && esMiTurno && estado.tirosRestantes < 3 && estado.sugerencias[cat.id] !== undefined && estado.sugerencias[cat.id] !== null) {
              const ptsPosibles = estado.sugerencias[cat.id];
              const texto = ptsPosibles > 0 ? `+${ptsPosibles}` : "Tachar (0)";
              return `<td class="celda-sugerida ${ptsPosibles === 0 ? "cero" : ""}" data-cat="${cat.id}">${texto}</td>`;
            }
            return `<td>—</td>`;
          })
          .join("");
        return `<tr><td>${cat.nombre}</td>${celdas}</tr>`;
      })
      .join("");

    const filaTotal = `<tr class="fila-total"><td>TOTAL</td>${estado.jugadores.map((j) => `<td>${j.total}</td>`).join("")}</tr>`;

    const tabla = $("tabla-generala");
    tabla.innerHTML = headers + filas + filaTotal;

    tabla.querySelectorAll(".celda-sugerida").forEach((celda) => {
      celda.onclick = () => {
        sonidos.seleccionar();
        onAccion({ tipo: "ANOTAR", categoriaId: celda.dataset.cat });
      };
    });

    // 3. Victoria
    if (estado.ganador) {
      sonidos.victoria();
      $("modal-victoria").classList.remove("oculto");
      $("titulo-victoria").textContent = `🏆 ¡GANÓ ${estado.ganador.nombre.toUpperCase()}!`;
      $("detalle-victoria").textContent = `Puntaje final: ${estado.ganador.total} puntos`;
      $("btn-revancha").classList.toggle("oculto", !soyHost);
    } else {
      $("modal-victoria").classList.add("oculto");
    }
  }

  return { renderizar };
}
