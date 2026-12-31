const scene = (id, title, subtitle) => ({
  id,
  title,
  subtitle,
  body: "",
  imageUrl: "",
  imageAlt: "",
  audioUrl: "",
});

export const bautismo = {
  id: "bautismo",
  title: "Sacramento del Bautismo",
  description:
    "Estructura de escenas preparada para incorporar imagen, voz y subtítulos.",
  scenes: [
    scene("bautisterio", "El bautisterio", "El espacio donde comienza el recorrido."),
    scene("acogida", "Acogida en la puerta", "Presentación de la familia y elección del nombre."),
    scene("cruz", "Señal de la cruz", "Primer gesto de acogida cristiana."),
    scene("liturgia-palabra", "Ambón y Liturgia de la Palabra", "Escucha y anuncio de la fe."),
    scene("santos", "Coro de los santos", "La comunidad acompaña con su oración."),
    scene("exorcismo", "Oración de exorcismo", "Petición de libertad y de una vida nueva."),
    scene("oleo", "Unción con óleo de catecúmenos", "Fortaleza para caminar como bautizado."),
    scene("procesion", "Procesión a la pila", "La comunidad se dirige al agua bautismal."),
    scene("agua", "Bendición del agua", "Memoria del agua de la creación y de la Pascua."),
    scene("concha", "Bautismo con la concha", "El agua derramada como signo de nueva vida."),
    scene("crisma", "Santo Crisma", "Unción con el perfume de Cristo."),
    scene("vestidura", "Vestidura blanca", "Signo de la dignidad del nuevo bautizado."),
    scene("cirio", "Cirio pascual", "La luz recibida de la Iglesia."),
    scene("effeta", "Rito del Effetá", "Apertura de los oídos y de la vida a la Palabra."),
    scene("padre-nuestro", "Padre Nuestro", "La oración de la familia cristiana."),
    scene(
      "consagracion-final",
      "Consagración a la Virgen y bendición final",
      "Confianza, envío y despedida de la celebración."
    ),
  ],
};

export default bautismo;
