export const CATEGORIAS_DEPOSITO = [
  { codigo: 'A1', classificacao: 'Depósitos elevados', exemplos: "Caixas-d'água elevadas" },
  { codigo: 'A2', classificacao: 'Depósitos ao nível do solo', exemplos: 'Tambores, tonéis, cisternas' },
  { codigo: 'B', classificacao: 'Depósitos móveis', exemplos: 'Vasos, pratos de plantas, bebedouros' },
  { codigo: 'C', classificacao: 'Depósitos fixos', exemplos: 'Calhas, ralos, piscinas sem tratamento' },
  { codigo: 'D1', classificacao: 'Pneus e materiais rodantes', exemplos: 'Pneus, câmaras de ar' },
  { codigo: 'D2', classificacao: 'Resíduos e materiais removíveis', exemplos: 'Garrafas, latas, sucatas' },
  { codigo: 'E', classificacao: 'Depósitos naturais', exemplos: 'Bromélias, buracos em árvores' },
];

export const exemploCategoria = (codigo) => CATEGORIAS_DEPOSITO.find((c) => c.codigo === codigo);
