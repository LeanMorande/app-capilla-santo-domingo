export const appDefaults = {
  title: "Capilla de Santo Domingo",
  description:
    "Guía audiovisual accesible para recorrer los espacios y celebraciones de la capilla.",
  feedback: {
    countdownSeconds: 7,
    farewellTitle: "Gracias por acompañarnos",
    farewellText:
      "Que este recorrido te invite a volver, compartir y vivir con serenidad la experiencia de la Capilla de Santo Domingo.",
  },
};

export function buildDefaults() {
  return {
    ...appDefaults,
    feedback: { ...appDefaults.feedback },
  };
}
