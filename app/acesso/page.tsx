"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "../../lib/supabase/client";

type AbaAcesso = "colaborador" | "fornecedor" | "cadastro" | "convidado";

type SegmentoCadastro =
  | "Embalagens & Manufatura"
  | "Metais & Matéria-Prima"
  | "Logística & Armazenagem"
  | "TI & Infraestrutura";

type EscopoAtendimento = "Nacional" | "Regional" | "Comex (Import/Export)";

const LINK_PROCESSO_ATLAS =
  "https://docs.google.com/videos/d/1tBSo42qLmkJiWe4IHdJtamBK4mADXfZXLysNZfPGRzI/edit?pli=1&scene=id.h1c2e235ba7060186_0_187#scene=id.h1c2e235ba7060186_0_187";

function AtlasBrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Atlas Brand Emblem"
      className="shrink-0"
    >
      <circle cx="24" cy="24" r="17" stroke="#FFFFFF" strokeWidth="2.2" />
      <ellipse
        cx="24"
        cy="24"
        rx="8.5"
        ry="17"
        stroke="#FFFFFF"
        strokeWidth="1.8"
      />
      <path d="M7 24H41" stroke="#FFFFFF" strokeWidth="1.8" />
      <path
        d="M10.5 15.5C14.5 17.5 19.1 18.5 24 18.5C28.9 18.5 33.5 17.5 37.5 15.5"
        stroke="#FFFFFF"
        strokeWidth="1.5"
      />
      <path
        d="M10.5 32.5C14.5 30.5 19.1 29.5 24 29.5C28.9 29.5 33.5 30.5 37.5 32.5"
        stroke="#FFFFFF"
        strokeWidth="1.5"
      />
      <path
        d="M24 3L26.7 21.3L45 24L26.7 26.7L24 45L21.3 26.7L3 24L21.3 21.3L24 3Z"
        fill="#C2593F"
      />
      <circle cx="24" cy="24" r="2.6" fill="#0F3D4C" />
    </svg>
  );
}

const CONTEUDO_POR_ABA: Record<
  AbaAcesso,
  {
    eyebrow: string;
    pill: string;
    titulo: string;
    descricao: string;
    itens: string[];
    imagemUrl: string;
    imagemAlt: string;
  }
