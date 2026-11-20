// Fixture de entradas manuales verificadas (formato de transporte/manuales.js).
// Una entrada Tilcara→Pueblo: el dataset no tiene ningún registro 21→19, así
// que el manual es el único que puede confirmar cobertura en ese tramo.
export const MANUALES_CON_ENTRADA = [
  {
    id: 'man-tilcara-pueblo-0915',
    origen: 'tilcara',
    destino: 'purmamarca-pueblo',
    hora: '09:15',
    empresa: 'Servicio local verificado',
    frecuencia: 1,
    verificado_por: 'Franco',
    fecha_verificacion: '2026-11-15',
    evidencia: 'Boletería de Tilcara, verificación en persona',
  },
];
