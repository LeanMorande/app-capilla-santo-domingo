// Agrega slugs aquí para probar un módulo mientras llega su material definitivo.
// Ejemplo temporal: ["bautismo", "triptico"].
export const PREVIEW_ACTIVE_MODULES = [];

const initialStatus = (slug) =>
  PREVIEW_ACTIVE_MODULES.includes(slug) ? "active" : "coming_soon";

export const modules = [
  {
    id: "bautismo",
    slug: "bautismo",
    title: "Sacramento del Bautismo",
    subtitle: "El rito, sus signos y el camino hacia la fuente bautismal.",
    route: "/modulo/bautismo",
    icon: "baptism",
    status: initialStatus("bautismo"),
  },
  {
    id: "presbiterio",
    slug: "presbiterio",
    title: "El Presbiterio",
    subtitle: "Un recorrido por los espacios que acompañan la celebración.",
    route: "/modulo/presbiterio",
    icon: "presbytery",
    status: initialStatus("presbiterio"),
  },
  {
    id: "rosario",
    slug: "rosario",
    title: "Rezo del Rosario",
    subtitle: "Misterios y momentos para acompañar una oración pausada.",
    route: "/modulo/rosario",
    icon: "rosary",
    status: initialStatus("rosario"),
  },
  {
    id: "viacrucis",
    slug: "viacrucis",
    title: "Vía Crucis",
    subtitle: "Las catorce estaciones en un recorrido de contemplación.",
    route: "/modulo/viacrucis",
    icon: "stations",
    status: initialStatus("viacrucis"),
  },
  {
    id: "triptico",
    slug: "triptico",
    title: "Tríptico del Bautismo",
    subtitle: "Una lectura visual y sonora con movimientos sobre la obra.",
    route: "/triptico",
    icon: "triptych",
    status: initialStatus("triptico"),
  },
];

export function getModuleBySlug(slug) {
  return modules.find((module) => module.slug === slug);
}

export function getVisibleModules() {
  return modules.filter((module) => module.status !== "hidden");
}
