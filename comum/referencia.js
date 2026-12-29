// Tabelas usadas pelo painel e pela geração do site e do arquivo dos portais.
export const STATUS = { rascunho: 'Rascunho', ativo: 'Ativo', reservado: 'Reservado', vendido: 'Vendido', alugado: 'Alugado', inativo: 'Inativo' };
export const NEGOCIO = { venda: 'Venda', locacao: 'Locação', ambos: 'Venda e locação' };
// tipo → [nome no site, PropertyType do padrão VRSync (ZAP/VivaReal/OLX)]
export const TIPOS = {
  'Casa': 'Residential / Home',
  'Casa em condomínio': 'Residential / Condo',
  'Apartamento': 'Residential / Apartment',
  'Cobertura': 'Residential / Penthouse',
  'Terreno': 'Residential / Land Lot',
  'Terreno em condomínio': 'Residential / Land Lot',
  'Sítio / Chácara': 'Residential / Farm Ranch',
  'Sala comercial': 'Commercial / Office',
  'Loja': 'Commercial / Business',
  'Galpão': 'Commercial / Industrial'
};
export const COMERCIAIS = ['Sala comercial', 'Loja', 'Galpão'];
export const SEM_COMODOS = ['Terreno', 'Terreno em condomínio'];
// característica → código de Feature do VRSync (os que não têm código vão só na descrição)
export const CARACTERISTICAS = {
  'Lazer': { 'Piscina': 'Pool', 'Churrasqueira': 'BBQ', 'Espaço gourmet': 'Gourmet Area', 'Espaço fitness': 'Gym', 'Sauna': 'Sauna', 'Playground': 'Playground', 'Salão de festas': 'Party Room', 'Quadra esportiva': 'Sports Court', 'Jardim': 'Garden', 'Gramado': null, 'Área de lazer': null },
  'O imóvel': { 'Varanda': 'Balcony', 'Lareira': 'Fireplace', 'Ar-condicionado': 'Cooling', 'Armários planejados': 'Builtin Wardrobe', 'Closet': 'Closet', 'Escritório': 'Home Office', 'Lavabo': null, 'Área de serviço': 'Laundry', 'Aquecimento a gás': 'Gas Heating', 'Mobiliado': 'Furnished', 'Sol da manhã': null, 'Vista para a montanha': 'Mountain View' },
  'Condomínio e segurança': { 'Condomínio fechado': 'Gated Community', 'Portaria 24h': 'Security Guard on Duty', 'Portão eletrônico': 'Electronic Gate', 'Elevador': 'Elevator', 'Aceita pet': 'Pets Allowed' }
};
export const FEATURE = Object.fromEntries(Object.values(CARACTERISTICAS).flatMap((g) => Object.entries(g)));

export const slug = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const semComodos = (tipo) => SEM_COMODOS.includes(tipo);
// Endereço da página do imóvel no site. O código no fim é o que identifica o imóvel.
export const caminhoImovel = (i) => `/imovel/${slug(`${i.tipo} ${i.bairro}`)}-${encodeURIComponent(i.codigo)}/`;
