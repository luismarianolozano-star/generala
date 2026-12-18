import { CATEGORIAS_GENERALA, calcularPuntajeCategoria } from "./reglasGenerala.js";

export function crearPartidaGenerala({ jugadoresLobby }) {
  const crearPlanillaVacia = () => {
    const p = {};
    CATEGORIAS_GENERALA.forEach((c) => (p[c.id] = null)); // null = libre, número = anotado/tachado
    return p;
  };

  const estado = {
    jugadores: jugadoresLobby.map((j) => ({
      id: j.id,
      nombre: j.nombre,
      avatar: j.avatar,
      planilla: crearPlanillaVacia(),
      total: 0
    })),
    turnoActual: 0,
    tirosRestantes: 3,
    dados:Array.of(1, 2, 3, 4, 5),
    dadosGuardados: [false, false, false, false, false],
    ultimoAviso: "",
    fraseVoz: "",
    ganadorServida: null
  };

  function iniciarTurno() {
    estado.tirosRestantes = 3;
    estado.dadosGuardados = [false, false, false, false, false];
    const jug = estado.jugadores[estado.turnoActual];
    estado.ultimoAviso = `Turno de ${jug.nombre} (3 tiros disponibles)`;
  }

  function tirarDados(playerId) {
    const jug = estado.jugadores[estado.turnoActual];
    if (!jug || jug.id !== playerId || estado.tirosRestantes <= 0) return false;

    const esPrimerTiro = estado.tirosRestantes === 3;
    for (let i = 0; i < 5; i++) {
      if (esPrimerTiro || !estado.dadosGuardados[i]) {
        estado.dados[i] = Math.floor(Math.random() * 6) + 1;
      }
    }
    estado.tirosRestantes -= 1;
    estado.fraseVoz = "";

    // Chequear Generala Servida automática
    const esServida = estado.tirosRestantes === 2;
    if (esServida && calcularPuntajeCategoria(estado.dados, "generala", true) === 50) {
      estado.ganadorServida = jug;
      estado.ultimoAviso = `🎲 ¡GENERALA SERVIDA DE ${jug.nombre.toUpperCase()}!`;
      estado.fraseVoz = `¡Generala servida! Ganó ${jug.nombre} automáticamente`;
      return true;
    }

    estado.ultimoAviso = `${jug.nombre} tiró los dados (quedan ${estado.tirosRestantes} ${estado.tirosRestantes === 1 ? "tiro" : "tiros"})`;
    return true;
  }

  function alternarDadoGuardado(playerId, indice) {
    const jug = estado.jugadores[estado.turnoActual];
    // Solo puede guardar dados si ya hizo al menos 1 tiro y le quedan tiros
    if (!jug || jug.id !== playerId || estado.tirosRestantes === 3 || estado.tirosRestantes === 0) return false;
    estado.dadosGuardados[indice] = !estado.dadosGuardados[indice];
    estado.fraseVoz = "";
    return true;
  }

  function anotarPuntaje(playerId, categoriaId) {
    const jug = estado.jugadores[estado.turnoActual];
    if (!jug || jug.id !== playerId || estado.tirosRestantes === 3) return false;
    if (jug.planilla[categoriaId] !== null) return false; // Ya estaba anotado o tachado

    const esServida = estado.tirosRestantes === 2;
    let puntos = calcularPuntajeCategoria(estado.dados, categoriaId, esServida);

    // Si elige Doble Generala sin tener Generala previa, la tacha en 0 pts
    if (categoriaId === "doble" && (jug.planilla["generala"] === null || jug.planilla["generala"] === 0)) {
      puntos = 0;
    }

    jug.planilla[categoriaId] = puntos;

    // Recalcular total del jugador
    jug.total = Object.values(jug.planilla).reduce((acc, v) => acc + (v || 0), 0);

    const catObj = CATEGORIAS_GENERALA.find((c) => c.id === categoriaId);
    if (puntos > 0) {
      estado.ultimoAviso = `${jug.nombre} anotó ${puntos} pts en ${catObj.nombre}`;
      estado.fraseVoz = `${puntos} puntos en ${catObj.nombre} para ${jug.nombre}`;
    } else {
      estado.ultimoAviso = `${jug.nombre} se tachó ${catObj.nombre} (0 pts)`;
      estado.fraseVoz = `${jug.nombre} se tachó ${catObj.nombre}`;
    }

    // Pasar al siguiente jugador
    estado.turnoActual = (estado.turnoActual + 1) % estado.jugadores.length;
    iniciarTurno();
    return true;
  }

  function procesarAccion(playerId, accion) {
    if (accion.tipo === "TIRAR_DADOS") return tirarDados(playerId);
    if (accion.tipo === "GUARDAR_DADO") return alternarDadoGuardado(playerId, accion.indice);
    if (accion.tipo === "ANOTAR") return anotarPuntaje(playerId, accion.categoriaId);
    if (accion.tipo === "REVANCHA") {
      estado.jugadores.forEach((j) => {
        j.planilla = crearPlanillaVacia();
        j.total = 0;
      });
      estado.ganadorServida = null;
      estado.turnoActual = 0;
      iniciarTurno();
      estado.fraseVoz = "Nueva partida de Generala";
      return true;
    }
    return false;
  }

  function obtenerEstadoParaJugador(playerId) {
    const jugTurno = estado.jugadores[estado.turnoActual];
    const esSuTurno = jugTurno?.id === playerId;
    const esServida = estado.tirosRestantes === 2;

    // Calcular vista previa de puntos posibles para iluminar la planilla del jugador actual
    const sugerencias = {};
    if (esSuTurno && estado.tirosRestantes < 3) {
      CATEGORIAS_GENERALA.forEach((c) => {
        if (jugTurno.planilla[c.id] === null) {
          if (c.id === "doble" && (jugTurno.planilla["generala"] === null || jugTurno.planilla["generala"] === 0)) {
            sugerencias[c.id] = 0; // Disponible para tachar
          } else {
            sugerencias[c.id] = calcularPuntajeCategoria(estado.dados, c.id, esServida);
          }
        }
      });
    }

    // Chequear fin de partida (cuando todos llenaron las 11 filas)
    const partidaTerminada =
      estado.ganadorServida !== null ||
      estado.jugadores.every((j) => Object.values(j.planilla).every((v) => v !== null));

    const ganador = estado.ganadorServida
      ? estado.ganadorServida
      : partidaTerminada
      ? [...estado.jugadores].sort((a, b) => b.total - a.total)[0]
      : null;

    return {
      categorias: CATEGORIAS_GENERALA,
      jugadores: estado.jugadores,
      turnoId: jugTurno?.id,
      tirosRestantes: estado.tirosRestantes,
      dados: estado.dados,
      dadosGuardados: estado.dadosGuardados,
      sugerencias,
      ultimoAviso: estado.ultimoAviso,
      fraseVoz: estado.fraseVoz ? `${estado.fraseVoz} #${Date.now()}` : "",
      ganador
    };
  }

  iniciarTurno();

  return {
    procesarAccion,
    obtenerEstadoParaJugador
  };
}
