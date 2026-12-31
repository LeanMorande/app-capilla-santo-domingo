const scene = (id, title, subtitle) => ({
  id,
  title,
  subtitle,
  body: "",
  imageUrl: "",
  imageAlt: "",
  audioUrl: "",
});

export const presbiterio = {
  id: "presbiterio",
  title: "El Presbiterio",
  description:
    "Escenas editables para explicar cada espacio del presbiterio y su función.",
  scenes: [
    scene("ingreso", "Ingreso al presbiterio", "Orientación general y lectura del espacio."),
    scene("altar", "El altar", "Centro de la celebración y mesa eucarística."),
    scene("sagrario", "El sagrario", "Lugar de reserva y adoración eucarística."),
    scene("ambon", "El ambón", "Lugar desde el que se proclama la Palabra."),
    scene("sede", "La sede", "Sitio del presidente de la asamblea celebrante."),
    scene("credencia", "La credencia", "Apoyo para los vasos y elementos sagrados."),
    scene("sanctasanctorum", "El conjunto del espacio", "Relación entre altar, Palabra y asamblea."),
  ],
};

export default presbiterio;
