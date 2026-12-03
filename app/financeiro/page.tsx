"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FORNECEDORES_20_CIDADES,
  Fornecedor,
} from "../../data/fornecedores-sourcing";
import { createClient } from "../../lib/supabase/client";

type PerfilFinanceiro = "adm" | "colaborador" | "fornecedor";
type StatusFinanceiro =
  | "Aguardando NF-e"
  | "Em Conferência (3-Way)"
  | "Aprovado Financeiro"
  | "Pago / Liquidado";

interface OrcamentoFinanceiro {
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
  criadoEm: string;
  statusFinanceiro: StatusFinanceiro;
  numeroNfe: string;
  dataEmissaoNfe: string;
  dataPrevistaPagamento: string;
  dataPagamentoRealizado: string;
  retencaoImpostos: number;
  valorLiquidoPagar: number;
  metodoPagamento: string;
  aprovadoFinanceiroPor: string;
}

function formatarMoeda(valor: number): string {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatarDataBr(data: Date): string {
  return data.toLocaleDateString("pt-BR", {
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
  return formatarDataBr(vencimento);
}

function calcularRetencaoPadrao(
  totalNf: number,
  fornecedor?: Fornecedor
): number {
  // Retenção padrão B2B (IRRF 1.5% + CSRF 4.65% = 6.15% sobre serviços/contratos quando aplicável, ou 1.5% base)
  const aliq =
    fornecedor?.regimeTributario === "Lucro Real"
      ? 0.0465
      : fornecedor?.regimeTributario === "Lucro Presumido"
      ? 0.0615
      : 0.015;
  return Number((totalNf * aliq).toFixed(2));
}

function mapLinhaParaFinanceiro(
  row: Record<string, unknown>,
  fornecedores: Fornecedor[]
): OrcamentoFinanceiro {
  const fornecedorId = String(row.fornecedor_id);
  const forn = fornecedores.find((f) => f.id === fornecedorId);
  const totalNf = Number(row.total_nf || 0);
  const prazoPagamento = String(row.prazo_pagamento || "Net 30 (30d)");
  const dataBase =
    (row.data_emissao_nfe ? String(row.data_emissao_nfe) : null) ||
    (row.po_emitida_em ? String(row.po_emitida_em) : null) ||
    String(row.criado_em || formatarDataBr(new Date()));

  const retencaoSalva =
    row.retencao_impostos !== null && row.retencao_impostos !== undefined
      ? Number(row.retencao_impostos)
      : calcularRetencaoPadrao(totalNf, forn);

  const liquidoSalvo =
    row.valor_liquido_pagar !== null && row.valor_liquido_pagar !== undefined
      ? Number(row.valor_liquido_pagar)
      : Math.max(0, totalNf - retencaoSalva);

  const previstaSalva = row.data_prevista_pagamento
    ? String(row.data_prevista_pagamento)
    : calcularDataVencimento(dataBase, prazoPagamento);

  return {
    id: String(row.id),
    fornecedorId,
    fornecedorNome: String(row.fornecedor_nome),
    areaSolicitante: String(row.area_solicitante),
    requisitanteNome: String(row.requisitante_nome),
    costCenter: String(row.cost_center),
    spendCategory: String(row.spend_category),
    itemNome: String(row.item_nome),
    ncm: String(row.ncm),
    quantidade: Number(row.quantidade || 1),
    modalidade: String(row.modalidade || ""),
    prazoPagamento,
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
    criadoEm: String(row.criado_em || ""),
    statusFinanceiro: (row.status_financeiro as StatusFinanceiro) || "Aguardando NF-e",
    numeroNfe: row.numero_nfe ? String(row.numero_nfe) : "",
    dataEmissaoNfe: row.data_emissao_nfe
      ? String(row.data_emissao_nfe)
      : dataBase.split(",")[0].trim(),
    dataPrevistaPagamento: previstaSalva,
    dataPagamentoRealizado: row.data_pagamento_realizado
      ? String(row.data_pagamento_realizado)
      : "",
    retencaoImpostos: retencaoSalva,
    valorLiquidoPagar: liquidoSalvo,
    metodoPagamento: row.metodo_pagamento
      ? String(row.metodo_pagamento)
      : "PIX Corporativo",
    aprovadoFinanceiroPor: row.aprovado_financeiro_por
      ? String(row.aprovado_financeiro_por)
      : "",
  };
}

function FinanceiroConteudo() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const perfilParam = searchParams.get("perfil");
  const usuarioParam = searchParams.get("usuario");
  const supabase = useMemo(() => createClient(), []);

  const perfil: PerfilFinanceiro =
    perfilParam === "adm"
      ? "adm"
      : perfilParam === "fornecedor"
      ? "fornecedor"
      : "colaborador";

  const usuarioExibido =
    usuarioParam ||
    (perfil === "adm"
      ? "fabioz96@hotmail.com"
      : perfil === "colaborador"
      ? "financeiro.ap@atlassupply.com.br"
      : "mariana.costa@packsul.com.br");

  const temVisaoInterna = perfil === "adm" || perfil === "colaborador";

  const [registros, setRegistros] = useState<OrcamentoFinanceiro[]>([]);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [aviso, setAviso] = useState<string | null>(null);
  const [filtroStatus, setFiltroStatus] = useState<string>("TODOS");
  const [fornecedorFiltroId, setFornecedorFiltroId] = useState<string>("TODOS");

  // Modal de Conferência Fiscal, Retenção e Pagamento
  const [tituloEdicao, setTituloEdicao] = useState<OrcamentoFinanceiro | null>(
    null
  );
  const [formNfe, setFormNfe] = useState("");
  const [formDataNfe, setFormDataNfe] = useState("");
  const [formRetencao, setFormRetencao] = useState<number>(0);
  const [formMetodo, setFormMetodo] = useState("PIX Corporativo");

  // Modal de Comprovante / Borderô PDF
  const [comprovantePdf, setComprovantePdf] =
    useState<OrcamentoFinanceiro | null>(null);

  function notificar(msg: string) {
    setAviso(msg);
    setTimeout(() => setAviso(null), 5000);
  }

  useEffect(() => {
    async function carregar() {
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
          .map((r) =>
            mapLinhaParaFinanceiro(
              r as Record<string, unknown>,
              FORNECEDORES_20_CIDADES
            )
          )
          .filter(
            (item) =>
              item.etapaFluxo === "PO Emitida (Aprovado)" ||
              item.etapaFluxo === "Em Aprovacao (REQ)"
          );
        setRegistros(mapeados);
      }
      setCarregando(false);
    }

    carregar();
  }, [supabase]);

  function alternarPerfil(novoPerfil: PerfilFinanceiro) {
    const email =
      novoPerfil === "adm"
        ? "fabioz96@hotmail.com"
        : novoPerfil === "colaborador"
        ? "financeiro.ap@atlassupply.com.br"
        : "mariana.costa@packsul.com.br";
    router.push(
      `/financeiro?perfil=${novoPerfil}&usuario=${encodeURIComponent(email)}`
    );
  }

  const fornecedorPortal = FORNECEDORES_20_CIDADES[0];

  const titulosVisiveis = useMemo(() => {
    const base =
      perfil === "fornecedor"
        ? registros.filter((r) => r.fornecedorId === fornecedorPortal.id)
        : fornecedorFiltroId === "TODOS"
        ? registros
        : registros.filter((r) => r.fornecedorId === fornecedorFiltroId);

    if (filtroStatus === "TODOS") return base;
    return base.filter((r) => r.statusFinanceiro === filtroStatus);
  }, [registros, perfil, fornecedorPortal.id, fornecedorFiltroId, filtroStatus]);

  // Indicadores Analíticos do Dashboard
  const kpis = useMemo(() => {
    const base =
      perfil === "fornecedor"
        ? registros.filter((r) => r.fornecedorId === fornecedorPortal.id)
        : registros;

    const totalBruto = base.reduce((acc, r) => acc + r.totalNf, 0);
    const totalRetencoes = base.reduce((acc, r) => acc + r.retencaoImpostos, 0);
    const totalCreditosFiscais = base.reduce(
      (acc, r) => acc + r.creditoEstimado,
      0
    );
    const totalPago = base
      .filter((r) => r.statusFinanceiro === "Pago / Liquidado")
      .reduce((acc, r) => acc + r.valorLiquidoPagar, 0);
    const totalAPagar = base
      .filter((r) => r.statusFinanceiro !== "Pago / Liquidado")
      .reduce((acc, r) => acc + r.valorLiquidoPagar, 0);

    // Próximo pagamento agendado/previsto (para destaque no Portal do Fornecedor e Tesouraria)
    const pendentesOrdenados = base
      .filter((r) => r.statusFinanceiro !== "Pago / Liquidado")
      .sort((a, b) => {
        const da = parseDataBr(a.dataPrevistaPagamento)?.getTime() || 0;
        const db = parseDataBr(b.dataPrevistaPagamento)?.getTime() || 0;
        return da - db;
      });

    const proximoPagamento = pendentesOrdenados[0] || null;

    // Aging / Cronograma de desembolso
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    const aging = {
      vencidoOuHoje: 0,
      ate7Dias: 0,
      de8a15Dias: 0,
      acima15Dias: 0,
    };

    base
      .filter((r) => r.statusFinanceiro !== "Pago / Liquidado")
      .forEach((r) => {
        const dt = parseDataBr(r.dataPrevistaPagamento);
        if (!dt) {
          aging.acima15Dias += r.valorLiquidoPagar;
          return;
        }
        const diffDias = Math.round(
          (dt.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (diffDias <= 0) aging.vencidoOuHoje += r.valorLiquidoPagar;
        else if (diffDias <= 7) aging.ate7Dias += r.valorLiquidoPagar;
        else if (diffDias <= 15) aging.de8a15Dias += r.valorLiquidoPagar;
        else aging.acima15Dias += r.valorLiquidoPagar;
      });

    // Agrupamento por Centro de Custo
    const mapaCC: Record<string, number> = {};
    base.forEach((r) => {
      mapaCC[r.costCenter] = (mapaCC[r.costCenter] || 0) + r.valorLiquidoPagar;
    });
    const porCostCenter = Object.entries(mapaCC)
      .map(([nome, valor]) => ({ nome, valor }))
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 5);

    return {
      totalBruto,
      totalRetencoes,
      totalCreditosFiscais,
      totalPago,
      totalAPagar,
      proximoPagamento,
      aging,
      porCostCenter,
    };
  }, [registros, perfil, fornecedorPortal.id]);

  function abrirConferencia(titulo: OrcamentoFinanceiro) {
    setTituloEdicao(titulo);
    setFormNfe(titulo.numeroNfe || `NF-e ${Math.floor(100000 + Math.random() * 900000)}`);
    setFormDataNfe(titulo.dataEmissaoNfe || formatarDataBr(new Date()));
    setFormRetencao(titulo.retencaoImpostos);
    setFormMetodo(titulo.metodoPagamento || "PIX Corporativo");
  }

  async function salvarConferenciaFiscal(e: React.FormEvent) {
    e.preventDefault();
    if (!tituloEdicao) return;

    const novaDataPrevista = calcularDataVencimento(
      formDataNfe,
      tituloEdicao.prazoPagamento
    );
    const novoLiquido = Math.max(
      0,
      Number((tituloEdicao.totalNf - Number(formRetencao || 0)).toFixed(2))
    );

    const novoStatus: StatusFinanceiro =
      tituloEdicao.statusFinanceiro === "Aguardando NF-e"
        ? "Em Conferência (3-Way)"
        : tituloEdicao.statusFinanceiro;

    if (supabase) {
      const { error } = await supabase
        .from("orcamentos_p2p")
        .update({
          numero_nfe: formNfe.trim(),
          data_emissao_nfe: formDataNfe.trim(),
          data_prevista_pagamento: novaDataPrevista,
          retencao_impostos: Number(formRetencao || 0),
          valor_liquido_pagar: novoLiquido,
          metodo_pagamento: formMetodo,
          status_financeiro: novoStatus,
        })
        .eq("id", tituloEdicao.id);

      if (error) {
        notificar(`Erro ao atualizar título fiscal: ${error.message}`);
        return;
      }
    }

    setRegistros((prev) =>
      prev.map((item) =>
        item.id === tituloEdicao.id
          ? {
              ...item,
              numeroNfe: formNfe.trim(),
              dataEmissaoNfe: formDataNfe.trim(),
              dataPrevistaPagamento: novaDataPrevista,
              retencaoImpostos: Number(formRetencao || 0),
              valorLiquidoPagar: novoLiquido,
              metodoPagamento: formMetodo,
              statusFinanceiro: novoStatus,
            }
          : item
      )
    );

    notificar(
      `3-Way Matching & Retenções atualizados (${tituloEdicao.numeroPO || tituloEdicao.id}). Vencimento calculado: ${novaDataPrevista}.`
    );
    setTituloEdicao(null);
  }

  async function aprovarPagamentoFinanceiro(titulo: OrcamentoFinanceiro) {
    const aprovador =
      perfil === "adm"
        ? "Fabio Lizardo (CEO & Treasury)"
        : "Henrique Cavalcanti (Controller / AP)";

    if (supabase) {
      const { error } = await supabase
        .from("orcamentos_p2p")
        .update({
          status_financeiro: "Aprovado Financeiro",
          aprovado_financeiro_por: aprovador,
        })
        .eq("id", titulo.id);

      if (error) {
        notificar(`Erro na aprovação financeira: ${error.message}`);
        return;
      }
    }

    setRegistros((prev) =>
      prev.map((item) =>
        item.id === titulo.id
          ? {
              ...item,
              statusFinanceiro: "Aprovado Financeiro",
              aprovadoFinanceiroPor: aprovador,
            }
          : item
      )
    );
    notificar(
      `Pagamento aprovado por ${aprovador}. Agendado para ${titulo.dataPrevistaPagamento}.`
    );
  }

  async function liquidarPagamento(titulo: OrcamentoFinanceiro) {
    const hojeStr = formatarDataBr(new Date());

    if (supabase) {
      const { error } = await supabase
        .from("orcamentos_p2p")
        .update({
          status_financeiro: "Pago / Liquidado",
          data_pagamento_realizado: hojeStr,
        })
        .eq("id", titulo.id);

      if (error) {
        notificar(`Erro ao liquidar pagamento: ${error.message}`);
        return;
      }
    }

    const atualizado: OrcamentoFinanceiro = {
      ...titulo,
      statusFinanceiro: "Pago / Liquidado",
      dataPagamentoRealizado: hojeStr,
    };

    setRegistros((prev) =>
      prev.map((item) => (item.id === titulo.id ? atualizado : item))
    );
    setComprovantePdf(atualizado);
    notificar(
      `Pagamento de ${formatarMoeda(
        titulo.valorLiquidoPagar
      )} liquidado para ${titulo.fornecedorNome}.`
    );
  }

  const maxAging = Math.max(
    1,
    kpis.aging.vencidoOuHoje,
    kpis.aging.ate7Dias,
    kpis.aging.de8a15Dias,
    kpis.aging.acima15Dias
  );

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      {/* CSS de Impressão 1 Folha A4 */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #comprovante-financeiro-pdf,
          #comprovante-financeiro-pdf * {
            visibility: visible !important;
          }
          #comprovante-financeiro-pdf {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-height: none !important;
            overflow: visible !important;
            background: #ffffff !important;
            padding: 16px !important;
            margin: 0 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Top Governance Bar */}
      <div className="bg-stone-950 text-stone-200 text-xs py-1.5 px-4 border-b border-stone-800">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-amber-400">
              Atlas Supply &amp; Comércio
            </span>
            <span className="text-stone-600">•</span>
            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500 text-slate-950">
              Accounts Payable, Tax &amp; Treasury
            </span>
            <span className="text-stone-400 hidden sm:inline">
              {usuarioExibido}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
              {carregando ? "Syncing..." : "PostgreSQL Live"}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href={`/operacoes?perfil=${perfil}&usuario=${encodeURIComponent(
                usuarioExibido
              )}`}
              className="text-sky-300 hover:text-sky-200 font-semibold transition-colors"
            >
              ← Procurement &amp; P2P
            </Link>
            <Link
              href="/"
              className="text-amber-300 hover:text-amber-200 font-medium transition-colors"
            >
              Portal Home
            </Link>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 text-white py-5 px-4 sm:px-6 border-b border-white/10">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">
              {perfil === "fornecedor"
                ? "SUPPLIER RECEIVABLES • PAYMENT SCHEDULE & TAX WITHHOLDING"
                : "ACCOUNTS PAYABLE • 3-WAY MATCHING, TAX RETENTION & CASH FLOW"}
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight mt-0.5">
              {perfil === "fornecedor"
                ? "Portal Financeiro do Fornecedor — Previsão de Recebimentos"
                : "Financial Governance, Tax Retention & Treasury"}
            </h1>
          </div>

          <div className="inline-flex items-center bg-black/40 border border-white/15 rounded-lg p-1 text-[11px]">
            <button
              type="button"
              onClick={() => alternarPerfil("adm")}
              className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                perfil === "adm"
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-200 hover:text-white"
              }`}
            >
              ADM / CFO
            </button>
            <button
              type="button"
              onClick={() => alternarPerfil("colaborador")}
              className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                perfil === "colaborador"
                  ? "bg-blue-600 text-white"
                  : "text-slate-200 hover:text-white"
              }`}
            >
              Controller / AP
            </button>
            <button
              type="button"
              onClick={() => alternarPerfil("fornecedor")}
              className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                perfil === "fornecedor"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-200 hover:text-white"
              }`}
            >
              Supplier View
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 space-y-5 flex-1">
        {aviso && (
          <div className="bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-xl border border-slate-700 flex items-center justify-between">
            <span>{aviso}</span>
            <button
              type="button"
              onClick={() => setAviso(null)}
              className="text-amber-300 underline ml-4 cursor-pointer"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Destaque Exclusivo para Fornecedor: Próximo Recebimento */}
        {perfil === "fornecedor" && (
          <section className="bg-gradient-to-r from-emerald-950 to-slate-900 text-white rounded-xl p-5 border border-emerald-800/60 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-400 text-slate-950">
                Calendário de Recebimento • {fornecedorPortal.nome}
              </span>
              <h2 className="text-lg font-bold">
                {kpis.proximoPagamento
                  ? `Próximo pagamento previsto para ${kpis.proximoPagamento.dataPrevistaPagamento}`
                  : "Nenhum título pendente de liquidação no momento"}
              </h2>
              <p className="text-xs text-slate-300">
                {kpis.proximoPagamento
                  ? `Ref. ${kpis.proximoPagamento.numeroPO || kpis.proximoPagamento.id} • Prazo acordado: ${kpis.proximoPagamento.prazoPagamento} • Crédito em conta: ${fornecedorPortal.contaBancaria}`
                  : "Assim que uma PO for emitida e faturada, a data exata de depósito aparecerá aqui."}
              </p>
            </div>
            {kpis.proximoPagamento && (
              <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-right">
                <p className="text-[10px] uppercase text-emerald-300 font-bold">
                  Valor Líquido a Receber
                </p>
                <p className="text-2xl font-extrabold text-emerald-400">
                  {formatarMoeda(kpis.proximoPagamento.valorLiquidoPagar)}
                </p>
                <p className="text-[11px] text-slate-300">
                  Bruto: {formatarMoeda(kpis.proximoPagamento.totalNf)} (-
                  {formatarMoeda(kpis.proximoPagamento.retencaoImpostos)} ret.)
                </p>
              </div>
            )}
          </section>
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Total Faturado / Comprometido
            </p>
            <p className="text-xl font-extrabold text-slate-900 mt-1">
              {formatarMoeda(kpis.totalBruto)}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Base bruta de POs e NF-es
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
              Impostos Retidos na Fonte
            </p>
            <p className="text-xl font-extrabold text-amber-800 mt-1">
              {formatarMoeda(kpis.totalRetencoes)}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              IRRF / CSRF / ISS retidos para guia DARF
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
              {perfil === "fornecedor"
                ? "Saldo Líquido a Receber"
                : "Contas a Pagar (Líquido)"}
            </p>
            <p className="text-xl font-extrabold text-blue-900 mt-1">
              {formatarMoeda(kpis.totalAPagar)}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Agendado conforme Net acordado
            </p>
          </div>

          <div className="bg-slate-950 text-white rounded-xl p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              {perfil === "fornecedor"
                ? "Total Já Recebido"
                : "Liquidado & Créditos Fiscais"}
            </p>
            <p className="text-xl font-extrabold text-emerald-400 mt-1">
              {formatarMoeda(kpis.totalPago)}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {perfil === "fornecedor"
                ? "Depósitos confirmados"
                : `Crédito ICMS/PIS/COFINS: ${formatarMoeda(
                    kpis.totalCreditosFiscais
                  )}`}
            </p>
          </div>
        </section>

        {/* Dashboard Analítico (Aging + Cost Center) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Cronograma de Desembolso / Aging (Net Terms)
                </h2>
                <p className="text-xs text-slate-500">
                  Distribuição de liquidez por janela de vencimento
                </p>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-700">
                Cash Flow Forecast
              </span>
            </div>

            <div className="space-y-3 text-xs">
              {[
                {
                  label: "Vencidos ou Hoje (Imediato)",
                  valor: kpis.aging.vencidoOuHoje,
                  cor: "bg-rose-600",
                },
                {
                  label: "Próximos 7 dias",
                  valor: kpis.aging.ate7Dias,
                  cor: "bg-amber-500",
                },
                {
                  label: "8 a 15 dias (Net 15)",
                  valor: kpis.aging.de8a15Dias,
                  cor: "bg-blue-600",
                },
                {
                  label: "16 a 30+ dias (Net 30 / Net 60)",
                  valor: kpis.aging.acima15Dias,
                  cor: "bg-emerald-600",
                },
              ].map((faixa) => {
                const pct = Math.min(
                  100,
                  Math.round((faixa.valor / maxAging) * 100)
                );
                return (
                  <div key={faixa.label} className="space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span className="text-slate-700">{faixa.label}</span>
                      <span className="text-slate-900">
                        {formatarMoeda(faixa.valor)}
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${faixa.cor} rounded-full transition-all`}
                        style={{ width: `${faixa.valor > 0 ? Math.max(6, pct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Alocação por Centro de Custo (Top 5)
              </h2>
              <p className="text-xs text-slate-500">
                Concentração financeira líquida por unidade
              </p>
            </div>

            {kpis.porCostCenter.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Sem títulos registrados para análise.
              </p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {kpis.porCostCenter.map((cc) => (
                  <div
                    key={cc.nome}
                    className="flex items-center justify-between bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2"
                  >
                    <span className="font-semibold text-slate-800 truncate pr-2">
                      {cc.nome}
                    </span>
                    <span className="font-bold text-slate-950 shrink-0">
                      {formatarMoeda(cc.valor)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Esteira de Contas a Pagar / Recebíveis */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {perfil === "fornecedor"
                  ? "Faturas, Retenções & Datas de Depósito"
                  : "Esteira de Conferência Fiscal, Aprovação & Tesouraria"}
              </h2>
              <p className="text-xs text-slate-500">
                Cálculo automático de vencimento a partir do Net pactuado na PO.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {temVisaoInterna && (
                <select
                  value={fornecedorFiltroId}
                  onChange={(e) => setFornecedorFiltroId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
                >
                  <option value="TODOS">Todos os Fornecedores</option>
                  {FORNECEDORES_20_CIDADES.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nome}
                    </option>
                  ))}
                </select>
              )}

              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    "TODOS",
                    "Aguardando NF-e",
                    "Em Conferência (3-Way)",
                    "Aprovado Financeiro",
                    "Pago / Liquidado",
                  ] as const
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setFiltroStatus(st)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                      filtroStatus === st
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {st === "TODOS" ? "Todos" : st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {titulosVisiveis.length === 0 ? (
            <div className="border border-dashed border-slate-300 rounded-xl p-10 text-center text-xs text-slate-500">
              Nenhum título encontrado neste filtro. Emita uma PO na aba de
              Procurement para iniciar o fluxo financeiro.
            </div>
          ) : (
            <div className="space-y-3">
              {titulosVisiveis.map((t) => {
                const forn = FORNECEDORES_20_CIDADES.find(
                  (f) => f.id === t.fornecedorId
                );

                return (
                  <div
                    key={t.id}
                    className="rounded-xl border border-slate-200 p-4 space-y-3 bg-white hover:border-slate-300 transition-colors"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold bg-slate-100 text-slate-900 px-2 py-0.5 rounded">
                            {t.numeroPO || t.id}
                          </span>
                          {t.numeroNfe && (
                            <span className="text-xs font-bold bg-sky-100 text-sky-900 px-2 py-0.5 rounded">
                              {t.numeroNfe}
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              t.statusFinanceiro === "Pago / Liquidado"
                                ? "bg-emerald-700 text-white"
                                : t.statusFinanceiro === "Aprovado Financeiro"
                                ? "bg-blue-700 text-white"
                                : t.statusFinanceiro === "Em Conferência (3-Way)"
                                ? "bg-amber-500 text-slate-950"
                                : "bg-slate-200 text-slate-800"
                            }`}
                          >
                            {t.statusFinanceiro}
                          </span>
                          <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                            {t.statusFinanceiro === "Pago / Liquidado"
                              ? `Pago em: ${t.dataPagamentoRealizado}`
                              : `Pagamento previsto: ${t.dataPrevistaPagamento} (${t.prazoPagamento})`}
                          </span>
                        </div>

                        <p className="text-sm font-bold text-slate-900">
                          {t.fornecedorNome} — {t.itemNome}
                        </p>
                        <p className="text-xs text-slate-500">
                          {t.costCenter} • Emissão base: {t.dataEmissaoNfe} •
                          Método: <strong>{t.metodoPagamento}</strong>
                          {forn && ` • PIX: ${forn.chavePix}`}
                        </p>
                      </div>

                      <div className="text-right space-y-0.5">
                        <p className="text-xs text-slate-500">
                          Bruto NF-e: {formatarMoeda(t.totalNf)} | Retenção: -
                          {formatarMoeda(t.retencaoImpostos)}
                        </p>
                        <p className="text-base font-extrabold text-slate-950">
                          Líquido: {formatarMoeda(t.valorLiquidoPagar)}
                        </p>
                      </div>
                    </div>

                    {t.aprovadoFinanceiroPor && (
                      <p className="text-[11px] text-blue-800 bg-blue-50 border border-blue-200 rounded-lg px-3 py-1.5">
                        ✓ Liberado financeiramente por{" "}
                        <strong>{t.aprovadoFinanceiroPor}</strong>
                      </p>
                    )}

                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {temVisaoInterna &&
                          t.statusFinanceiro !== "Pago / Liquidado" && (
                            <button
                              type="button"
                              onClick={() => abrirConferencia(t)}
                              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                            >
                              Conferir NF-e &amp; Retenções
                            </button>
                          )}

                        {temVisaoInterna &&
                          t.statusFinanceiro === "Em Conferência (3-Way)" && (
                            <button
                              type="button"
                              onClick={() => aprovarPagamentoFinanceiro(t)}
                              className="px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold cursor-pointer"
                            >
                              ✓ Aprovar Pagamento (Controller / CFO)
                            </button>
                          )}

                        {temVisaoInterna &&
                          t.statusFinanceiro === "Aprovado Financeiro" && (
                            <button
                              type="button"
                              onClick={() => liquidarPagamento(t)}
                              className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                            >
                              Liquidar / Confirmar Pagamento →
                            </button>
                          )}

                        <button
                          type="button"
                          onClick={() => setComprovantePdf(t)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold cursor-pointer"
                        >
                          Emitir PDF (Borderô / Comprovante)
                        </button>
                      </div>

                      <span className="text-[11px] text-slate-400">
                        Ref. PR: {t.numeroRequisicao || t.id}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Modal de Conferência Fiscal 3-Way Matching & Retenção de Impostos */}
      {tituloEdicao && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                  3-Way Matching &amp; Tax Withholding
                </p>
                <h3 className="text-base font-bold text-slate-900">
                  {tituloEdicao.numeroPO || tituloEdicao.id} —{" "}
                  {tituloEdicao.fornecedorNome}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTituloEdicao(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900 px-2.5 py-1 rounded border border-slate-200 cursor-pointer"
              >
                Fechar
              </button>
            </div>

            <form onSubmit={salvarConferenciaFiscal} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Número da NF-e / Fatura
                  </label>
                  <input
                    type="text"
                    required
                    value={formNfe}
                    onChange={(e) => setFormNfe(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Data Emissão NF-e (DD/MM/AAAA)
                  </label>
                  <input
                    type="text"
                    required
                    value={formDataNfe}
                    onChange={(e) => setFormDataNfe(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Retenção de Impostos na Fonte (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={formRetencao}
                    onChange={(e) => setFormRetencao(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Canal de Liquidação
                  </label>
                  <select
                    value={formMetodo}
                    onChange={(e) => setFormMetodo(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  >
                    <option>PIX Corporativo</option>
                    <option>TED / Transferência Bancária</option>
                    <option>Boleto Registrado DDA</option>
                    <option>Câmbio / Letter of Credit</option>
                  </select>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-600">Valor Bruto da PO/NF-e:</span>
                  <strong>{formatarMoeda(tituloEdicao.totalNf)}</strong>
                </div>
                <div className="flex justify-between text-amber-800">
                  <span>(-) Impostos Retidos (IRRF/CSRF/ISS):</span>
                  <strong>- {formatarMoeda(Number(formRetencao || 0))}</strong>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-emerald-800 pt-1 border-t border-slate-200">
                  <span>Valor Líquido a Depositar:</span>
                  <span>
                    {formatarMoeda(
                      Math.max(0, tituloEdicao.totalNf - Number(formRetencao || 0))
                    )}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 pt-1">
                  Vencimento automático ({tituloEdicao.prazoPagamento}):{" "}
                  <strong>
                    {calcularDataVencimento(
                      formDataNfe,
                      tituloEdicao.prazoPagamento
                    )}
                  </strong>
                </p>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
              >
                Validar 3-Way Matching &amp; Agendar Vencimento
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Emissão de PDF Financeiro (1 Folha A4 Limpa) */}
      {comprovantePdf && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-300 max-w-3xl w-full shadow-2xl overflow-hidden">
            <div className="no-print bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
              <span className="text-xs font-bold">
                Documento Financeiro &amp; Comprovante de Retenção / Liquidação
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  Imprimir / Salvar PDF (1 Página)
                </button>
                <button
                  type="button"
                  onClick={() => setComprovantePdf(null)}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>

            <div
              id="comprovante-financeiro-pdf"
              className="p-6 bg-white text-slate-900 space-y-4 text-xs"
            >
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-800">
                    ATLAS SUPPLY &amp; COMÉRCIO S.A. • TREASURY &amp; ACCOUNTS PAYABLE
                  </p>
                  <h2 className="text-lg font-extrabold mt-0.5">
                    {comprovantePdf.statusFinanceiro === "Pago / Liquidado"
                      ? `COMPROVANTE DE LIQUIDAÇÃO FINANCEIRA (${
                          comprovantePdf.numeroPO || comprovantePdf.id
                        })`
                      : `DEMONSTRATIVO DE PAGAMENTO & RETENÇÃO (${
                          comprovantePdf.numeroPO || comprovantePdf.id
                        })`}
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
                  {comprovantePdf.statusFinanceiro.toUpperCase()}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="border border-slate-300 rounded-lg p-3 space-y-1">
                  <p className="text-[10px] font-bold uppercase text-slate-500">
                    Beneficiário / Fornecedor
                  </p>
                  <p className="font-bold text-sm">
                    {comprovantePdf.fornecedorNome}
                  </p>
                  <p>
                    NF-e Vinculada:{" "}
                    <strong>{comprovantePdf.numeroNfe || "Em emissão"}</strong>
                  </p>
                  <p>
                    Modalidade Liquidação:{" "}
                    <strong>{comprovantePdf.metodoPagamento}</strong>
                  </p>
                </div>

                <div className="border border-slate-300 rounded-lg p-3 space-y-1">
                  <p className="text-[10px] font-bold uppercase text-slate-500">
                    Cronograma &amp; Alocação
                  </p>
                  <p>
                    Condição Acordada:{" "}
                    <strong>{comprovantePdf.prazoPagamento}</strong>
                  </p>
                  <p>
                    Vencimento Previsto:{" "}
                    <strong>{comprovantePdf.dataPrevistaPagamento}</strong>
                  </p>
                  <p>
                    Data Liquidação:{" "}
                    <strong>
                      {comprovantePdf.dataPagamentoRealizado ||
                        "Agendado no fluxo"}
                    </strong>
                  </p>
                </div>
              </div>

              <div className="border border-slate-300 rounded-lg p-3.5 bg-slate-50 space-y-1.5">
                <div className="flex justify-between">
                  <span>Valor Bruto da Fatura / PO:</span>
                  <strong>{formatarMoeda(comprovantePdf.totalNf)}</strong>
                </div>
                <div className="flex justify-between text-amber-800">
                  <span>(-) Retenção Tributária na Fonte (IRRF / CSRF / ISS):</span>
                  <strong>
                    - {formatarMoeda(comprovantePdf.retencaoImpostos)}
                  </strong>
                </div>
                <div className="flex justify-between text-sm font-extrabold border-t border-slate-300 pt-2">
                  <span>VALOR LÍQUIDO TRANSFERIDO / A TRANSFERIR:</span>
                  <span>{formatarMoeda(comprovantePdf.valorLiquidoPagar)}</span>
                </div>
              </div>

              <div className="border-t border-slate-300 pt-3 flex justify-between text-[11px] text-slate-600">
                <span>
                  Aprovação Financeira:{" "}
                  <strong>
                    {comprovantePdf.aprovadoFinanceiroPor ||
                      "Pendente de liberação Controller"}
                  </strong>
                </span>
                <span>Centro de Custo: {comprovantePdf.costCenter}</span>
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
        <div className="min-h-screen bg-slate-100 flex items-center justify-center text-sm text-slate-600">
          Carregando módulo Financeiro &amp; Treasury...
        </div>
      }
    >
      <FinanceiroConteudo />
    </Suspense>
  );
}