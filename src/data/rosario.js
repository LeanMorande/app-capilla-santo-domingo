const mysteryMoment = (id, title, day) => ({
  id,
  title,
  subtitle: day,
  body: "",
  imageUrl: "",
  imageAlt: "",
  audioUrl: "",
});

const mysteries = [
  {
    id: "gozosos",
    title: "Misterios gozosos",
    day: "Lunes y sábado",
    moments: [
      mysteryMoment("gozoso-1", "La Anunciación", "Primer misterio"),
      mysteryMoment("gozoso-2", "La Visitación", "Segundo misterio"),
      mysteryMoment("gozoso-3", "El nacimiento de Jesús", "Tercer misterio"),
      mysteryMoment("gozoso-4", "La presentación en el templo", "Cuarto misterio"),
      mysteryMoment("gozoso-5", "Jesús perdido y hallado en el templo", "Quinto misterio"),
    ],
  },
  {
    id: "luminosos",
    title: "Misterios luminosos",
    day: "Jueves",
    moments: [
      mysteryMoment("luminoso-1", "El bautismo de Jesús", "Primer misterio"),
      mysteryMoment("luminoso-2", "Las bodas de Caná", "Segundo misterio"),
      mysteryMoment("luminoso-3", "El anuncio del Reino", "Tercer misterio"),
      mysteryMoment("luminoso-4", "La Transfiguración", "Cuarto misterio"),
      mysteryMoment("luminoso-5", "La institución de la Eucaristía", "Quinto misterio"),
    ],
  },
  {
    id: "dolorosos",
    title: "Misterios dolorosos",
    day: "Martes y viernes",
    moments: [
      mysteryMoment("doloroso-1", "La oración en Getsemaní", "Primer misterio"),
      mysteryMoment("doloroso-2", "La flagelación", "Segundo misterio"),
      mysteryMoment("doloroso-3", "La coronación de espinas", "Tercer misterio"),
      mysteryMoment("doloroso-4", "Jesús carga con la cruz", "Cuarto misterio"),
      mysteryMoment("doloroso-5", "La crucifixión y muerte de Jesús", "Quinto misterio"),
    ],
  },
  {
    id: "gloriosos",
    title: "Misterios gloriosos",
    day: "Miércoles y domingo",
    moments: [
      mysteryMoment("glorioso-1", "La Resurrección", "Primer misterio"),
      mysteryMoment("glorioso-2", "La Ascensión", "Segundo misterio"),
      mysteryMoment("glorioso-3", "La venida del Espíritu Santo", "Tercer misterio"),
      mysteryMoment("glorioso-4", "La Asunción de María", "Cuarto misterio"),
      mysteryMoment("glorioso-5", "La coronación de María", "Quinto misterio"),
    ],
  },
];

export const rosario = {
  id: "rosario",
  title: "Rezo del Rosario",
  description:
    "Estructura por conjuntos de misterios y momentos, lista para sumar audio, imagen y texto.",
  mysteries,
  scenes: mysteries.flatMap((mystery) =>
    mystery.moments.map((moment) => ({
      ...moment,
      subtitle: `${mystery.title} · ${moment.subtitle}`,
    }))
  ),
};

export default rosario;
