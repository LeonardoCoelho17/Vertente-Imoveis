// Transforma as linhas da view imoveis_publicos nos dados do site e no arquivo dos portais.
import { TIPOS, COMERCIAIS, CARACTERISTICAS, FEATURE, semComodos, caminhoImovel } from './referencia.js';

const num = (v) => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const paragrafos = (t) => String(t || '').split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
const outras = (i) => String(i.outras || '').split(',').map((s) => s.trim()).filter(Boolean);

// Texto da busca no mapa. Usa só o que a view já liberou: rua e número vêm vazios quando é "só o bairro".
function lugarNoMapa(i) {
  const e = i.endereco || {}; const cidade = `${e.cidade || 'Teresópolis'} - ${e.uf || 'RJ'}`;
  if (!e.rua) return { q: [i.bairro && `Bairro ${i.bairro}`, cidade, 'Brasil'].filter(Boolean).join(', '), zoom: i.bairro ? 14 : 12, precisao: 'bairro' };
  return { q: [e.rua, e.numero, i.bairro, cidade, 'Brasil'].filter(Boolean).join(', '), zoom: e.numero ? 17 : 16, precisao: e.numero ? 'exata' : 'rua' };
}

export function paraSite(linha, urlFoto) {
  const i = { ...linha.dados, codigo: linha.codigo, negocio: linha.negocio };
  const caracteristicas = {};
  for (const [g, itens] of Object.entries(CARACTERISTICAS)) {
    const sel = Object.keys(itens).filter((c) => (i.caracteristicas || []).includes(c));
    if (sel.length) caracteristicas[g] = sel;
  }
  if (outras(i).length) caracteristicas['Outras'] = outras(i);
  const ficha = [['Tipo', i.tipo], ['Finalidade', COMERCIAIS.includes(i.tipo) ? 'Comercial' : 'Residencial'],
    ['Área privativa', i.area && `${num(i.area)} m²`], ['Área total', i.areaTotal && `${num(i.areaTotal)} m²`],
    ['Vagas cobertas', i.vagasCobertas && String(i.vagasCobertas)], ['Ano de construção', i.anoConstrucao && String(i.anoConstrucao)],
    ['Posição do sol', i.posicaoSol], ['Documentação', i.documentacao], ['Situação financeira', i.situacao]].filter(([, v]) => v);
  const o = {
    codigo: i.codigo, url: caminhoImovel(i), negocio: i.negocio, tipo: i.tipo, bairro: i.bairro, titulo: i.titulo,
    preco: i.negocio === 'locacao' ? i.precoLocacao : i.preco, precoLocacao: i.negocio === 'ambos' ? i.precoLocacao : null,
    area: i.area, areaTotal: i.areaTotal, quartos: i.quartos, suites: i.suites, banheiros: i.banheiros, vagas: i.vagas,
    condominio: i.condominio, iptu: i.iptu, iptuPeriodo: i.iptu ? i.iptuPeriodo : null, anoConstrucao: i.anoConstrucao,
    emCondominio: i.emCondominio || !!i.condominio, descricao: paragrafos(i.descricao), caracteristicas, ficha,
    fotos: i.fotos.map((f, n) => ({ src: urlFoto(f.pequena || f.grande), grande: urlFoto(f.grande), alt: f.legenda || `${i.tipo} no ${i.bairro}, foto ${n + 1}` })),
    selo: i.selo || (i.destaque ? 'Destaque' : null), destaque: !!i.destaque, video: /(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(i.video || '')?.[1],
    mapa: lugarNoMapa(i), cidade: i.endereco?.cidade || 'Teresópolis', uf: i.endereco?.uf || 'RJ',
    real: true, data: Date.parse(linha.atualizado_em)
  };
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== ''));
}

const xml = (v) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const tag = (nome, valor, attrs = '') => valor == null || valor === '' ? '' : `<${nome}${attrs}>${xml(valor)}</${nome}>`;
const inteiro = (v) => v ? Math.round(v) : null;

