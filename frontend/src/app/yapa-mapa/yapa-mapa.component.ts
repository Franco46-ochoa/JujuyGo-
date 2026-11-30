import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  PLATFORM_ID,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import type * as L from 'leaflet';
import { Lugar } from '../catalogo.types';
import { computeClusters } from './yapa-mapa.clustering';
import { escaparHtml, lugaresUbicables, ordenConexion } from './yapa-mapa.paradas';
import { EstadoTiles, LineaMapa, MapCluster, ParadaMapa, RutaMapaPunto } from './yapa-mapa.types';

/** Espera antes de reencuadrar por un cambio de filtros (evita saltos mientras se escribe). */
const ENCUADRE_MS = 500;

@Component({
  selector: 'yapa-mapa',
  standalone: true,
  templateUrl: './yapa-mapa.component.html',
  styleUrl: './yapa-mapa.component.css',
})
export class YapaMapaComponent implements AfterViewInit, OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly mapCanvas = viewChild<ElementRef<HTMLDivElement>>('mapCanvas');

  // Inputs
  readonly lugares = input<Lugar[]>([]);
  readonly centro = input<[number, number] | null>(null);
  readonly zoom = input<number>(8);
  readonly lugarSeleccionado = input<Lugar | null>(null);
  readonly altura = input<string>('500px');
  readonly modoMini = input<boolean>(false);
  readonly interactive = input<boolean>(true);
  readonly rutaPuntos = input<RutaMapaPunto[]>([]);
  readonly rutaPolyline = input<[number, number][]>([]);
  /** Paradas ya validadas con `paradasParaMapa`. */
  readonly paradas = input<ParadaMapa[]>([]);
  /** Dibuja una conexión esquemática punteada entre paradas ordenadas. */
  readonly conexion = input(false);
  /** Geometría por el camino para la conexión; sin ella se unen las paradas en orden. */
  readonly trazadoConexion = input<[number, number][]>([]);
  /** Popups de Leaflet; las pantallas con ficha propia los desactivan. */
  readonly popups = input(true);
  /** Reencuadra cada vez que cambia `lugares` (filtros de región o búsqueda). */
  readonly autoEncuadre = input(false);
  /** Límite de la provincia [lat, lng]: oscurece lo de afuera y no deja salir del encuadre. */
  readonly limite = input<readonly [number, number][] | null>(null);
  /** Recorridos de colectivo urbano o tren con sus paradas. */
  readonly lineas = input<LineaMapa[]>([]);

  // Outputs
  readonly lugarSelected = output<Lugar>();
  readonly paradaSelected = output<ParadaMapa>();
  readonly tilesEstado = output<EstadoTiles>();

  // Estado interno
  readonly clustersActivos = signal<MapCluster[]>([]);
  readonly currentZoom = signal<number>(8);

  private map?: L.Map;
  private markersLayer?: L.LayerGroup;
  private lineasLayer?: L.LayerGroup;
  private routeLayer?: L.LayerGroup;
  private paradasLayer?: L.LayerGroup;
  private markersMap = new Map<string, L.Marker>();
  private leafletLib?: typeof import('leaflet');
  private isBrowser = false;
  private destruido = false;
  private tilesConError = false;
  private resizeObserver?: ResizeObserver;

  private requireLeaflet(): typeof import('leaflet') {
    if (!this.leafletLib) throw new Error('Leaflet no fue cargado');
    return this.leafletLib;
  }

  constructor() {
    this.isBrowser = isPlatformBrowser(this.platformId);

    // Reaccionar ante cambios en lugares, zoom inicial o centro
    effect(() => {
      const places = lugaresUbicables(this.lugares());
      const z = this.currentZoom();
      this.clustersActivos.set(computeClusters(places, z));
      this.renderMarkers();
    });

    // Reaccionar cuando cambia el lugar seleccionado desde la lista externa
    effect(() => {
      const selected = this.lugarSeleccionado();
      if (!this.map) return;
      untracked(() => {
        this.renderMarkers();
        if (selected) this.focusLugar(selected);
      });
    });

    effect(() => {
      this.rutaPuntos();
      this.rutaPolyline();
      this.renderRoute();
    });

    effect(() => {
      this.paradas();
      this.conexion();
      this.trazadoConexion();
      this.renderParadas();
    });

    effect(onCleanup => {
      this.lugares();
      if (!this.autoEncuadre() || !this.map) return;
      const id = setTimeout(() => {
        if (!this.lugarSeleccionado() && !this.lineas().length) this.fitLugaresBounds();
      }, ENCUADRE_MS);
      onCleanup(() => clearTimeout(id));
    });

    effect(() => {
      const lineas = this.lineas();
      if (!this.map) return;
      untracked(() => {
        this.renderLineas();
        if (lineas.length) this.fitLineasBounds();
      });
    });
  }

  /** Recalcula el tamaño cuando el contenedor cambia (vista lista/mapa, paneles). */
  recalcularTamano(): void {
    this.map?.invalidateSize();
  }

  ngAfterViewInit(): void {
    if (!this.isBrowser) {
      this.clustersActivos.set(computeClusters(this.lugares(), this.zoom()));
      return;
    }

    void this.initMap();
  }

  ngOnDestroy(): void {
    this.destruido = true;
    this.resizeObserver?.disconnect();
    if (this.map) {
      this.map.remove();
      this.map = undefined;
    }
  }

  /**
   * Inicializa la instancia del mapa Leaflet con tiles OpenStreetMap
   * (con estilo tinteado hacia la paleta en CSS)
   */
  private async initMap(): Promise<void> {
    const canvas = this.mapCanvas()?.nativeElement;
    if (!canvas) return;

    try {
      const imported = await import('leaflet');
      // La página pudo destruirse mientras Leaflet cargaba (navegación rápida).
      if (this.destruido) return;
      const L = ((imported as unknown as { default?: typeof imported }).default ?? imported);
      this.leafletLib = L;
      const defaultCenter: [number, number] = this.centro() ?? [-23.6, -65.4];
      const initialZoom = this.zoom() ?? (this.modoMini() ? 12 : 8);
      this.currentZoom.set(initialZoom);

      this.map = L.map(canvas, {
        center: defaultCenter,
        zoom: initialZoom,
        minZoom: 6,
        maxZoom: 18,
        scrollWheelZoom: false, // Evita capturar el scroll de la página en móvil/desktop
        dragging: this.interactive(),
        touchZoom: this.interactive(),
        zoomControl: !this.modoMini(),
      });

      // Tiles raster de OpenStreetMap (CARTO Positron pasó a requerir API key);
      // el tinte hacia la paleta Yapa se aplica con filtro CSS sobre .leaflet-tile-pane
      const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(this.map);
      tiles.on('tileerror', () => this.marcarTiles(true));
      tiles.on('tileload', () => this.marcarTiles(false));

      this.renderLimite();
      this.lineasLayer = L.layerGroup().addTo(this.map);
      this.markersLayer = L.layerGroup().addTo(this.map);
      this.routeLayer = L.layerGroup().addTo(this.map);
      this.paradasLayer = L.layerGroup().addTo(this.map);

      this.map.on('zoomend', () => {
        if (!this.map) return;
        const newZoom = this.map.getZoom();
        this.currentZoom.set(newZoom);
        this.clustersActivos.set(computeClusters(lugaresUbicables(this.lugares()), newZoom));
        this.renderMarkers();
      });

      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(() => this.map?.invalidateSize());
        this.resizeObserver.observe(canvas);
      }

      this.clustersActivos.set(computeClusters(lugaresUbicables(this.lugares()), initialZoom));
      this.renderMarkers();
      this.renderRoute();
      this.renderParadas();
      this.renderLineas();

      // Si hay un centro o lugar seleccionado inicial, enfocarlo
      const selected = this.lugarSeleccionado();
      if (selected) {
        this.focusLugar(selected);
      } else if (this.lineas().length) {
        this.fitLineasBounds();
      } else if (!this.fitRouteBounds() && !this.centro() && this.lugares().length > 1 && !this.modoMini()) {
        this.fitLugaresBounds();
      }
    } catch {
      // Fallback seguro en entornos sin soporte gráfico completo (ej. jsdom)
      this.clustersActivos.set(computeClusters(lugaresUbicables(this.lugares()), this.zoom()));
    }
  }

  /**
   * Fuera de la provincia queda un velo color papel y el encuadre no puede
   * salirse de Jujuy (con un margen chico para no cortar los bordes).
   */
  private renderLimite(): void {
    const limite = this.limite();
    if (!this.map || !limite || limite.length < 3) return;
    const L = this.requireLeaflet();
    const mundo: [number, number][] = [[-89, -179], [-89, 179], [89, 179], [89, -179]];
    L.polygon([mundo, [...limite]], {
      stroke: false,
      fillColor: '#F4EDE3',
      fillOpacity: 0.86,
      interactive: false,
    }).addTo(this.map);
    L.polyline([...limite, limite[0]], { color: '#B5492A', weight: 2, opacity: 0.7, dashArray: '6 6', interactive: false }).addTo(this.map);
    const bordes = L.latLngBounds([...limite]);
    this.map.setMaxBounds(bordes.pad(0.15));
    const zoomMinimo = this.map.getBoundsZoom(bordes, false);
    if (Number.isFinite(zoomMinimo)) this.map.setMinZoom(Math.max(6, zoomMinimo));
    if (!this.lugarSeleccionado() && !this.centro()) this.map.fitBounds(bordes, { padding: [12, 12] });
  }

  private renderLineas(): void {
    if (!this.map || !this.lineasLayer) return;
    const L = this.requireLeaflet();
    this.lineasLayer.clearLayers();
    for (const linea of this.lineas()) {
      const valida = (p: [number, number]) => Number.isFinite(p[0]) && Number.isFinite(p[1]);
      for (const tramo of linea.tramos) {
        const puntos = tramo.filter(valida);
        if (puntos.length < 2) continue;
        // Contorno blanco debajo para que la línea se lea sobre cualquier tile.
        L.polyline(puntos, { color: '#fff', weight: linea.tipo === 'tren' ? 9 : 7, opacity: 0.9, interactive: false }).addTo(this.lineasLayer);
        L.polyline(puntos, {
          color: linea.color,
          weight: linea.tipo === 'tren' ? 5 : 4,
          opacity: 0.95,
          interactive: false,
        }).addTo(this.lineasLayer);
      }
      for (const parada of linea.paradas) {
        if (!Number.isFinite(parada.lat) || !Number.isFinite(parada.lng)) continue;
        const nombre = escaparHtml(parada.nombre);
        const clase = `yapa-linea-parada yapa-linea-${linea.tipo}${parada.destacada ? ' yapa-linea-destacada' : ''}`;
        const etiqueta = linea.tipo === 'tren' || parada.destacada ? `<span class="yapa-pin-label">${parada.destacada ? 'Bajate acá: ' : ''}${nombre}</span>` : '';
        const icon = L.divIcon({
          className: 'yapa-div-icon',
          html: `<div class="${clase}" style="--linea:${escaparHtml(linea.color)}" title="${nombre}"><span class="yapa-linea-punto" aria-hidden="true"></span>${etiqueta}</div>`,
          iconSize: [160, 24],
          iconAnchor: [8, 12],
        });
        L.marker([parada.lat, parada.lng], {
          icon,
          keyboard: false,
          title: `${linea.nombre}: ${parada.nombre}`,
          zIndexOffset: parada.destacada ? 800 : linea.tipo === 'tren' ? 400 : 0,
        }).addTo(this.lineasLayer);
      }
    }
  }

  private fitLineasBounds(): void {
    if (!this.map) return;
    const L = this.requireLeaflet();
    const puntos = this.lineas().flatMap(l => [...l.tramos.flat(), ...l.paradas.map(p => [p.lat, p.lng] as [number, number])])
      .filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng));
    const seleccionado = this.lugarSeleccionado();
    if (seleccionado && lugaresUbicables([seleccionado]).length) puntos.push([seleccionado.lat, seleccionado.lng]);
    if (puntos.length < 2) return;
    try {
      this.map.fitBounds(L.latLngBounds(puntos), { padding: [48, 48], maxZoom: 14 });
    } catch {
      // Encuadre imposible (tamaño cero en pruebas): se mantiene la vista.
    }
  }

  private marcarTiles(conError: boolean): void {
    if (conError === this.tilesConError) return;
    this.tilesConError = conError;
    this.tilesEstado.emit(conError ? 'error' : 'disponible');
  }

  private renderParadas(): void {
    if (!this.map || !this.paradasLayer) return;
    const L = this.requireLeaflet();
    this.paradasLayer.clearLayers();

    const paradas = this.paradas();
    for (const parada of paradas) {
      const nombre = escaparHtml(parada.nombre);
      const icon = L.divIcon({
        className: 'yapa-div-icon',
        html: `<div class="yapa-parada-pin" title="${nombre}"><span class="yapa-parada-icono" aria-hidden="true"></span><span class="yapa-pin-label">${nombre}</span></div>`,
        iconSize: [128, 40],
        iconAnchor: [14, 20],
      });
      const marker = L.marker([parada.lat, parada.lng], { icon, keyboard: true, title: parada.nombre, alt: parada.nombre });
      marker.on('click', () => this.paradaSelected.emit(parada));
      marker.addTo(this.paradasLayer);
    }

    if (!this.conexion()) return;
    const trazado = this.trazadoConexion().filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng));
    const orden = ordenConexion(paradas);
    const linea = trazado.length >= 2 ? trazado : orden?.map(p => [p.lat, p.lng] as [number, number]);
    if (linea) {
      const porCamino = trazado.length >= 2;
      L.polyline(linea, {
        color: '#2E4A3E',
        weight: porCamino ? 3 : 2,
        opacity: porCamino ? 0.75 : 0.8,
        dashArray: porCamino ? undefined : '4 8',
        interactive: false,
      }).addTo(this.paradasLayer);
    }
  }

  /**
   * Dibuja los pins y clusters en el mapa con iconos artesanales estilo Yapa
   */
  private renderMarkers(): void {
    if (!this.map || !this.markersLayer) return;
    const L = this.requireLeaflet();

    this.markersLayer.clearLayers();
    this.markersMap.clear();

    const clusters = this.clustersActivos();
    const selectedSlug = this.lugarSeleccionado()?.slug;

    for (const cluster of clusters) {
      if (cluster.isCluster) {
        // Marcador tipo Cluster (patrón AllTrails/Airbnb: "Tilcara · 2")
        const clusterIcon = L.divIcon({
          className: 'yapa-div-icon',
          html: `
            <div class="yapa-cluster-pin" title="${escaparHtml(cluster.nombre)}">
              <span class="yapa-cluster-dot"></span>
              <span class="yapa-cluster-label">${escaparHtml(cluster.nombre)}</span>
            </div>
          `,
          iconSize: [124, 44],
          iconAnchor: [62, 22],
        });

        const marker = L.marker([cluster.lat, cluster.lng], {
          icon: clusterIcon,
          keyboard: true,
          title: cluster.nombre,
        });

        marker.on('click', () => {
          this.onClusterClick(cluster);
        });

        marker.addTo(this.markersLayer);
      } else {
        // Marcador individual de atractivo
        const lugar = cluster.lugares[0];
        const isSelected = selectedSlug === lugar.slug;

        const pinIcon = L.divIcon({
          className: 'yapa-div-icon',
          html: `
            <div class="yapa-marker-pin ${isSelected ? 'yapa-pin-active' : ''}" title="${escaparHtml(lugar.nombre)}">
              <span class="yapa-pin-dot"></span>
              <span class="yapa-pin-label">${escaparHtml(lugar.nombre)}</span>
            </div>
          `,
          iconSize: [128, 44],
          iconAnchor: [64, 22],
        });

        const marker = L.marker([lugar.lat, lugar.lng], {
          icon: pinIcon,
          keyboard: true,
          title: lugar.nombre,
        });

        // Popup con datos de catálogo (nombre, zona, altitud, descripción, link a detalle)
        if (this.popups()) {
          const altitudHtml = typeof lugar.altitud_m === 'number' && Number.isFinite(lugar.altitud_m)
            ? `<span class="yapa-popup-alt">${lugar.altitud_m} msnm</span>`
            : '';
          const popupContent = `
            <div class="yapa-popup-content">
              <span class="yapa-popup-kicker">${escaparHtml(lugar.zona)} · ${escaparHtml(lugar.datos_json?.localidad || 'Jujuy')}</span>
              <h3 class="yapa-popup-title">${escaparHtml(lugar.nombre)}</h3>
              ${altitudHtml}
              <p class="yapa-popup-desc">${escaparHtml(lugar.descripcion)}</p>
              <a class="yapa-popup-link" href="/lugares/${encodeURIComponent(lugar.slug)}">Ver detalle →</a>
            </div>
          `;

          marker.bindPopup(popupContent, {
            closeButton: true,
            offset: [0, -12],
            className: 'yapa-custom-popup',
          });
        }

        marker.on('click', () => {
          this.seleccionarLugar(lugar);
        });

        marker.addTo(this.markersLayer);
        this.markersMap.set(lugar.slug, marker);

        if (isSelected && this.popups()) {
          marker.openPopup();
        }
      }
    }
  }

  private renderRoute(): void {
    if (!this.map || !this.routeLayer) return;
    const L = this.requireLeaflet();

    this.routeLayer.clearLayers();
    const coordinates = this.rutaPolyline().filter(([lat, lng]) =>
      Number.isFinite(lat) && Number.isFinite(lng),
    );

    if (coordinates.length > 1) {
      L.polyline(coordinates, {
        color: '#B5492A',
        opacity: 0.88,
        weight: 4,
      }).addTo(this.routeLayer);
    }

    for (const punto of this.rutaPuntos()) {
      // Las etiquetas intermedias (cruces y paradas) anclan debajo de su
      // coordenada para no tapar otros pins; origen y destino quedan
      // centrados (el pico ::before del pin apunta hacia arriba, al punto).
      const iconAnchor: [number, number] = punto.tipo === 'origen' || punto.tipo === 'destino' ? [76, 22] : [76, -26];
      const icon = L.divIcon({
        className: 'yapa-route-div-icon',
        html: `<span class="yapa-route-pin yapa-route-${this.routePointClass(punto.tipo)}">${this.escapeHtml(punto.nombre)}</span>`,
        iconSize: [152, 44],
        iconAnchor,
      });

      L.marker([punto.lat, punto.lng], {
        icon,
        keyboard: true,
        title: punto.nombre,
        alt: punto.nombre,
      }).addTo(this.routeLayer);
    }
  }

  private routePointClass(tipo: string): string {
    if (tipo === 'origen') return 'origin';
    if (tipo === 'destino') return 'destination';
    if (tipo === 'cruce') return 'crossing';
    return 'stop';
  }

  private escapeHtml(value: string): string {
    const escaped: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return value.replace(/[&<>"']/g, character => escaped[character] ?? character);
  }

  private fitRouteBounds(): boolean {
    if (!this.map) return false;
    const L = this.requireLeaflet();
    const coordinates: [number, number][] = [
      ...this.rutaPolyline(),
      ...this.rutaPuntos().map(({ lat, lng }) => [lat, lng] as [number, number]),
    ].filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng));

    if (coordinates.length === 0) return false;
    if (coordinates.length === 1) {
      this.map.setView(coordinates[0], 12);
      return true;
    }

    this.map.fitBounds(L.latLngBounds(coordinates), { padding: [48, 48], maxZoom: 12 });
    return true;
  }

  /**
   * Al hacer clic en un cluster, hace zoom suave hacia el grupo para disgregarlo
   */
  onClusterClick(cluster: MapCluster): void {
    if (!this.map) return;
    const L = this.requireLeaflet();

    if (cluster.lugares.length === 1) {
      this.seleccionarLugar(cluster.lugares[0]);
      return;
    }

    try {
      const bounds = L.latLngBounds(
        cluster.lugares.map(l => [l.lat, l.lng] as [number, number]),
      );
      this.map.fitBounds(bounds, {
        padding: [60, 60],
        maxZoom: Math.max(this.currentZoom() + 3, 13),
      });
    } catch {
      // Si fitBounds falla o las coordenadas son idénticas, zoom centrado
      this.map.setView([cluster.lat, cluster.lng], Math.min(this.currentZoom() + 3, 14));
    }
  }

  /**
   * Emite el evento de selección y notifica a los observadores
   */
  seleccionarLugar(lugar: Lugar): void {
    this.lugarSelected.emit(lugar);
    this.focusLugar(lugar);
  }

  /**
   * Centra el mapa en el lugar indicado y abre su popup correspondiente
   */
  private focusLugar(lugar: Lugar): void {
    if (!this.map || !lugaresUbicables([lugar]).length) return;

    const marker = this.markersMap.get(lugar.slug);
    if (marker) {
      this.map.panTo([lugar.lat, lugar.lng]);
      if (this.popups()) marker.openPopup();
    } else {
      // El lugar podría estar dentro de un cluster; hacer zoom hacia él para revelarlo
      this.map.setView([lugar.lat, lugar.lng], Math.max(this.currentZoom(), 13));
    }
  }

  /**
   * Ajusta los límites del mapa para abarcar todos los lugares cargados
   */
  private fitLugaresBounds(): void {
    const ubicables = lugaresUbicables(this.lugares());
    if (!this.map || ubicables.length === 0) return;
    const L = this.requireLeaflet();

    try {
      const size = this.map.getSize();
      if (!size || size.x <= 0 || size.y <= 0) return;

      if (ubicables.length === 1) {
        this.map.setView([ubicables[0].lat, ubicables[0].lng], Math.max(this.currentZoom(), 11));
        return;
      }
      const bounds = L.latLngBounds(
        ubicables.map(l => [l.lat, l.lng] as [number, number]),
      );
      this.map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
    } catch {
      // Continuar con centro predeterminado si falla el cálculo
    }
  }
}
