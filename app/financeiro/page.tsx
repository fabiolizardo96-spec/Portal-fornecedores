"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FORNECEDORES_20_CIDADES,
  type Fornecedor,
} from "../../data/fornecedores-sourcing";
import { createClient } from "../../lib/supabase/client";

type PerfilFinanceiro = "adm" | "colaborador" | "fornecedor";
type FiltroStatusFinanceiro =
  | "Todos"
  | "Aguardando NF-e"
  | "Em Conferência (3-Way)"
  | "Aprovado p/ Pagamento"
  | "Liquidado";

interface RegistroFinanceiro {
  id: string;
  fornecedorId: string;
  fornecedorNome: string;
  areaSolicitante: string;
  requisitanteNome: string;
  costCenter: string;
  spendCategory: string;
  itemNome: string;
  ncm: string;
  quantidade: number;
  modalidade: string;
  prazoPagamento: string;
  subtotal: number;
  cargaTributaria: number;
  creditoEstimado: number;
  totalNf: number;
  custoLiquido: number;
  etapaFluxo: string;
  numeroRequisicao?: string;
  numeroPO?: string;
  poEmitidaEm?: string;
  aprovadoPor?: string;
  numeroNfe?: string;
  chaveAcessoNfe?: string;
  dataEmissaoNfe?: string;
  dataPrevistaPagamento?: string;
  retencaoImpostos: number;
  valorLiquidoPagar: number;
  statusFinanceiro: string;
  formaPagamento?: string;
  dataPagamento?: string;
  criadoEm: string;
}

function AtlasBrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Atlas Brand Emblem"
    >
      <circle cx="24" cy="24" r="17" stroke="#0F3D4C" strokeWidth="2.4" />
      <ellipse
        cx="24"
        cy="24"
        rx="8.5"
        ry="17"
        stroke="#0F3D4C"
        strokeWidth="1.9"
      />
      <path d="M7 24H41" stroke="#0F3D4C" strokeWidth="1.9" />
      <path
        d="M10.5 15.5C14.5 17.5 19.1 18.5 24 18.5C28.9 18.5 33.5 17.5 37.5 15.5"
        stroke="#0F3D4C"
        strokeWidth="1.6"
      />
      <path
        d="M10.5 32.5C14.5 30.5 19.1 29.5 24 29.5C28.9 29.5 33.5 30.5 37.5 32.5"
        stroke="#0F3D4C"
        strokeWidth="1.6"
      />
      <path
        d="M24 3L26.7 21.3L45 24L26.7 26.7L24 45L21.3 26.7L3 24L21.3 21.3L24 3Z"
        fill="#C2593F"
      />
      <circle cx="24" cy="24" r="2.6" fill="#FFFFFF" />
    </svg>
  );
}

