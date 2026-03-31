
import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { PresentationRequest } from '../types';

// Coordenadas dos Estados Brasileiros (Centroide aproximado)
const STATE_COORDS: Record<string, [number, number]> = {
  'AC': [-9.0238, -70.8120],
  'AL': [-9.5713, -36.7820],
  'AP': [0.0355, -51.0705],
  'AM': [-3.4168, -65.8561],
  'BA': [-12.5797, -41.7007],
  'CE': [-5.4984, -39.3206],
  'DF': [-15.7998, -47.8645],
  'ES': [-19.1834, -40.3089],
  'GO': [-15.8270, -49.8362],
  'MA': [-4.9609, -45.2744],
  'MT': [-12.6819, -56.9211],
  'MS': [-20.7722, -54.7852],
  'MG': [-18.5122, -44.5550],
  'PA': [-3.4168, -52.3333],
  'PB': [-7.2400, -36.7820],
  'PR': [-24.8923, -51.3127],
  'PE': [-8.8132, -36.9541],
  'PI': [-7.7183, -42.7289],
  'RJ': [-22.9068, -43.1729],
  'RN': [-5.7945, -36.5085],
  'RS': [-30.0346, -51.2177],
  'RO': [-11.5057, -63.5806],
  'RR': [2.7376, -62.0751],
  'SC': [-27.2423, -50.2189],
  'SP': [-23.5505, -46.6333],
  'SE': [-10.5741, -37.3857],
  'TO': [-10.1753, -48.2982]
};

// Helper para normalizar strings (remover acentos e converter para minúsculas)
const normalizeString = (str: string) => {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
};

interface MapaSolicitacoesProps {
  requests: PresentationRequest[];
}

// Componente para ajustar o zoom automaticamente
const MapBounds: React.FC<{ positions: [number, number][] }> = ({ positions }) => {
  const map = useMap();

  useEffect(() => {
    if (positions.length > 0) {
      const bounds = L.latLngBounds(positions);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
    }
  }, [positions, map]);

  return null;
};

const MapaSolicitacoes: React.FC<MapaSolicitacoesProps> = ({ requests }) => {
  const [coordsCache, setCoordsCache] = useState<Map<string, [number, number]>>(new Map());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchCoords = async () => {
      const newCache = new Map(coordsCache);
      let changed = false;

      for (const req of requests) {
        const key = `${normalizeString(req.municipio)}-${normalizeString(req.estado)}`;
        
        if (!newCache.has(key)) {
          try {
            // Pequeno delay para respeitar a política do Nominatim (1 req/sec)
            // Em um app real, usaríamos um serviço de geocoding próprio ou debounce
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            const query = encodeURIComponent(`${req.municipio}, ${req.estado}, Brazil`);
            const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${query}&limit=1`);
            const data = await response.json();

            if (data && data.length > 0) {
              const lat = parseFloat(data[0].lat);
              const lon = parseFloat(data[0].lon);
              newCache.set(key, [lat, lon]);
              changed = true;
            } else {
              console.warn(`[Mapa] Município não encontrado no Nominatim: "${req.municipio}, ${req.estado}". Usando fallback.`);
              // Fallback para estado se falhar
              if (STATE_COORDS[req.estado]) {
                newCache.set(key, STATE_COORDS[req.estado]);
                changed = true;
              }
            }
          } catch (error) {
            console.error(`[Mapa] Erro ao buscar coordenadas para ${req.municipio}:`, error);
          }
        }
      }

      if (changed) {
        setCoordsCache(newCache);
      }
    };

    if (requests.length > 0) {
      fetchCoords();
    }
  }, [requests]);

  const getCoords = (req: PresentationRequest): [number, number] | null => {
    const key = `${normalizeString(req.municipio)}-${normalizeString(req.estado)}`;
    return coordsCache.get(key) || null;
  };

  const allPositions = requests
    .map(req => getCoords(req))
    .filter((pos): pos is [number, number] => pos !== null);

  return (
    <div className="w-full h-[400px] rounded-2xl overflow-hidden border border-black/5 shadow-sm mb-8 z-0">
      <MapContainer 
        center={[-15.7801, -47.9292]} 
        zoom={4} 
        style={{ height: '400px', width: '100%', zIndex: 0 }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapBounds positions={allPositions} />
        {requests.map((req) => {
          const position = getCoords(req);
          if (!position) return null;
          
          return (
            <CircleMarker 
              key={req.id} 
              center={position} 
              radius={8}
              pathOptions={{
                fillColor: '#00529b',
                fillOpacity: 0.6,
                color: 'white',
                weight: 2
              }}
            >
              <Popup>
                <div className="p-1">
                  <h3 className="font-bold text-sm text-indigo-900">{req.municipio} - {req.estado}</h3>
                  <p className="text-xs text-gray-600 mt-1">Solicitante: {req.userName}</p>
                  <p className="text-xs text-gray-600">Regional: {req.regional}</p>
                  <p className="text-xs font-medium text-indigo-600 mt-1">{req.produtos}</p>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default MapaSolicitacoes;