> = {
  colaborador: {
    eyebrow: "Bem-vindo de volta à mesa de decisões",
    pill: "EQUIPE INTERNA • COMPRAS & GOVERNANÇA",
    titulo: "Aqui construímos grandes conexões e grandes negócios.",
    descricao:
      "Cada cotação, análise de TCO e aprovação de contrato fortalece relações comerciais sólidas e impulsiona resultados reais para a operação.",
    itens: [
      "Esteira Procure-to-Pay (REQ → RFQ → PO → GRN → NF-e) com controle de alçada",
      "Simulador fiscal (ICMS, IPI, PIS/COFINS, DIFAL) e cálculo de TCO",
      "Governança multiempresa e segmentação estrita por perfil",
    ],
    imagemUrl:
      "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1400&q=80",
    imagemAlt: "Operação logística e centro de distribuição Atlas",
  },
  fornecedor: {
    eyebrow: "Seja bem-vindo ao nosso ecossistema de parceiros",
    pill: "PARCEIRO HOMOLOGADO • B2B",
    titulo: "Parcerias que geram grandes conexões e grandes negócios.",
    descricao:
      "Acreditamos em relações duradouras baseadas em clareza comercial, previsibilidade de pedidos e crescimento conjunto ao longo de toda a cadeia.",
    itens: [
      "Consulta rápida de POs aprovadas para vinculação na NF-e",
      "Repositório de contratos, anexos comerciais e dados bancários",
      "Canal direto para alinhamento de entregas, prazos e contestações",
    ],
    imagemUrl:
      "https://images.unsplash.com/photo-1553413077-190dd305871c?auto=format&fit=crop&w=1400&q=80",
    imagemAlt: "Gestão de estoque e cadeia de suprimentos B2B",
  },
  cadastro: {
    eyebrow: "Bem-vindo ao início de uma nova parceria",
    pill: "ONBOARDING & HOMOLOGAÇÃO DE PARCEIROS",
    titulo: "Grandes negócios começam com boas conexões.",
    descricao:
      "Estamos sempre abertos a novos parceiros locais, nacionais e operadores de comércio exterior que unem excelência operacional, ética e visão de futuro.",
    itens: [
      "Análise cadastral e fiscal estruturada pela equipe de Sourcing",
      "Oportunidades em operações locais, nacionais e Comex (Import/Export)",
      "Acompanhamento transparente das etapas de qualificação",
    ],
    imagemUrl:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=80",
    imagemAlt: "Sede corporativa e governança empresarial",
  },
  convidado: {
    eyebrow: "Tour guiado pelo ecossistema Atlas Supply",
    pill: "ACESSO CONVIDADO • DEMONSTRAÇÃO EXECUTIVA",
    titulo: "Explore toda a inteligência de compras e suprimentos.",
    descricao:
      "Navegue livremente pela Mesa de Compras, simule cálculos tributários (TCO), acompanhe a esteira Procure-to-Pay e conheça a experiência do fornecedor sem precisar de senha.",
    itens: [
      "Acesso imediato à Mesa de Compras ou ao Portal do Fornecedor",
      "Ambiente completo com cotações, pedidos (PO), NF-e e Tesouraria",
      "Ideal para demonstrações comerciais, parceiros e avaliação executiva",
    ],
    imagemUrl:
      "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1400&q=80",
    imagemAlt: "Operação logística e centro de distribuição Atlas",
  },
};

function resolverAbaInicial(
  tipoParam: string | null,
  perfilParam: string | null,
  modoParam: string | null
): AbaAcesso {
  const modo = (modoParam || "").toLowerCase();
  const perfil = (perfilParam || "").toLowerCase();
  const tipo = (tipoParam || "").toLowerCase();

  if (modo === "cadastro" || tipo === "cadastro" || perfil === "cadastro") {
    return "cadastro";
  }
  if (
    modo === "convidado" ||
    perfil === "convidado" ||
    tipo === "convidado"
  ) {
    return "convidado";
  }
  if (
    perfil === "fornecedor" ||
    perfil === "supplier" ||
    tipo === "fornecedor" ||
    tipo === "supplier"
  ) {
    return "fornecedor";
  }
  return "colaborador";
}

function definirCookieConvidado(ativo: boolean) {
  if (typeof document === "undefined") return;
  if (ativo) {
    document.cookie = "atlas_guest=1; path=/; max-age=86400; SameSite=Lax";
  } else {
    document.cookie = "atlas_guest=; path=/; max-age=0; SameSite=Lax";
  }
}

function construirDestinoOperacoes(
  redirectTo: string | null,
  perfilDestino: "adm" | "fornecedor",
  emailUsuario: string,
  convidado = false
): string {
  const rotaBase =
    redirectTo && redirectTo.startsWith("/") ? redirectTo : "/operacoes";
  if (!rotaBase.startsWith("/operacoes")) {
    return rotaBase;
  }
  const separador = rotaBase.includes("?") ? "&" : "?";
  const jaTemPerfil = rotaBase.includes("perfil=");
  const jaTemUsuario = rotaBase.includes("usuario=");
  const paramsExtras: string[] = [];

  if (!jaTemPerfil) {
    paramsExtras.push(`perfil=${perfilDestino}`);
  }
  if (!convidado && !jaTemUsuario && emailUsuario) {
    paramsExtras.push(`usuario=${encodeURIComponent(emailUsuario)}`);
  }
  if (convidado && !rotaBase.includes("convidado=")) {
    paramsExtras.push("convidado=1");
  }

  return paramsExtras.length > 0
    ? `${rotaBase}${separador}${paramsExtras.join("&")}`
    : rotaBase;
}

