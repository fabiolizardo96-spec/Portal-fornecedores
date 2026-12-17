"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FORNECEDORES_20_CIDADES,
  Fornecedor,
} from "../../data/fornecedores-sourcing";
import { createClient } from "../../lib/supabase/client";

type PerfilOperacao = "adm" | "colaborador" | "fornecedor";
type AbaWorkspace = "fornecedores" | "cotacao" | "esteira";
type TipoDocumentoPDF = "cotacao" | "po" | "instrucao_nfe";

type EtapaFluxoCompra =
  | "Orcamento Criado"
  | "Em Aprovacao (REQ)"
  | "PO Emitida (Aprovado)"
  | "Reprovado"
  | "Cancelado";

interface EtapaAprovacaoItem {
  ordem: number;
  cargo:
    | "Requisitante"
    | "Supervisor"
    | "Gerente"
    | "VP da Área"
    | "CEO & Founder";
  responsavel: string;
  status: "concluido" | "pendente" | "aguardando" | "reprovado";
  dataHora?: string;
}

interface AreaCorporativa {
  id: string;
  nome: string;
  costCenterPadrao: string;
  spendCategoryPadrao: string;
  requisitantes: string[];
  supervisor: string;
  gerente: string;
  vp: string;
}

interface OrcamentoRegistro {
  id: string;
  fornecedorId: string;
  fornecedorNome: string;
  areaSolicitante: string;
  requisitanteNome: string;
  costCenter: string;
  spendCategory: string;
  aprovadorArea: string;
  itemNome: string;
  ncm: string;
  quantidade: number;
  descontoPercentual: number;
  modalidade: string;
  prazoPagamento: string;
  modoImposto: "por_fora" | "incluso";
  icms: number;
  ipi: number;
  pisCofins: number;
  iss: number;
  difalSt: number;
  subtotal: number;
  cargaTributaria: number;
  creditoEstimado: number;
  totalNf: number;
  custoLiquido: number;
  comprovanteNome: string | null;
  enviadoEmail: boolean;
  observacoes: string;
  etapaFluxo: EtapaFluxoCompra;
  numeroRequisicao?: string;
  alcadaAprovacao?: string;
  requisicaoGeradaEm?: string;
  trilhaAprovacao?: EtapaAprovacaoItem[];
  numeroPO?: string;
  aprovadoPor?: string;
  poEmitidaEm?: string;
  motivoReprovacao?: string;
  contestacaoFornecedor?: {
    motivo: string;
    detalhes: string;
    registradoEm: string;
  };
  numeroNfe?: string;
  chaveAcessoNfe?: string;
  dataEmissaoNfe?: string;
  statusFinanceiro?: string;
  origem: "ADM & Owner" | "Mesa de Compras";
  criadoEm: string;
}

interface MensagemRegistro {
  id: string;
  fornecedorId: string;
  fornecedorNome: string;
  remetente: string;
  tipo: "Mensagem" | "Solicitação de Reunião" | "Contestação" | "Ajuda";
  assunto: string;
  dataReuniao?: string;
  conteudo: string;
  criadoEm: string;
}

const CEO_APROVADOR_FINAL = "Fabio Lizardo (CEO & Founder)";

const AREAS_CORPORATIVAS: AreaCorporativa[] = [
  {
    id: "operacoes",
    nome: "Operações & Produção Industrial",
    costCenterPadrao: "CC-101 • Produção & Manufatura",
    spendCategoryPadrao: "Direct Materials (Matéria-Prima)",
    requisitantes: ["Camila Rocha", "Diego Martins", "Felipe Tavares"],
    supervisor: "Ricardo Nogueira (Supervisor de Produção)",
    gerente: "Rogério Tavares (Gerente de Operações)",
    vp: "Marcelo Vasconcellos (VP de Operações & Supply)",
  },
  {
    id: "logistica",
    nome: "Logística, Armazenagem & Distribuição",
    costCenterPadrao: "CC-102 • Logística & Distribuição",
    spendCategoryPadrao: "Freight, 3PL & Comex",
    requisitantes: ["Patrícia Alves", "Thiago Ferreira", "Aline Castro"],
    supervisor: "Renato Farias (Supervisor de Logística)",
    gerente: "Sônia Menezes (Gerente de Logística)",
    vp: "Patrícia Mendonça (VP de Logística & Distribuição)",
  },
  {
    id: "comex",
    nome: "Comércio Exterior (Comex) & Importação/Exportação",
    costCenterPadrao: "CC-103 • Comex & Operações Aduaneiras",
    spendCategoryPadrao: "Freight, 3PL & Comex",
    requisitantes: ["Beatriz Ramos", "Caio Nogueira", "Marina Peixoto"],
    supervisor: "Carla Guimarães (Supervisora Aduaneira)",
    gerente: "Eduardo Vasconcelos (Gerente de Comex)",
    vp: "Alexandre Drummond (VP de Comércio Exterior)",
  },
  {
    id: "ti",
    nome: "Tecnologia da Informação (TI) & Sistemas",
    costCenterPadrao: "CC-104 • TI & Sistemas",
    spendCategoryPadrao: "IT, SaaS & Cloud Infrastructure",
    requisitantes: ["Rafael Souza", "Juliana Lima", "Lucas Mendes"],
    supervisor: "Bruno Salgado (Supervisor de Infraestrutura)",
    gerente: "Andréia Campos (Gerente de TI)",
    vp: "Renata Alencar (VP de Tecnologia & Digital)",
  },
  {
    id: "facilities",
    nome: "Manutenção & Facilities / Predial",
    costCenterPadrao: "CC-105 • Facilities & Predial",
    spendCategoryPadrao: "MRO & Facilities Maintenance",
    requisitantes: ["Marcos Oliveira", "Vanessa Duarte", "Rodrigo Paiva"],
    supervisor: "Cláudio Ribeiro (Supervisor de Facilities)",
    gerente: "Silvana Peixoto (Gerente de Manutenção)",
    vp: "Marcelo Vasconcellos (VP de Operações & Supply)",
  },
  {
    id: "marketing-comercial",
    nome: "Marketing, Comercial & Trade",
    costCenterPadrao: "CC-106 • Comercial & Marketing",
    spendCategoryPadrao: "Marketing, Trade & Events",
    requisitantes: ["Larissa Prado", "Gustavo Costa", "Bianca Soares"],
    supervisor: "Gustavo Bernardes (Supervisor de Trade)",
    gerente: "Priscila Teixeira (Gerente Comercial & Trade)",
    vp: "Juliana Monteiro (VP Comercial & Marketing)",
  },
  {
    id: "rh-admin",
    nome: "Recursos Humanos (RH) & Administrativo",
    costCenterPadrao: "CC-107 • RH & Administrativo",
    spendCategoryPadrao: "G&A & Indirect Services",
    requisitantes: ["Fernanda Reis", "Bruno Carvalho", "Paula Azevedo"],
    supervisor: "Daniela Moreira (Supervisora de RH)",
    gerente: "Mônica Guedes (Gerente de RH & Admin)",
    vp: "Beatriz Andrade (VP de Pessoas & Gestão)",
  },
  {
    id: "financeiro-juridico",
    nome: "Financeiro, Controladoria & Jurídico",
    costCenterPadrao: "CC-108 • Financeiro & Controladoria",
    spendCategoryPadrao: "Professional Services & Advisory",
    requisitantes: ["Alan Moreira", "Tatiane Pinto", "Vinícius Macedo"],
    supervisor: "Sérgio Lacerda (Supervisor Contábil)",
    gerente: "Henrique Cavalcanti (Gerente Financeiro / Controller)",
    vp: "Carlos Eduardo Fontes (VP Financeiro — CFO)",
  },
];

const COST_CENTERS = [
  "CC-101 • Produção & Manufatura",
  "CC-102 • Logística & Distribuição",
  "CC-103 • Comex & Operações Aduaneiras",
  "CC-104 • TI & Sistemas",
  "CC-105 • Facilities & Predial",
  "CC-106 • Comercial & Marketing",
  "CC-107 • RH & Administrativo",
  "CC-108 • Financeiro & Controladoria",
];

const SPEND_CATEGORIES = [
  "Direct Materials (Matéria-Prima)",
  "Packaging & Fulfillment",
  "Freight, 3PL & Comex",
  "MRO & Facilities Maintenance",
  "IT, SaaS & Cloud Infrastructure",
  "Professional Services & Advisory",
  "Marketing, Trade & Events",
  "G&A & Indirect Services",
];

const COLABORADOR_RESPONSAVEL = {
  nome: "Lucas Andrade — Strategic Buyer (Atlas Supply)",
  email: "compras@atlassupply.com.br",
  ramal: "(11) 4000-8920 • Ramal 204",
};

const TEMA_POR_PERFIL: Record<
  PerfilOperacao,
  {
    imagemFundo: string;
    altFundo: string;
    overlayHeader: string;
    overlayPagina: string;
    bordaDestaque: string;
  }
> = {
  adm: {
    imagemFundo: "/images/parceria-comercial.jpg",
    altFundo: "Ambiente executivo e governança Atlas Supply",
    overlayHeader:
      "bg-gradient-to-r from-stone-950/95 via-stone-900/90 to-amber-950/85",
    overlayPagina: "bg-slate-100/95",
    bordaDestaque: "border-slate-200",
  },
  colaborador: {
    imagemFundo: "/images/acesso-colaborador.jpg",
    altFundo: "Mesa de compras e negociação com fornecedores",
    overlayHeader:
      "bg-gradient-to-r from-slate-950/95 via-slate-900/90 to-blue-950/85",
    overlayPagina: "bg-slate-100/95",
    bordaDestaque: "border-slate-200",
  },
  fornecedor: {
    imagemFundo: "/images/acesso-fornecedor.jpg",
    altFundo: "Operação comercial e abastecimento do fornecedor parceiro",
    overlayHeader:
      "bg-gradient-to-r from-emerald-950/95 via-slate-950/90 to-teal-950/85",
    overlayPagina: "bg-slate-100/95",
    bordaDestaque: "border-slate-200",
  },
};

