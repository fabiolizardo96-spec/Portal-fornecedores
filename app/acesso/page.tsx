"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { PerfilUsuario } from "@/lib/auth/permissoes";

type TipoAcesso = "colaborador" | "fornecedor" | "cadastro";
type ModoFormulario =
  | "login"
  | "primeiro_acesso"
  | "recuperar_senha"
  | "suporte";

const EMPRESA_MATRIZ_ID = "11111111-1111-1111-1111-111111111111";
const EMAIL_MASTER = "fabioz96@hotmail.com";

const MISSAO_EMPRESA =
  "Conectar empresas, indústrias e parceiros estratégicos em cadeias de suprimento transparentes, eficientes e sustentáveis — transformando cada negociação em grandes conexões e grandes negócios.";

const CONFIG_POR_TIPO: Record<
  TipoAcesso,
  {
    boasVindas: string;
    tituloPagina: string;
    subtitulo: string;
    badge: string;
    imagem: string;
    imagemFallback: string;
    altImagem: string;
    corDestaque: string;
    botaoPrincipal: string;
    destaqueLateralTitulo: string;
    destaqueLateralTexto: string;
    pontosChave: string[];
  }
> = {
  colaborador: {
    boasVindas: "Bem-vindo de volta à mesa de decisões",
    tituloPagina: "Acesso do Colaborador",
    subtitulo:
      "Entre com suas credenciais corporativas para atuar conforme seu perfil e alçada na operação.",
    badge: "EQUIPE INTERNA • COMPRAS & GOVERNANÇA",
    imagem: "/images/login-colaborador.jpg",
    imagemFallback: "/images/acesso-colaborador.jpg",
    altImagem:
      "Reunião e negociação estratégica entre profissionais na Atlas Supply",
    corDestaque: "bg-blue-600 hover:bg-blue-500",
    botaoPrincipal: "Entrar na Mesa de Compras",
    destaqueLateralTitulo: "Aqui construímos grandes conexões e grandes negócios.",
    destaqueLateralTexto:
      "Cada cotação, análise de TCO e aprovação de contrato fortalece relações comerciais sólidas e impulsiona resultados reais para a operação.",
    pontosChave: [
      "Esteira Procure-to-Pay (RFQ → REQ → PO) com controle de alçada",
      "Simulador fiscal (ICMS, IPI, PIS/COFINS, DIFAL) e cálculo de TCO",
      "Governança multiempresa e segmentação estrita por perfil",
    ],
  },
  fornecedor: {
    boasVindas: "Seja bem-vindo ao nosso ecossistema de parceiros",
    tituloPagina: "Portal do Fornecedor",
    subtitulo:
      "Acesse sua conta homologada para consultar pedidos aprovados (PO), anexar documentos e falar com Compras.",
    badge: "PARCEIRO HOMOLOGADO • B2B",
    imagem: "/images/login-fornecedor.jpg",
    imagemFallback: "/images/acesso-fornecedor.jpg",
    altImagem: "Parceiro comercial e abastecimento operacional na Atlas Supply",
    corDestaque: "bg-emerald-600 hover:bg-emerald-500",
    botaoPrincipal: "Acessar Portal do Parceiro",
    destaqueLateralTitulo: "Parcerias que geram grandes conexões e grandes negócios.",
    destaqueLateralTexto:
      "Acreditamos em relações duradouras baseadas em clareza comercial, previsibilidade de pedidos e crescimento conjunto ao longo de toda a cadeia.",
    pontosChave: [
      "Consulta rápida de POs aprovadas para vinculação na NF-e",
      "Repositório de contratos, anexos comerciais e dados bancários",
      "Canal direto para alinhamento de entregas, prazos e contestações",
    ],
  },
  cadastro: {
    boasVindas: "Bem-vindo ao início de uma nova parceria",
    tituloPagina: "Quero me Cadastrar",
    subtitulo:
      "Inicie o processo de pré-homologação para fornecer produtos, insumos ou serviços logísticos para a Atlas Supply.",
    badge: "ONBOARDING & HOMOLOGAÇÃO DE PARCEIROS",
    imagem: "/images/login-cadastro.jpg",
    imagemFallback: "/images/parceria-comercial.jpg",
    altImagem: "Estrutura corporativa e expansão de negócios da Atlas Supply",
    corDestaque: "bg-amber-600 hover:bg-amber-500",
    botaoPrincipal: "Enviar Solicitação de Homologação",
    destaqueLateralTitulo: "Grandes negócios começam com boas conexões.",
    destaqueLateralTexto:
      "Estamos sempre abertos a novos parceiros locais, nacionais e operadores de comércio exterior que unem excelência operacional, ética e visão de futuro.",
    pontosChave: [
      "Análise cadastral e fiscal estruturada pela equipe de Sourcing",
      "Oportunidades em operações locais, nacionais e Comex (Import/Export)",
      "Acompanhamento transparente das etapas de qualificação",
    ],
  },
};

