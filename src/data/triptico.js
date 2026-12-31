export const tripticoScenes = [
  {
    id: "dios-padre",
    title: "Dios Padre",
    startTime: 0,
    endTime: 20,
    zoom: 1.55,
    originX: 0.5,
    originY: 0.16,
    caption: "La escena superior abre el recorrido con la presencia de Dios Padre.",
  },
  {
    id: "nacimiento",
    title: "Nacimiento",
    startTime: 20,
    endTime: 40,
    zoom: 1.7,
    originX: 0.22,
    originY: 0.5,
    caption: "La mirada se acerca a la escena del nacimiento.",
  },
  {
    id: "huida-egipto",
    title: "Huida a Egipto",
    startTime: 40,
    endTime: 60,
    zoom: 1.7,
    originX: 0.78,
    originY: 0.5,
    caption: "La cámara recorre el camino de la Sagrada Familia.",
  },
  {
    id: "bautismo-jordan",
    title: "Bautismo en el Jordán",
    startTime: 60,
    endTime: 80,
    zoom: 1.65,
    originX: 0.5,
    originY: 0.84,
    caption: "La secuencia culmina en el agua del Jordán.",
  },
];

export const triptico = {
  id: "triptico",
  title: "Tríptico del Bautismo",
  description:
    "Una sola imagen de alta resolución, recorrida mediante paneo y zoom sincronizados.",
  imageUrl: "/triptico-preview.svg",
  imageAlt:
    "Composición de prueba del Tríptico del Bautismo con cuatro zonas señaladas.",
  audioUrl: "",
  scenes: tripticoScenes,
};

export default triptico;
