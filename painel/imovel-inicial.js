// Imóvel real do pacote original, para trazer ao cadastro com um clique (entra como rascunho).
const f = (nome, legenda) => ({ url: `/img/casa-serra-${nome}-g.jpg`, legenda });
export const FOTOS_INICIAIS = [
  f('piscina-jardim', 'Piscina e jardim com a serra ao fundo'), f('piscina-montanha', 'Jardim com piscina e vista para a montanha'),
  f('suite-varanda', 'Suíte com porta em arco para a varanda'), f('suite', 'Suíte com teto de madeira e cômoda'),
  f('area-gourmet', 'Área gourmet com churrasqueira e sala integrada'), f('churrasqueira', 'Churrasqueira com bancada em granito'),
  f('banheiro', 'Banheiro com bancada de granito e pastilhas')
];
export const IMOVEL_INICIAL = {
  codigo: '412651', status: 'rascunho', negocio: 'venda', tipo: 'Casa', bairro: 'Carlos Guinle',
  titulo: 'Casa com piscina, jardim e vista para as montanhas',
  descricao: `Casa de 341,96 m² em um terreno de 753 m² no Carlos Guinle, com jardim gramado, piscina e vista aberta para as montanhas da serra.

São 7 quartos, sendo 3 suítes, e 5 banheiros. A suíte principal tem teto de madeira e porta em arco que se abre para a varanda, de frente para o verde.

A área de lazer reúne piscina, jardim, espaço gourmet com churrasqueira, churrasqueira também na varanda e espaço fitness. São 6 vagas de garagem, 3 cobertas e 3 descobertas.

Imóvel escriturado e quitado, com sol da manhã.`,
  preco: 2350000, iptu: 906.37, iptuPeriodo: '', area: 341.96, areaTotal: 753, quartos: 7, suites: 3, banheiros: 5, vagas: 6, vagasCobertas: 3, anoConstrucao: 2000,
  posicaoSol: 'Manhã', documentacao: 'Escriturada', situacao: 'Quitado', destaque: true,
  caracteristicas: ['Piscina', 'Churrasqueira', 'Espaço gourmet', 'Espaço fitness', 'Jardim', 'Gramado', 'Área de lazer', 'Varanda', 'Sol da manhã'],
  outras: 'Churrasqueira na varanda',
  proprietario: { nome: '', telefone: '', email: '', observacoes: 'A CONFIRMAR antes de publicar:\n- Bairro: Carlos Guinle ou Comary?\n- IPTU de R$ 906,37: mensal ou anual?' }
};