// Padrão VRSync (ZAP, VivaReal e OLX). Os códigos precisam de validação do Canal Pro antes do primeiro envio.
export function gerarVrsync(linhas, config, urlFoto, agora = new Date()) {
  const { dominio, empresa = 'Vertente Imóveis' } = config;
  const contato = config.contato || empresa;
  const anuncios = linhas.map((l) => {
    const i = { ...l.dados, codigo: l.codigo, negocio: l.negocio }; const e = i.endereco || {};
    const venda = l.negocio !== 'locacao', aluguel = l.negocio !== 'venda';
    const feats = [...new Set((i.caracteristicas || []).map((c) => FEATURE[c]).filter(Boolean))];
    const texto = [...paragrafos(i.descricao), outras(i).length ? `Outras características: ${outras(i).join(', ')}.` : ''].filter(Boolean).join('\n\n');
    const uf = (e.uf || 'RJ').toUpperCase();
    return ['<Listing>', tag('ListingID', l.codigo), tag('Title', i.titulo),
      tag('TransactionType', { ambos: 'Sale/Rent', locacao: 'For Rent' }[l.negocio] || 'For Sale'),
      tag('PublicationType', i.tipoAnuncio || 'STANDARD'),
      l.no_site ? tag('DetailViewUrl', dominio + caminhoImovel(i)) : '',
      '<Media>', ...i.fotos.map((f, n) => tag('Item', urlFoto(f.grande), ` medium="image" caption="${xml(f.legenda)}"${n ? '' : ' primary="true"'}`)),
      i.video ? tag('Item', i.video, ' medium="video"') : '', '</Media>',
      '<Details>', tag('UsageType', COMERCIAIS.includes(i.tipo) ? 'Commercial' : 'Residential'), tag('PropertyType', TIPOS[i.tipo]),
      tag('Description', texto),
      venda ? tag('ListPrice', inteiro(i.preco), ' currency="BRL"') : '',
      aluguel ? tag('RentalPrice', inteiro(i.precoLocacao), ' currency="BRL" period="Monthly"') : '',
      tag('PropertyAdministrationFee', inteiro(i.condominio), ' currency="BRL"'),
      tag('YearlyTax', i.iptuPeriodo ? inteiro(i.iptuPeriodo === 'mensal' ? i.iptu * 12 : i.iptu) : null, ' currency="BRL"'),
      tag('LivingArea', inteiro(i.area), ' unit="square metres"'), tag('LotArea', inteiro(i.areaTotal), ' unit="square metres"'),
      ...(semComodos(i.tipo) ? [] : [tag('Bedrooms', i.quartos), tag('Bathrooms', i.banheiros), tag('Suites', i.suites)]),
      tag('Garage', i.vagas, ' type="Parking Space"'), tag('YearBuilt', i.anoConstrucao),
      feats.length ? `<Features>${feats.map((f) => tag('Feature', f)).join('')}</Features>` : '', '</Details>',
      `<Location displayAddress="${{ completo: 'All', rua: 'Street' }[e.exibir] || 'Neighborhood'}">`,
      '<Country abbreviation="BR">Brasil</Country>', tag('State', uf === 'RJ' ? 'Rio de Janeiro' : uf, ` abbreviation="${xml(uf)}"`),
      tag('City', e.cidade || 'Teresópolis'), tag('Neighborhood', i.bairro), tag('Address', e.rua), tag('StreetNumber', e.numero),
      tag('Complement', e.complemento), tag('PostalCode', String(e.cep || '').replace(/\D/g, '')), '</Location>',
      '<ContactInfo>', tag('Name', contato), tag('Email', config.email), tag('Website', dominio), tag('Telephone', config.telefone), '</ContactInfo>',
      '</Listing>'].filter(Boolean).join('\n');
  });
  return ['<?xml version="1.0" encoding="UTF-8"?>',
    '<ListingDataFeed xmlns="http://www.vivareal.com/schemas/1.0/VRSync" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.vivareal.com/schemas/1.0/VRSync http://xml.vivareal.com/vrsync.xsd">',
    '<Header>', tag('Provider', empresa), tag('Email', config.email), tag('ContactName', contato), tag('PublishDate', agora.toISOString().slice(0, 19)), tag('Telephone', config.telefone), '</Header>',
    '<Listings>', ...anuncios, '</Listings>', '</ListingDataFeed>', ''].filter((l, k, t) => l || k === t.length - 1).join('\n');
}