function formatarMoeda(valor: number): string {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function agoraFormatado(): string {
  return new Date().toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function hojeDataBr(): string {
  return new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function parseDataBr(str?: string): Date | null {
  if (!str) return null;
  const limpa = str.split(",")[0].trim();
  const partes = limpa.split("/");
  if (partes.length !== 3) return null;
  const [dia, mes, ano] = partes.map(Number);
  if (!dia || !mes || !ano) return null;
  return new Date(ano, mes - 1, dia);
}

function extrairDiasPrazo(prazo: string): number {
  const lower = prazo.toLowerCase();
  if (lower.includes("prepayment") || lower.includes("à vista")) return 0;
  if (lower.includes("15")) return 15;
  if (lower.includes("30 / 60") || lower.includes("30/60")) return 45;
  if (lower.includes("60")) return 60;
  if (lower.includes("letter of credit")) return 30;
  return 30;
}

function calcularDataVencimento(dataBaseStr: string, prazo: string): string {
  const base = parseDataBr(dataBaseStr) || new Date();
  const dias = extrairDiasPrazo(prazo);
  const vencimento = new Date(base);
  vencimento.setDate(vencimento.getDate() + dias);
  return vencimento.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function calcularRetencaoPadrao(
  totalNf: number,
  fornecedor?: Fornecedor
): number {
  const aliq =
    fornecedor?.regimeTributario === "Lucro Real"
      ? 0.0465
      : fornecedor?.regimeTributario === "Lucro Presumido"
      ? 0.0615
      : 0.015;
  return Number((totalNf * aliq).toFixed(2));
}

function limparTituloOperacional(titulo: string): string {
  return titulo.replace(/^Case\s*\d+\s*•\s*/i, "");
}

function nomeCurtoResponsavel(responsavel: string): string {
  return responsavel.split("(")[0].trim();
}

function badgeEscopoCor(escopo: string): string {
  if (escopo.includes("Importação") && escopo.includes("Exportação")) {
    return "bg-purple-50 text-purple-900 border-purple-200";
  }
  if (escopo === "Importação") {
    return "bg-sky-50 text-sky-900 border-sky-200";
  }
  if (escopo === "Exportação") {
    return "bg-amber-50 text-amber-900 border-amber-200";
  }
  if (escopo === "Local / Regional") {
    return "bg-teal-50 text-teal-900 border-teal-200";
  }
  return "bg-slate-100 text-slate-800 border-slate-200";
}

function construirTrilhaPorValor(
  orcamento: OrcamentoRegistro,
  dataAbertura: string
): EtapaAprovacaoItem[] {
  const area =
    AREAS_CORPORATIVAS.find((a) => a.nome === orcamento.areaSolicitante) ||
    AREAS_CORPORATIVAS[0];

  const etapas: EtapaAprovacaoItem[] = [
    {
      ordem: 1,
      cargo: "Requisitante",
      responsavel: `${orcamento.requisitanteNome} (${area.nome})`,
      status: "concluido",
      dataHora: dataAbertura,
    },
    {
      ordem: 2,
      cargo: "Supervisor",
      responsavel: area.supervisor,
      status: "pendente",
    },
    {
      ordem: 3,
      cargo: "Gerente",
      responsavel: area.gerente,
      status: "aguardando",
    },
  ];

  if (orcamento.totalNf > 50000) {
    etapas.push({
      ordem: 4,
      cargo: "VP da Área",
      responsavel: area.vp,
      status: "aguardando",
    });
  }

  if (orcamento.totalNf > 100000) {
    etapas.push({
      ordem: 5,
      cargo: "CEO & Founder",
      responsavel: CEO_APROVADOR_FINAL,
      status: "aguardando",
    });
  }

  return etapas;
}

function normalizarTrilhaParaExibicao(
  orc: OrcamentoRegistro,
  trilhaBruta: EtapaAprovacaoItem[]
): EtapaAprovacaoItem[] {
  if (orc.etapaFluxo === "PO Emitida (Aprovado)") {
    return trilhaBruta.map((etapa) => ({
      ...etapa,
      status: "concluido",
      dataHora: etapa.dataHora || orc.poEmitidaEm || orc.requisicaoGeradaEm,
    }));
  }

  if (orc.etapaFluxo === "Orcamento Criado") {
    return trilhaBruta.map((etapa) =>
      etapa.ordem === 1
        ? { ...etapa, status: "concluido" }
        : { ...etapa, status: "aguardando" }
    );
  }

  return trilhaBruta;
}

function descricaoFaixaAlcada(totalNf: number): string {
  if (totalNf <= 50000) {
    return "Tier 1 (≤ R$ 50k): Requester → Supervisor → Manager → PO";
  }
  if (totalNf <= 100000) {
    return "Tier 2 (R$ 50k–R$ 100k): Requester → Supervisor → Manager → VP → PO";
  }
  return "Tier 3 (> R$ 100k): Requester → Supervisor → Manager → VP → CEO → PO";
}

function mapLinhaParaOrcamento(row: Record<string, unknown>): OrcamentoRegistro {
  return {
    id: String(row.id),
    fornecedorId: String(row.fornecedor_id),
    fornecedorNome: String(row.fornecedor_nome),
    areaSolicitante: String(row.area_solicitante),
    requisitanteNome: String(row.requisitante_nome),
    costCenter: String(row.cost_center),
    spendCategory: String(row.spend_category),
    aprovadorArea: String(row.aprovador_area),
    itemNome: String(row.item_nome),
    ncm: String(row.ncm),
    quantidade: Number(row.quantidade),
    descontoPercentual: Number(row.desconto_percentual || 0),
    modalidade: String(row.modalidade),
    prazoPagamento: String(row.prazo_pagamento),
    modoImposto: row.modo_imposto === "incluso" ? "incluso" : "por_fora",
    icms: Number(row.icms || 0),
    ipi: Number(row.ipi || 0),
    pisCofins: Number(row.pis_cofins || 0),
    iss: Number(row.iss || 0),
    difalSt: Number(row.difal_st || 0),
    subtotal: Number(row.subtotal),
    cargaTributaria: Number(row.carga_tributaria),
    creditoEstimado: Number(row.credito_estimado),
    totalNf: Number(row.total_nf),
    custoLiquido: Number(row.custo_liquido),
    comprovanteNome: row.comprovante_nome ? String(row.comprovante_nome) : null,
    enviadoEmail: Boolean(row.enviado_email),
    observacoes: String(row.observacoes || ""),
    etapaFluxo: row.etapa_fluxo as EtapaFluxoCompra,
    numeroRequisicao: row.numero_requisicao
      ? String(row.numero_requisicao)
      : undefined,
    alcadaAprovacao: row.alcada_aprovacao
      ? String(row.alcada_aprovacao)
      : undefined,
    requisicaoGeradaEm: row.requisicao_gerada_em
      ? String(row.requisicao_gerada_em)
      : undefined,
    trilhaAprovacao: Array.isArray(row.trilha_aprovacao)
      ? (row.trilha_aprovacao as EtapaAprovacaoItem[])
      : undefined,
    numeroPO: row.numero_po ? String(row.numero_po) : undefined,
    aprovadoPor: row.aprovado_por ? String(row.aprovado_por) : undefined,
    poEmitidaEm: row.po_emitida_em ? String(row.po_emitida_em) : undefined,
    motivoReprovacao: row.motivo_reprovacao
      ? String(row.motivo_reprovacao)
      : undefined,
    contestacaoFornecedor:
      row.contestacao_fornecedor as OrcamentoRegistro["contestacaoFornecedor"],
    numeroNfe: row.numero_nfe ? String(row.numero_nfe) : undefined,
    chaveAcessoNfe: row.chave_acesso_nfe
      ? String(row.chave_acesso_nfe)
      : undefined,
    dataEmissaoNfe: row.data_emissao_nfe
      ? String(row.data_emissao_nfe)
      : undefined,
    statusFinanceiro: row.status_financeiro
      ? String(row.status_financeiro)
      : undefined,
    origem:
      row.origem === "ADM & Owner" ? "ADM & Owner" : "Mesa de Compras",
    criadoEm: String(row.criado_em),
  };
}

function mapOrcamentoParaLinha(o: OrcamentoRegistro) {
  return {
    id: o.id,
    fornecedor_id: o.fornecedorId,
    fornecedor_nome: o.fornecedorNome,
    area_solicitante: o.areaSolicitante,
    requisitante_nome: o.requisitanteNome,
    cost_center: o.costCenter,
    spend_category: o.spendCategory,
    aprovador_area: o.aprovadorArea,
    item_nome: o.itemNome,
    ncm: o.ncm,
    quantidade: o.quantidade,
    desconto_percentual: o.descontoPercentual,
    modalidade: o.modalidade,
    prazo_pagamento: o.prazoPagamento,
    modo_imposto: o.modoImposto,
    icms: o.icms,
    ipi: o.ipi,
    pis_cofins: o.pisCofins,
    iss: o.iss,
    difal_st: o.difalSt,
    subtotal: o.subtotal,
    carga_tributaria: o.cargaTributaria,
    credito_estimado: o.creditoEstimado,
    total_nf: o.totalNf,
    custo_liquido: o.custoLiquido,
    comprovante_nome: o.comprovanteNome,
    enviado_email: o.enviadoEmail,
    observacoes: o.observacoes,
    etapa_fluxo: o.etapaFluxo,
    numero_requisicao: o.numeroRequisicao ?? null,
    alcada_aprovacao: o.alcadaAprovacao ?? null,
    requisicao_gerada_em: o.requisicaoGeradaEm ?? null,
    trilha_aprovacao: o.trilhaAprovacao ?? null,
    numero_po: o.numeroPO ?? null,
    aprovado_por: o.aprovadoPor ?? null,
    po_emitida_em: o.poEmitidaEm ?? null,
    motivo_reprovacao: o.motivoReprovacao ?? null,
    contestacao_fornecedor: o.contestacaoFornecedor ?? null,
    numero_nfe: o.numeroNfe ?? null,
    chave_acesso_nfe: o.chaveAcessoNfe ?? null,
    data_emissao_nfe: o.dataEmissaoNfe ?? null,
    status_financeiro: o.statusFinanceiro ?? "Aguardando NF-e",
    origem: o.origem,
    criado_em: o.criadoEm,
  };
}

function mapLinhaParaMensagem(row: Record<string, unknown>): MensagemRegistro {
  return {
    id: String(row.id),
    fornecedorId: String(row.fornecedor_id),
    fornecedorNome: String(row.fornecedor_nome),
    remetente: String(row.remetente),
    tipo: row.tipo as MensagemRegistro["tipo"],
    assunto: String(row.assunto),
    dataReuniao: row.data_reuniao ? String(row.data_reuniao) : undefined,
    conteudo: String(row.conteudo),
    criadoEm: String(row.criado_em),
  };
}

function OperacoesConteudo() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const perfilParam = searchParams.get("perfil");
  const usuarioParam = searchParams.get("usuario");
  const convidadoParam = searchParams.get("convidado");
  const supabase = useMemo(() => createClient(), []);

  const perfil: PerfilOperacao =
    perfilParam === "adm"
      ? "adm"
      : perfilParam === "fornecedor"
      ? "fornecedor"
      : "colaborador";

  // Modo Convidado atua como sandbox somente leitura sem expor e-mail na URL
  const isModoConvidado =
    convidadoParam === "1" ||
    perfilParam === "convidado" ||
    (typeof usuarioParam === "string" &&
      usuarioParam.toLowerCase().includes("convidado"));

  const usuarioExibido = isModoConvidado
    ? "Sessão Convidado • Somente Leitura"
    : usuarioParam ||
      (perfil === "adm"
        ? "fabioz96@hotmail.com"
        : perfil === "colaborador"
        ? COLABORADOR_RESPONSAVEL.email
        : "mariana.costa@packsul.com.br");

  const podeSelecionarTodosFornecedores =
    perfil === "adm" || perfil === "colaborador" || isModoConvidado;

  const tema = TEMA_POR_PERFIL[perfil];
  const temVisaoGlobal = perfil === "adm" || perfil === "colaborador";

  const linkFinanceiro = isModoConvidado
    ? `/financeiro?perfil=${perfil}&convidado=1`
    : `/financeiro?perfil=${perfil}&usuario=${encodeURIComponent(
        usuarioExibido
      )}`;

  const [abaAtiva, setAbaAtiva] = useState<AbaWorkspace>(
    perfil === "fornecedor" ? "esteira" : "cotacao"
  );
  const [detalhesFornecedorAbertos, setDetalhesFornecedorAbertos] =
    useState<boolean>(false);
  const [impostosAbertos, setImpostosAbertos] = useState<boolean>(false);
  const [trilhasExpandidas, setTrilhasExpandidas] = useState<
    Record<string, boolean>
  >({});
  const [carregandoBanco, setCarregandoBanco] = useState<boolean>(true);

  const [documentoModal, setDocumentoModal] = useState<{
    orcamento: OrcamentoRegistro;
    tipo: TipoDocumentoPDF;
  } | null>(null);

  const [nfeModalOrcamento, setNfeModalOrcamento] =
    useState<OrcamentoRegistro | null>(null);
  const [inputNumeroNfe, setInputNumeroNfe] = useState<string>("");
  const [inputChaveAcesso, setInputChaveAcesso] = useState<string>("");
  const [inputDataEmissaoNfe, setInputDataEmissaoNfe] = useState<string>(
    hojeDataBr()
  );

  const [fornecedores, setFornecedores] = useState<Fornecedor[]>(
    FORNECEDORES_20_CIDADES
  );
  const [fornecedorId, setFornecedorId] = useState<string>(
    FORNECEDORES_20_CIDADES[0].id
  );

  const [areaId, setAreaId] = useState<string>(AREAS_CORPORATIVAS[0].id);
  const areaAtual = useMemo(
    () =>
      AREAS_CORPORATIVAS.find((a) => a.id === areaId) || AREAS_CORPORATIVAS[0],
    [areaId]
  );
  const [requisitanteNome, setRequisitanteNome] = useState<string>(
    AREAS_CORPORATIVAS[0].requisitantes[0]
  );
  const [costCenter, setCostCenter] = useState<string>(
    AREAS_CORPORATIVAS[0].costCenterPadrao
  );
  const [spendCategory, setSpendCategory] = useState<string>(
    AREAS_CORPORATIVAS[0].spendCategoryPadrao
  );
  const [aprovadorArea, setAprovadorArea] = useState<string>(
    AREAS_CORPORATIVAS[0].gerente
  );

  function handleTrocarArea(novaAreaId: string) {
    setAreaId(novaAreaId);
    const encontrada = AREAS_CORPORATIVAS.find((a) => a.id === novaAreaId);
    if (encontrada) {
      setRequisitanteNome(encontrada.requisitantes[0]);
      setCostCenter(encontrada.costCenterPadrao);
      setSpendCategory(encontrada.spendCategoryPadrao);
      setAprovadorArea(encontrada.gerente);
    }
  }

  const [buscaFornecedor, setBuscaFornecedor] = useState("");
  const [filtroRegiao, setFiltroRegiao] = useState("TODAS");
  const [filtroCategoria, setFiltroCategoria] = useState("TODAS");
  const [filtroEscopo, setFiltroEscopo] = useState("TODOS");

  const fornecedorAtual = useMemo(() => {
    if (perfil === "fornecedor" && !isModoConvidado) {
      return fornecedores[0];
    }
    return (
      fornecedores.find((f) => f.id === fornecedorId) || fornecedores[0]
    );
  }, [perfil, isModoConvidado, fornecedores, fornecedorId]);

  const categoriasDisponiveis = useMemo(() => {
    const unicas = Array.from(new Set(fornecedores.map((f) => f.categoria)));
    return ["TODAS", ...unicas];
  }, [fornecedores]);

  const fornecedoresFiltrados = useMemo(() => {
    return fornecedores.filter((f) => {
      const bateRegiao =
        filtroRegiao === "TODAS" || f.regiao === filtroRegiao;
      const bateCategoria =
        filtroCategoria === "TODAS" || f.categoria === filtroCategoria;
      const bateEscopo =
        filtroEscopo === "TODOS" || f.escopoAtuacao === filtroEscopo;
      const termo = buscaFornecedor.trim().toLowerCase();
      const bateBusca =
        !termo ||
        f.nome.toLowerCase().includes(termo) ||
        f.cidade.toLowerCase().includes(termo) ||
        f.uf.toLowerCase().includes(termo) ||
        f.cnpj.toLowerCase().includes(termo) ||
        f.categoria.toLowerCase().includes(termo) ||
        f.caseTitulo.toLowerCase().includes(termo) ||
        f.itens.some((it) => it.nome.toLowerCase().includes(termo));
      return bateRegiao && bateCategoria && bateEscopo && bateBusca;
    });
  }, [
    fornecedores,
    buscaFornecedor,
    filtroRegiao,
    filtroCategoria,
    filtroEscopo,
  ]);

  const spendTotalCarteira = useMemo(() => {
    return fornecedores.reduce((acc, f) => acc + f.spendAnualFicticio, 0);
  }, [fornecedores]);

  const [itemId, setItemId] = useState<string>(fornecedorAtual.itens[0].id);
  const itemSelecionado = useMemo(() => {
    return (
      fornecedorAtual.itens.find((i) => i.id === itemId) ||
      fornecedorAtual.itens[0]
    );
  }, [fornecedorAtual, itemId]);

  const [quantidade, setQuantidade] = useState<number>(
    itemSelecionado.pedidoMinimo
  );
  const [desconto, setDesconto] = useState<number>(0);
  const [modalidade, setModalidade] = useState<string>("Spot Buy / Lote Único");
  const [prazoPagamento, setPrazoPagamento] = useState<string>("Net 30 (30d)");

  const [comprovanteNome, setComprovanteNome] = useState<string | null>(null);
  const [enviarEmailAuto, setEnviarEmailAuto] = useState<boolean>(true);

  const [modoImposto, setModoImposto] = useState<"por_fora" | "incluso">(
    "por_fora"
  );
  const [icms, setIcms] = useState<number>(18);
  const [ipi, setIpi] = useState<number>(5);
  const [pisCofins, setPisCofins] = useState<number>(9.25);
  const [iss, setIss] = useState<number>(0);
  const [difalSt, setDifalSt] = useState<number>(0);
  const [observacoes, setObservacoes] = useState<string>("");

  const [seqRequisicao, setSeqRequisicao] = useState<number>(4810);
  const [seqPO, setSeqPO] = useState<number>(9104);

  const [orcamentos, setOrcamentos] = useState<OrcamentoRegistro[]>([]);
  const [escopoLista, setEscopoLista] = useState<"este" | "todos">(
    perfil === "adm" || isModoConvidado ? "todos" : "este"
  );
  const [filtroEtapa, setFiltroEtapa] = useState<
    | "Todos"
    | "Orcamento Criado"
    | "Em Aprovacao (REQ)"
    | "PO Emitida (Aprovado)"
    | "Cancelado"
  >("Todos");

  useEffect(() => {
    if (perfil === "fornecedor") {
      setAbaAtiva("esteira");
    } else if (abaAtiva === "esteira" && orcamentos.length === 0) {
      setAbaAtiva("cotacao");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perfil]);

  useEffect(() => {
    if (perfil === "adm" || isModoConvidado) {
      setEscopoLista("todos");
    } else if (perfil === "colaborador") {
      setEscopoLista("este");
    }
  }, [perfil, isModoConvidado]);

  const [avisoSistema, setAvisoSistema] = useState<string | null>(null);

  const [modalMensagemAberto, setModalMensagemAberto] =
    useState<boolean>(false);
  const [tipoContato, setTipoContato] = useState<
    "Mensagem" | "Solicitação de Reunião" | "Contestação" | "Ajuda"
  >("Mensagem");
  const [orcamentoAlvoId, setOrcamentoAlvoId] = useState<string>("");
  const [assuntoContato, setAssuntoContato] = useState<string>("");
  const [dataReuniao, setDataReuniao] = useState<string>("");
  const [textoContato, setTextoContato] = useState<string>("");
  const [mensagens, setMensagens] = useState<MensagemRegistro[]>([]);

  function notificar(msg: string) {
    setAvisoSistema(msg);
    setTimeout(() => setAvisoSistema(null), 5500);
  }

  function bloquearEmSandboxConvidado(): boolean {
    if (!isModoConvidado) return false;
    notificar(
      "Modo Convidado em sandbox somente leitura: alterações e gravações no banco estão desativadas."
    );
    return true;
  }

  useEffect(() => {
    async function carregarDadosSupabase() {
      if (!supabase) {
        setCarregandoBanco(false);
        return;
      }

      const [
        { data: orcsData, error: orcsErr },
        { data: msgsData, error: msgsErr },
      ] = await Promise.all([
        supabase
          .from("orcamentos_p2p")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("mensagens_p2p")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

      if (orcsErr) {
        notificar(`Aviso ao carregar registros P2P: ${orcsErr.message}`);
      } else if (orcsData) {
        const lista = orcsData.map((r) =>
          mapLinhaParaOrcamento(r as Record<string, unknown>)
        );
        setOrcamentos(lista);

        const maiorReq = lista.reduce((max, o) => {
          const m = o.numeroRequisicao?.match(/REQ-2026-(\d+)/);
          return m ? Math.max(max, Number(m[1])) : max;
        }, 4809);
        setSeqRequisicao(maiorReq + 1);

        const maiorPO = lista.reduce((max, o) => {
          const m = o.numeroPO?.match(/PO-2026-(\d+)/);
          return m ? Math.max(max, Number(m[1])) : max;
        }, 9103);
        setSeqPO(maiorPO + 1);
      }

      if (msgsErr) {
        notificar(`Aviso ao carregar mensagens: ${msgsErr.message}`);
      } else if (msgsData) {
        setMensagens(
          msgsData.map((r) =>
            mapLinhaParaMensagem(r as Record<string, unknown>)
          )
        );
      }

      setCarregandoBanco(false);
    }

    carregarDadosSupabase();
  }, [supabase]);

  function alternarPerfil(novoPerfil: PerfilOperacao) {
    if (isModoConvidado) {
      router.push(`/operacoes?perfil=${novoPerfil}&convidado=1`);
      return;
    }

    const emailPorPerfil =
      novoPerfil === "adm"
        ? "fabioz96@hotmail.com"
        : novoPerfil === "colaborador"
        ? COLABORADOR_RESPONSAVEL.email
        : "mariana.costa@packsul.com.br";

    router.push(
      `/operacoes?perfil=${novoPerfil}&usuario=${encodeURIComponent(
        emailPorPerfil
      )}`
    );
  }

  function selecionarFornecedor(
    novoFornecedor: Fornecedor,
    irParaCotacao = false
  ) {
    setFornecedorId(novoFornecedor.id);
    const primeiroItem = novoFornecedor.itens[0];
    setItemId(primeiroItem.id);
    setQuantidade(primeiroItem.pedidoMinimo);
    setDesconto(0);
    setComprovanteNome(null);
    setObservacoes("");
    if (irParaCotacao) {
      setAbaAtiva("cotacao");
    }
  }

  function alterarStatusContratoAdm(novoStatus: string) {
    if (bloquearEmSandboxConvidado()) return;
    setFornecedores((prev) =>
      prev.map((f) =>
        f.id === fornecedorAtual.id ? { ...f, contratoStatus: novoStatus } : f
      )
    );
    notificar(
      `SLA / Status contratual de ${fornecedorAtual.nome} atualizado para "${novoStatus}".`
    );
  }

  function handleTrocarItem(novoItemId: string) {
    setItemId(novoItemId);
    const encontrado = fornecedorAtual.itens.find((i) => i.id === novoItemId);
    if (encontrado) {
      setQuantidade(encontrado.pedidoMinimo);
    }
  }

  function copiarTexto(texto: string, label: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(texto).catch(() => {});
    }
    notificar(`${label} copiado para a área de transferência.`);
  }

  function abrirDocumentoPDF(
    orc: OrcamentoRegistro,
    tipoPreferido?: TipoDocumentoPDF
  ) {
    const tipoInicial: TipoDocumentoPDF =
      tipoPreferido ||
      (orc.etapaFluxo === "PO Emitida (Aprovado)" ? "po" : "cotacao");
    setDocumentoModal({ orcamento: orc, tipo: tipoInicial });
  }

  function imprimirDocumentoAtual() {
    if (typeof window !== "undefined") {
      window.print();
    }
  }

  function abrirModalInformarNfe(orc: OrcamentoRegistro) {
    if (bloquearEmSandboxConvidado()) return;
    setNfeModalOrcamento(orc);
    setInputNumeroNfe(orc.numeroNfe || "");
    setInputChaveAcesso(orc.chaveAcessoNfe || "");
    setInputDataEmissaoNfe(orc.dataEmissaoNfe || hojeDataBr());
  }

  async function handleSalvarNfeFornecedor(e: React.FormEvent) {
    e.preventDefault();
    if (!nfeModalOrcamento) return;
    if (bloquearEmSandboxConvidado()) return;

    const numeroLimpo = inputNumeroNfe.trim();
    const chaveLimpa = inputChaveAcesso.replace(/\D/g, "").trim();
    const dataLimpa = inputDataEmissaoNfe.trim() || hojeDataBr();

    if (!numeroLimpo) {
      notificar("Informe o número da NF-e emitida pelo fornecedor.");
      return;
    }

    const forn = FORNECEDORES_20_CIDADES.find(
      (f) => f.id === nfeModalOrcamento.fornecedorId
    );
    const dataPrevista = calcularDataVencimento(
      dataLimpa,
      nfeModalOrcamento.prazoPagamento
    );
    const retencao = calcularRetencaoPadrao(nfeModalOrcamento.totalNf, forn);
    const valorLiquido = Math.max(
      0,
      Number((nfeModalOrcamento.totalNf - retencao).toFixed(2))
    );

    if (supabase) {
      const { error } = await supabase
        .from("orcamentos_p2p")
        .update({
          numero_nfe: numeroLimpo,
          chave_acesso_nfe: chaveLimpa || null,
          data_emissao_nfe: dataLimpa,
          data_prevista_pagamento: dataPrevista,
          retencao_impostos: retencao,
          valor_liquido_pagar: valorLiquido,
          status_financeiro: "Em Conferência (3-Way)",
        })
        .eq("id", nfeModalOrcamento.id);

      if (error) {
        notificar(`Erro ao registrar NF-e no Supabase: ${error.message}`);
        return;
      }
    }

    setOrcamentos((prev) =>
      prev.map((o) =>
        o.id === nfeModalOrcamento.id
          ? {
              ...o,
              numeroNfe: numeroLimpo,
              chaveAcessoNfe: chaveLimpa || undefined,
              dataEmissaoNfe: dataLimpa,
              statusFinanceiro: "Em Conferência (3-Way)",
            }
          : o
      )
    );

    notificar(
      `NF-e ${numeroLimpo} enviada para conferência 3-Way no Financeiro. Previsão de pagamento: ${dataPrevista}.`
    );
    setNfeModalOrcamento(null);
  }

  function abrirModalFornecedor(
    modo: "Contestação" | "Ajuda" | "Mensagem",
    orc?: OrcamentoRegistro
  ) {
    setTipoContato(modo);
    setOrcamentoAlvoId(orc ? orc.id : "");
    if (modo === "Contestação" && orc) {
      setAssuntoContato(
        `Dispute / Contestação — ${orc.id}${
          orc.numeroPO ? ` / ${orc.numeroPO}` : ""
        }`
      );
    } else if (modo === "Ajuda") {
      setAssuntoContato("Compliance Fiscal, NF-e & PO Matching");
    } else {
      setAssuntoContato("");
    }
    setModalMensagemAberto(true);
  }

  const calculos = useMemo(() => {
    const qtdValida = Math.max(0, Number(quantidade) || 0);
    const descValido = Math.min(100, Math.max(0, Number(desconto) || 0));
    const bruto = qtdValida * itemSelecionado.precoUnitario;
    const subtotal = bruto * (1 - descValido / 100);

    const aliqTotal =
      (Number(icms) || 0) +
      (Number(ipi) || 0) +
      (Number(pisCofins) || 0) +
      (Number(iss) || 0) +
      (Number(difalSt) || 0);

    const cargaTributaria = subtotal * (aliqTotal / 100);

    const aliqCredito =
      fornecedorAtual.regimeTributario === "Lucro Real"
        ? (Number(icms) || 0) + (Number(pisCofins) || 0)
        : 0;
    const creditoEstimado = subtotal * (aliqCredito / 100);

    const totalNf =
      modoImposto === "por_fora" ? subtotal + cargaTributaria : subtotal;
    const custoLiquido = Math.max(0, totalNf - creditoEstimado);

    return {
      subtotal,
      cargaTributaria,
      creditoEstimado,
      totalNf,
      custoLiquido,
    };
  }, [
    quantidade,
    desconto,
    itemSelecionado,
    icms,
    ipi,
    pisCofins,
    iss,
    difalSt,
    modoImposto,
    fornecedorAtual.regimeTributario,
  ]);

  async function handleGuardarOrcamento(e: React.FormEvent) {
    e.preventDefault();
    if (!temVisaoGlobal || bloquearEmSandboxConvidado()) return;

    const maiorNumero = orcamentos.reduce((max, o) => {
      const m = o.id.match(/ORC-(\d+)/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 100);
    const novoId = `ORC-${maiorNumero + 1}`;

    const novo: OrcamentoRegistro = {
      id: novoId,
      fornecedorId: fornecedorAtual.id,
      fornecedorNome: fornecedorAtual.nome,
      areaSolicitante: areaAtual.nome,
      requisitanteNome: requisitanteNome.trim() || areaAtual.requisitantes[0],
      costCenter,
      spendCategory,
      aprovadorArea,
      itemNome: itemSelecionado.nome,
      ncm: itemSelecionado.ncm,
      quantidade: Math.max(1, Number(quantidade) || 1),
      descontoPercentual: Number(desconto) || 0,
      modalidade,
      prazoPagamento,
      modoImposto,
      icms: Number(icms) || 0,
      ipi: Number(ipi) || 0,
      pisCofins: Number(pisCofins) || 0,
      iss: Number(iss) || 0,
      difalSt: Number(difalSt) || 0,
      subtotal: calculos.subtotal,
      cargaTributaria: calculos.cargaTributaria,
      creditoEstimado: calculos.creditoEstimado,
      totalNf: calculos.totalNf,
      custoLiquido: calculos.custoLiquido,
      comprovanteNome,
      enviadoEmail: enviarEmailAuto,
      observacoes: observacoes.trim(),
      etapaFluxo: "Orcamento Criado",
      origem: perfil === "adm" ? "ADM & Owner" : "Mesa de Compras",
      criadoEm: agoraFormatado(),
    };

    if (supabase) {
      const { error } = await supabase
        .from("orcamentos_p2p")
        .insert(mapOrcamentoParaLinha(novo));
      if (error) {
        notificar(`Erro ao persistir RFQ/PR no Supabase: ${error.message}`);
        return;
      }
    }

    setOrcamentos((prev) => [novo, ...prev]);
    setObservacoes("");
    setComprovanteNome(null);
    setAbaAtiva("esteira");
    notificar(
      `${novoId} registrado (${descricaoFaixaAlcada(
        novo.totalNf
      )}). Pronto para emissão de PR ou PDF.`
    );
  }

  async function gerarRequisicao(orcamento: OrcamentoRegistro) {
    if (!temVisaoGlobal || bloquearEmSandboxConvidado()) return;
    const numReq = `REQ-2026-${seqRequisicao}`;
    setSeqRequisicao((prev) => prev + 1);

    const requisicaoGeradaEm = agoraFormatado();
    const trilha = construirTrilhaPorValor(orcamento, requisicaoGeradaEm);
    const alcada = descricaoFaixaAlcada(orcamento.totalNf);
    const primeiroPendente = trilha.find((t) => t.status === "pendente");

    if (supabase) {
      const { error } = await supabase
        .from("orcamentos_p2p")
        .update({
          etapa_fluxo: "Em Aprovacao (REQ)",
          numero_requisicao: numReq,
          alcada_aprovacao: alcada,
          requisicao_gerada_em: requisicaoGeradaEm,
          trilha_aprovacao: trilha,
          motivo_reprovacao: null,
        })
        .eq("id", orcamento.id);

      if (error) {
        notificar(`Erro ao abrir PR no Supabase: ${error.message}`);
        return;
      }
    }

    setOrcamentos((prev) =>
      prev.map((o) =>
        o.id === orcamento.id
          ? {
              ...o,
              etapaFluxo: "Em Aprovacao (REQ)",
              numeroRequisicao: numReq,
              alcadaAprovacao: alcada,
              requisicaoGeradaEm,
              trilhaAprovacao: trilha,
              motivoReprovacao: undefined,
            }
          : o
      )
    );

    notificar(
      `PR ${numReq} submetida à alçada. Awaiting approval: ${primeiroPendente?.responsavel}.`
    );
  }

  async function avancarAprovacaoEtapa(orcamento: OrcamentoRegistro) {
    if (!temVisaoGlobal || bloquearEmSandboxConvidado()) return;

    const trilhaAtual =
      orcamento.trilhaAprovacao && orcamento.trilhaAprovacao.length > 0
        ? [...orcamento.trilhaAprovacao]
        : construirTrilhaPorValor(
            orcamento,
            orcamento.requisicaoGeradaEm || agoraFormatado()
          );

    const idxPendente = trilhaAtual.findIndex((t) => t.status === "pendente");
    const agora = agoraFormatado();

    if (idxPendente !== -1) {
      const etapaAprovada = trilhaAtual[idxPendente];
      trilhaAtual[idxPendente] = {
        ...etapaAprovada,
        status: "concluido",
        dataHora: agora,
      };

      const proximoIdx = idxPendente + 1;
      if (proximoIdx < trilhaAtual.length) {
        trilhaAtual[proximoIdx] = {
          ...trilhaAtual[proximoIdx],
          status: "pendente",
        };

        if (supabase) {
          const { error } = await supabase
            .from("orcamentos_p2p")
            .update({
              trilha_aprovacao: trilhaAtual,
            })
            .eq("id", orcamento.id);

          if (error) {
            notificar(`Erro ao registrar sign-off: ${error.message}`);
            return;
          }
        }

        setOrcamentos((prev) =>
          prev.map((o) =>
            o.id === orcamento.id
              ? {
                  ...o,
                  trilhaAprovacao: trilhaAtual,
                }
              : o
          )
        );

        notificar(
          `Sign-off registrado por ${etapaAprovada.responsavel}. Próximo aprovador: ${trilhaAtual[proximoIdx].responsavel}.`
        );
        return;
      }
    }

    const numPO = `PO-2026-${seqPO}`;
    setSeqPO((prev) => prev + 1);

    const trilhaConcluida = trilhaAtual.map((etapa) => ({
      ...etapa,
      status: "concluido" as const,
      dataHora: etapa.dataHora || agora,
    }));

    const ultimoAprovador =
      trilhaConcluida[trilhaConcluida.length - 1]?.responsavel ||
      CEO_APROVADOR_FINAL;

    if (supabase) {
      const { error } = await supabase
        .from("orcamentos_p2p")
        .update({
          etapa_fluxo: "PO Emitida (Aprovado)",
          trilha_aprovacao: trilhaConcluida,
          numero_po: numPO,
          aprovado_por: ultimoAprovador,
          po_emitida_em: agora,
        })
        .eq("id", orcamento.id);

      if (error) {
        notificar(`Erro ao emitir PO no Supabase: ${error.message}`);
        return;
      }
    }

    setOrcamentos((prev) =>
      prev.map((o) =>
        o.id === orcamento.id
          ? {
              ...o,
              etapaFluxo: "PO Emitida (Aprovado)",
              trilhaAprovacao: trilhaConcluida,
              numeroPO: numPO,
              aprovadoPor: ultimoAprovador,
              poEmitidaEm: agora,
            }
          : o
      )
    );

    notificar(
      `Alçada integralmente aprovada. Purchase Order ${numPO} emitida para ${orcamento.fornecedorNome}.`
    );
  }

  async function reprovarRequisicao(orcamento: OrcamentoRegistro) {
    if (!temVisaoGlobal || bloquearEmSandboxConvidado()) return;
    const pendente = orcamento.trilhaAprovacao?.find(
      (t) => t.status === "pendente"
    );
    const responsavelDevolucao =
      pendente?.responsavel || orcamento.aprovadorArea;
    const motivo = `Devolvido para revisão por ${responsavelDevolucao} em ${agoraFormatado()}.`;

    const trilhaAtualizada = orcamento.trilhaAprovacao?.map((t) =>
      t.status === "pendente"
        ? { ...t, status: "reprovado" as const, dataHora: agoraFormatado() }
        : t
    );

    if (supabase) {
      const { error } = await supabase
        .from("orcamentos_p2p")
        .update({
          etapa_fluxo: "Reprovado",
          motivo_reprovacao: motivo,
          trilha_aprovacao: trilhaAtualizada ?? null,
        })
        .eq("id", orcamento.id);

      if (error) {
        notificar(`Erro ao devolver PR no Supabase: ${error.message}`);
        return;
      }
    }

    setOrcamentos((prev) =>
      prev.map((o) =>
        o.id === orcamento.id
          ? {
              ...o,
              etapaFluxo: "Reprovado",
              motivoReprovacao: motivo,
              trilhaAprovacao: trilhaAtualizada,
            }
          : o
      )
    );
    notificar(
      `PR ${orcamento.numeroRequisicao} devolvida por ${responsavelDevolucao}.`
    );
  }

  async function cancelarOuReabrir(orcamento: OrcamentoRegistro) {
    if (!temVisaoGlobal || bloquearEmSandboxConvidado()) return;
    const novaEtapa: EtapaFluxoCompra =
      orcamento.etapaFluxo === "Cancelado" ? "Orcamento Criado" : "Cancelado";

    if (supabase) {
      const { error } = await supabase
        .from("orcamentos_p2p")
        .update({ etapa_fluxo: novaEtapa })
        .eq("id", orcamento.id);

      if (error) {
        notificar(`Erro ao atualizar status no Supabase: ${error.message}`);
        return;
      }
    }

    setOrcamentos((prev) =>
      prev.map((o) =>
        o.id === orcamento.id
          ? {
              ...o,
              etapaFluxo: novaEtapa,
            }
          : o
      )
    );
  }

  async function handleEnviarMensagem(e: React.FormEvent) {
    e.preventDefault();
    if (!assuntoContato.trim() || !textoContato.trim()) return;
    if (bloquearEmSandboxConvidado()) return;

    const hora = new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const novaMsg: MensagemRegistro = {
      id: `MSG-${Date.now()}`,
      fornecedorId: fornecedorAtual.id,
      fornecedorNome: fornecedorAtual.nome,
      remetente:
        perfil === "adm"
          ? `Fabio Lizardo — CEO & Founder (${usuarioExibido})`
          : perfil === "colaborador"
          ? `${requisitanteNome} • ${areaAtual.nome} (${usuarioExibido})`
          : `${fornecedorAtual.contatoNome} — ${fornecedorAtual.nome}`,
      tipo: tipoContato,
      assunto: assuntoContato.trim(),
      dataReuniao:
        tipoContato === "Solicitação de Reunião" ? dataReuniao : undefined,
      conteudo: textoContato.trim(),
      criadoEm: hora,
    };

    if (supabase) {
      const { error: msgErr } = await supabase.from("mensagens_p2p").insert({
        id: novaMsg.id,
        fornecedor_id: novaMsg.fornecedorId,
        fornecedor_nome: novaMsg.fornecedorNome,
        remetente: novaMsg.remetente,
        tipo: novaMsg.tipo,
        assunto: novaMsg.assunto,
        data_reuniao: novaMsg.dataReuniao ?? null,
        conteudo: novaMsg.conteudo,
        criado_em: novaMsg.criadoEm,
      });

      if (msgErr) {
        notificar(`Erro ao gravar registro de comunicação: ${msgErr.message}`);
        return;
      }
    }

    if (
      perfil === "fornecedor" &&
      tipoContato === "Contestação" &&
      orcamentoAlvoId
    ) {
      const contestacao = {
        motivo: assuntoContato.trim(),
        detalhes: textoContato.trim(),
        registradoEm: `${agoraFormatado()} (${hora})`,
      };

      if (supabase) {
        await supabase
          .from("orcamentos_p2p")
          .update({ contestacao_fornecedor: contestacao })
          .eq("id", orcamentoAlvoId);
      }

      setOrcamentos((prev) =>
        prev.map((o) =>
          o.id === orcamentoAlvoId
            ? {
                ...o,
                contestacaoFornecedor: contestacao,
              }
            : o
        )
      );
      notificar(
        `Contestação registrada em ${orcamentoAlvoId} para análise de Procurement.`
      );
    } else {
      notificar(
        `${tipoContato} registrada para ${
          perfil === "fornecedor"
            ? COLABORADOR_RESPONSAVEL.email
            : fornecedorAtual.contatoEmail
        }.`
      );
    }

    setMensagens((prev) => [novaMsg, ...prev]);
    setAssuntoContato("");
    setDataReuniao("");
    setTextoContato("");
    setOrcamentoAlvoId("");
  }

  const orcamentosVisiveis = useMemo(() => {
    const mostrarTodos =
      (perfil === "fornecedor" && isModoConvidado && escopoLista === "todos") ||
      (perfil !== "fornecedor" && escopoLista === "todos");

    const base = mostrarTodos
      ? orcamentos
      : orcamentos.filter((o) => o.fornecedorId === fornecedorAtual.id);

    if (filtroEtapa === "Todos") return base;
    return base.filter((o) => o.etapaFluxo === filtroEtapa);
  }, [
    orcamentos,
    perfil,
    isModoConvidado,
    escopoLista,
    fornecedorAtual.id,
    filtroEtapa,
  ]);

  const mensagensDoFornecedor = useMemo(() => {
    return mensagens.filter((m) => m.fornecedorId === fornecedorAtual.id);
  }, [mensagens, fornecedorAtual.id]);

  const resumoFluxo = useMemo(() => {
    const lista =
      perfil === "fornecedor" && !isModoConvidado
        ? orcamentos.filter((o) => o.fornecedorId === fornecedorAtual.id)
        : orcamentos;
    const valorTotalPOs = lista
      .filter((o) => o.etapaFluxo === "PO Emitida (Aprovado)")
      .reduce((acc, item) => acc + item.totalNf, 0);

    return {
      total: lista.length,
      aguardandoReq: lista.filter((o) => o.etapaFluxo === "Orcamento Criado")
        .length,
      emAprovacao: lista.filter((o) => o.etapaFluxo === "Em Aprovacao (REQ)")
        .length,
      poEmitida: lista.filter((o) => o.etapaFluxo === "PO Emitida (Aprovado)")
        .length,
      valorTotalPOs,
    };
  }, [orcamentos, perfil, isModoConvidado, fornecedorAtual.id]);

  const resumoAlcadaCotacao = useMemo(() => {
    if (calculos.totalNf <= 50000) {
      return {
        tier: "Tier 1 • ≤ R$ 50.000",
        etapas: "3 sign-offs (Requisitante → Supervisor → Gerente)",
        aprovadorFinal: nomeCurtoResponsavel(areaAtual.gerente),
      };
    }
    if (calculos.totalNf <= 100000) {
      return {
        tier: "Tier 2 • R$ 50k–R$ 100k",
        etapas: "4 sign-offs (+ VP da Área)",
        aprovadorFinal: nomeCurtoResponsavel(areaAtual.vp),
      };
    }
    return {
      tier: "Tier 3 • > R$ 100.000",
      etapas: "5 sign-offs (+ VP da Área & CEO)",
      aprovadorFinal: "Fabio Lizardo (CEO & Founder)",
    };
  }, [calculos.totalNf, areaAtual]);

  const fornecedorDocumentoModal = useMemo(() => {
    if (!documentoModal) return fornecedorAtual;
    return (
      fornecedores.find((f) => f.id === documentoModal.orcamento.fornecedorId) ||
      fornecedorAtual
    );
  }, [documentoModal, fornecedores, fornecedorAtual]);

  return (
    <div className="relative min-h-screen text-slate-900 flex flex-col">
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #area-impressao-pdf,
          #area-impressao-pdf * {
            visibility: visible !important;
          }
          #area-impressao-pdf {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: #ffffff !important;
            color: #0f172a !important;
            padding: 20px !important;
            margin: 0 !important;
            box-shadow: none !important;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="fixed inset-0 -z-10 pointer-events-none">
        <img
          src={tema.imagemFundo}
          alt={tema.altFundo}
          className="w-full h-full object-cover object-center opacity-20"
        />
        <div className={`absolute inset-0 ${tema.overlayPagina}`} />
      </div>

      {/* Top Governance Bar */}
      <div className="bg-stone-950 text-stone-200 text-xs py-1.5 px-4 border-b border-stone-800">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-amber-400">
              Atlas Supply &amp; Comércio
            </span>
            <span className="text-stone-600">•</span>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                perfil === "adm"
                  ? "bg-amber-500 text-stone-950"
                  : perfil === "colaborador"
                  ? "bg-blue-600 text-white"
                  : "bg-emerald-500 text-slate-950"
              }`}
            >
              {perfil === "adm"
                ? "Executive Governance (ADM)"
                : perfil === "colaborador"
                ? "Strategic Sourcing & P2P"
                : "Supplier Portal"}
            </span>
            {isModoConvidado && (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-400/20 text-amber-200 border border-amber-400/40">
                Sandbox Somente Leitura • Todos os Fornecedores
              </span>
            )}
            <span className="text-stone-400 hidden sm:inline">
              {!isModoConvidado && perfil === "adm"
                ? `Fabio Lizardo — CEO & Founder (${usuarioExibido})`
                : usuarioExibido}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
              {carregandoBanco ? "Syncing DB..." : "PostgreSQL Live"}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href={linkFinanceiro}
              className="text-emerald-300 hover:text-emerald-200 font-semibold transition-colors"
            >
              Financeiro &amp; Treasury →
            </Link>
            <Link
              href="/"
              className="text-amber-300 hover:text-amber-200 font-medium transition-colors"
            >
              ← Portal Home
            </Link>
          </div>
        </div>
      </div>

      {/* Compact Header */}
      <header className="relative overflow-hidden text-white py-4 px-4 sm:px-6 border-b border-white/10">
        <img
          src={tema.imagemFundo}
          alt={tema.altFundo}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
        />
        <div className={`absolute inset-0 ${tema.overlayHeader}`} />

        <div className="relative max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <p
              className={`text-[10px] font-bold uppercase tracking-widest ${
                perfil === "adm"
                  ? "text-amber-300"
                  : perfil === "colaborador"
                  ? "text-sky-300"
                  : "text-emerald-300"
              }`}
            >
              {perfil === "adm"
                ? "SOURCE-TO-PAY • APPROVAL MATRIX & SPEND GOVERNANCE (20 HUBS)"
                : perfil === "colaborador"
                ? "PROCUREMENT OPERATIONS • RFQ / PR / PO / TCO"
                : "SUPPLIER COLLABORATION • PO EXECUTION, E-INVOICING & DISPUTES"}
            </p>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight mt-0.5">
              {perfil === "adm"
                ? "Procurement Governance & Executive Sign-off"
                : perfil === "colaborador"
                ? "Strategic Sourcing & Procure-to-Pay"
                : "Supplier Portal — Orders, NF-e & Compliance"}
            </h1>
          </div>

          <div className="inline-flex items-center bg-black/50 border border-white/15 rounded-lg p-1 text-[11px]">
            <button
              type="button"
              onClick={() => alternarPerfil("adm")}
              className={`px-2.5 py-1 rounded font-semibold transition-colors cursor-pointer ${
                perfil === "adm"
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-200 hover:text-white"
              }`}
            >
              ADM / CEO
            </button>
            <button
              type="button"
              onClick={() => alternarPerfil("colaborador")}
              className={`px-2.5 py-1 rounded font-semibold transition-colors cursor-pointer ${
                perfil === "colaborador"
                  ? "bg-blue-600 text-white"
                  : "text-slate-200 hover:text-white"
              }`}
            >
              Buyer / Sourcing
            </button>
            <button
              type="button"
              onClick={() => alternarPerfil("fornecedor")}
              className={`px-2.5 py-1 rounded font-semibold transition-colors cursor-pointer ${
                perfil === "fornecedor"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-200 hover:text-white"
              }`}
            >
              Supplier
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 space-y-4 flex-1">
        {isModoConvidado && (
          <div className="bg-amber-50 border border-amber-300 text-amber-950 text-xs px-4 py-2.5 rounded-xl flex items-center justify-between gap-3">
            <span>
              <strong>Sandbox Somente Leitura:</strong> você está navegando em
              modo convidado com consulta liberada a todos os fornecedores e
              registros, sem gravação ou alteração de dados reais.
            </span>
          </div>
        )}

        {avisoSistema && (
          <div className="bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-xl border border-slate-700 flex items-center justify-between gap-2">
            <span>{avisoSistema}</span>
            <button
              type="button"
              onClick={() => setAvisoSistema(null)}
              className="text-amber-300 hover:text-amber-200 underline text-[11px] cursor-pointer"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Procurement KPI Strip */}
        <section className="bg-white rounded-xl border border-slate-200 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 shadow-2xs">
          <div className="px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              RFQ / PR Pipeline
            </p>
            <div className="flex items-baseline justify-between mt-1">
              <p className="text-lg font-bold text-slate-900">
                {resumoFluxo.total}
              </p>
              <span className="text-[11px] text-slate-500">
                {resumoFluxo.aguardandoReq} draft PR
              </span>
            </div>
          </div>

          <div className="px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
              Pending Approval (PR)
            </p>
            <div className="flex items-baseline justify-between mt-1">
              <p className="text-lg font-bold text-amber-800">
                {resumoFluxo.emAprovacao}
              </p>
              <span className="text-[11px] text-amber-700">In sign-off</span>
            </div>
          </div>

          <div className="px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              Issued POs (Committed)
            </p>
            <div className="flex items-baseline justify-between mt-1">
              <p className="text-lg font-bold text-emerald-800">
                {resumoFluxo.poEmitida}
              </p>
              <span className="text-[11px] font-semibold text-emerald-700">
                {formatarMoeda(resumoFluxo.valorTotalPOs)}
              </span>
            </div>
          </div>

          <div className="px-4 py-3 bg-slate-950 text-white rounded-b-xl sm:rounded-r-xl sm:rounded-bl-none">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
              {temVisaoGlobal ? "Addressable Spend (12m)" : "Active PO Sequence"}
            </p>
            <div className="flex items-baseline justify-between mt-1">
              <p className="text-sm font-bold text-emerald-400">
                {temVisaoGlobal
                  ? formatarMoeda(spendTotalCarteira)
                  : `PO-2026-${seqPO}`}
              </p>
              <span className="text-[11px] text-slate-400">
                {temVisaoGlobal ? `${fornecedores.length} hubs` : "Ready"}
              </span>
            </div>
          </div>
        </section>

        {/* Active Supplier / Vendor Master Card */}
        <section
          className={`bg-white rounded-xl border ${tema.bordaDestaque} p-4 shadow-2xs space-y-3`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-[260px]">
              <div
                className={`w-10 h-10 rounded-lg ${fornecedorAtual.corBadge} text-white font-bold flex items-center justify-center text-xs shrink-0`}
              >
                {fornecedorAtual.sigla}
              </div>

              <div className="flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded border ${badgeEscopoCor(
                      fornecedorAtual.escopoAtuacao
                    )}`}
                  >
                    {fornecedorAtual.escopoAtuacao}
                  </span>
                  <span className="text-xs text-slate-500">
                    {fornecedorAtual.cidade}/{fornecedorAtual.uf} •{" "}
                    <strong>{fornecedorAtual.regimeTributario}</strong> • SLA:{" "}
                    <strong>{fornecedorAtual.slaEntrega}</strong>
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                      fornecedorAtual.contratoStatus === "Vigente"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    MSA: {fornecedorAtual.contratoStatus}
                  </span>
                </div>

                {podeSelecionarTodosFornecedores ? (
                  <select
                    value={fornecedorAtual.id}
                    onChange={(e) => {
                      const achado = fornecedores.find(
                        (f) => f.id === e.target.value
                      );
                      if (achado) selecionarFornecedor(achado);
                    }}
                    className="w-full max-w-xl rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    {fornecedores.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.nome} — {f.cidade}/{f.uf} ({f.escopoAtuacao})
                      </option>
                    ))}
                  </select>
                ) : (
                  <h2 className="text-base font-bold text-slate-900">
                    {fornecedorAtual.nome}
                  </h2>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setDetalhesFornecedorAbertos(!detalhesFornecedorAbertos)
                }
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                {detalhesFornecedorAbertos
                  ? "Ocultar Vendor Profile ▲"
                  : "Vendor Profile & TCO ▼"}
              </button>

              <button
                type="button"
                onClick={() => abrirModalFornecedor("Mensagem")}
                className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                {perfil === "fornecedor"
                  ? "Contato Sourcing"
                  : "Supplier Comms"}
                {mensagensDoFornecedor.length > 0 &&
                  ` (${mensagensDoFornecedor.length})`}
              </button>

              {perfil === "fornecedor" && (
                <button
                  type="button"
                  onClick={() => abrirModalFornecedor("Contestação")}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Raise Dispute
                </button>
              )}
            </div>
          </div>

          {detalhesFornecedorAbertos && (
            <div className="pt-3 border-t border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>
                    Legal Entity: <strong>{fornecedorAtual.razaoSocial}</strong>
                  </span>
                  <span>
                    CNPJ: <strong>{fornecedorAtual.cnpj}</strong>
                  </span>
                  <span>
                    Key Contact: <strong>{fornecedorAtual.contatoNome}</strong> (
                    {fornecedorAtual.contatoEmail})
                  </span>
                  {fornecedorAtual.rotaComex && (
                    <span className="text-indigo-800 font-medium">
                      Trade Lane / Incoterms: {fornecedorAtual.rotaComex}
                    </span>
                  )}
                </div>

                {perfil === "adm" && !isModoConvidado && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-500">
                      Contract status:
                    </span>
                    {(
                      ["Vigente", "Em Homologação", "Em Revisão"] as const
                    ).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => alterarStatusContratoAdm(st)}
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                          fornecedorAtual.contratoStatus === st
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {temVisaoGlobal && (
                <div className="bg-slate-900 text-white rounded-xl p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-400 text-slate-950">
                        Category Strategy
                      </span>
                      <h3 className="text-sm font-bold">
                        {limparTituloOperacional(fornecedorAtual.caseTitulo)}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="bg-white/10 px-2.5 py-1 rounded">
                        Annual Spend:{" "}
                        <strong className="text-amber-300">
                          {formatarMoeda(fornecedorAtual.spendAnualFicticio)}
                        </strong>{" "}
                        ({fornecedorAtual.pedidosAnoFicticio} POs/yr)
                      </span>
                      <span className="bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-2.5 py-1 rounded font-semibold">
                        Saving target:{" "}
                        {fornecedorAtual.savingPotencialPercentual}% (
                        {formatarMoeda(
                          (fornecedorAtual.spendAnualFicticio *
                            fornecedorAtual.savingPotencialPercentual) /
                            100
                        )}
                        /yr)
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-rose-300 mb-1">
                        Supply Risk &amp; Bottleneck
                      </p>
                      <p className="text-slate-200 leading-relaxed">
                        {fornecedorAtual.caseDesafio}
                      </p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-1">
                        Sourcing Lever &amp; TCO Optimization
                      </p>
                      <p className="text-slate-200 leading-relaxed">
                        {fornecedorAtual.caseAlavancaSourcing}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5 text-slate-700">
                  <p>
                    <span className="font-semibold text-slate-500">PIX:</span>{" "}
                    <strong>{fornecedorAtual.chavePix}</strong>
                  </p>
                  <p>
                    <span className="font-semibold text-slate-500">
                      SETTLEMENT ACCOUNT:
                    </span>{" "}
                    {fornecedorAtual.contaBancaria}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      copiarTexto(fornecedorAtual.chavePix, "Chave PIX")
                    }
                    className="px-3 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 font-semibold text-slate-800 cursor-pointer"
                  >
                    Copiar PIX
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      copiarTexto(
                        fornecedorAtual.contaBancaria,
                        "Conta bancária"
                      )
                    }
                    className="px-3 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 font-semibold text-slate-800 cursor-pointer"
                  >
                    Copiar Conta
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Workspace Navigation Tabs */}
        {temVisaoGlobal && (
          <nav className="bg-white rounded-xl border border-slate-200 p-1 flex flex-wrap items-center gap-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setAbaAtiva("cotacao")}
              className={`flex-1 min-w-[180px] py-2 px-4 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                abaAtiva === "cotacao"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              1. RFQ &amp; Tax / TCO Calculator
            </button>
            <button
              type="button"
              onClick={() => setAbaAtiva("esteira")}
              className={`flex-1 min-w-[180px] py-2 px-4 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                abaAtiva === "esteira"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span>2. Workflow P2P (PR &amp; PO)</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] ${
                  abaAtiva === "esteira"
                    ? "bg-amber-400 text-slate-950"
                    : "bg-slate-200 text-slate-800"
                }`}
              >
                {orcamentos.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setAbaAtiva("fornecedores")}
              className={`flex-1 min-w-[180px] py-2 px-4 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                abaAtiva === "fornecedores"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span>3. Vendor Master</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] ${
                  abaAtiva === "fornecedores"
                    ? "bg-emerald-400 text-slate-950"
                    : "bg-slate-200 text-slate-800"
                }`}
              >
                {fornecedores.length} hubs
              </span>
            </button>
          </nav>
        )}

        {/* ==================== ABA 1: RFQ & TAX / TCO CALCULATOR ==================== */}
        {temVisaoGlobal && abaAtiva === "cotacao" && (
          <form
            onSubmit={handleGuardarOrcamento}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
          >
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">
                    Purchase Requisition (PR) &amp; RFQ Specs
                  </h2>
                  <p className="text-xs text-slate-500">
                    Defina centro de custo, categoria de spend e condições
                    comerciais.
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md">
                  NCM {itemSelecionado.ncm}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Business Unit / Área
                  </label>
                  <select
                    value={areaAtual.id}
                    onChange={(e) => handleTrocarArea(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    {AREAS_CORPORATIVAS.map((ar) => (
                      <option key={ar.id} value={ar.id}>
                        {ar.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Requester
                  </label>
                  <select
                    value={requisitanteNome}
                    onChange={(e) => setRequisitanteNome(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    {areaAtual.requisitantes.map((reqNome) => (
                      <option key={reqNome} value={reqNome}>
                        {reqNome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Cost Center
                  </label>
                  <select
                    value={costCenter}
                    onChange={(e) => setCostCenter(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    {COST_CENTERS.map((cc) => (
                      <option key={cc} value={cc}>
                        {cc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Spend Category
                  </label>
                  <select
                    value={spendCategory}
                    onChange={(e) => setSpendCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    {SPEND_CATEGORIES.map((sc) => (
                      <option key={sc} value={sc}>
                        {sc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-3.5">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Catalog Item / Service
                  </label>
                  <select
                    value={itemSelecionado.id}
                    onChange={(e) => handleTrocarItem(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    {fornecedorAtual.itens.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.nome} — {formatarMoeda(it.precoUnitario)} /{" "}
                        {it.unidade}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-500 mt-1">
                    MOQ:{" "}
                    <strong>
                      {itemSelecionado.pedidoMinimo.toLocaleString("pt-BR")}{" "}
                      {itemSelecionado.unidade}
                    </strong>{" "}
                    • Lead time: <strong>{itemSelecionado.prazoEntrega}</strong>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-slate-600 mb-1">
                      Volume / Quantity
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={quantidade}
                      onChange={(e) => setQuantidade(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-slate-600 mb-1">
                      Negotiated Discount (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="0.1"
                      value={desconto}
                      onChange={(e) => setDesconto(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-slate-600 mb-1">
                      Sourcing Mode
                    </label>
                    <select
                      value={modalidade}
                      onChange={(e) => setModalidade(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
                    >
                      <option>Spot Buy / Lote Único</option>
                      <option>Blanket PO / Contrato</option>
                      <option>Call-Off / Programação Mensal</option>
                      <option>Comex (FOB / CIF / DDP)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-slate-600 mb-1">
                      Payment Terms
                    </label>
                    <select
                      value={prazoPagamento}
                      onChange={(e) => setPrazoPagamento(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
                    >
                      <option>Prepayment (PIX / TED)</option>
                      <option>Net 15 (15d)</option>
                      <option>Net 30 (30d)</option>
                      <option>Net 30 / 60 (30/60d)</option>
                      <option>Letter of Credit (Comex)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-2">
                  <span className="block text-[11px] font-semibold uppercase text-slate-600">
                    Quote / Supporting Doc
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                      Attach PDF
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          setComprovanteNome(file ? file.name : null);
                        }}
                      />
                    </label>
                    <span className="text-xs text-slate-500 truncate">
                      {comprovanteNome || "No file attached"}
                    </span>
                  </div>
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enviarEmailAuto}
                      onChange={(e) => setEnviarEmailAuto(e.target.checked)}
                    />
                    <span>Send RFQ / PO alert to vendor</span>
                  </label>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase text-slate-600 mb-1">
                    PO / NF-e Instructions
                  </label>
                  <textarea
                    rows={2}
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    placeholder="Ex.: Reference PO number in NF-e additional info..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="bg-slate-950 text-white rounded-xl p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Financial &amp; TCO Summary
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {fornecedorAtual.regimeTributario}
                  </span>
                </div>

                <div className="space-y-2 text-xs pt-1">
                  <div className="flex justify-between text-slate-300">
                    <span>
                      Gross / Net Subtotal ({quantidade} {itemSelecionado.unidade}
                      ):
                    </span>
                    <span className="font-semibold text-white">
                      {formatarMoeda(calculos.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>
                      Tax impact (
                      {modoImposto === "por_fora" ? "excluded" : "included"}):
                    </span>
                    <span>{formatarMoeda(calculos.cargaTributaria)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-400">
                    <span>Recoverable tax credits:</span>
                    <span>- {formatarMoeda(calculos.creditoEstimado)}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 space-y-1">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-bold">Total Invoice Value:</span>
                    <span className="text-2xl font-bold text-emerald-400">
                      {formatarMoeda(calculos.totalNf)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Net TCO:</span>
                    <span className="font-semibold text-slate-200">
                      {formatarMoeda(calculos.custoLiquido)}
                    </span>
                  </div>
                </div>

                <div className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-[11px] space-y-0.5">
                  <div className="flex items-center justify-between text-amber-300 font-semibold">
                    <span>{resumoAlcadaCotacao.tier}</span>
                    <span>{resumoAlcadaCotacao.etapas}</span>
                  </div>
                  <p className="text-slate-300">
                    Final sign-off:{" "}
                    <strong className="text-white">
                      {resumoAlcadaCotacao.aprovadorFinal}
                    </strong>
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  Save RFQ &amp; Create Draft PR →
                </button>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
                <button
                  type="button"
                  onClick={() => setImpostosAbertos(!impostosAbertos)}
                  className="w-full flex items-center justify-between text-left cursor-pointer"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Tax Matrix (ICMS, IPI, PIS/COFINS, DIFAL)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      ICMS {icms}% • IPI {ipi}% • PIS/COFINS {pisCofins}%
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-700">
                    {impostosAbertos ? "Hide ▲" : "Configure ▼"}
                  </span>
                </button>

                {impostosAbertos && (
                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden text-xs">
                      <button
                        type="button"
                        onClick={() => setModoImposto("por_fora")}
                        className={`px-3 py-1 font-semibold cursor-pointer ${
                          modoImposto === "por_fora"
                            ? "bg-slate-900 text-white"
                            : "bg-white text-slate-700"
                        }`}
                      >
                        Tax Excluded
                      </button>
                      <button
                        type="button"
                        onClick={() => setModoImposto("incluso")}
                        className={`px-3 py-1 font-semibold cursor-pointer ${
                          modoImposto === "incluso"
                            ? "bg-slate-900 text-white"
                            : "bg-white text-slate-700"
                        }`}
                      >
                        Tax Included
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          ICMS (%)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={icms}
                          onChange={(e) => setIcms(Number(e.target.value))}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          IPI (%)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={ipi}
                          onChange={(e) => setIpi(Number(e.target.value))}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          PIS/COFINS (%)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={pisCofins}
                          onChange={(e) => setPisCofins(Number(e.target.value))}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          ISS (%)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={iss}
                          onChange={(e) => setIss(Number(e.target.value))}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          DIFAL / ST (%)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={difalSt}
                          onChange={(e) => setDifalSt(Number(e.target.value))}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </form>
        )}

        {/* ==================== ABA 2 (ou VISÃO FORNECEDOR): WORKFLOW P2P ==================== */}
        {(abaAtiva === "esteira" || perfil === "fornecedor") && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {perfil === "fornecedor" && (
              <aside className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    Vendor Desk &amp; Billing
                  </span>
                  <h2 className="text-base font-bold text-slate-900 mt-0.5">
                    Buyer &amp; Compliance Contact
                  </h2>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1 text-xs">
                  <p className="font-bold text-slate-900">
                    {COLABORADOR_RESPONSAVEL.nome}
                  </p>
                  <p className="text-slate-600">
                    {COLABORADOR_RESPONSAVEL.email}
                  </p>
                  <p className="text-slate-600">
                    {COLABORADOR_RESPONSAVEL.ramal}
                  </p>
                  <div className="pt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => abrirModalFornecedor("Ajuda")}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 font-semibold text-slate-800 cursor-pointer"
                    >
                      NF-e &amp; PO Help
                    </button>
                    <button
                      type="button"
                      onClick={() => abrirModalFornecedor("Contestação")}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold cursor-pointer"
                    >
                      Raise Dispute
                    </button>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 space-y-1">
                  <p className="font-bold text-slate-900">
                    Emissão de NF-e pelo Fornecedor
                  </p>
                  <p className="leading-relaxed">
                    Após o recebimento da PO, emita sua NF-e oficial na SEFAZ
                    referenciando a PO e clique em{" "}
                    <strong>Informar NF-e Emitida</strong> para enviar à
                    conferência do Financeiro.
                  </p>
                </div>
              </aside>
            )}

            <section
              className={`${
                perfil === "fornecedor" ? "lg:col-span-8" : "lg:col-span-12"
              } bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">
                    Procure-to-Pay Workflow — PRs, Approval Matrix &amp; POs
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tiered sign-off by spend threshold with live approver
                    ownership and PDF document generation.
                  </p>
                </div>

                {(temVisaoGlobal || isModoConvidado) && (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-lg border border-slate-200 p-0.5 text-xs bg-slate-50">
                      <button
                        type="button"
                        onClick={() => setEscopoLista("este")}
                        className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                          escopoLista === "este"
                            ? "bg-white text-slate-900 shadow-2xs"
                            : "text-slate-600"
                        }`}
                      >
                        Selected Vendor
                      </button>
                      <button
                        type="button"
                        onClick={() => setEscopoLista("todos")}
                        className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                          escopoLista === "todos"
                            ? "bg-white text-slate-900 shadow-2xs"
                            : "text-slate-600"
                        }`}
                      >
                        All Vendors ({orcamentos.length})
                      </button>
                    </div>

                    {temVisaoGlobal && (
                      <button
                        type="button"
                        onClick={() => setAbaAtiva("cotacao")}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                      >
                        + New PR / RFQ
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "Todos", label: "All" },
                    { id: "Orcamento Criado", label: "1. Draft RFQ/PR" },
                    { id: "Em Aprovacao (REQ)", label: "2. Pending Sign-off" },
                    { id: "PO Emitida (Aprovado)", label: "3. PO Issued" },
                    { id: "Cancelado", label: "Cancelled" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFiltroEtapa(tab.id)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                      filtroEtapa === tab.id
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {orcamentosVisiveis.length === 0 ? (
                <div className="border border-dashed border-slate-300 rounded-xl p-10 text-center space-y-3 bg-slate-50/60">
                  <p className="text-sm font-medium text-slate-700">
                    No P2P records match this filter.
                  </p>
                  {isModoConvidado && escopoLista === "este" && (
                    <button
                      type="button"
                      onClick={() => setEscopoLista("todos")}
                      className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Ver registros de Todos os Fornecedores ({orcamentos.length})
                    </button>
                  )}
                  {temVisaoGlobal && (
                    <button
                      type="button"
                      onClick={() => setAbaAtiva("cotacao")}
                      className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                    >
                      Create first PR / RFQ
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {orcamentosVisiveis.map((orc) => {
                    const trilhaBruta =
                      orc.trilhaAprovacao && orc.trilhaAprovacao.length > 0
                        ? orc.trilhaAprovacao
                        : construirTrilhaPorValor(
                            orc,
                            orc.requisicaoGeradaEm || orc.criadoEm
                          );
                    const trilha = normalizarTrilhaParaExibicao(
                      orc,
                      trilhaBruta
                    );
                    const pendenteAtual =
                      orc.etapaFluxo === "Em Aprovacao (REQ)"
                        ? trilha.find((t) => t.status === "pendente")
                        : undefined;
                    const isUltimaEtapa =
                      pendenteAtual && pendenteAtual.ordem === trilha.length;
                    const expandida = Boolean(trilhasExpandidas[orc.id]);

                    return (
                      <div
                        key={orc.id}
                        className="rounded-xl border border-slate-200 p-4 space-y-3 bg-white shadow-2xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                                {orc.id}
                              </span>
                              {orc.numeroRequisicao && (
                                <span className="text-xs font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded">
                                  {orc.numeroRequisicao}
                                </span>
                              )}
                              {orc.numeroPO && (
                                <span className="text-xs font-bold text-emerald-950 bg-emerald-200 px-2 py-0.5 rounded">
                                  {orc.numeroPO}
                                </span>
                              )}
                              {orc.numeroNfe && (
                                <span className="text-xs font-bold text-sky-950 bg-sky-100 px-2 py-0.5 rounded">
                                  NF-e: {orc.numeroNfe}
                                </span>
                              )}
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                  orc.etapaFluxo === "PO Emitida (Aprovado)"
                                    ? "bg-emerald-700 text-white"
                                    : orc.etapaFluxo === "Em Aprovacao (REQ)"
                                    ? "bg-amber-500 text-slate-950"
                                    : orc.etapaFluxo === "Orcamento Criado"
                                    ? "bg-slate-200 text-slate-800"
                                    : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                {orc.etapaFluxo === "PO Emitida (Aprovado)"
                                  ? "PO Issued"
                                  : orc.etapaFluxo === "Em Aprovacao (REQ)"
                                  ? "Pending Approval"
                                  : orc.etapaFluxo === "Orcamento Criado"
                                  ? "Draft PR"
                                  : orc.etapaFluxo}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                {orc.totalNf <= 50000
                                  ? "Tier 1 (≤ R$ 50k)"
                                  : orc.totalNf <= 100000
                                  ? "Tier 2 (≤ R$ 100k)"
                                  : "Tier 3 (> R$ 100k)"}
                              </span>
                            </div>

                            <p className="text-sm font-bold text-slate-900">
                              {orc.fornecedorNome} — {orc.itemNome}
                            </p>
                            <p className="text-xs text-slate-500">
                              {orc.quantidade} un. • {orc.modalidade} •{" "}
                              {orc.prazoPagamento} • {orc.costCenter}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-base font-bold text-slate-900">
                              {formatarMoeda(orc.totalNf)}
                            </p>
                            <p className="text-[11px] text-emerald-700 font-medium">
                              TCO: {formatarMoeda(orc.custoLiquido)}
                            </p>
                          </div>
                        </div>

                        {pendenteAtual && (
                          <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
                            <span>
                              <strong>Awaiting sign-off:</strong>{" "}
                              {pendenteAtual.responsavel}
                            </span>
                            <span className="text-[11px] font-semibold bg-amber-200/70 px-2 py-0.5 rounded">
                              Step {pendenteAtual.ordem}/{trilha.length} •{" "}
                              {pendenteAtual.cargo}
                            </span>
                          </div>
                        )}

                        <div className="bg-slate-50 border border-slate-200/90 rounded-lg px-3 py-2.5 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {trilha.map((etapa, idx) => (
                                <React.Fragment key={etapa.ordem}>
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium ${
                                      etapa.status === "concluido"
                                        ? "bg-emerald-100 text-emerald-900"
                                        : etapa.status === "pendente"
                                        ? "bg-amber-200 text-amber-950 font-bold"
                                        : etapa.status === "reprovado"
                                        ? "bg-rose-100 text-rose-900"
                                        : "bg-white border border-slate-200 text-slate-500"
                                    }`}
                                  >
                                    <span>
                                      {etapa.status === "concluido"
                                        ? "✓"
                                        : etapa.status === "pendente"
                                        ? "•"
                                        : etapa.ordem}
                                    </span>
                                    <span>{etapa.cargo}:</span>
                                    <span>
                                      {nomeCurtoResponsavel(etapa.responsavel)}
                                    </span>
                                  </span>
                                  {idx < trilha.length - 1 && (
                                    <span className="text-slate-400">→</span>
                                  )}
                                </React.Fragment>
                              ))}
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setTrilhasExpandidas((prev) => ({
                                  ...prev,
                                  [orc.id]: !prev[orc.id],
                                }))
                              }
                              className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 shrink-0 cursor-pointer"
                            >
                              {expandida ? "Ocultar log ▲" : "Audit log ▼"}
                            </button>
                          </div>

                          {expandida && (
                            <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px]">
                              {trilha.map((etapa) => (
                                <div
                                  key={etapa.ordem}
                                  className="bg-white border border-slate-200 rounded p-2 space-y-0.5"
                                >
                                  <div className="flex justify-between font-bold text-slate-800">
                                    <span>
                                      {etapa.ordem}. {etapa.cargo}
                                    </span>
                                    <span className="uppercase text-[10px]">
                                      {etapa.status}
                                    </span>
                                  </div>
                                  <p className="text-slate-700">
                                    {etapa.responsavel}
                                  </p>
                                  {etapa.dataHora && (
                                    <p className="text-[10px] text-slate-400">
                                      Timestamp: {etapa.dataHora}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {orc.motivoReprovacao && (
                          <div className="bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 text-xs text-rose-900">
                            <strong>Clarification / Return:</strong>{" "}
                            {orc.motivoReprovacao}
                          </div>
                        )}

                        {orc.contestacaoFornecedor && (
                          <div className="bg-amber-50 border border-amber-300 rounded-lg px-3 py-2 text-xs text-amber-950">
                            <strong>Supplier Dispute:</strong>{" "}
                            {orc.contestacaoFornecedor.motivo} —{" "}
                            {orc.contestacaoFornecedor.detalhes}
                          </div>
                        )}

                        {temVisaoGlobal ? (
                          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {(orc.etapaFluxo === "Orcamento Criado" ||
                                orc.etapaFluxo === "Reprovado") && (
                                <button
                                  type="button"
                                  onClick={() => gerarRequisicao(orc)}
                                  className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                                >
                                  Submit PR to Matrix →
                                </button>
                              )}

                              {orc.etapaFluxo === "Em Aprovacao (REQ)" &&
                                pendenteAtual && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => avancarAprovacaoEtapa(orc)}
                                      className={`px-3.5 py-1.5 rounded-lg text-white text-xs font-bold cursor-pointer ${
                                        isUltimaEtapa
                                          ? "bg-emerald-700 hover:bg-emerald-600"
                                          : "bg-slate-900 hover:bg-slate-800"
                                      }`}
                                    >
                                      {isUltimaEtapa
                                        ? `✓ Final Sign-off (${pendenteAtual.cargo}) & Issue PO`
                                        : `✓ Approve (${pendenteAtual.cargo}) →`}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => reprovarRequisicao(orc)}
                                      className="px-3.5 py-1.5 rounded-lg border border-rose-300 hover:bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer"
                                    >
                                      Return PR
                                    </button>
                                  </>
                                )}

                              {orc.etapaFluxo === "PO Emitida (Aprovado)" &&
                                orc.numeroPO && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        copiarTexto(
                                          orc.numeroPO!,
                                          "Número da PO"
                                        )
                                      }
                                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                                    >
                                      Copy {orc.numeroPO}
                                    </button>
                                    <Link
                                      href={linkFinanceiro}
                                      className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold"
                                    >
                                      Ir para Financeiro →
                                    </Link>
                                  </>
                                )}

                              <button
                                type="button"
                                onClick={() => abrirDocumentoPDF(orc)}
                                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold cursor-pointer"
                              >
                                Emitir PDF (Orçamento / PO / Instrução)
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => cancelarOuReabrir(orc)}
                              className="text-xs text-slate-500 hover:text-slate-900 underline cursor-pointer"
                            >
                              {orc.etapaFluxo === "Cancelado"
                                ? "Reopen PR"
                                : "Cancel"}
                            </button>
                          </div>
                        ) : (
                          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                            {orc.etapaFluxo === "PO Emitida (Aprovado)" && (
                              <button
                                type="button"
                                onClick={() => abrirModalInformarNfe(orc)}
                                className="px-3.5 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold cursor-pointer"
                              >
                                {orc.numeroNfe
                                  ? `Editar NF-e (${orc.numeroNfe})`
                                  : "Informar NF-e Emitida"}
                              </button>
                            )}
                            {orc.numeroPO && (
                              <button
                                type="button"
                                onClick={() =>
                                  copiarTexto(
                                    orc.numeroPO!,
                                    "Número da PO para NF-e"
                                  )
                                }
                                className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                              >
                                Copy PO for NF-e ({orc.numeroPO})
                              </button>
                            )}
                            <Link
                              href={linkFinanceiro}
                              className="px-3.5 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold"
                            >
                              Ver Previsão de Pagamento →
                            </Link>
                            <button
                              type="button"
                              onClick={() =>
                                abrirDocumentoPDF(
                                  orc,
                                  orc.numeroPO ? "po" : "cotacao"
                                )
                              }
                              className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                            >
                              PDF Orçamento / PO / Instrução
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                abrirModalFornecedor("Contestação", orc)
                              }
                              className="px-3.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-semibold cursor-pointer"
                            >
                              Raise Dispute
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ==================== ABA 3: VENDOR MASTER (20 HUBS) ==================== */}
        {temVisaoGlobal && abaAtiva === "fornecedores" && (
          <section className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  Vendor Master &amp; Sourcing Matrix ({fornecedores.length}{" "}
                  Hubs)
                </h2>
                <p className="text-xs text-slate-500">
                  Filtre por região, categoria de spend ou escopo (Local,
                  Nacional, Importação e Exportação).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    "TODAS",
                    "Sudeste",
                    "Sul",
                    "Nordeste",
                    "Centro-Oeste",
                    "Norte",
                  ] as const
                ).map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setFiltroRegiao(reg)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      filtroRegiao === reg
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    {reg === "TODAS" ? "All Regions" : reg}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <input
                type="text"
                value={buscaFornecedor}
                onChange={(e) => setBuscaFornecedor(e.target.value)}
                placeholder="Search hub, UF, supplier, CNPJ or SKU..."
                className="sm:col-span-6 rounded-lg border border-slate-300 px-3.5 py-2 text-xs"
              />
              <select
                value={filtroCategoria}
                onChange={(e) => setFiltroCategoria(e.target.value)}
                className="sm:col-span-3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
              >
                {categoriasDisponiveis.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "TODAS" ? "All Categories" : cat}
                  </option>
                ))}
              </select>
              <select
                value={filtroEscopo}
                onChange={(e) => setFiltroEscopo(e.target.value)}
                className="sm:col-span-3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="TODOS">All Trade / Supply Scopes</option>
                <option value="Local / Regional">Local / Regional</option>
                <option value="Nacional">Nacional</option>
                <option value="Importação">Importação</option>
                <option value="Exportação">Exportação</option>
                <option value="Importação & Exportação">
                  Importação &amp; Exportação
                </option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {fornecedoresFiltrados.map((f) => {
                const selecionado = f.id === fornecedorAtual.id;
                return (
                  <div
                    key={f.id}
                    className={`rounded-xl border p-4 transition-all flex flex-col justify-between gap-3 ${
                      selecionado
                        ? "border-slate-900 bg-slate-50/70 shadow-2xs"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-9 h-9 rounded-lg ${f.corBadge} text-white font-bold text-xs flex items-center justify-center shrink-0`}
                          >
                            {f.sigla}
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-slate-900">
                              {f.nome}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {f.cidade}/{f.uf} • {f.regiao} •{" "}
                              {f.regimeTributario}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${badgeEscopoCor(
                            f.escopoAtuacao
                          )}`}
                        >
                          {f.escopoAtuacao}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 font-medium">
                        {limparTituloOperacional(f.caseTitulo)}
                      </p>
                      <p className="text-xs text-slate-500 line-clamp-2">
                        {f.caseAlavancaSourcing}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-600">
                        Annual Spend:{" "}
                        <strong className="text-slate-900">
                          {formatarMoeda(f.spendAnualFicticio)}
                        </strong>{" "}
                        <span className="text-emerald-700 font-semibold">
                          (-{f.savingPotencialPercentual}% saving)
                        </span>
                      </span>

                      <button
                        type="button"
                        onClick={() => selecionarFornecedor(f, true)}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                      >
                        Launch RFQ →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* ==================== MODAL FORNECEDOR: INFORMAR NF-E REAL EMITIDA ==================== */}
      {nfeModalOrcamento && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-sky-700">
                  Faturamento do Fornecedor • Envio para 3-Way Matching
                </p>
                <h3 className="text-base font-bold text-slate-900">
                  Informar NF-e Emitida (
                  {nfeModalOrcamento.numeroPO || nfeModalOrcamento.id})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setNfeModalOrcamento(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900 px-2.5 py-1 rounded border border-slate-200 cursor-pointer"
              >
                Fechar
              </button>
            </div>

            <form
              onSubmit={handleSalvarNfeFornecedor}
              className="space-y-3.5 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Número da NF-e
                  </label>
                  <input
                    type="text"
                    required
                    value={inputNumeroNfe}
                    onChange={(e) => setInputNumeroNfe(e.target.value)}
                    placeholder="Ex.: 00048219"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Data de Emissão (DD/MM/AAAA)
                  </label>
                  <input
                    type="text"
                    required
                    value={inputDataEmissaoNfe}
                    onChange={(e) => setInputDataEmissaoNfe(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Chave de Acesso da NF-e (44 dígitos)
                </label>
                <input
                  type="text"
                  maxLength={54}
                  value={inputChaveAcesso}
                  onChange={(e) => setInputChaveAcesso(e.target.value)}
                  placeholder="3526 0000 0000 0000 0000 5500 1000 0000 0010 0000 0000"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                />
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1 text-slate-700">
                <p>
                  Valor da PO:{" "}
                  <strong>{formatarMoeda(nfeModalOrcamento.totalNf)}</strong> •
                  Prazo: <strong>{nfeModalOrcamento.prazoPagamento}</strong>
                </p>
                <p>
                  Vencimento previsto calculado:{" "}
                  <strong className="text-emerald-800">
                    {calcularDataVencimento(
                      inputDataEmissaoNfe,
                      nfeModalOrcamento.prazoPagamento
                    )}
                  </strong>
                </p>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-bold cursor-pointer"
              >
                Registrar NF-e &amp; Enviar ao Financeiro →
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL DE EMISSÃO DE DOCUMENTOS (PDF / IMPRESSÃO) ==================== */}
      {documentoModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-300 max-w-4xl w-full shadow-2xl overflow-hidden my-auto">
            <div className="no-print bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setDocumentoModal({
                      ...documentoModal,
                      tipo: "cotacao",
                    })
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    documentoModal.tipo === "cotacao"
                      ? "bg-amber-400 text-slate-950"
                      : "bg-white/10 text-slate-200 hover:bg-white/20"
                  }`}
                >
                  1. RFQ / Orçamento ({documentoModal.orcamento.id})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDocumentoModal({
                      ...documentoModal,
                      tipo: "po",
                    })
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    documentoModal.tipo === "po"
                      ? "bg-emerald-500 text-slate-950"
                      : "bg-white/10 text-slate-200 hover:bg-white/20"
                  }`}
                >
                  2. Purchase Order (
                  {documentoModal.orcamento.numeroPO || "Prévia PO"})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDocumentoModal({
                      ...documentoModal,
                      tipo: "instrucao_nfe",
                    })
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    documentoModal.tipo === "instrucao_nfe"
                      ? "bg-sky-400 text-slate-950"
                      : "bg-white/10 text-slate-200 hover:bg-white/20"
                  }`}
                >
                  3. Instrução de Faturamento (Para Fornecedor)
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={imprimirDocumentoAtual}
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  Imprimir / Salvar PDF
                </button>
                <button
                  type="button"
                  onClick={() => setDocumentoModal(null)}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>

            <div
              id="area-impressao-pdf"
              className="p-6 sm:p-8 bg-white text-slate-900 space-y-6 max-h-[82vh] overflow-y-auto"
            >
              {documentoModal.tipo === "instrucao_nfe" && (
                <div className="border-2 border-amber-500 bg-amber-50 text-amber-950 rounded-lg px-4 py-2.5 text-xs font-bold">
                  COMPROVANTE DE ORÇAMENTO DETALHADO &amp; INSTRUÇÃO PARA
                  EMISSÃO DE NF-E PELO FORNECEDOR — NÃO VALE COMO DOCUMENTO
                  FISCAL. A NF-e oficial deve ser emitida pelo fornecedor na
                  SEFAZ e informada no portal.
                </div>
              )}

              <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-amber-700">
                    COMPROVANTE DE ORÇAMENTO DETALHADO &amp; INSTRUÇÃO PARA
                    EMISSÃO DE NF-E PELO FORNECEDOR — NÃO VALE COMO DOCUMENTO
                    FISCAL
                  </p>
                  <h2 className="text-xl font-extrabold text-slate-900 mt-1">
                    {documentoModal.tipo === "cotacao"
                      ? `PROPOSTA COMERCIAL & ORÇAMENTO DETALHADO (${documentoModal.orcamento.id})`
                      : documentoModal.tipo === "po"
                      ? `ORDEM DE COMPRA / PURCHASE ORDER (${
                          documentoModal.orcamento.numeroPO ||
                          "AGUARDANDO APROVAÇÃO"
                        })`
                      : `INSTRUÇÃO DE FATURAMENTO PARA EMISSÃO DE NF-E PELO FORNECEDOR`}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    CNPJ Comprador: 42.819.510/0001-90 • São Paulo/SP • Emissão:{" "}
                    {agoraFormatado()}
                  </p>
                </div>

                <div className="text-right space-y-1">
                  <span
                    className={`inline-block text-xs font-bold px-3 py-1 rounded ${
                      documentoModal.orcamento.etapaFluxo ===
                      "PO Emitida (Aprovado)"
                        ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                        : "bg-amber-100 text-amber-900 border border-amber-300"
                    }`}
                  >
                    {documentoModal.orcamento.etapaFluxo ===
                    "PO Emitida (Aprovado)"
                      ? "DOCUMENTO HOMOLOGADO • PO EMITIDA"
                      : `STATUS: ${documentoModal.orcamento.etapaFluxo.toUpperCase()}`}
                  </span>
                  {documentoModal.orcamento.numeroRequisicao && (
                    <p className="text-xs text-slate-600 font-semibold">
                      Ref. PR: {documentoModal.orcamento.numeroRequisicao}
                    </p>
                  )}
                </div>
              </div>

              {documentoModal.tipo === "instrucao_nfe" && (
                <div className="border border-slate-300 rounded-lg p-3.5 bg-slate-50 space-y-2 text-xs">
                  <div className="flex flex-wrap justify-between gap-2 border-b border-slate-200 pb-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-500 block">
                        Diretriz de Faturamento ao Fornecedor
                      </span>
                      <strong>
                        Emitir NF-e (Modelo 55) na SEFAZ conforme PO homologada
                        e informar o número e a chave de acesso no portal
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-500 block">
                        NF-e Registrada pelo Fornecedor
                      </span>
                      <strong>
                        {documentoModal.orcamento.numeroNfe
                          ? `NF-e ${documentoModal.orcamento.numeroNfe} (${
                              documentoModal.orcamento.dataEmissaoNfe || ""
                            })`
                          : "Aguardando transmissão do fornecedor"}
                      </strong>
                    </div>
                  </div>
                  <p className="text-slate-600">
                    Chave de acesso: gerada exclusivamente no XML autorizado pela
                    SEFAZ após o faturamento do fornecedor.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="border border-slate-300 rounded-lg p-3.5 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Fornecedor / Emissor Fiscal
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {fornecedorDocumentoModal.razaoSocial}
                  </p>
                  <p className="text-slate-700">
                    Nome Fantasia: {fornecedorDocumentoModal.nome}
                  </p>
                  <p className="text-slate-700">
                    CNPJ: <strong>{fornecedorDocumentoModal.cnpj}</strong> •{" "}
                    {fornecedorDocumentoModal.cidade}/
                    {fornecedorDocumentoModal.uf}
                  </p>
                  <p className="text-slate-700">
                    Regime Tributário:{" "}
                    <strong>{fornecedorDocumentoModal.regimeTributario}</strong>
                  </p>
                  <p className="text-slate-700">
                    Contato: {fornecedorDocumentoModal.contatoNome} (
                    {fornecedorDocumentoModal.contatoEmail})
                  </p>
                </div>

                <div className="border border-slate-300 rounded-lg p-3.5 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Alocação Orçamentária &amp; Condições
                  </p>
                  <p className="text-slate-700">
                    Área Requisitante:{" "}
                    <strong>{documentoModal.orcamento.areaSolicitante}</strong>
                  </p>
                  <p className="text-slate-700">
                    Solicitante:{" "}
                    <strong>{documentoModal.orcamento.requisitanteNome}</strong>
                  </p>
                  <p className="text-slate-700">
                    Cost Center:{" "}
                    <strong>{documentoModal.orcamento.costCenter}</strong>
                  </p>
                  <p className="text-slate-700">
                    Spend Category:{" "}
                    <strong>{documentoModal.orcamento.spendCategory}</strong>
                  </p>
                  <p className="text-slate-700">
                    Modalidade / Pagamento:{" "}
                    <strong>
                      {documentoModal.orcamento.modalidade} •{" "}
                      {documentoModal.orcamento.prazoPagamento}
                    </strong>
                  </p>
                </div>
              </div>

              <div className="border border-slate-300 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-white uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Descrição do Item / Serviço</th>
                      <th className="py-2.5 px-3">NCM</th>
                      <th className="py-2.5 px-3 text-right">Qtd</th>
                      <th className="py-2.5 px-3 text-right">Desc.</th>
                      <th className="py-2.5 px-3 text-right">Subtotal</th>
                      <th className="py-2.5 px-3 text-right">Tributos</th>
                      <th className="py-2.5 px-3 text-right">Total Previsto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        {documentoModal.orcamento.itemNome}
                      </td>
                      <td className="py-3 px-3 font-mono">
                        {documentoModal.orcamento.ncm}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold">
                        {documentoModal.orcamento.quantidade.toLocaleString(
                          "pt-BR"
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {documentoModal.orcamento.descontoPercentual}%
                      </td>
                      <td className="py-3 px-3 text-right">
                        {formatarMoeda(documentoModal.orcamento.subtotal)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {formatarMoeda(documentoModal.orcamento.cargaTributaria)}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-slate-950">
                        {formatarMoeda(documentoModal.orcamento.totalNf)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start text-xs">
                <div className="sm:col-span-7 border border-slate-300 rounded-lg p-3.5 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Detalhamento Tributário &amp; Liquidação
                  </p>
                  <p className="text-slate-700">
                    Alíquotas aplicadas: ICMS{" "}
                    <strong>{documentoModal.orcamento.icms}%</strong> • IPI{" "}
                    <strong>{documentoModal.orcamento.ipi}%</strong> •
                    PIS/COFINS{" "}
                    <strong>{documentoModal.orcamento.pisCofins}%</strong> • ISS{" "}
                    <strong>{documentoModal.orcamento.iss}%</strong> • DIFAL/ST{" "}
                    <strong>{documentoModal.orcamento.difalSt}%</strong>
                  </p>
                  <p className="text-slate-700">
                    Dados Bancários Favorecido: PIX{" "}
                    <strong>{fornecedorDocumentoModal.chavePix}</strong> |{" "}
                    {fornecedorDocumentoModal.contaBancaria}
                  </p>
                  <p className="text-slate-700">
                    Instrução Obrigatória NF-e:{" "}
                    <strong>
                      {documentoModal.orcamento.numeroPO
                        ? `Informar ${documentoModal.orcamento.numeroPO} nos dados adicionais da NF-e.`
                        : "Aguardar emissão definitiva da PO antes do faturamento."}
                    </strong>
                    {documentoModal.orcamento.observacoes &&
                      ` (${documentoModal.orcamento.observacoes})`}
                  </p>
                </div>

                <div className="sm:col-span-5 bg-slate-100 border border-slate-300 rounded-lg p-3.5 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Valor Produtos/Serv.:</span>
                    <span className="font-semibold">
                      {formatarMoeda(documentoModal.orcamento.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Carga Tributária:</span>
                    <span className="font-semibold">
                      {formatarMoeda(documentoModal.orcamento.cargaTributaria)}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-800">
                    <span>Crédito Recuperável:</span>
                    <span className="font-semibold">
                      -{" "}
                      {formatarMoeda(documentoModal.orcamento.creditoEstimado)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-300 flex justify-between text-sm font-extrabold text-slate-950">
                    <span>TOTAL DO DOCUMENTO:</span>
                    <span>
                      {formatarMoeda(documentoModal.orcamento.totalNf)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>Custo Líquido Efetivo (TCO):</span>
                    <strong>
                      {formatarMoeda(documentoModal.orcamento.custoLiquido)}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-300 pt-4 space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Trilha de Aprovação &amp; Assinaturas Eletrônicas (Audit
                  Trail)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  {normalizarTrilhaParaExibicao(
                    documentoModal.orcamento,
                    documentoModal.orcamento.trilhaAprovacao &&
                      documentoModal.orcamento.trilhaAprovacao.length > 0
                      ? documentoModal.orcamento.trilhaAprovacao
                      : construirTrilhaPorValor(
                          documentoModal.orcamento,
                          documentoModal.orcamento.criadoEm
                        )
                  ).map((etapa) => (
                    <div
                      key={etapa.ordem}
                      className="border border-slate-300 rounded-lg p-2.5 bg-slate-50 space-y-0.5"
                    >
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        {etapa.ordem}. {etapa.cargo}
                      </p>
                      <p className="font-bold text-slate-900">
                        {etapa.responsavel}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {etapa.status === "concluido"
                          ? `✓ Assinado em ${etapa.dataHora || "Homologado"}`
                          : "⏳ Pendente de assinatura"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Mensagem / Ajuda / Contestação / Reunião */}
      {modalMensagemAberto && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  {perfil === "fornecedor"
                    ? `To: ${COLABORADOR_RESPONSAVEL.email}`
                    : `Supplier Channel • ${fornecedorAtual.nome}`}
                </p>
                <h3 className="text-lg font-bold text-slate-900">
                  {tipoContato === "Contestação"
                    ? "Raise Commercial / PO Dispute"
                    : tipoContato === "Ajuda"
                    ? "Vendor Compliance & NF-e Support"
                    : "Supplier Message / Alignment Call"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalMensagemAberto(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900 px-2.5 py-1 rounded-lg border border-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleEnviarMensagem} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Thread type
                  </label>
                  <select
                    value={tipoContato}
                    onChange={(e) =>
                      setTipoContato(
                        e.target.value as
                          | "Mensagem"
                          | "Solicitação de Reunião"
                          | "Contestação"
                          | "Ajuda"
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    {perfil === "fornecedor" ? (
                      <>
                        <option>Contestação</option>
                        <option>Ajuda</option>
                        <option>Mensagem</option>
                      </>
                    ) : (
                      <>
                        <option>Solicitação de Reunião</option>
                        <option>Mensagem</option>
                      </>
                    )}
                  </select>
                </div>

                {perfil === "fornecedor" && tipoContato === "Contestação" && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Related PR / PO
                    </label>
                    <select
                      value={orcamentoAlvoId}
                      onChange={(e) => setOrcamentoAlvoId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    >
                      <option value="">Select record...</option>
                      {orcamentosVisiveis.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.id}
                          {o.numeroPO ? ` • ${o.numeroPO}` : ""} (
                          {formatarMoeda(o.totalNf)})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {tipoContato === "Solicitação de Reunião" && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Proposed slot
                    </label>
                    <input
                      type="text"
                      value={dataReuniao}
                      onChange={(e) => setDataReuniao(e.target.value)}
                      placeholder="Ex.: Quinta-feira às 14h30"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  value={assuntoContato}
                  onChange={(e) => setAssuntoContato(e.target.value)}
                  placeholder="Enter subject..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Details
                </label>
                <textarea
                  rows={3}
                  value={textoContato}
                  onChange={(e) => setTextoContato(e.target.value)}
                  placeholder="Describe commercial terms, SLA, lead time or tax clarification..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                Submit &amp; Log Thread
              </button>
            </form>

            {mensagensDoFornecedor.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2 max-h-44 overflow-y-auto">
                <p className="text-[11px] font-semibold uppercase text-slate-400">
                  Recent log ({mensagensDoFornecedor.length})
                </p>
                {mensagensDoFornecedor.map((m) => (
                  <div
                    key={m.id}
                    className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs space-y-1"
                  >
                    <div className="flex justify-between font-semibold text-slate-800">
                      <span>
                        {m.tipo}: {m.assunto}
                      </span>
                      <span className="text-slate-400">{m.criadoEm}</span>
                    </div>
                    {m.dataReuniao && (
                      <p className="text-[11px] text-slate-700 font-medium">
                        Slot: {m.dataReuniao}
                      </p>
                    )}
                    <p className="text-slate-600">{m.conteudo}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OperacoesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-100 flex items-center justify-center text-sm text-slate-600">
          Carregando workspace de Procurement — Atlas Supply &amp; Comércio...
        </div>
      }
    >
      <OperacoesConteudo />
    </Suspense>
  );
}
