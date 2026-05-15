/** Países con colores de bandera para el gráfico «26» (franjas horizontales) */
const COUNTRIES = [
  { code: "COL", name: "Colombia", colors: ["#fcd116", "#003893", "#ce1126"] },
  { code: "ESP", name: "España", colors: ["#c60b1e", "#ffc400", "#c60b1e"] },
  { code: "MEX", name: "México", colors: ["#006847", "#ffffff", "#ce1126"] },
  { code: "ARG", name: "Argentina", colors: ["#74acdf", "#ffffff", "#74acdf"] },
  { code: "BRA", name: "Brasil", colors: ["#009c3b", "#ffdf00", "#002776"] },
  { code: "FRA", name: "Francia", colors: ["#0055a4", "#ffffff", "#ef4135"] },
  { code: "GER", name: "Alemania", colors: ["#000000", "#dd0000", "#ffce00"] },
  { code: "ITA", name: "Italia", colors: ["#009246", "#ffffff", "#ce2b37"] },
  { code: "POR", name: "Portugal", colors: ["#006600", "#ff0000"] },
  { code: "ENG", name: "Inglaterra", colors: ["#ffffff", "#cf142b"] },
  { code: "USA", name: "Estados Unidos", colors: ["#b22234", "#ffffff", "#3c3b6e"] },
  { code: "URU", name: "Uruguay", colors: ["#ffffff", "#55a3e8", "#ffffff"] },
  { code: "CHI", name: "Chile", colors: ["#ffffff", "#d52b1e", "#ffffff"] },
  { code: "ECU", name: "Ecuador", colors: ["#ffdd00", "#034ea2", "#ef3340"] },
  { code: "PER", name: "Perú", colors: ["#d91023", "#ffffff", "#d91023"] },
  { code: "JPN", name: "Japón", colors: ["#ffffff", "#bc002d"] },
  { code: "KOR", name: "Corea del Sur", colors: ["#ffffff", "#cd2e3a", "#0047a0"] },
  { code: "NED", name: "Países Bajos", colors: ["#ae1c28", "#ffffff", "#21468b"] },
  { code: "BEL", name: "Bélgica", colors: ["#000000", "#ffd90c", "#ef3340"] },
  { code: "CRO", name: "Croacia", colors: ["#ff0000", "#ffffff", "#171796"] },
];

const BG_PRESETS = [
  { id: "teal", name: "Turquesa", color: "#3db8b0" },
  { id: "gold", name: "Dorado", color: "#c9a227", gold: true },
  { id: "azul", name: "Azul cielo", color: "#5eb8e8" },
  { id: "morado", name: "Morado", color: "#8e44ad" },
  { id: "rojo", name: "Rojo", color: "#c0392b" },
  { id: "verde", name: "Verde", color: "#27ae60" },
  { id: "custom", name: "Personalizado", color: null },
];

function getCountryByCode(code) {
  return COUNTRIES.find((c) => c.code === code) || COUNTRIES[0];
}

function darkenHex(hex, amount = 0.22) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  r = Math.max(0, Math.floor(r * (1 - amount)));
  g = Math.max(0, Math.floor(g * (1 - amount)));
  b = Math.max(0, Math.floor(b * (1 - amount)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
