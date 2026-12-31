const stationTitles = [
  "Jesús es condenado a muerte",
  "Jesús carga con la cruz",
  "Jesús cae por primera vez",
  "Jesús se encuentra con su Madre",
  "Simón de Cirene ayuda a Jesús",
  "La Verónica enjuga el rostro de Jesús",
  "Jesús cae por segunda vez",
  "Jesús consuela a las mujeres de Jerusalén",
  "Jesús cae por tercera vez",
  "Jesús es despojado de sus vestiduras",
  "Jesús es clavado en la cruz",
  "Jesús muere en la cruz",
  "Jesús es bajado de la cruz",
  "Jesús es colocado en el sepulcro",
];

export const viacrucis = {
  id: "viacrucis",
  title: "Vía Crucis",
  description:
    "Esqueleto editable de las catorce estaciones para texto, imagen y audio.",
  scenes: stationTitles.map((title, index) => ({
    id: `estacion-${index + 1}`,
    number: index + 1,
    title,
    subtitle: `${index + 1}ª estación`,
    body: "",
    imageUrl: "",
    imageAlt: "",
    audioUrl: "",
  })),
};

export default viacrucis;
