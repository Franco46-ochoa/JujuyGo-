// Registro de salidas cargadas y verificadas a mano por Franco (decisión D-01).
// Arranca vacío: hoy no hay en el código ninguna entrada que se pueda probar
// como manual. Cada entrada exige:
//   id: 'man-…' (único),
//   origen / destino: slug de parada RN9 o referencia de ciudad del dataset,
//   hora: 'HH:MM' de la salida verificada en el origen,
//   empresa: nombre visible,
//   frecuencia: código 1..5 del dataset (ver FRECUENCIA_TEXTOS en fuente.js),
//   verificado_por: quién lo comprobó,
//   fecha_verificacion: 'YYYY-MM-DD',
//   evidencia: de dónde salió el dato (boletería, cartel, foto, llamada).
// Opcionales:
//   llegada: 'HH:MM' si se verificó también la llegada,
//   servicio: tipo de servicio si consta ('Local', 'Rápido', …),
//   destino_final: nombre si el servicio sigue más allá del destino,
//   reemplaza: 'hq-…' si la entrada gana sobre un registro del dataset
//              (sin este campo se muestran las dos).
export const MANUALES = [];
