import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TransporteService } from './transporte.service';

describe('TransporteService', () => {
  it('conserva pendientes, procedencia y llegadas ausentes en la respuesta', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(TransporteService);
    const http = TestBed.inject(HttpTestingController);
    const pendiente = {
      servicio_id: 'rn9-ida-0530',
      procedencia: 'seed-sin-conciliar',
      salida: { hora: '05:30', estado: 'pendiente-verificacion' },
      llegada: { hora: null, estado: null },
      hora_llegada: null,
      cobertura: 'pendiente',
      pendiente: { motivo: 'seed-sin-conciliar', pregunta: null },
    };
    let recibido: typeof pendiente | undefined;

    service.getComoLlegar('terminal-jjs', 'cerro-siete-colores').subscribe(respuesta => {
      if (!respuesta.mismo_punto) recibido = respuesta.pendientes?.[0] as typeof pendiente;
    });
    const solicitud = http.expectOne(req =>
      req.url.endsWith('/transporte/como-llegar') &&
      req.params.get('origen') === 'terminal-jjs' &&
      req.params.get('destino') === 'cerro-siete-colores');
    solicitud.flush({ mismo_punto: false, servicios: [], pendientes: [pendiente] });

    expect(recibido).toEqual(pendiente);
    expect(recibido?.llegada.hora).toBeNull();
    http.verify();
  });
});
