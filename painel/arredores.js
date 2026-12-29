// Mapa e "o que tem por perto", com dados abertos do OpenStreetMap (gratuito, sem conta).
// Lugares: uma consulta ao Overpass; se ele não responder, busca por tipo no Nominatim, uma por segundo.
const T = (chave, valor, nome, grupo, essencial) => ({ chave, valor, nome, grupo, essencial });
export const GRUPOS = { essencial: ['Essencial', '#490312'], escolas: ['Escolas', '#1E6B43'], saude: ['Saúde', '#B3261E'], dia: ['Dia a dia', '#8A5A00'], gastronomia: ['Gastronomia', '#A8471A'], lazer: ['Lazer e parques', '#3E6B1E'], turismo: ['Turismo e cultura', '#6A3D9A'], shopping: ['Shopping', '#9C2F6B'], transporte: ['Transporte', '#1F5A8A'] };
const TIPOS = [
  T('amenity', 'school', 'Escola', 'escolas', 1), T('amenity', 'kindergarten', 'Creche', 'escolas'), T('amenity', 'university', 'Universidade', 'escolas'), T('amenity', 'college', 'Faculdade ou curso', 'escolas'),
  T('amenity', 'pharmacy', 'Farmácia', 'saude', 1), T('amenity', 'hospital', 'Hospital', 'saude', 1), T('amenity', 'clinic', 'Clínica', 'saude'), T('amenity', 'doctors', 'Consultório', 'saude'), T('amenity', 'dentist', 'Dentista', 'saude'),
  T('shop', 'supermarket', 'Mercado', 'dia', 1), T('shop', 'bakery', 'Padaria', 'dia', 1), T('amenity', 'bank', 'Banco', 'dia', 1), T('amenity', 'fuel', 'Posto de combustível', 'dia'), T('shop', 'convenience', 'Mercearia', 'dia'), T('amenity', 'post_office', 'Correios', 'dia'), T('shop', 'butcher', 'Açougue', 'dia'), T('shop', 'greengrocer', 'Hortifruti', 'dia'),
  T('amenity', 'restaurant', 'Restaurante', 'gastronomia', 1), T('amenity', 'cafe', 'Café', 'gastronomia'), T('amenity', 'fast_food', 'Lanchonete', 'gastronomia'), T('amenity', 'bar', 'Bar', 'gastronomia'), T('amenity', 'ice_cream', 'Sorveteria', 'gastronomia'),
  T('leisure', 'park', 'Parque ou praça', 'lazer', 1), T('leisure', 'fitness_centre', 'Academia', 'lazer'), T('leisure', 'sports_centre', 'Centro esportivo', 'lazer'), T('leisure', 'playground', 'Parquinho', 'lazer'),
  T('tourism', 'attraction', 'Atração', 'turismo'), T('tourism', 'viewpoint', 'Mirante', 'turismo'), T('tourism', 'museum', 'Museu', 'turismo'), T('amenity', 'theatre', 'Teatro', 'turismo'), T('amenity', 'cinema', 'Cinema', 'turismo'),
  T('shop', 'mall', 'Shopping', 'shopping'), T('shop', 'clothes', 'Roupas', 'shopping'), T('shop', 'department_store', 'Loja de departamentos', 'shopping'), T('shop', 'shoes', 'Calçados', 'shopping'),
  T('highway', 'bus_stop', 'Ponto de ônibus', 'transporte', 1), T('amenity', 'bus_station', 'Rodoviária', 'transporte'), T('amenity', 'taxi', 'Táxi', 'transporte')
];
const RAIO = 1500;
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export function distancia(a, b) {
  const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(x));
}
const guardar = {
  ler(k, dias) { try { const x = JSON.parse(localStorage.getItem('vertente-osm:' + k)); return x && Date.now() - x.em < dias * 864e5 ? x.v : null; } catch (e) { return null; } },
  gravar(k, v) { try { localStorage.setItem('vertente-osm:' + k, JSON.stringify({ em: Date.now(), v })); } catch (e) { /* sem espaço: busca de novo na próxima */ } }
};
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
let vez = Promise.resolve();
// O Nominatim pede no máximo uma busca por segundo.
function nominatim(params) {
  const p = vez.then(async () => {
    const r = await fetch('https://nominatim.openstreetmap.org/search?' + new URLSearchParams({ format: 'jsonv2', countrycodes: 'br', 'accept-language': 'pt-BR', addressdetails: '1', ...params }), { signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error('busca indisponível'); return r.json();
  });
  vez = p.catch(() => {}).then(() => espera(1100)); return p;
}
const ponto = (x) => ({ lat: Number(x.lat), lon: Number(x.lon) });

// Do mais preciso ao menos preciso. Devolve null quando nem o bairro é encontrado: melhor sem lista do que com a do lugar errado.
export async function localizar(i) {
  const e = i.endereco || {}, cidade = e.cidade || 'Teresópolis', uf = e.uf || 'RJ'; const chave = 'lugar:' + norm([e.rua, e.numero, i.bairro, cidade, uf].join('|'));
  const salvo = guardar.ler(chave, 90); if (salvo) return salvo;
  const naCidade = (x) => [x.address?.city, x.address?.town, x.address?.municipality, x.address?.village].some((c) => norm(c) === norm(cidade)); let achado = null;
  if (e.rua) {
    const l = (await nominatim({ street: [e.numero, e.rua].filter(Boolean).join(' '), city: cidade, state: uf, limit: '5' })).filter(naCidade);
    const x = l.find((y) => norm(y.address?.suburb || y.address?.neighbourhood).startsWith(norm(i.bairro))) || l[0];
    if (x) achado = { ...ponto(x), precisao: e.numero && norm(x.address?.house_number) === norm(e.numero) ? 'exata' : 'rua' };
  }
  if (!achado && i.bairro) {
    const l = (await nominatim({ q: `${i.bairro}, ${cidade}, ${uf}`, limit: '10' })).filter((x) => naCidade(x) && ['suburb', 'neighbourhood', 'quarter', 'city_district', 'village', 'hamlet'].includes(x.addresstype));
    const x = l.find((y) => norm(y.name).startsWith(norm(i.bairro))); if (x) achado = { ...ponto(x), precisao: 'bairro' };
  }
  if (achado) guardar.gravar(chave, achado); return achado;
}

const doOverpass = (x) => { const t = x.tags || {}, tipo = TIPOS.find((y) => t[y.chave] === y.valor); const c = x.center || x; return tipo && (t.name || tipo.valor === 'bus_stop') ? { nome: t.name || tipo.nome, tipo: tipo.valor, lat: c.lat, lon: c.lon } : null; };
const completar = (l, centro) => {
  const vistos = new Set();
  return l.map((x) => { const t = TIPOS.find((y) => y.valor === x.tipo); return { ...x, rotulo: t.nome, grupo: t.grupo, essencial: t.essencial, m: distancia(centro, x) }; }).sort((a, z) => a.m - z.m)
    .filter((x) => { const k = `${norm(x.nome)}|${x.tipo}|${Math.round(x.m / 60)}`; return x.m <= RAIO * 1.4 && !vistos.has(k) && vistos.add(k); });
};
export function criarBusca(centro) {
  const base = `${centro.lat.toFixed(3)},${centro.lon.toFixed(3)}`; let tudo = guardar.ler('perto:' + base, 30), tentou = !!tudo; const porTipo = {};
  const caixa = () => { const dLat = RAIO / 111320, dLon = dLat / Math.cos(centro.lat * Math.PI / 180); return [centro.lon - dLon, centro.lat + dLat, centro.lon + dLon, centro.lat - dLat].map((n) => n.toFixed(5)).join(','); };
  let primeira = null;
  const consultarTudo = async () => {
    const chaves = [...new Set(TIPOS.map((t) => t.chave))]; const em = `(around:${RAIO},${centro.lat},${centro.lon})`;
    const q = `[out:json][timeout:12];(${chaves.map((c) => `nwr${em}["${c}"~"^(${TIPOS.filter((t) => t.chave === c).map((t) => t.valor).join('|')})$"];`).join('')});out tags center 600;`;
    try {
      const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(13000) });
      const l = r.ok ? (await r.json()).elements.map(doOverpass).filter(Boolean) : []; if (l.length) { tudo = l; guardar.gravar('perto:' + base, l); }
    } catch (e) { /* segue para a busca por tipo */ }
  };
  const doTipo = async (t) => {
    const k = `tipo:${t.valor}:${base}`; porTipo[t.valor] ||= guardar.ler(k, 30);
    if (!porTipo[t.valor]) { const l = await nominatim({ q: `[${t.chave}=${t.valor}]`, viewbox: caixa(), bounded: '1', limit: '30' }); porTipo[t.valor] = l.filter((x) => x.name || t.valor === 'bus_stop').map((x) => ({ nome: x.name || t.nome, tipo: t.valor, ...ponto(x) })); guardar.gravar(k, porTipo[t.valor]); }
  };
  const escolher = (l, grupo) => {
    if (grupo !== 'essencial') return l.filter((x) => x.grupo === grupo).slice(0, 15);
    const um = new Map(); l.filter((x) => x.essencial).forEach((x) => um.has(x.tipo) || um.set(x.tipo, x)); return [...um.values()];
  };
  return {
    // Chama "mostrar" a cada resposta, para a lista aparecer aos poucos quando só a reserva responde.
    async grupo(g, mostrar, vale) {
      if (!tentou) { await (primeira ||= consultarTudo()); tentou = true; }
      if (!vale()) return;
      if (tudo) return mostrar(escolher(completar(tudo, centro), g), true);
      const tipos = TIPOS.filter((t) => g === 'essencial' ? t.essencial : t.grupo === g).slice(0, g === 'essencial' ? 9 : 5); let falhas = 0;
      for (const t of tipos) { try { await doTipo(t); } catch (e) { falhas++; } if (!vale()) return; mostrar(escolher(completar(tipos.flatMap((y) => porTipo[y.valor] || []), centro), g), false); }
      if (falhas === tipos.length) throw new Error('indisponível');
      mostrar(escolher(completar(tipos.flatMap((y) => porTipo[y.valor] || []), centro), g), true);
    },
    async texto(t) {
      const b = norm(t); const locais = completar(tudo || Object.values(porTipo).flat().filter(Boolean), centro).filter((x) => norm(x.nome).includes(b) || norm(x.rotulo).includes(b)); if (locais.length) return locais.slice(0, 15);
      const tipo = TIPOS.find((x) => norm(x.nome).includes(b)); if (tipo && b.length > 3 && !tudo) { await doTipo(tipo); return completar(porTipo[tipo.valor], centro).slice(0, 15); }
      return (await nominatim({ q: t, viewbox: caixa(), limit: '8' })).map((x) => ({ nome: x.name || x.display_name.split(',').slice(0, 2).join(','), rotulo: x.display_name.split(',').slice(1, 3).join(',').trim(), grupo: 'essencial', ...ponto(x), m: distancia(centro, ponto(x)) })).filter((x) => x.m < 60000).sort((a, z) => a.m - z.m);
    }
  };
}
export const metros = (m) => m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;
// Em linha reta; o tempo soma 30% de curvas, a 75 m por minuto.
export const aPe = (m) => { const t = Math.max(1, Math.round(m * 1.3 / 75)); return t <= 40 ? `cerca de ${t} min a pé` : ''; };

