export const CATEGORIAS_GENERALA = [
  { id: "1", nombre: "Al 1" },
  { id: "2", nombre: "Al 2" },
  { id: "3", nombre: "Al 3" },
  { id: "4", nombre: "Al 4" },
  { id: "5", nombre: "Al 5" },
  { id: "6", nombre: "Al 6" },
  { id: "escalera", nombre: "Escalera" },
  { id: "full", nombre: "Full" },
  { id: "poker", nombre: "Poker" },
  { id: "generala", nombre: "Generala" },
  { id: "doble", nombre: "Doble Generala" }
];

// Devuelve el puntaje exacto que darían estos 5 dados en una categoría determinada
export function calcularPuntajeCategoria(dados, categoriaId, esServida) {
  if (!dados || dados.length !== 5) return 0;

  const conteo = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  dados.forEach((d) => (conteo[d] += 1));
  const cantidades = Object.values(conteo).filter((c) => c > 0).sort((a, b) => b - a);
  const ordenados = [...dados].sort((a, b) => a - b).join("");

  // Números del 1 al 6
  if (["1", "2", "3", "4", "5", "6"].includes(categoriaId)) {
    const num = Number(categoriaId);
    return conteo[num] * num;
  }

  const bonusServida = esServida ? 5 : 0;

  if (categoriaId === "escalera") {
    // 1-2-3-4-5, 2-3-4-5-6 o 3-4-5-6-1 (13456)
    const esEsc = ordenados === "12345" || ordenados === "23456" || ordenados === "13456";
    return esEsc ? 20 + bonusServida : 0;
  }

  if (categoriaId === "full") {
    const esFull = cantidades[0] === 3 && cantidades[1] === 2;
    return esFull ? 30 + bonusServida : 0;
  }

  if (categoriaId === "poker") {
    const esPoker = cantidades[0] >= 4;
    return esPoker ? 40 + bonusServida : 0;
  }

  if (categoriaId === "generala") {
    const esGen = cantidades[0] === 5;
    return esGen ? 50 : 0; // Si es servida gana el partido directo en partidaGenerala.js
  }

  if (categoriaId === "doble") {
    const esGen = cantidades[0] === 5;
    return esGen ? 100 : 0;
  }

  return 0;
}