function cnpjValido(valor: string): boolean {
  const digitos = valor.replace(/\D/g, "");
  if (digitos.length !== 14) return false;
  return !/^(\d)\1{13}$/.test(digitos);
}

function AcessoConteudo() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tipoParam = searchParams.get("tipo");
  const perfilParam = searchParams.get("perfil");
  const modoParam = searchParams.get("modo");
  const redirectToParam = searchParams.get("redirectTo");
  const supabase = useMemo(() => createClient(), []);

  const abaAtiva: AbaAcesso = useMemo(
    () => resolverAbaInicial(tipoParam, perfilParam, modoParam),
    [tipoParam, perfilParam, modoParam]
  );

  const [email, setEmail] = useState<string>("");
  const [senha, setSenha] = useState<string>("");
  const [manterSessao, setManterSessao] = useState<boolean>(true);
  const [enviandoLogin, setEnviandoLogin] = useState<boolean>(false);
  const [enviandoReset, setEnviandoReset] = useState<boolean>(false);
  const [visaoConvidado, setVisaoConvidado] = useState<"adm" | "fornecedor">(
    "adm"
  );

  const [razaoSocial, setRazaoSocial] = useState<string>("");
  const [cnpj, setCnpj] = useState<string>("");
  const [cidadeUf, setCidadeUf] = useState<string>("");
  const [segmento, setSegmento] = useState<SegmentoCadastro>(
    "Embalagens & Manufatura"
  );
  const [escopo, setEscopo] = useState<EscopoAtendimento>("Nacional");
  const [responsavel, setResponsavel] = useState<string>("");
  const [telefone, setTelefone] = useState<string>("");
  const [emailCadastro, setEmailCadastro] = useState<string>("");
  const [mensagemEnvio, setMensagemEnvio] = useState<{
    tipo: "sucesso" | "erro";
    texto: string;
  } | null>(null);

  useEffect(() => {
    definirCookieConvidado(false);
    if (!supabase) return;
    supabase.auth.signOut().catch(() => {});
  }, [supabase]);

  function selecionarAba(novaAba: AbaAcesso) {
    setMensagemEnvio(null);
    const params = new URLSearchParams();
    params.set("tipo", novaAba);
    if (novaAba === "cadastro") {
      params.set("modo", "cadastro");
    }
    if (redirectToParam) {
      params.set("redirectTo", redirectToParam);
    }
    router.push(`/acesso?${params.toString()}`);
  }

  async function handleEsqueciSenha() {
    setMensagemEnvio(null);
    const emailLimpo = email.trim();
    const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo);

    if (!emailLimpo || !emailValido) {
      setMensagemEnvio({
        tipo: "erro",
        texto:
          "Informe um e-mail válido no campo acima antes de solicitar a redefinição de senha.",
      });
      return;
    }

    if (!supabase) {
      setMensagemEnvio({
        tipo: "sucesso",
        texto: `Solicitação registada para ${emailLimpo}. Verifique a sua caixa de entrada e spam.`,
      });
      return;
    }

    setEnviandoReset(true);
    const { error } = await supabase.auth.resetPasswordForEmail(emailLimpo, {
      redirectTo:
        typeof window !== "undefined"
          ? `${window.location.origin}/acesso`
          : undefined,
    });
    setEnviandoReset(false);

    if (error) {
      setMensagemEnvio({
        tipo: "erro",
        texto: `Não foi possível enviar o e-mail de recuperação: ${error.message}`,
      });
      return;
    }

    setMensagemEnvio({
      tipo: "sucesso",
      texto: `Enviámos as instruções de redefinição de senha para ${emailLimpo}.`,
    });
  }

  async function handleLoginSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMensagemEnvio(null);

    if (!supabase) {
      setMensagemEnvio({
        tipo: "erro",
        texto: "Cliente Supabase não configurado neste ambiente.",
      });
      return;
    }

    const emailLimpo = email.trim();
    setEnviandoLogin(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailLimpo,
      password: senha,
    });

    setEnviandoLogin(false);

    if (error) {
      setMensagemEnvio({
        tipo: "erro",
        texto: `Não foi possível autenticar: ${error.message}`,
      });
      return;
    }

    definirCookieConvidado(false);
    const perfilDestino = abaAtiva === "colaborador" ? "adm" : "fornecedor";
    const usuarioFinal = data.user?.email || emailLimpo;
    const destino = construirDestinoOperacoes(
      redirectToParam,
      perfilDestino,
      usuarioFinal,
      false
    );

    router.push(destino);
    router.refresh();
  }

  function handleEntrarConvidado() {
    definirCookieConvidado(true);
    const usuarioConvidado =
      visaoConvidado === "adm"
        ? "convidado.compras@atlassupply.com.br"
        : "convidado.parceiro@atlassupply.com.br";
    const destino = construirDestinoOperacoes(
      redirectToParam,
      visaoConvidado,
      usuarioConvidado,
      true
    );
    router.push(destino);
    router.refresh();
  }

  function handleCadastroSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMensagemEnvio(null);

    const nomeEmpresa = razaoSocial.trim();
    const localidade = cidadeUf.trim();
    const contatoNome = responsavel.trim();
    const emailLimpo = emailCadastro.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo);

    if (!nomeEmpresa || !localidade || !contatoNome || !emailLimpo) {
      setMensagemEnvio({
        tipo: "erro",
        texto:
          "Preencha Razão Social, Cidade/UF, Responsável Comercial e E-mail Corporativo para prosseguir.",
      });
      return;
    }

    if (!cnpjValido(cnpj)) {
      setMensagemEnvio({
        tipo: "erro",
        texto:
          "Informe um CNPJ válido com 14 dígitos para iniciar a pré-homologação.",
      });
      return;
    }

    if (!emailOk) {
      setMensagemEnvio({
        tipo: "erro",
        texto: "Informe um endereço de e-mail corporativo válido.",
      });
      return;
    }

    setMensagemEnvio({
      tipo: "sucesso",
      texto: `Solicitação de pré-homologação registada para ${nomeEmpresa} (${escopo} • ${segmento}). A nossa equipa de Sourcing analisará o cadastro e contactará ${emailLimpo}.`,
    });

    setRazaoSocial("");
    setCnpj("");
    setCidadeUf("");
    setResponsavel("");
    setTelefone("");
    setEmailCadastro("");
  }

  const infoHero = CONTEUDO_POR_ABA[abaAtiva];

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F4F7F9] text-slate-900">
      {/* COLUNA ESQUERDA: IDENTIDADE ATLAS + IMAGEM COM OPACIDADE EQUILIBRADA */}
      <section className="lg:col-span-6 relative overflow-hidden bg-[#0B2C37] text-white flex flex-col justify-between p-6 sm:p-10">
        <img
          src={infoHero.imagemUrl}
          alt={infoHero.imagemAlt}
          className="absolute inset-0 w-full h-full object-cover opacity-25 saturate-[0.8] scale-[1.02] pointer-events-none select-none"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, rgba(15,61,76,0.88) 0%, rgba(15,61,76,0.78) 52%, rgba(10,41,52,0.92) 100%)",
          }}
        />
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#0F3D4C] via-[#C2593F] to-[#0F3D4C] z-10" />

        {/* Topo: Marca Atlas + Ações */}
        <div className="relative z-10 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <AtlasBrandMark size={38} />
            <div>
              <p className="text-sm sm:text-base font-bold tracking-tight text-white">
                Atlas Supply &amp; Comércio
              </p>
              <p className="text-[11px] text-slate-200/80">
                Conexões Estratégicas • Negócios de Alto Impacto
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={LINK_PROCESSO_ATLAS}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg border border-[#C2593F]/50 bg-[#C2593F]/20 hover:bg-[#C2593F]/35 text-xs font-semibold text-amber-100 transition-colors"
            >
              Processo Atlas
            </a>
            <Link
              href="/"
              className="px-3.5 py-1.5 rounded-lg border border-white/25 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
            >
              ← Início
            </Link>
          </div>
        </div>

        {/* Centro: Mensagem institucional + Card da Missão */}
        <div className="relative z-10 my-10 space-y-5 max-w-xl">
          <p className="text-xs font-semibold text-[#E28A72] tracking-wide">
            {infoHero.eyebrow}
          </p>

          <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#C2593F]/25 text-amber-100 border border-[#C2593F]/45">
            {infoHero.pill}
          </span>

          <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight text-white">
            {infoHero.titulo}
          </h1>

          <p className="text-sm text-slate-100/90 leading-relaxed">
            {infoHero.descricao}
          </p>

          <div className="rounded-xl border border-white/15 bg-[#09232C]/85 backdrop-blur-xs p-4 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#C2593F] text-white">
                ATLAS
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
                NOSSA MISSÃO
              </span>
            </div>
            <p className="text-xs text-slate-100/95 italic leading-relaxed">
              &ldquo;Conectar empresas, indústrias e parceiros estratégicos em
              cadeias de suprimento transparentes, eficientes e sustentáveis —
              transformando cada negociação em grandes conexões e grandes
              negócios.&rdquo;
            </p>
          </div>
        </div>

        {/* Rodapé do Hero: 3 Checkmarks */}
        <ul className="relative z-10 space-y-2 text-xs text-slate-100/90">
          {infoHero.itens.map((item) => (
            <li key={item} className="flex items-center gap-2">
              <span className="text-[#E28A72] font-bold">✓</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* COLUNA DIREITA: SELETOR DE ABA + FORMULÁRIO */}
      <section className="lg:col-span-6 bg-white flex flex-col justify-between p-6 sm:p-10 lg:px-14">
        <div className="w-full max-w-lg mx-auto my-auto space-y-6">
          {/* Seletor das 4 Abas */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-[#F4F7F9] p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => selecionarAba("colaborador")}
              className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                abaAtiva === "colaborador"
                  ? "bg-[#0F3D4C] text-white shadow-2xs"
                  : "text-slate-700 hover:text-[#0F3D4C]"
              }`}
            >
              Colaborador
            </button>
            <button
              type="button"
              onClick={() => selecionarAba("fornecedor")}
              className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                abaAtiva === "fornecedor"
                  ? "bg-[#0F3D4C] text-white shadow-2xs"
                  : "text-slate-700 hover:text-[#0F3D4C]"
              }`}
            >
              Fornecedor
            </button>
            <button
              type="button"
              onClick={() => selecionarAba("convidado")}
              className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                abaAtiva === "convidado"
                  ? "bg-[#0F3D4C] text-white shadow-2xs"
                  : "text-slate-700 hover:text-[#0F3D4C]"
              }`}
            >
              Convidado
            </button>
            <button
              type="button"
              onClick={() => selecionarAba("cadastro")}
              className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                abaAtiva === "cadastro"
                  ? "bg-[#C2593F] text-white shadow-2xs"
                  : "text-slate-700 hover:text-[#C2593F]"
              }`}
            >
              Cadastrar
            </button>
          </div>

          {abaAtiva === "convidado" ? (
            <div className="space-y-4">
              <div>
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#C2593F]/15 text-[#9B3F28] mb-2">
                  Modo Demonstração • Sem Senha
                </span>
                <h2 className="text-2xl font-extrabold text-[#0F3D4C]">
                  Acesso de Convidado
                </h2>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Escolha qual perspectiva do sistema você deseja explorar agora.
                  Você terá acesso imediato aos fluxos, indicadores e telas sem
                  necessidade de cadastro prévio.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setVisaoConvidado("adm")}
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    visaoConvidado === "adm"
                      ? "border-[#0F3D4C] bg-[#0F3D4C]/5 ring-2 ring-[#0F3D4C]/20"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <p className="text-xs font-extrabold text-[#0F3D4C]">
                    Mesa de Compras (Gestão)
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Cotações (RFQ), simulação fiscal TCO, aprovações (REQ/PO) e
                    Tesouraria.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setVisaoConvidado("fornecedor")}
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    visaoConvidado === "fornecedor"
                      ? "border-[#C2593F] bg-[#C2593F]/5 ring-2 ring-[#C2593F]/20"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <p className="text-xs font-extrabold text-[#C2593F]">
                    Portal do Fornecedor
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Consulta de POs aprovadas, vinculação de NF-e e previsão de
                    recebimentos.
                  </p>
                </button>
              </div>

              <button
                type="button"
                onClick={handleEntrarConvidado}
                className="w-full py-3 px-4 rounded-xl bg-[#0F3D4C] hover:bg-[#0B2E3A] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {visaoConvidado === "adm"
                  ? "Explorar Mesa de Compras como Convidado →"
                  : "Explorar Portal do Fornecedor como Convidado →"}
              </button>

              <p className="text-[11px] text-slate-400 text-center">
                Para operações oficiais com gravação auditada por usuário, utilize
                as abas <strong>Colaborador</strong> ou{" "}
                <strong>Fornecedor</strong>.
              </p>
            </div>
          ) : abaAtiva !== "cadastro" ? (
            <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
              <div>
                <h2 className="text-2xl font-extrabold text-[#0F3D4C]">
                  {abaAtiva === "colaborador"
                    ? "Acesso do Colaborador"
                    : "Portal do Fornecedor"}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {abaAtiva === "colaborador"
                    ? "Entre com suas credenciais corporativas para atuar conforme seu perfil e alçada na operação."
                    : "Acesse sua conta homologada para consultar pedidos aprovados (PO), anexar documentos e falar com Compras."}
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  {abaAtiva === "colaborador"
                    ? "E-mail Corporativo ou Master"
                    : "E-mail do Parceiro"}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    abaAtiva === "colaborador"
                      ? "seu.nome@atlassupply.com.br"
                      : "contato@fornecedor.com.br"
                  }
                  className="w-full rounded-lg border border-slate-300 bg-[#F4F7F9]/50 px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F3D4C]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-semibold text-slate-700">Senha</label>
                  <button
                    type="button"
                    disabled={enviandoReset}
                    onClick={handleEsqueciSenha}
                    className="text-[#0F3D4C] hover:underline font-medium cursor-pointer disabled:opacity-50"
                  >
                    {enviandoReset ? "A enviar..." : "Esqueci minha senha"}
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 bg-[#F4F7F9]/50 px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F3D4C]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={manterSessao}
                  onChange={(e) => setManterSessao(e.target.checked)}
                  className="rounded border-slate-300 text-[#0F3D4C] focus:ring-[#0F3D4C]"
                />
                <span>Manter sessão ativa neste dispositivo</span>
              </label>

              <button
                type="submit"
                disabled={enviandoLogin}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0F3D4C] hover:bg-[#0B2E3A] disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {enviandoLogin
                  ? "A autenticar..."
                  : abaAtiva === "colaborador"
                  ? "Entrar na Mesa de Compras →"
                  : "Acessar Portal do Parceiro →"}
              </button>

              <div className="text-center space-y-1.5 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => selecionarAba("convidado")}
                  className="text-[#C2593F] hover:underline font-semibold cursor-pointer"
                >
                  Não possui login? Entrar como Convidado (Demonstração)
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleCadastroSubmit} noValidate className="space-y-3.5">
              <div>
                <h2 className="text-2xl font-extrabold text-[#0F3D4C]">
                  Quero me Cadastrar
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Inicie o processo de pré-homologação para fornecer produtos,
                  insumos ou serviços logísticos para a Atlas Supply.
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Razão Social da Empresa *
                </label>
                <input
                  type="text"
                  required
                  value={razaoSocial}
                  onChange={(e) => setRazaoSocial(e.target.value)}
                  placeholder="Ex.: NovaLog Transportes e Armazenagem Ltda"
                  className="w-full rounded-lg border border-slate-300 bg-[#F4F7F9]/50 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F3D4C]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    CNPJ *
                  </label>
                  <input
                    type="text"
                    required
                    value={cnpj}
                    onChange={(e) => setCnpj(e.target.value)}
                    placeholder="00.000.000/0001-00"
                    className="w-full rounded-lg border border-slate-300 bg-[#F4F7F9]/50 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F3D4C]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Cidade / UF *
                  </label>
                  <input
                    type="text"
                    required
                    value={cidadeUf}
                    onChange={(e) => setCidadeUf(e.target.value)}
                    placeholder="Ex.: Campinas / SP"
                    className="w-full rounded-lg border border-slate-300 bg-[#F4F7F9]/50 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F3D4C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Segmento Principal
                  </label>
                  <select
                    value={segmento}
                    onChange={(e) =>
                      setSegmento(e.target.value as SegmentoCadastro)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F3D4C]"
                  >
                    <option>Embalagens &amp; Manufatura</option>
                    <option>Metais &amp; Matéria-Prima</option>
                    <option>Logística &amp; Armazenagem</option>
                    <option>TI &amp; Infraestrutura</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Escopo de Atendimento
                  </label>
                  <select
                    value={escopo}
                    onChange={(e) =>
                      setEscopo(e.target.value as EscopoAtendimento)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F3D4C]"
                  >
                    <option>Nacional</option>
                    <option>Regional</option>
                    <option>Comex (Import/Export)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Responsável Comercial *
                  </label>
                  <input
                    type="text"
                    required
                    value={responsavel}
                    onChange={(e) => setResponsavel(e.target.value)}
                    placeholder="Nome completo"
                    className="w-full rounded-lg border border-slate-300 bg-[#F4F7F9]/50 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F3D4C]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    placeholder="(11) 99999-0000"
                    className="w-full rounded-lg border border-slate-300 bg-[#F4F7F9]/50 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F3D4C]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  E-mail Corporativo para Contato *
                </label>
                <input
                  type="email"
                  required
                  value={emailCadastro}
                  onChange={(e) => setEmailCadastro(e.target.value)}
                  placeholder="comercial@suaempresa.com.br"
                  className="w-full rounded-lg border border-slate-300 bg-[#F4F7F9]/50 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#0F3D4C]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-[#C2593F] hover:bg-[#A94A32] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Enviar Solicitação de Homologação
              </button>
            </form>
          )}

          {mensagemEnvio && (
            <div
              role="alert"
              className={`rounded-xl border p-3 text-xs font-medium ${
                mensagemEnvio.tipo === "erro"
                  ? "bg-red-50 border-red-200 text-red-800"
                  : "bg-[#0F3D4C]/8 border-[#0F3D4C]/25 text-[#0F3D4C]"
              }`}
            >
              {mensagemEnvio.texto}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-2 flex-wrap text-xs text-slate-500">
            <div className="flex items-center gap-3">
              <Link
                href="/contato"
                className="text-[#0F3D4C] hover:underline font-medium"
              >
                Suporte &amp; Entrar em Contato
              </Link>
              <span className="text-slate-300">•</span>
              <a
                href={LINK_PROCESSO_ATLAS}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#C2593F] hover:underline font-semibold"
              >
                Processo Atlas
              </a>
            </div>
            <span>Atendimento: (11) 4000-8920</span>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function AcessoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F4F7F9] flex items-center justify-center text-sm text-[#0F3D4C]">
          A carregar portal de acesso Atlas...
        </div>
      }
    >
      <AcessoConteudo />
    </Suspense>
  );
}
