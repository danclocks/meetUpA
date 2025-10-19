'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface LocationMapProps {
  userLocation: { latitude: number; longitude: number };
  nearbyUsers: any[];
  zoom: number;
}

// Custom icons with proper map pin style
const createUserIcon = () => L.icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [32, 45],
  iconAnchor: [16, 45],
  popupAnchor: [0, -45],
  shadowSize: [41, 41],
});

const createNearbyUserIcon = () => L.icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [32, 45],
  iconAnchor: [16, 45],
  popupAnchor: [0, -45],
  shadowSize: [41, 41],
});

export default function LocationMap({ userLocation, nearbyUsers, zoom }: LocationMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const nearbyMarkersRef = useRef<L.Marker[]>([]);

 useEffect(() => {
  if (!mapContainerRef.current) return;

  // Initialize map only once
  if (!mapRef.current) {
    mapRef.current = L.map(mapContainerRef.current).setView(
      [userLocation.latitude, userLocation.longitude],
      zoom
    );

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(mapRef.current);
  }

  // **CLEAR ALL LAYERS FIRST**
  mapRef.current.eachLayer((layer: any) => {
    if (layer instanceof L.Marker) {
      mapRef.current?.removeLayer(layer);
    }
  });

  // Add user marker
  const userMarker = L.marker([userLocation.latitude, userLocation.longitude], {
    icon: createUserIcon(),
    title: 'Your Location',
    zIndexOffset: 1000,
  });
  userMarker.bindPopup('<strong style="color: #1f4e78;">📍 Your Location</strong>').addTo(mapRef.current);
  userMarkerRef.current = userMarker;

  // Add nearby markers
  nearbyUsers.forEach((user) => {
    const marker = L.marker([user.latitude, user.longitude], {
      icon: createNearbyUserIcon(),
      title: user.username,
    });
    marker.bindPopup(
      `<strong style="color: #c33;">${user.username}</strong><br/><small>${user.distance_km.toFixed(1)} km away</small>`
    ).addTo(mapRef.current!);
  });

  mapRef.current.setView([userLocation.latitude, userLocation.longitude], zoom);
}, [userLocation, nearbyUsers, zoom]);

  return <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />;
}