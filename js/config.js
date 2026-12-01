/* =========================================================
   CONFIGURACIÓN DEL SITIO — edita aquí sin tocar el resto
   ========================================================= */
window.SITE = {
  // Contacto
  whatsapp: "5939541929",            // ⚠️ REVISAR: formato 593 + 9 dígitos (ej. 593987654321)
  whatsappMsg: "Hola Rotsy, vi la página del terreno en Puembo (Abdón Moya) y quiero más información.",
  instagram: "rotsy.realestate",

  // Datos del terreno
  area: "4.330 m²",
  price: "USD 692.800",                          // ej. "USD 350.000" — vacío muestra "Consultar"
  address: "Calle Abdón Moya, Mangahuantag, Puembo — Quito",
  lat: -0.172685,
  lng: -78.367074,
  mapsLink: "https://maps.app.goo.gl/WTFD2njvZQn9VS4d9",

  // Videos (archivos en /video o enlaces de YouTube "https://www.youtube.com/embed/ID")
  videos: [
    { title: "Recorrido promocional", src: "video/promo-1.mp4", poster: "video/promo-1.jpg", tag: "Promo" },
    { title: "Terreno Abdón Moya", src: "video/promo-2.mp4", poster: "video/promo-2.jpg", tag: "Promo" },
    { title: "Vista desde el dron", src: "video/dron-vista.mp4", poster: "video/dron-vista.jpg", tag: "Dron", wide: true, muted: true },
    { title: "Video informativo", src: "", poster: "", tag: "Próximamente" } // pon aquí el informativo cuando esté editado
  ],

  // Formulario: URL del Google Apps Script (ver README). Vacío = solo se guarda en el navegador + WhatsApp
  leadEndpoint: "",

  // MAPOG (opcional): si creas un mapa en mapog.com, pega aquí su enlace para incrustarlo
  mapogEmbed: ""
};