function ehEmailMaster(email?: string | null): boolean {
  return (email ?? "").trim().toLowerCase() === EMAIL_MASTER;
}

function mapearPerfilParaOperacoes(
  perfil: PerfilUsuario | string,
  email?: string | null
): string {
  if (ehEmailMaster(email) || perfil === "administrador") return "adm";
  if (perfil === "fornecedor") return "fornecedor";
  return "colaborador";
}

function AcessoConteudo() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tipoParam = searchParams.get("tipo");
  const redirectToParam = searchParams.get("redirectTo");

  const tipoAtivo: TipoAcesso =
    tipoParam === "fornecedor"
      ? "fornecedor"
      : tipoParam === "cadastro"
      ? "cadastro"
      : "colaborador";

  const config = CONFIG_POR_TIPO[tipoAtivo];

  const [imgSrc, setImgSrc] = useState<string>(config.imagem);
  useEffect(() => {
    setImgSrc(config.imagem);
    setModo("login");
    setMensagemFeedback(null);
  }, [config.imagem, tipoAtivo]);

  const [modo, setModo] = useState<ModoFormulario>("login");
  const [carregando, setCarregando] = useState<boolean>(false);

  // Estados de Login Real
  const [emailLogin, setEmailLogin] = useState<string>("");
  const [senhaLogin, setSenhaLogin] = useState<string>("");
  const [lembrarAcesso, setLembrarAcesso] = useState<boolean>(true);

  // Estados de Primeiro Acesso (Criar Conta Real no Supabase)
  const [nomeNovoUsuario, setNomeNovoUsuario] = useState<string>("");
  const [emailNovoUsuario, setEmailNovoUsuario] = useState<string>("");
  const [senhaNovoUsuario, setSenhaNovoUsuario] = useState<string>("");
  const [perfilNovoUsuario, setPerfilNovoUsuario] =
    useState<PerfilUsuario>("comprador");

  const novoUsuarioEhMaster = ehEmailMaster(emailNovoUsuario);

  useEffect(() => {
    if (novoUsuarioEhMaster) {
      setPerfilNovoUsuario("administrador");
    } else if (tipoAtivo === "fornecedor") {
      setPerfilNovoUsuario("fornecedor");
    } else if (perfilNovoUsuario === "administrador" || perfilNovoUsuario === "fornecedor") {
      setPerfilNovoUsuario("comprador");
    }
  }, [tipoAtivo, novoUsuarioEhMaster, perfilNovoUsuario]);

  // Estados de Novo Cadastro (Pré-Homologação de Fornecedor)
  const [razaoSocial, setRazaoSocial] = useState("");
  const [cnpjCadastro, setCnpjCadastro] = useState("");
  const [segmentoCadastro, setSegmentoCadastro] = useState(
    "Embalagens & Manufatura"
  );
  const [escopoCadastro, setEscopoCadastro] = useState("Nacional");
  const [cidadeUfCadastro, setCidadeUfCadastro] = useState("");
  const [contatoCadastro, setContatoCadastro] = useState("");
  const [emailCadastro, setEmailCadastro] = useState("");
  const [telefoneCadastro, setTelefoneCadastro] = useState("");

  // Estados de Redefinição de Senha & Suporte
  const [emailRecuperacao, setEmailRecuperacao] = useState("");
  const [nomeSuporte, setNomeSuporte] = useState("");
  const [emailSuporte, setEmailSuporte] = useState("");
  const [assuntoSuporte, setAssuntoSuporte] = useState(
    "Dúvida de acesso / Credenciais"
  );
  const [mensagemSuporte, setMensagemSuporte] = useState("");

  const [mensagemFeedback, setMensagemFeedback] = useState<{
    tipo: "sucesso" | "erro" | "info";
    texto: string;
  } | null>(null);

  function alternarTipo(novoTipo: TipoAcesso) {
    router.push(`/acesso?tipo=${novoTipo}`);
  }

  async function resolverPerfilUsuario(
    supabase: NonNullable<ReturnType<typeof createClient>>,
    userId: string,
    email: string,
    nome?: string | null,
    perfilFallback?: PerfilUsuario
  ): Promise<PerfilUsuario> {
    if (ehEmailMaster(email)) {
      await supabase.from("usuarios_perfis").upsert(
        {
          id: userId,
          empresa_id: EMPRESA_MATRIZ_ID,
          email,
          nome_completo: nome?.trim() || "Fábio Lizardo (Owner)",
          perfil: "administrador",
          ativo: true,
        },
        { onConflict: "id" }
      );
      return "administrador";
    }

    const { data: perfilRow } = await supabase
      .from("usuarios_perfis")
      .select("perfil, ativo")
      .eq("id", userId)
      .maybeSingle();

    if (perfilRow && perfilRow.ativo === false) {
      await supabase.auth.signOut();
      throw new Error(
        "Este usuário está desativado. Entre em contato com o Administrador da empresa."
      );
    }

    if (perfilRow?.perfil) {
      return perfilRow.perfil as PerfilUsuario;
    }

    return (
      perfilFallback ??
      (tipoAtivo === "fornecedor" ? "fornecedor" : "comprador")
    );
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMensagemFeedback(null);

    const supabase = createClient();
    if (!supabase) {
      setMensagemFeedback({
        tipo: "erro",
        texto:
          "Variáveis de ambiente do Supabase não configuradas. Verifique NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
      });
      return;
    }

    setCarregando(true);
    try {
      const emailLimpo = emailLogin.trim();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailLimpo,
        password: senhaLogin,
      });

      if (error || !data.user) {
        setMensagemFeedback({
          tipo: "erro",
          texto:
            error?.message === "Invalid login credentials"
              ? "E-mail ou senha inválidos. Se ainda não criou sua credencial no sistema, clique em 'Primeiro acesso? Criar credencial no sistema' abaixo."
              : error?.message || "Não foi possível autenticar sua conta.",
        });
        return;
      }

      const perfilReal = await resolverPerfilUsuario(
        supabase,
        data.user.id,
        data.user.email || emailLimpo,
        data.user.user_metadata?.nome_completo,
        data.user.user_metadata?.perfil as PerfilUsuario | undefined
      );

      // Bloqueia fornecedor tentando entrar na aba de colaborador e vice-versa (exceto Owner Master)
      if (!ehEmailMaster(data.user.email || emailLimpo)) {
        if (tipoAtivo === "fornecedor" && perfilReal !== "fornecedor") {
          await supabase.auth.signOut();
          setMensagemFeedback({
            tipo: "erro",
            texto:
              "Esta conta pertence a um usuário interno. Utilize a aba 'Colaborador' para acessar.",
          });
          return;
        }
        if (tipoAtivo === "colaborador" && perfilReal === "fornecedor") {
          await supabase.auth.signOut();
          setMensagemFeedback({
            tipo: "erro",
            texto:
              "Esta conta pertence a um Fornecedor B2B. Utilize a aba 'Fornecedor' para acessar.",
          });
          return;
        }
      }

      const destinoPerfil = mapearPerfilParaOperacoes(
        perfilReal,
        data.user.email || emailLimpo
      );
      const usuarioFinal = data.user.email || emailLimpo;

      if (redirectToParam && redirectToParam.startsWith("/")) {
        router.push(redirectToParam);
      } else {
        router.push(
          `/operacoes?perfil=${destinoPerfil}&usuario=${encodeURIComponent(
            usuarioFinal
          )}&role=${encodeURIComponent(perfilReal)}`
        );
      }
      router.refresh();
    } catch (err) {
      setMensagemFeedback({
        tipo: "erro",
        texto:
          err instanceof Error
            ? err.message
            : "Erro inesperado ao realizar login.",
      });
    } finally {
      setCarregando(false);
    }
  }

  async function handlePrimeiroAcessoSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMensagemFeedback(null);

    const supabase = createClient();
    if (!supabase) {
      setMensagemFeedback({
        tipo: "erro",
        texto: "Cliente Supabase não configurado.",
      });
      return;
    }

    setCarregando(true);
    try {
      const emailLimpo = emailNovoUsuario.trim();
      const perfilEfetivo: PerfilUsuario = ehEmailMaster(emailLimpo)
        ? "administrador"
        : perfilNovoUsuario === "administrador"
        ? "comprador"
        : perfilNovoUsuario;

      const { data, error } = await supabase.auth.signUp({
        email: emailLimpo,
        password: senhaNovoUsuario,
        options: {
          data: {
            nome_completo: nomeNovoUsuario.trim(),
            empresa_id: EMPRESA_MATRIZ_ID,
            perfil: perfilEfetivo,
          },
        },
      });

      if (error) {
        setMensagemFeedback({
          tipo: "erro",
          texto: `Erro ao criar credencial: ${error.message}`,
        });
        return;
      }

      if (data.session && data.user) {
        await resolverPerfilUsuario(
          supabase,
          data.user.id,
          data.user.email || emailLimpo,
          nomeNovoUsuario,
          perfilEfetivo
        );
        const destinoPerfil = mapearPerfilParaOperacoes(
          perfilEfetivo,
          data.user.email || emailLimpo
        );
        router.push(
          `/operacoes?perfil=${destinoPerfil}&usuario=${encodeURIComponent(
            data.user.email || emailLimpo
          )}&role=${encodeURIComponent(perfilEfetivo)}`
        );
        router.refresh();
        return;
      }

      setMensagemFeedback({
        tipo: "sucesso",
        texto: `Credencial criada para ${emailLimpo} (${perfilEfetivo})! Confirme o link enviado ao e-mail (ou desative 'Confirm email' no Supabase) e faça login com sua senha.`,
      });
      setEmailLogin(emailLimpo);
      setSenhaLogin("");
      setModo("login");
    } finally {
      setCarregando(false);
    }
  }

  function handleCadastroSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!razaoSocial.trim() || !cnpjCadastro.trim() || !emailCadastro.trim()) {
      return;
    }
    const protocolo = `HOM-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    setMensagemFeedback({
      tipo: "sucesso",
      texto: `Solicitação ${protocolo} registrada para ${razaoSocial} (${cnpjCadastro}). A equipe de Homologação & Sourcing enviará os próximos passos para ${emailCadastro}.`,
    });
    setRazaoSocial("");
    setCnpjCadastro("");
    setCidadeUfCadastro("");
    setContatoCadastro("");
    setEmailCadastro("");
    setTelefoneCadastro("");
  }

  async function handleRecuperarSenhaSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!emailRecuperacao.trim()) return;
    setMensagemFeedback(null);

    const supabase = createClient();
    if (!supabase) return;

    setCarregando(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        emailRecuperacao.trim(),
        {
          redirectTo: `${window.location.origin}/acesso`,
        }
      );

      if (error) {
        setMensagemFeedback({
          tipo: "erro",
          texto: `Não foi possível enviar o e-mail: ${error.message}`,
        });
        return;
      }

      setMensagemFeedback({
        tipo: "sucesso",
        texto: `Instruções de redefinição de senha enviadas para ${emailRecuperacao}. Verifique sua caixa de entrada e spam.`,
      });
      setEmailRecuperacao("");
    } finally {
      setCarregando(false);
    }
  }

  function handleSuporteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!emailSuporte.trim() || !mensagemSuporte.trim()) return;
    const chamado = `SUP-${Math.floor(10000 + Math.random() * 90000)}`;
    setMensagemFeedback({
      tipo: "sucesso",
      texto: `Chamado ${chamado} aberto com sucesso. Nossa equipe responderá para ${emailSuporte} em até 2 horas úteis.`,
    });
    setNomeSuporte("");
    setEmailSuporte("");
    setMensagemSuporte("");
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col lg:flex-row">
      {/* ==================== LADO ESQUERDO: BOAS-VINDAS, MISSÃO & IMAGEM ==================== */}
      <aside className="relative lg:w-1/2 xl:w-[54%] min-h-[340px] lg:min-h-screen bg-slate-950 text-white flex flex-col justify-between p-6 sm:p-10 lg:p-12 overflow-hidden">
        <img
          src={imgSrc}
          alt={config.altImagem}
          onError={() => {
            if (imgSrc !== config.imagemFallback) {
              setImgSrc(config.imagemFallback);
            }
          }}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-45 transition-all duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-slate-950/65" />

        {/* Topo do painel esquerdo */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 font-black flex items-center justify-center text-base shadow-md ring-2 ring-amber-300/30">
              AS
            </div>
            <div>
              <p className="text-base sm:text-lg font-bold tracking-tight text-white group-hover:text-amber-300 transition-colors">
                Atlas Supply &amp; Comércio
              </p>
              <p className="text-[11px] text-amber-200/80 font-medium">
                Conexões Estratégicas • Negócios de Alto Impacto
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="text-xs font-semibold text-slate-200 hover:text-white bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-1.5 rounded-lg transition-colors"
          >
            ← Início
          </Link>
        </div>

        {/* Centro/Base do painel esquerdo */}
        <div className="relative z-10 max-w-xl space-y-5 mt-10 lg:mt-0">
          <div className="space-y-2">
            <p className="text-xs sm:text-sm font-semibold text-amber-300 tracking-wide">
              {config.boasVindas}
            </p>
            <span className="inline-block text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-white/10 border border-white/20 text-slate-200">
              {config.badge}
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight tracking-tight">
            {config.destaqueLateralTitulo}
          </h2>

          <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
            {config.destaqueLateralTexto}
          </p>

          <div className="rounded-2xl bg-white/8 backdrop-blur-xs border border-white/15 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <span className="w-5 h-5 rounded-md bg-amber-500 text-slate-950 font-black inline-flex items-center justify-center text-[10px]">
                AS
              </span>
              <span>Nossa Missão</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-100 leading-relaxed italic">
              “{MISSAO_EMPRESA}”
            </p>
          </div>

          <ul className="space-y-1.5 pt-1 text-xs sm:text-sm text-slate-200">
            {config.pontosChave.map((ponto) => (
              <li key={ponto} className="flex items-start gap-2.5">
                <span className="text-emerald-400 font-bold mt-0.5">✓</span>
                <span>{ponto}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 hidden lg:flex items-center justify-between text-xs text-slate-400 pt-6 border-t border-white/10">
          <span>© 2026 Atlas Supply &amp; Comércio S.A.</span>
          <span>Operações Nacionais &amp; Comércio Exterior</span>
        </div>
      </aside>

      {/* ==================== LADO DIREITO: FORMULÁRIOS DE ACESSO ==================== */}
      <main className="lg:w-1/2 xl:w-[46%] flex flex-col justify-between p-6 sm:p-10 lg:p-12 bg-white">
        <div className="max-w-md w-full mx-auto space-y-6 my-auto">
          {/* Seletor superior das 3 jornadas */}
          <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => alternarTipo("colaborador")}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                tipoAtivo === "colaborador"
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Colaborador
            </button>
            <button
              type="button"
              onClick={() => alternarTipo("fornecedor")}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                tipoAtivo === "fornecedor"
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Fornecedor
            </button>
            <button
              type="button"
              onClick={() => alternarTipo("cadastro")}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                tipoAtivo === "cadastro"
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Quero me Cadastrar
            </button>
          </div>

          {/* Título dinâmico do lado direito */}
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {modo === "primeiro_acesso"
                ? "Criar Credencial de Acesso"
                : modo === "recuperar_senha"
                ? "Redefinir Senha"
                : modo === "suporte"
                ? "Suporte & Contato"
                : config.tituloPagina}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              {modo === "primeiro_acesso"
                ? "Cadastre suas credenciais para entrar na plataforma conforme seu perfil atribuído."
                : modo === "recuperar_senha"
                ? "Informe o e-mail cadastrado para receber um link seguro de redefinição de senha."
                : modo === "suporte"
                ? "Precisa de ajuda com acesso, homologação ou faturamento? Fale diretamente com nossa equipe."
                : config.subtitulo}
            </p>
          </div>

          {mensagemFeedback && (
            <div
              className={`rounded-xl p-3.5 text-xs leading-relaxed border ${
                mensagemFeedback.tipo === "erro"
                  ? "bg-rose-50 border-rose-300 text-rose-950"
                  : "bg-emerald-50 border-emerald-300 text-emerald-950"
              }`}
            >
              {mensagemFeedback.texto}
            </div>
          )}

          {/* ==================== MODO 1: LOGIN REAL ==================== */}
          {modo === "login" && tipoAtivo !== "cadastro" && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {tipoAtivo === "colaborador"
                    ? "E-mail Corporativo ou Master"
                    : "E-mail do Parceiro"}
                </label>
                <input
                  type="email"
                  required
                  value={emailLogin}
                  onChange={(e) => setEmailLogin(e.target.value)}
                  placeholder={
                    tipoAtivo === "colaborador"
                      ? "nome@atlassupply.com.br"
                      : "contato@empresa.com.br"
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Senha
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMensagemFeedback(null);
                      setModo("recuperar_senha");
                    }}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-600 cursor-pointer"
                  >
                    Esqueci minha senha
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={senhaLogin}
                  onChange={(e) => setSenhaLogin(e.target.value)}
                  placeholder="Digite sua senha"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lembrarAcesso}
                    onChange={(e) => setLembrarAcesso(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Manter sessão ativa neste dispositivo</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={carregando}
                className={`w-full py-3 px-4 rounded-xl text-white text-sm font-bold transition-colors cursor-pointer shadow-xs disabled:opacity-60 ${config.corDestaque}`}
              >
                {carregando
                  ? "Autenticando..."
                  : `${config.botaoPrincipal} →`}
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMensagemFeedback(null);
                    setModo("primeiro_acesso");
                  }}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-900 underline cursor-pointer"
                >
                  Primeiro acesso? Criar credencial no sistema
                </button>
              </div>

              {tipoAtivo === "fornecedor" && (
                <p className="text-xs text-center text-slate-500">
                  Ainda não é fornecedor homologado?{" "}
                  <button
                    type="button"
                    onClick={() => alternarTipo("cadastro")}
                    className="font-bold text-slate-900 underline cursor-pointer"
                  >
                    Solicitar cadastro agora
                  </button>
                </p>
              )}
            </form>
          )}

          {/* ==================== MODO 1B: PRIMEIRO ACESSO (SIGN UP REAL) ==================== */}
          {modo === "primeiro_acesso" && tipoAtivo !== "cadastro" && (
            <form onSubmit={handlePrimeiroAcessoSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={nomeNovoUsuario}
                  onChange={(e) => setNomeNovoUsuario(e.target.value)}
                  placeholder="Nome completo do usuário"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  E-mail de Acesso *
                </label>
                <input
                  type="email"
                  required
                  value={emailNovoUsuario}
                  onChange={(e) => setEmailNovoUsuario(e.target.value)}
                  placeholder="usuario@empresa.com.br"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Senha (mín. 6 caracteres) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={senhaNovoUsuario}
                    onChange={(e) => setSenhaNovoUsuario(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Perfil no Sistema *
                  </label>
                  {novoUsuarioEhMaster ? (
                    <div className="w-full rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950">
                      Owner Master (Acesso Total)
                    </div>
                  ) : (
                    <select
                      value={perfilNovoUsuario}
                      onChange={(e) =>
                        setPerfilNovoUsuario(e.target.value as PerfilUsuario)
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                    >
                      <option value="comprador">Comprador / Sourcing</option>
                      <option value="gestor">Gestor / Aprovador</option>
                      <option value="requisitante">Requisitante</option>
                      <option value="fornecedor">Fornecedor B2B</option>
                    </select>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={carregando}
                className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {carregando ? "Criando conta..." : "Criar Credencial e Entrar"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMensagemFeedback(null);
                  setModo("login");
                }}
                className="w-full py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                ← Já tenho credencial, voltar para login
              </button>
            </form>
          )}

          {/* ==================== MODO 2: QUERO ME CADASTRAR (PRÉ-HOMOLOGAÇÃO) ==================== */}
          {modo === "login" && tipoAtivo === "cadastro" && (
            <form onSubmit={handleCadastroSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Razão Social da Empresa *
                </label>
                <input
                  type="text"
                  required
                  value={razaoSocial}
                  onChange={(e) => setRazaoSocial(e.target.value)}
                  placeholder="Ex.: NovaLog Transportes e Armazenagem Ltda"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    CNPJ *
                  </label>
                  <input
                    type="text"
                    required
                    value={cnpjCadastro}
                    onChange={(e) => setCnpjCadastro(e.target.value)}
                    placeholder="00.000.000/0001-00"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cidade / UF *
                  </label>
                  <input
                    type="text"
                    required
                    value={cidadeUfCadastro}
                    onChange={(e) => setCidadeUfCadastro(e.target.value)}
                    placeholder="Ex.: Campinas / SP"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Segmento Principal
                  </label>
                  <select
                    value={segmentoCadastro}
                    onChange={(e) => setSegmentoCadastro(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
                  >
                    <option>Embalagens &amp; Manufatura</option>
                    <option>Insumos Industriais</option>
                    <option>Comex &amp; Logística</option>
                    <option>TI &amp; Software</option>
                    <option>Facilities &amp; Manutenção</option>
                    <option>Agro &amp; Alimentos</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Escopo de Atendimento
                  </label>
                  <select
                    value={escopoCadastro}
                    onChange={(e) => setEscopoCadastro(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
                  >
                    <option>Local / Regional</option>
                    <option>Nacional</option>
                    <option>Importação</option>
                    <option>Exportação</option>
                    <option>Importação &amp; Exportação</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Responsável Comercial *
                  </label>
                  <input
                    type="text"
                    required
                    value={contatoCadastro}
                    onChange={(e) => setContatoCadastro(e.target.value)}
                    placeholder="Nome completo"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={telefoneCadastro}
                    onChange={(e) => setTelefoneCadastro(e.target.value)}
                    placeholder="(11) 99999-0000"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  E-mail Corporativo para Contato *
                </label>
                <input
                  type="email"
                  required
                  value={emailCadastro}
                  onChange={(e) => setEmailCadastro(e.target.value)}
                  placeholder="comercial@suaempresa.com.br"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                className={`w-full py-3 px-4 rounded-xl text-white text-sm font-bold transition-colors cursor-pointer ${config.corDestaque}`}
              >
                {config.botaoPrincipal}
              </button>
            </form>
          )}

          {/* ==================== MODO 3: REDEFINIÇÃO DE SENHA ==================== */}
          {modo === "recuperar_senha" && (
            <form onSubmit={handleRecuperarSenhaSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  E-mail cadastrado
                </label>
                <input
                  type="email"
                  required
                  value={emailRecuperacao}
                  onChange={(e) => setEmailRecuperacao(e.target.value)}
                  placeholder="seuemail@empresa.com.br"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={carregando}
                className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {carregando ? "Enviando..." : "Enviar link de redefinição"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMensagemFeedback(null);
                  setModo("login");
                }}
                className="w-full py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                ← Voltar para o login
              </button>
            </form>
          )}

          {/* ==================== MODO 4: SUPORTE & CONTATO ==================== */}
          {modo === "suporte" && (
            <form onSubmit={handleSuporteSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Seu Nome
                  </label>
                  <input
                    type="text"
                    required
                    value={nomeSuporte}
                    onChange={(e) => setNomeSuporte(e.target.value)}
                    placeholder="Nome completo"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    E-mail para Retorno
                  </label>
                  <input
                    type="email"
                    required
                    value={emailSuporte}
                    onChange={(e) => setEmailSuporte(e.target.value)}
                    placeholder="email@empresa.com.br"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assunto
                </label>
                <select
                  value={assuntoSuporte}
                  onChange={(e) => setAssuntoSuporte(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
                >
                  <option>Dúvida de acesso / Credenciais</option>
                  <option>Homologação de Novo Fornecedor</option>
                  <option>Suporte Fiscal / Emissão de NF-e e PO</option>
                  <option>Contato Comercial com Suprimentos</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mensagem
                </label>
                <textarea
                  rows={3}
                  required
                  value={mensagemSuporte}
                  onChange={(e) => setMensagemSuporte(e.target.value)}
                  placeholder="Descreva como nossa equipe pode ajudar..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
              >
                Enviar solicitação de suporte
              </button>

              <button
                type="button"
                onClick={() => {
                  setMensagemFeedback(null);
                  setModo("login");
                }}
                className="w-full py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                ← Voltar para o acesso
              </button>
            </form>
          )}

          {/* Rodapé de utilidades do formulário */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <button
              type="button"
              onClick={() => {
                setMensagemFeedback(null);
                setModo(modo === "suporte" ? "login" : "suporte");
              }}
              className="font-semibold text-slate-700 hover:text-slate-950 underline cursor-pointer"
            >
              {modo === "suporte"
                ? "Voltar ao login"
                : "Suporte & Entrar em Contato"}
            </button>

            <span>Atendimento: (11) 4000-8920</span>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function AcessoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-100 flex items-center justify-center text-sm text-slate-600">
          Carregando portal de acesso Atlas Supply &amp; Comércio...
        </div>
      }
    >
      <AcessoConteudo />
    </Suspense>
  );
}