let leaflet = null;
export async function criarMapa(el, centro) {
  if (!leaflet) {
    if (!document.querySelector('link[data-leaflet]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/painel/vendor/leaflet.css'; l.dataset.leaflet = ''; document.head.append(l); await new Promise((ok) => { l.onload = l.onerror = ok; }); }
    leaflet = await import('./vendor/leaflet-src.esm.js');
  }
  if (!el.isConnected) return null; const L = leaflet;
  const mapa = L.map(el, { scrollWheelZoom: false, zoomControl: true }).setView([centro.lat, centro.lon], centro.precisao === 'bairro' ? 14 : 15); mapa.attributionControl.setPrefix(false);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(mapa);
  L.circle([centro.lat, centro.lon], { radius: { exata: 40, rua: 120, bairro: 450 }[centro.precisao], color: '#490312', weight: 1, fillColor: '#490312', fillOpacity: .15, interactive: false }).addTo(mapa);
  L.marker([centro.lat, centro.lon], { icon: L.divIcon({ className: 'pino-casa', iconSize: [20, 20] }), keyboard: false, title: 'Imóvel', zIndexOffset: 1000 }).addTo(mapa);
  const camada = L.layerGroup().addTo(mapa); let marcas = [];
  return {
    pinos(lista) {
      camada.clearLayers();
      marcas = lista.map((x) => { const s = document.createElement('span'); s.textContent = `${x.nome} · ${metros(x.m)}`; return L.marker([x.lat, x.lon], { title: x.nome, icon: L.divIcon({ className: 'pino', html: `<i style="background:${GRUPOS[x.grupo][1]}"></i>`, iconSize: [18, 26], iconAnchor: [9, 26], popupAnchor: [0, -24] }) }).bindPopup(s).addTo(camada); });
      if (lista.length) mapa.fitBounds(L.latLngBounds([[centro.lat, centro.lon], ...lista.slice(0, 8).map((x) => [x.lat, x.lon])]), { padding: [30, 30], maxZoom: 16, animate: false });
    },
    abrir(k) { marcas[k]?.openPopup(); }, fechar() { mapa.remove(); }
  };
}