function formatarMoeda(valor: number): string {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function hojeDataBr(): string {
  return new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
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
  const venc = new Date(base);
  venc.setDate(venc.getDate() + dias);
  return venc.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function diasAteVencimento(dataStr?: string): number | null {
  const alvo = parseDataBr(dataStr);
  if (!alvo) return null;
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  alvo.setHours(0, 0, 0, 0);
  return Math.round((alvo.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
}

function registroCanceladoOuReprovado(r: RegistroFinanceiro): boolean {
  const etapa = (r.etapaFluxo || "").toLowerCase();
  const status = (r.statusFinanceiro || "").toLowerCase();
  return (
    etapa.includes("cancel") ||
    etapa.includes("reprov") ||
    status.includes("cancel") ||
    status.includes("reprov")
  );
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

function normalizarStatusFinanceiro(
  status?: string,
  numeroNfe?: string,
  dataPagamento?: string
): string {
  const limpo = (status || "").trim();
  if (
    limpo.toLowerCase().includes("liquid") ||
    limpo.toLowerCase().includes("pago") ||
    Boolean(dataPagamento)
  ) {
    return "Liquidado";
  }
  if (limpo === "Aprovado p/ Pagamento") {
    return "Aprovado p/ Pagamento";
  }
  if (limpo === "Em Conferência (3-Way)" || numeroNfe) {
    return "Em Conferência (3-Way)";
  }
  return "Aguardando NF-e";
}

function mapLinhaParaFinanceiro(
  row: Record<string, unknown>
): RegistroFinanceiro {
  const forn = FORNECEDORES_20_CIDADES.find(
    (f) => f.id === String(row.fornecedor_id)
  );
  const totalNf = Number(row.total_nf || 0);
  const retencaoDb =
    row.retencao_impostos !== null && row.retencao_impostos !== undefined
      ? Number(row.retencao_impostos)
      : calcularRetencaoPadrao(totalNf, forn);
  const liquidoDb =
    row.valor_liquido_pagar !== null && row.valor_liquido_pagar !== undefined
      ? Number(row.valor_liquido_pagar)
      : Math.max(0, Number((totalNf - retencaoDb).toFixed(2)));

  const prazo = String(row.prazo_pagamento || "Net 30 (30d)");
  const dataBase =
    (row.data_emissao_nfe ? String(row.data_emissao_nfe) : null) ||
    (row.po_emitida_em ? String(row.po_emitida_em) : null) ||
    String(row.criado_em || hojeDataBr());

  const dataPrevista = row.data_prevista_pagamento
    ? String(row.data_prevista_pagamento)
    : calcularDataVencimento(dataBase, prazo);

  const numeroNfe = row.numero_nfe ? String(row.numero_nfe) : undefined;
  const dataPagamento = row.data_pagamento
    ? String(row.data_pagamento)
    : undefined;

  const statusNormalizado = normalizarStatusFinanceiro(
    row.status_financeiro ? String(row.status_financeiro) : undefined,
    numeroNfe,
    dataPagamento
  );

  return {
    id: String(row.id),
    fornecedorId: String(row.fornecedor_id),
    fornecedorNome: String(row.fornecedor_nome),
    areaSolicitante: String(row.area_solicitante || ""),
    requisitanteNome: String(row.requisitante_nome || ""),
    costCenter: String(row.cost_center || ""),
    spendCategory: String(row.spend_category || ""),
    itemNome: String(row.item_nome || ""),
    ncm: String(row.ncm || ""),
    quantidade: Number(row.quantidade || 1),
    modalidade: String(row.modalidade || ""),
    prazoPagamento: prazo,
    subtotal: Number(row.subtotal || 0),
    cargaTributaria: Number(row.carga_tributaria || 0),
    creditoEstimado: Number(row.credito_estimado || 0),
    totalNf,
    custoLiquido: Number(row.custo_liquido || 0),
    etapaFluxo: String(row.etapa_fluxo || ""),
    numeroRequisicao: row.numero_requisicao
      ? String(row.numero_requisicao)
      : undefined,
    numeroPO: row.numero_po ? String(row.numero_po) : undefined,
    poEmitidaEm: row.po_emitida_em ? String(row.po_emitida_em) : undefined,
    aprovadoPor: row.aprovado_por ? String(row.aprovado_por) : undefined,
    numeroNfe,
    chaveAcessoNfe: row.chave_acesso_nfe
      ? String(row.chave_acesso_nfe)
      : undefined,
    dataEmissaoNfe: row.data_emissao_nfe
      ? String(row.data_emissao_nfe)
      : undefined,
    dataPrevistaPagamento: dataPrevista,
    retencaoImpostos: retencaoDb,
    valorLiquidoPagar: liquidoDb,
    statusFinanceiro: statusNormalizado,
    formaPagamento: row.forma_pagamento
      ? String(row.forma_pagamento)
      : undefined,
    dataPagamento,
    criadoEm: String(row.criado_em || ""),
  };
}

function badgeStatusEstilo(status: string): string {
  if (status === "Liquidado") {
    return "bg-emerald-50 text-emerald-800 border-emerald-200";
  }
  if (status === "Aprovado p/ Pagamento") {
    return "bg-[#0F3D4C]/10 text-[#0F3D4C] border-[#0F3D4C]/25";
  }
  if (status === "Em Conferência (3-Way)") {
    return "bg-[#C2593F]/10 text-[#9B3F28] border-[#C2593F]/30";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
}

function formatarNumeroNfe(numeroNfe?: string): string {
  if (!numeroNfe) return "";
  const limpo = numeroNfe.replace(/^nf-?e\s*/i, "").trim();
  return limpo ? `NF-e ${limpo}` : "";
}

function FinanceiroConteudo() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const perfilParam = searchParams.get("perfil");
  const usuarioParam = searchParams.get("usuario");
  const convidadoParam = searchParams.get("convidado");
  const supabase = useMemo(() => createClient(), []);

  // Modo Convidado atua como sandbox somente leitura sem expor e-mail na URL
  const isModoConvidado =
    convidadoParam === "1" ||
    perfilParam === "convidado" ||
    (typeof usuarioParam === "string" &&
      usuarioParam.toLowerCase().includes("convidado"));

  const perfil: PerfilFinanceiro =
    perfilParam === "adm"
      ? "adm"
      : perfilParam === "fornecedor"
      ? "fornecedor"
      : "colaborador";

  const temVisaoGlobal = perfil === "adm" || perfil === "colaborador";

  const usuarioExibido = isModoConvidado
    ? "Sessão Convidado • Somente Leitura"
    : usuarioParam ||
      (perfil === "adm"
        ? "fabioz96@hotmail.com"
        : perfil === "colaborador"
        ? "tesouraria@atlassupply.com.br"
        : "mariana.costa@packsul.com.br");

  const linkOperacoes = isModoConvidado
    ? `/operacoes?perfil=${perfil}&convidado=1`
    : `/operacoes?perfil=${perfil}&usuario=${encodeURIComponent(
        usuarioExibido
      )}`;

  const [registros, setRegistros] = useState<RegistroFinanceiro[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [busca, setBusca] = useState<string>("");
  const [filtroStatus, setFiltroStatus] =
    useState<FiltroStatusFinanceiro>("Todos");
  const [selecionadoId, setSelecionadoId] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const [retencaoEditada, setRetencaoEditada] = useState<string>("0");
  const [formaPagamentoInput, setFormaPagamentoInput] =
    useState<string>("PIX Corporativo");
  const [dataLiquidacaoInput, setDataLiquidacaoInput] =
    useState<string>(hojeDataBr());
  const [comprovanteAberto, setComprovanteAberto] = useState<boolean>(false);

  function notificar(msg: string) {
    setAviso(msg);
    setTimeout(() => setAviso(null), 5000);
  }

  function bloquearEmSandboxConvidado(): boolean {
    if (!isModoConvidado) return false;
    notificar(
      "Modo Convidado em sandbox somente leitura: alterações e liquidações no banco estão desativadas."
    );
    return true;
  }

  useEffect(() => {
    async function carregarFinanceiro() {
      if (!supabase) {
        setCarregando(false);
        return;
      }

      const { data, error } = await supabase
        .from("orcamentos_p2p")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        notificar(`Erro ao carregar títulos financeiros: ${error.message}`);
      } else if (data) {
        const mapeados = data
          .map((r) => mapLinhaParaFinanceiro(r as Record<string, unknown>))
          .filter(
            (r) =>
              !registroCanceladoOuReprovado(r) &&
              (r.etapaFluxo === "PO Emitida (Aprovado)" ||
                Boolean(r.numeroPO) ||
                Boolean(r.numeroNfe))
          );
        setRegistros(mapeados);
        if (mapeados.length > 0) {
          setSelecionadoId(mapeados[0].id);
        }
      }

      setCarregando(false);
    }

    carregarFinanceiro();
  }, [supabase]);

  function alternarPerfil(novoPerfil: PerfilFinanceiro) {
    if (isModoConvidado) {
      router.push(`/financeiro?perfil=${novoPerfil}&convidado=1`);
      return;
    }

    const email =
      novoPerfil === "adm"
        ? "fabioz96@hotmail.com"
        : novoPerfil === "colaborador"
        ? "tesouraria@atlassupply.com.br"
        : "mariana.costa@packsul.com.br";
    router.push(
      `/financeiro?perfil=${novoPerfil}&usuario=${encodeURIComponent(email)}`
    );
  }

  const fornecedorPadraoPortal = FORNECEDORES_20_CIDADES[0];

  const registrosFiltrados = useMemo(() => {
    const ativos = registros.filter((r) => !registroCanceladoOuReprovado(r));
    const porPerfil =
      perfil === "fornecedor" && !isModoConvidado
        ? ativos.filter((r) => r.fornecedorId === fornecedorPadraoPortal.id)
        : ativos;

    return porPerfil.filter((r) => {
      const bateStatus =
        filtroStatus === "Todos" || r.statusFinanceiro === filtroStatus;
      const termo = busca.trim().toLowerCase();
      const bateBusca =
        !termo ||
        r.fornecedorNome.toLowerCase().includes(termo) ||
        (r.numeroPO && r.numeroPO.toLowerCase().includes(termo)) ||
        (r.numeroNfe && r.numeroNfe.toLowerCase().includes(termo)) ||
        r.itemNome.toLowerCase().includes(termo) ||
        r.costCenter.toLowerCase().includes(termo);
      return bateStatus && bateBusca;
    });
  }, [
    registros,
    perfil,
    isModoConvidado,
    fornecedorPadraoPortal.id,
    filtroStatus,
    busca,
  ]);

  const itemSelecionado = useMemo(() => {
    if (registrosFiltrados.length === 0) return null;
    return (
      registrosFiltrados.find((r) => r.id === selecionadoId) ||
      registrosFiltrados[0]
    );
  }, [registrosFiltrados, selecionadoId]);

  useEffect(() => {
    if (itemSelecionado) {
      setRetencaoEditada(itemSelecionado.retencaoImpostos.toFixed(2));
      setFormaPagamentoInput(
        itemSelecionado.formaPagamento || "PIX Corporativo"
      );
      setDataLiquidacaoInput(itemSelecionado.dataPagamento || hojeDataBr());
    }
  }, [itemSelecionado]);

  const metricas = useMemo(() => {
    const ativos = registros.filter((r) => !registroCanceladoOuReprovado(r));
    const base =
      perfil === "fornecedor" && !isModoConvidado
        ? ativos.filter((r) => r.fornecedorId === fornecedorPadraoPortal.id)
        : ativos;

    const totalComprometido = base.reduce((acc, r) => acc + r.totalNf, 0);
    const totalLiquidado = base
      .filter((r) => r.statusFinanceiro === "Liquidado")
      .reduce((acc, r) => acc + r.valorLiquidoPagar, 0);
    const totalAberto = base
      .filter((r) => r.statusFinanceiro !== "Liquidado")
      .reduce((acc, r) => acc + r.valorLiquidoPagar, 0);

    const percentualLiquidado =
      totalComprometido > 0
        ? Math.min(100, Math.round((totalLiquidado / totalComprometido) * 100))
        : 0;

    let venc7d = 0;
    let venc15d = 0;
    let venc30d = 0;
    let venc30mais = 0;

    base
      .filter((r) => r.statusFinanceiro !== "Liquidado")
      .forEach((r) => {
        const dias = diasAteVencimento(r.dataPrevistaPagamento);
        if (dias === null || dias <= 7) {
          venc7d += r.valorLiquidoPagar;
        } else if (dias <= 15) {
          venc15d += r.valorLiquidoPagar;
        } else if (dias <= 30) {
          venc30d += r.valorLiquidoPagar;
        } else {
          venc30mais += r.valorLiquidoPagar;
        }
      });

    const totalRetencoes = base.reduce(
      (acc, r) => acc + r.retencaoImpostos,
      0
    );
    const totalCreditos = base.reduce((acc, r) => acc + r.creditoEstimado, 0);

    return {
      totalComprometido,
      totalLiquidado,
      totalAberto,
      percentualLiquidado,
      venc7d,
      venc15d,
      venc30d,
      venc30mais,
      totalRetencoes,
      totalCreditos,
      qtdAguardandoNfe: base.filter(
        (r) => r.statusFinanceiro === "Aguardando NF-e"
      ).length,
      qtd3Way: base.filter(
        (r) => r.statusFinanceiro === "Em Conferência (3-Way)"
      ).length,
      qtdAprovados: base.filter(
        (r) => r.statusFinanceiro === "Aprovado p/ Pagamento"
      ).length,
      qtdLiquidados: base.filter((r) => r.statusFinanceiro === "Liquidado")
        .length,
    };
  }, [registros, perfil, isModoConvidado, fornecedorPadraoPortal.id]);

  const spendPorFornecedor = useMemo(() => {
    const mapa = new Map<
      string,
      { fornecedor: string; bruto: number; liquido: number; qtd: number }
    >();

    registrosFiltrados.forEach((r) => {
      const atual = mapa.get(r.fornecedorNome) || {
        fornecedor: r.fornecedorNome,
        bruto: 0,
        liquido: 0,
        qtd: 0,
      };
      atual.bruto += r.totalNf;
      atual.liquido += r.valorLiquidoPagar;
      atual.qtd += 1;
      mapa.set(r.fornecedorNome, atual);
    });

    return Array.from(mapa.values()).sort((a, b) => b.liquido - a.liquido);
  }, [registrosFiltrados]);

  const maiorLiquidoFornecedor = useMemo(() => {
    if (spendPorFornecedor.length === 0) return 1;
    return Math.max(...spendPorFornecedor.map((item) => item.liquido), 1);
  }, [spendPorFornecedor]);

  const fornecedorDoSelecionado = useMemo(() => {
    if (!itemSelecionado) return null;
    return (
      FORNECEDORES_20_CIDADES.find(
        (f) => f.id === itemSelecionado.fornecedorId
      ) || null
    );
  }, [itemSelecionado]);

  async function salvarRetencaoEStatus(
    novoStatus: string,
    extraCampos?: {
      formaPagamento?: string;
      dataPagamento?: string;
    }
  ) {
    if (!itemSelecionado || !temVisaoGlobal || bloquearEmSandboxConvidado()) {
      return;
    }

    if (!formatarNumeroNfe(itemSelecionado.numeroNfe)) {
      notificar(
        "Informe e confira a NF-e do fornecedor antes de aprovar ou liquidar o título."
      );
      return;
    }

    const retencaoNum = Math.max(0, Number(retencaoEditada) || 0);
    const liquidoNum = Math.max(
      0,
      Number((itemSelecionado.totalNf - retencaoNum).toFixed(2))
    );

    if (supabase) {
      const payload: Record<string, unknown> = {
        retencao_impostos: retencaoNum,
        valor_liquido_pagar: liquidoNum,
        status_financeiro: novoStatus,
      };
      if (extraCampos?.formaPagamento) {
        payload.forma_pagamento = extraCampos.formaPagamento;
      }
      if (extraCampos?.dataPagamento) {
        payload.data_pagamento = extraCampos.dataPagamento;
      }

      const { error } = await supabase
        .from("orcamentos_p2p")
        .update(payload)
        .eq("id", itemSelecionado.id);

      if (error) {
        notificar(`Erro ao atualizar título no Supabase: ${error.message}`);
        return;
      }
    }

    setRegistros((prev) =>
      prev.map((r) =>
        r.id === itemSelecionado.id
          ? {
              ...r,
              retencaoImpostos: retencaoNum,
              valorLiquidoPagar: liquidoNum,
              statusFinanceiro: novoStatus,
              formaPagamento: extraCampos?.formaPagamento || r.formaPagamento,
              dataPagamento: extraCampos?.dataPagamento || r.dataPagamento,
            }
          : r
      )
    );

    notificar(
      `Título ${
        itemSelecionado.numeroPO || itemSelecionado.id
      } atualizado para "${novoStatus}" (${formatarMoeda(liquidoNum)} líquido).`
    );
  }

  function exportarCsvFinanceiro() {
    const cabecalhos = [
      "PO",
      "NF-e",
      "Fornecedor",
      "Centro de Custo",
      "Item",
      "Prazo",
      "Vencimento Previsto",
      "Valor Bruto",
      "Retencao Impostos",
      "Credito Estimado",
      "Valor Liquido",
      "Status Financeiro",
    ];

    const linhas = registrosFiltrados.map((r) => [
      r.numeroPO || r.id,
      formatarNumeroNfe(r.numeroNfe) || "Sem NF-e",
      r.fornecedorNome,
      r.costCenter,
      r.itemNome,
      r.prazoPagamento,
      r.dataPrevistaPagamento || "",
      r.totalNf.toFixed(2).replace(".", ","),
      r.retencaoImpostos.toFixed(2).replace(".", ","),
      r.creditoEstimado.toFixed(2).replace(".", ","),
      r.valorLiquidoPagar.toFixed(2).replace(".", ","),
      r.statusFinanceiro,
    ]);

    const conteudo = [cabecalhos, ...linhas]
      .map((linha) =>
        linha
          .map((campo) => `"${String(campo).replace(/"/g, '""')}"`)
          .join(";")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + conteudo], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `atlas-tesouraria-ledger-${hojeDataBr().replace(
      /\//g,
      "-"
    )}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notificar("Exportação CSV gerada com os títulos filtrados do Ledger.");
  }

  function exportarJsonFinanceiro() {
    const payload = {
      geradoEm: agoraFormatado(),
      perfil,
      metricas,
      titulos: registrosFiltrados,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `atlas-tesouraria-analitico-${hojeDataBr().replace(
      /\//g,
      "-"
    )}.json`;
    link.click();
    URL.revokeObjectURL(url);
    notificar("Snapshot analítico JSON exportado com sucesso.");
  }

  const retencaoSimulada = Math.max(0, Number(retencaoEditada) || 0);
  const liquidoSimulado = itemSelecionado
    ? Math.max(
        0,
        Number((itemSelecionado.totalNf - retencaoSimulada).toFixed(2))
      )
    : 0;
  const nfeFormatadaSelecionada = itemSelecionado
    ? formatarNumeroNfe(itemSelecionado.numeroNfe)
    : "";

  return (
    <div className="min-h-screen bg-[#F4F7F9] text-slate-900 flex flex-col">
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #comprovante-liquidacao-pdf,
          #comprovante-liquidacao-pdf * {
            visibility: visible !important;
          }
          #comprovante-liquidacao-pdf {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: #ffffff !important;
            padding: 24px !important;
            margin: 0 !important;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Top Navigation Bar — Identidade Atlas Atlântico & Cobre */}
      <header className="bg-white border-b border-slate-200/90 sticky top-0 z-30">
        <div className="h-1 bg-gradient-to-r from-[#0F3D4C] via-[#0F3D4C] to-[#C2593F]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3 py-2.5">
          <div className="flex items-center gap-3">
            <AtlasBrandMark size={34} />
            <div className="flex items-center gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold tracking-wider text-[#0F3D4C]">
                    ATLAS
                  </span>
                  <span className="text-slate-300">|</span>
                  <h1 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                    Treasury &amp; Accounts Payable
                  </h1>
                  <span className="hidden md:inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#0F3D4C]/8 text-[#0F3D4C] border border-[#0F3D4C]/20">
                    3-Way Matching &amp; Cash Flow
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 hidden sm:block">
                  Cadeia de suprimentos, liquidação e conciliação •{" "}
                  {usuarioExibido}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:inline-flex items-center bg-[#F4F7F9] border border-slate-200 rounded-full p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => alternarPerfil("adm")}
                className={`px-2.5 py-1 rounded-full font-semibold transition-colors cursor-pointer ${
                  perfil === "adm"
                    ? "bg-[#0F3D4C] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#0F3D4C]"
                }`}
              >
                ADM / CFO
              </button>
              <button
                type="button"
                onClick={() => alternarPerfil("colaborador")}
                className={`px-2.5 py-1 rounded-full font-semibold transition-colors cursor-pointer ${
                  perfil === "colaborador"
                    ? "bg-[#0F3D4C] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#0F3D4C]"
                }`}
              >
                Analista AP
              </button>
              <button
                type="button"
                onClick={() => alternarPerfil("fornecedor")}
                className={`px-2.5 py-1 rounded-full font-semibold transition-colors cursor-pointer ${
                  perfil === "fornecedor"
                    ? "bg-[#C2593F] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#C2593F]"
                }`}
              >
                Fornecedor
              </button>
            </div>

            <Link
              href={linkOperacoes}
              className="px-3.5 py-1.5 rounded-lg border border-[#0F3D4C]/25 bg-white hover:bg-[#0F3D4C] hover:text-white text-xs font-semibold text-[#0F3D4C] transition-colors"
            >
              ← Procurement (POs)
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 space-y-5 flex-1">
        {isModoConvidado && (
          <div className="bg-amber-50 border border-amber-300 text-amber-950 text-xs px-4 py-2.5 rounded-xl flex items-center justify-between gap-3">
            <span>
              <strong>Sandbox Somente Leitura:</strong> você está navegando em
              modo convidado com consulta liberada a todos os fornecedores e
              títulos, sem gravação ou alteração de dados reais.
            </span>
          </div>
        )}

        {aviso && (
          <div className="bg-[#0F3D4C] text-white text-xs font-medium px-4 py-2.5 rounded-xl flex items-center justify-between gap-2 shadow-sm">
            <span>{aviso}</span>
            <button
              type="button"
              onClick={() => setAviso(null)}
              className="text-amber-200 hover:text-white underline cursor-pointer"
            >
              Fechar
            </button>
          </div>
        )}

        {/* ==================== FAIXA EXECUTIVA: 3 BLOCOS DE TESOURARIA ==================== */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Bloco 1: Posição de Contas a Pagar / Receber */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3D4C]">
                {perfil === "fornecedor" && !isModoConvidado
                  ? "Posição de Recebíveis"
                  : "Posição Contas a Pagar (AP)"}
              </span>
              <span className="text-[11px] font-bold text-[#C2593F] bg-[#C2593F]/10 px-2.5 py-0.5 rounded-full">
                {metricas.percentualLiquidado}% liquidado
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p className="text-2xl font-bold text-[#0F3D4C] tabular-nums">
                  {formatarMoeda(metricas.totalAberto)}
                </p>
                <p className="text-[11px] text-slate-500">
                  Saldo líquido em aberto
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-emerald-700 tabular-nums">
                  {formatarMoeda(metricas.totalLiquidado)}
                </p>
                <p className="text-[11px] text-slate-500">Já liquidado</p>
              </div>
            </div>

            <div className="w-full h-2 bg-[#F4F7F9] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0F3D4C] rounded-full transition-all"
                style={{ width: `${metricas.percentualLiquidado}%` }}
              />
            </div>
          </div>

          {/* Bloco 2: Janela de Vencimentos (Aging) */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3D4C]">
                Cronograma de Vencimentos
              </span>
              <span className="text-[11px] text-slate-500">
                Base: emissão NF-e + Net
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <div className="bg-[#C2593F]/8 border border-[#C2593F]/25 rounded-lg p-2">
                <p className="text-[10px] font-bold uppercase text-[#C2593F]">
                  Até 7 dias
                </p>
                <p className="text-xs font-bold text-slate-900 tabular-nums mt-0.5">
                  {formatarMoeda(metricas.venc7d)}
                </p>
              </div>
              <div className="bg-[#F4F7F9] border border-slate-200 rounded-lg p-2">
                <p className="text-[10px] font-bold uppercase text-[#0F3D4C]">
                  8 a 15 dias
                </p>
                <p className="text-xs font-bold text-slate-900 tabular-nums mt-0.5">
                  {formatarMoeda(metricas.venc15d)}
                </p>
              </div>
              <div className="bg-[#F4F7F9] border border-slate-200 rounded-lg p-2">
                <p className="text-[10px] font-bold uppercase text-[#0F3D4C]">
                  16 a 30 dias
                </p>
                <p className="text-xs font-bold text-slate-900 tabular-nums mt-0.5">
                  {formatarMoeda(metricas.venc30d)}
                </p>
              </div>
              <div className="bg-[#F4F7F9] border border-slate-200 rounded-lg p-2">
                <p className="text-[10px] font-bold uppercase text-[#0F3D4C]">
                  30+ dias
                </p>
                <p className="text-xs font-bold text-slate-900 tabular-nums mt-0.5">
                  {formatarMoeda(metricas.venc30mais)}
                </p>
              </div>
            </div>
          </div>

          {/* Bloco 3: Eficiência Tributária & Retenções */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3D4C]">
                Compliance Fiscal &amp; Retenções
              </span>
              <span className="text-[11px] text-[#0F3D4C] font-semibold">
                ICMS / PIS / COFINS / IRRF
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="border-l-2 border-[#C2593F] pl-3">
                <p className="text-[11px] text-slate-500">Retido na Fonte</p>
                <p className="text-base font-bold text-slate-900 tabular-nums">
                  {formatarMoeda(metricas.totalRetencoes)}
                </p>
              </div>
              <div className="border-l-2 border-[#0F3D4C] pl-3">
                <p className="text-[11px] text-slate-500">
                  Crédito Recuperável
                </p>
                <p className="text-base font-bold text-[#0F3D4C] tabular-nums">
                  {formatarMoeda(metricas.totalCreditos)}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== COCKPIT SPLIT-VIEW DE 2 COLUNAS ==================== */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* COLUNA ESQUERDA (~62% -> 7 cols): LEDGER CONTÁBIL & FILA */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 overflow-hidden shadow-2xs">
            <div className="p-4 border-b border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#0F3D4C]">
                  Ledger de Títulos &amp; Faturas ({registrosFiltrados.length})
                </h2>
                <input
                  type="text"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Filtrar PO, NF-e, fornecedor ou CC..."
                  className="w-full sm:w-64 rounded-lg border border-slate-300 bg-[#F4F7F9]/50 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F3D4C]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "Todos", label: "Todos" },
                    {
                      id: "Aguardando NF-e",
                      label: `Aguardando NF-e (${metricas.qtdAguardandoNfe})`,
                    },
                    {
                      id: "Em Conferência (3-Way)",
                      label: `3-Way (${metricas.qtd3Way})`,
                    },
                    {
                      id: "Aprovado p/ Pagamento",
                      label: `Aprovados (${metricas.qtdAprovados})`,
                    },
                    {
                      id: "Liquidado",
                      label: `Liquidados (${metricas.qtdLiquidados})`,
                    },
                  ] as const
                ).map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setFiltroStatus(chip.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                      filtroStatus === chip.id
                        ? "bg-[#0F3D4C] text-white"
                        : "bg-[#F4F7F9] text-slate-700 hover:bg-slate-200/80"
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {carregando ? (
              <div className="p-10 text-center text-xs text-slate-500">
                Sincronizando ledger financeiro com PostgreSQL...
              </div>
            ) : registrosFiltrados.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-800">
                  Nenhum título encontrado neste filtro.
                </p>
                <p className="text-xs text-slate-500">
                  Emita uma Purchase Order (PO) em Procurement para iniciar o
                  fluxo financeiro.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {registrosFiltrados.map((reg) => {
                  const ativo = itemSelecionado?.id === reg.id;
                  const diasVenc = diasAteVencimento(reg.dataPrevistaPagamento);
                  const nfeFormatada = formatarNumeroNfe(reg.numeroNfe);

                  return (
                    <button
                      key={reg.id}
                      type="button"
                      onClick={() => setSelecionadoId(reg.id)}
                      className={`w-full text-left px-4 py-3.5 transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                        ativo
                          ? "bg-[#0F3D4C]/[0.05] border-l-4 border-l-[#C2593F]"
                          : "hover:bg-[#F4F7F9]/70 border-l-4 border-l-transparent"
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-[#0F3D4C]">
                            {reg.numeroPO || reg.id}
                          </span>
                          {nfeFormatada ? (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#0F3D4C]/10 text-[#0F3D4C] border border-[#0F3D4C]/20">
                              {nfeFormatada}
                            </span>
                          ) : (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-500">
                              Sem NF-e
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeStatusEstilo(
                              reg.statusFinanceiro
                            )}`}
                          >
                            {reg.statusFinanceiro}
                          </span>
                        </div>

                        <p className="text-xs font-semibold text-slate-800 truncate">
                          {reg.fornecedorNome} •{" "}
                          <span className="font-normal text-slate-600">
                            {reg.itemNome}
                          </span>
                        </p>

                        <p className="text-[11px] text-slate-500">
                          {reg.prazoPagamento} • Prev.{" "}
                          <strong>{reg.dataPrevistaPagamento}</strong>
                          {reg.statusFinanceiro !== "Liquidado" &&
                            diasVenc !== null && (
                              <span
                                className={`ml-1.5 font-semibold ${
                                  diasVenc < 0
                                    ? "text-rose-600"
                                    : diasVenc <= 7
                                    ? "text-[#C2593F]"
                                    : "text-slate-500"
                                }`}
                              >
                                (
                                {diasVenc < 0
                                  ? `${Math.abs(diasVenc)}d atraso`
                                  : diasVenc === 0
                                  ? "vence hoje"
                                  : `em ${diasVenc}d`}
                                )
                              </span>
                            )}
                        </p>
                      </div>

                      <div className="text-right shrink-0 space-y-0.5">
                        <p className="text-sm font-bold text-[#0F3D4C] tabular-nums">
                          {formatarMoeda(reg.valorLiquidoPagar)}
                        </p>
                        <p className="text-[10px] text-slate-500 tabular-nums">
                          Bruto: {formatarMoeda(reg.totalNf)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* COLUNA DIREITA (~38% -> 5 cols): PAINEL INSPETOR STICKY */}
          <aside className="lg:col-span-5 lg:sticky lg:top-20 bg-white rounded-xl border border-slate-200/90 p-5 space-y-4 shadow-2xs">
            {!itemSelecionado ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Selecione um título na tabela ao lado para inspecionar os
                dados fiscais e executar a liquidação.
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#C2593F]">
                      {perfil === "fornecedor" && !isModoConvidado
                        ? "Extrato & Previsão de Recebimento"
                        : "Inspetor de Conciliação & Pagamento"}
                    </p>
                    <h3 className="text-base font-bold text-[#0F3D4C] mt-0.5">
                      {itemSelecionado.numeroPO || itemSelecionado.id}
                    </h3>
                    <p className="text-xs text-slate-600">
                      {itemSelecionado.fornecedorNome}
                    </p>
                  </div>

                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${badgeStatusEstilo(
                      itemSelecionado.statusFinanceiro
                    )}`}
                  >
                    {itemSelecionado.statusFinanceiro}
                  </span>
                </div>

                {/* Bloco 3-Way Matching */}
                <div className="bg-[#F4F7F9] border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F3D4C]">
                    3-Way Matching (PO × NF-e × Alocação)
                  </p>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">1. Purchase Order:</span>
                    <span className="font-semibold text-emerald-700">
                      ✓ {itemSelecionado.numeroPO || "Emitida"} (
                      {formatarMoeda(itemSelecionado.totalNf)})
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">2. NF-e Fornecedor:</span>
                    {nfeFormatadaSelecionada ? (
                      <span className="font-semibold text-emerald-700">
                        ✓ {nfeFormatadaSelecionada}{" "}
                        {itemSelecionado.dataEmissaoNfe
                          ? `(${itemSelecionado.dataEmissaoNfe})`
                          : ""}
                      </span>
                    ) : (
                      <span className="font-semibold text-[#C2593F]">
                        ⏳ Aguardando emissão pelo fornecedor
                      </span>
                    )}
                  </div>

                  {itemSelecionado.chaveAcessoNfe && (
                    <div className="pt-1 border-t border-slate-200">
                      <span className="text-[10px] text-slate-500 block">
                        Chave de Acesso SEFAZ:
                      </span>
                      <span className="font-mono text-[11px] text-slate-800 break-all">
                        {itemSelecionado.chaveAcessoNfe}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                    <span className="text-slate-600">3. Cost Center:</span>
                    <span className="font-medium text-slate-800">
                      {itemSelecionado.costCenter}
                    </span>
                  </div>
                </div>

                {/* Resumo Fiscal & Cálculo do Líquido */}
                <div className="border border-slate-200 rounded-xl p-3.5 space-y-2.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Valor Bruto do Documento:</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatarMoeda(itemSelecionado.totalNf)}
                    </span>
                  </div>

                  {temVisaoGlobal &&
                  !isModoConvidado &&
                  itemSelecionado.statusFinanceiro !== "Liquidado" ? (
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-slate-600">
                        Retenção na Fonte (R$):
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={retencaoEditada}
                        onChange={(e) => setRetencaoEditada(e.target.value)}
                        className="w-28 text-right rounded-lg border border-slate-300 px-2.5 py-1 font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0F3D4C]"
                      />
                    </div>
                  ) : (
                    <div className="flex justify-between text-slate-600">
                      <span>Retenção na Fonte:</span>
                      <span className="font-semibold text-[#C2593F] tabular-nums">
                        - {formatarMoeda(itemSelecionado.retencaoImpostos)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-[#0F3D4C]">
                    <span>Crédito Tributário Recuperável:</span>
                    <span className="font-semibold tabular-nums">
                      {formatarMoeda(itemSelecionado.creditoEstimado)}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex items-baseline justify-between">
                    <span className="font-bold text-slate-900">
                      Valor Líquido a Pagar:
                    </span>
                    <span className="text-lg font-extrabold text-[#0F3D4C] tabular-nums">
                      {formatarMoeda(
                        temVisaoGlobal &&
                          !isModoConvidado &&
                          itemSelecionado.statusFinanceiro !== "Liquidado"
                          ? liquidoSimulado
                          : itemSelecionado.valorLiquidoPagar
                      )}
                    </span>
                  </div>

                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>Condição / Vencimento Previsto:</span>
                    <strong className="text-slate-800">
                      {itemSelecionado.prazoPagamento} •{" "}
                      {itemSelecionado.dataPrevistaPagamento}
                    </strong>
                  </div>
                </div>

                {/* Dados Bancários do Favorecido */}
                {fornecedorDoSelecionado && (
                  <div className="bg-[#F4F7F9] border border-slate-200 rounded-xl p-3 text-[11px] text-slate-700 space-y-0.5">
                    <p className="font-bold text-[#0F3D4C]">
                      Favorecido: {fornecedorDoSelecionado.razaoSocial}
                    </p>
                    <p>PIX: {fornecedorDoSelecionado.chavePix}</p>
                    <p>{fornecedorDoSelecionado.contaBancaria}</p>
                  </div>
                )}

                {/* Controles de Ação */}
                {temVisaoGlobal ? (
                  <div className="space-y-2.5 pt-1">
                    {itemSelecionado.statusFinanceiro !== "Liquidado" && (
                      <>
                        {!nfeFormatadaSelecionada ? (
                          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-950 space-y-2">
                            <p className="font-bold">
                              NF-e pendente para conciliação e pagamento
                            </p>
                            <p className="text-[11px] text-amber-900">
                              Registre a NF-e do fornecedor antes de aprovar a
                              conciliação ou executar a liquidação bancária.
                            </p>
                            <Link
                              href={linkOperacoes}
                              className="inline-block text-[11px] font-bold text-[#0F3D4C] underline"
                            >
                              Ir para Procurement informar NF-e →
                            </Link>
                          </div>
                        ) : (
                          <>
                            {itemSelecionado.statusFinanceiro !==
                              "Aprovado p/ Pagamento" && (
                              <button
                                type="button"
                                onClick={() =>
                                  salvarRetencaoEStatus("Aprovado p/ Pagamento")
                                }
                                className="w-full py-2.5 px-4 rounded-xl bg-[#0F3D4C] hover:bg-[#0B2E3A] text-white text-xs font-bold transition-colors cursor-pointer"
                              >
                                ✓ Aprovar Conciliação &amp; Liberar Pagamento
                              </button>
                            )}

                            <div className="bg-[#F4F7F9] border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
                              <p className="text-[10px] font-bold uppercase text-[#0F3D4C]">
                                Executar Liquidação Bancária
                              </p>
                              <div className="grid grid-cols-2 gap-2">
                                <select
                                  value={formaPagamentoInput}
                                  onChange={(e) =>
                                    setFormaPagamentoInput(e.target.value)
                                  }
                                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                                >
                                  <option>PIX Corporativo</option>
                                  <option>TED Bancária</option>
                                  <option>Boleto / DDA</option>
                                  <option>Câmbio / Wire Comex</option>
                                </select>
                                <input
                                  type="text"
                                  value={dataLiquidacaoInput}
                                  onChange={(e) =>
                                    setDataLiquidacaoInput(e.target.value)
                                  }
                                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  salvarRetencaoEStatus("Liquidado", {
                                    formaPagamento: formaPagamentoInput,
                                    dataPagamento: dataLiquidacaoInput,
                                  })
                                }
                                className="w-full py-2 px-4 rounded-lg bg-[#C2593F] hover:bg-[#A94A32] text-white text-xs font-bold transition-colors cursor-pointer"
                              >
                                Registrar Liquidação (
                                {formatarMoeda(liquidoSimulado)})
                              </button>
                            </div>
                          </>
                        )}
                      </>
                    )}

                    {itemSelecionado.statusFinanceiro === "Liquidado" && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-950 space-y-1">
                        <p className="font-bold">
                          ✓ Título Liquidado em {itemSelecionado.dataPagamento}
                        </p>
                        <p>
                          Meio: {itemSelecionado.formaPagamento} • Líquido pago:{" "}
                          <strong>
                            {formatarMoeda(itemSelecionado.valorLiquidoPagar)}
                          </strong>
                        </p>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setComprovanteAberto(true)}
                      className="w-full py-2 px-4 rounded-xl border border-[#0F3D4C]/30 bg-white hover:bg-[#F4F7F9] text-[#0F3D4C] text-xs font-semibold cursor-pointer"
                    >
                      Emitir Comprovante PDF de Conciliação / Pagamento
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-1">
                    {!nfeFormatadaSelecionada ? (
                      <Link
                        href={linkOperacoes}
                        className="block w-full text-center py-2.5 px-4 rounded-xl bg-[#C2593F] hover:bg-[#A94A32] text-white text-xs font-bold"
                      >
                        Informar NF-e Emitida em Procurement →
                      </Link>
                    ) : (
                      <div className="bg-[#0F3D4C]/8 border border-[#0F3D4C]/20 rounded-xl p-3 text-xs text-[#0F3D4C]">
                        <strong>{nfeFormatadaSelecionada}</strong> registrada.
                        Previsão de crédito em{" "}
                        <strong>
                          {itemSelecionado.dataPrevistaPagamento}
                        </strong>{" "}
                        conforme prazo {itemSelecionado.prazoPagamento}.
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setComprovanteAberto(true)}
                      className="w-full py-2 px-4 rounded-xl border border-[#0F3D4C]/30 bg-white hover:bg-[#F4F7F9] text-[#0F3D4C] text-xs font-semibold cursor-pointer"
                    >
                      Visualizar Espelho Financeiro (PDF)
                    </button>
                  </div>
                )}
              </>
            )}
          </aside>
        </section>

        {/* ==================== SEÇÃO ANALÍTICA INFERIOR & EXPORTAÇÃO ==================== */}
        <section className="bg-white rounded-xl border border-slate-200/90 p-5 space-y-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#C2593F]">
                Analytics &amp; Inteligência de Tesouraria
              </p>
              <h2 className="text-sm sm:text-base font-bold text-[#0F3D4C]">
                Concentração por Fornecedor, Etapas &amp; Exportação de Dados
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={exportarCsvFinanceiro}
                className="px-3.5 py-1.5 rounded-lg bg-[#0F3D4C] hover:bg-[#0B2E3A] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                ↓ Exportar CSV (Excel)
              </button>
              <button
                type="button"
                onClick={exportarJsonFinanceiro}
                className="px-3.5 py-1.5 rounded-lg border border-[#0F3D4C]/30 bg-[#F4F7F9] hover:bg-slate-200/70 text-[#0F3D4C] text-xs font-semibold transition-colors cursor-pointer"
              >
                ↓ Exportar JSON
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Gráfico 1: Valor Líquido por Fornecedor */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#0F3D4C]">
                  Exposição Líquida por Fornecedor (Filtro Atual)
                </span>
                <span className="text-[11px] text-slate-500">
                  {spendPorFornecedor.length} parceiros
                </span>
              </div>

              {spendPorFornecedor.length === 0 ? (
                <p className="text-xs text-slate-500 py-6">
                  Sem dados suficientes para exibir o gráfico neste filtro.
                </p>
              ) : (
                <div className="space-y-3">
                  {spendPorFornecedor.map((entry, index) => {
                    const larguraPct = Math.max(
                      6,
                      Math.round(
                        (entry.liquido / maiorLiquidoFornecedor) * 100
                      )
                    );
                    const corBarra =
                      index % 2 === 0 ? "bg-[#0F3D4C]" : "bg-[#C2593F]";

                    return (
                      <div key={entry.fornecedor} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-800 truncate">
                            {entry.fornecedor}{" "}
                            <span className="text-[11px] font-normal text-slate-500">
                              ({entry.qtd}{" "}
                              {entry.qtd === 1 ? "título" : "títulos"})
                            </span>
                          </span>
                          <span className="font-bold text-[#0F3D4C] tabular-nums shrink-0">
                            {formatarMoeda(entry.liquido)}
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-[#F4F7F9] rounded-full overflow-hidden">
                          <div
                            className={`h-full ${corBarra} rounded-full transition-all`}
                            style={{ width: `${larguraPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Gráfico 2: Distribuição por Status da Fila */}
            <div className="lg:col-span-5 bg-[#F4F7F9] border border-slate-200 rounded-xl p-4 space-y-3">
              <p className="text-xs font-bold text-[#0F3D4C]">
                Distribuição de Títulos por Etapa Financeira
              </p>

              {[
                {
                  rotulo: "Aguardando NF-e",
                  qtd: metricas.qtdAguardandoNfe,
                  cor: "bg-slate-600",
                },
                {
                  rotulo: "Em Conferência (3-Way)",
                  qtd: metricas.qtd3Way,
                  cor: "bg-[#C2593F]",
                },
                {
                  rotulo: "Aprovado p/ Pagamento",
                  qtd: metricas.qtdAprovados,
                  cor: "bg-[#0F3D4C]",
                },
                {
                  rotulo: "Liquidado",
                  qtd: metricas.qtdLiquidados,
                  cor: "bg-emerald-600",
                },
              ].map((estagio) => {
                const totalQtd = Math.max(registrosFiltrados.length, 1);
                const pct = Math.round((estagio.qtd / totalQtd) * 100);

                return (
                  <div key={estagio.rotulo} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-700 font-medium">
                        {estagio.rotulo}
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {estagio.qtd} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-white rounded-full overflow-hidden border border-slate-200/70">
                      <div
                        className={`h-full ${estagio.cor} rounded-full`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* ==================== MODAL COMPROVANTE PDF FINANCEIRO ==================== */}
      {comprovanteAberto && itemSelecionado && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full overflow-hidden shadow-2xl">
            <div className="no-print bg-[#0F3D4C] text-white px-5 py-3 flex items-center justify-between">
              <span className="text-xs font-bold">
                ATLAS • Comprovante Financeiro &amp; Conciliação AP
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded-lg bg-[#C2593F] hover:bg-[#A94A32] text-xs font-bold cursor-pointer"
                >
                  Imprimir / Salvar PDF
                </button>
                <button
                  type="button"
                  onClick={() => setComprovanteAberto(false)}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>

            <div
              id="comprovante-liquidacao-pdf"
              className="p-6 space-y-5 text-xs text-slate-900"
            >
              <div className="border-b-2 border-[#0F3D4C] pb-3 flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <AtlasBrandMark size={38} />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#C2593F]">
                      ATLAS SUPPLY &amp; COMÉRCIO S.A. • TREASURY &amp; AP
                    </p>
                    <h2 className="text-lg font-extrabold text-[#0F3D4C] mt-0.5">
                      DEMONSTRATIVO DE CONCILIAÇÃO &amp; LIQUIDAÇÃO
                    </h2>
                    <p className="text-slate-500">
                      Emitido em {agoraFormatado()}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded border border-[#0F3D4C]/30 text-[#0F3D4C] font-bold">
                  {itemSelecionado.statusFinanceiro.toUpperCase()}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="border border-slate-200 rounded-lg p-3 space-y-1">
                  <p className="text-[10px] font-bold uppercase text-[#0F3D4C]">
                    Fornecedor Favorecido
                  </p>
                  <p className="font-bold text-sm">
                    {itemSelecionado.fornecedorNome}
                  </p>
                  {fornecedorDoSelecionado && (
                    <>
                      <p>CNPJ: {fornecedorDoSelecionado.cnpj}</p>
                      <p>PIX: {fornecedorDoSelecionado.chavePix}</p>
                    </>
                  )}
                </div>
                <div className="border border-slate-200 rounded-lg p-3 space-y-1">
                  <p className="text-[10px] font-bold uppercase text-[#0F3D4C]">
                    Referências P2P / Fiscal
                  </p>
                  <p>
                    PO:{" "}
                    <strong>
                      {itemSelecionado.numeroPO || itemSelecionado.id}
                    </strong>
                  </p>
                  <p>
                    NF-e:{" "}
                    <strong>
                      {nfeFormatadaSelecionada || "Aguardando emissão"}
                    </strong>
                  </p>
                  <p>
                    Vencimento Previsto:{" "}
                    <strong>{itemSelecionado.dataPrevistaPagamento}</strong>
                  </p>
                </div>
              </div>

              <div className="bg-[#F4F7F9] border border-slate-200 rounded-lg p-4 space-y-1.5">
                <div className="flex justify-between">
                  <span>Valor Bruto do Título:</span>
                  <strong>{formatarMoeda(itemSelecionado.totalNf)}</strong>
                </div>
                <div className="flex justify-between text-[#C2593F]">
                  <span>(-) Retenções Tributárias na Fonte:</span>
                  <strong>
                    - {formatarMoeda(itemSelecionado.retencaoImpostos)}
                  </strong>
                </div>
                <div className="pt-2 border-t border-slate-300 flex justify-between text-sm font-extrabold text-[#0F3D4C]">
                  <span>VALOR LÍQUIDO LIQUIDADO / A LIQUIDAR:</span>
                  <span>
                    {formatarMoeda(itemSelecionado.valorLiquidoPagar)}
                  </span>
                </div>
                {itemSelecionado.dataPagamento && (
                  <p className="text-[11px] text-emerald-800 pt-1">
                    Liquidado em {itemSelecionado.dataPagamento} via{" "}
                    {itemSelecionado.formaPagamento}.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function FinanceiroPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F7F9] flex items-center justify-center text-sm text-[#0F3D4C]">
          Carregando Cockpit Financeiro Atlas...
        </div>
      }
    >
      <FinanceiroConteudo />
    </Suspense>
  );
}
