import React from "react";
import Link from "next/link";

function AtlasBrandMark({ size = 36 }: { size?: number }) {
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
      <ellipse cx="24" cy="24" rx="8.5" ry="17" stroke="#0F3D4C" strokeWidth="1.9" />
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

const CARDS_ACESSO = [
  {
    badge: "B2B ENTERPRISE",
    badgeClass: "bg-[#0F3D4C]/10 text-[#0F3D4C] border-[#0F3D4C]/20",
    titulo: "Atlas para Empresas",
    descricao:
      "Implante o fluxo P2P, cálculo tributário (TCO) e Forecast de Contratos da Atlas na sua empresa usando os seus próprios fornecedores.",
    cta: "Implantar na minha empresa",
    href: "/empresas",
    accentHover: "hover:border-[#0F3D4C]",
    ctaClass: "text-[#0F3D4C]",
  },
  {
    badge: "ACESSO INTERNO",
    badgeClass: "bg-[#0F3D4C]/10 text-[#0F3D4C] border-[#0F3D4C]/20",
    titulo: "Sou Colaborador",
    descricao:
      "Acesse a mesa de compras, simule carga tributária e TCO, abra requisições (REQ), aprove pedidos (PO) e acompanhe o Spend Analysis.",
    cta: "Acessar login corporativo",
    href: "/acesso?perfil=colaborador",
    accentHover: "hover:border-[#0F3D4C]",
    ctaClass: "text-[#0F3D4C]",
  },
  {
    badge: "PARCEIRO HOMOLOGADO",
    badgeClass: "bg-[#C2593F]/12 text-[#9B3F28] border-[#C2593F]/30",
    titulo: "Sou Fornecedor",
    descricao:
      "Consulte Purchase Orders (PO) aprovadas para emissão de NF-e, baixe anexos comerciais e fale diretamente com o comprador responsável.",
    cta: "Entrar no portal do parceiro",
    href: "/acesso?perfil=fornecedor",
    accentHover: "hover:border-[#C2593F]",
    ctaClass: "text-[#C2593F]",
  },
  {
    badge: "NOVOS PARCEIROS",
    badgeClass: "bg-[#C2593F]/12 text-[#9B3F28] border-[#C2593F]/30",
    titulo: "Quero me Cadastrar",
    descricao:
      "Submeta os dados cadastrais e fiscais da sua empresa para iniciar o processo de homologação em operações locais, nacionais ou Comex.",
    cta: "Iniciar pré-homologação",
    href: "/acesso?perfil=fornecedor&modo=cadastro",
    accentHover: "hover:border-[#C2593F]",
    ctaClass: "text-[#C2593F]",
  },
];

const PILARES = [
  {
    titulo: "20 Praças",
    subtitulo: "Cobertura nas 5 regiões do Brasil",
  },
  {
    titulo: "Multi-Empresa",
    subtitulo: "Ambiente dedicado para clientes corporativos",
  },
  {
    titulo: "TCO & Créditos",
    subtitulo: "Simulação tributária Lucro Real / Presumido",
  },
  {
    titulo: "Esteira P2P",
    subtitulo: "Rastreabilidade completa de RFQ, REQ e PO",
  },
];

export default function HomePage() {
  return (
    <div className="relative min-h-screen text-slate-900 flex flex-col">
      {/* Imagem de fundo visível em nível equilibrado com camada de assinatura Atlas */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#F4F7F9]">
        <img
          src="/images/parceria-comercial.jpg"
          alt="Operação e cadeia de suprimentos Atlas Supply & Comércio"
          className="w-full h-full object-cover object-center opacity-55"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(244,247,249,0.68) 0%, rgba(244,247,249,0.78) 55%, rgba(15,61,76,0.22) 100%)",
          }}
        />
      </div>

      {/* Barra superior limpa com identidade Atlas Atlântico & Cobre */}
      <header className="relative z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200/90 sticky top-0">
        <div className="h-1 bg-gradient-to-r from-[#0F3D4C] via-[#0F3D4C] to-[#C2593F]" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="p-1 rounded-xl bg-[#F4F7F9] border border-slate-200/80">
              <AtlasBrandMark size={34} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-extrabold tracking-wider text-[#0F3D4C]">
                  ATLAS
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-xs sm:text-sm font-bold text-slate-800">
                  Supply &amp; Comércio
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                SRM, Strategic Sourcing &amp; Procure-to-Pay
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-5 text-xs font-semibold">
            <Link
              href="/empresas"
              className="text-slate-700 hover:text-[#0F3D4C] transition-colors hidden md:inline"
            >
              Atlas para Empresas
            </Link>
            <Link
              href="/acesso?perfil=colaborador"
              className="text-slate-700 hover:text-[#0F3D4C] transition-colors"
            >
              Colaborador
            </Link>
            <Link
              href="/acesso?perfil=fornecedor"
              className="text-slate-700 hover:text-[#0F3D4C] transition-colors"
            >
              Fornecedor
            </Link>
            <Link
              href="/acesso?perfil=fornecedor&modo=cadastro"
              className="px-3.5 py-2 rounded-lg bg-[#C2593F] hover:bg-[#A94A32] text-white font-bold transition-colors shadow-2xs"
            >
              Quero me Cadastrar
            </Link>
          </nav>
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10 flex-1">
        {/* Hero editorial com assinatura Atlântico & Cobre */}
        <section className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 border border-[#0F3D4C]/20 text-[11px] font-bold uppercase tracking-wider text-[#0F3D4C] shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-[#C2593F]" />
            Plataforma Corporativa de Suprimentos • 20 Praças Homologadas
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F3D4C] leading-[1.12]">
            Gestão integrada de fornecedores,{" "}
            <span className="text-[#C2593F]">
              cotações e compras estratégicas.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-2xl">
            Conectamos áreas requisitantes, mesa de compras e parceiros
            homologados em um fluxo único — e levamos toda essa inteligência
            para empresas que desejam operar suas compras com a própria base de
            fornecedores.
          </p>
        </section>

        {/* Grade dos 4 perfis / acessos */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CARDS_ACESSO.map((card) => (
            <Link
              key={card.titulo}
              href={card.href}
              className={`group bg-white/95 backdrop-blur-xs rounded-2xl border border-slate-200/90 ${card.accentHover} p-5 flex flex-col justify-between gap-5 shadow-xs hover:shadow-md transition-all`}
            >
              <div className="space-y-3">
                <span
                  className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${card.badgeClass}`}
                >
                  {card.badge}
                </span>

                <h2 className="text-base font-bold text-[#0F3D4C] group-hover:text-[#C2593F] transition-colors">
                  {card.titulo}
                </h2>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {card.descricao}
                </p>
              </div>

              <div
                className={`text-xs font-bold ${card.ctaClass} flex items-center justify-between pt-3 border-t border-slate-100`}
              >
                <span>{card.cta}</span>
                <span className="transition-transform group-hover:translate-x-1">
                  →
                </span>
              </div>
            </Link>
          ))}
        </section>

        {/* Faixa de pilares operacionais */}
        <section className="bg-white/95 backdrop-blur-xs rounded-2xl border border-slate-200/90 grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 shadow-xs">
          {PILARES.map((pilar, idx) => (
            <div key={pilar.titulo} className="p-4 sm:p-5 space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className="w-1.5 h-4 rounded-full bg-[#C2593F]"
                  style={{ opacity: idx % 2 === 0 ? 1 : 0.55 }}
                />
                <p className="text-sm font-extrabold text-[#0F3D4C]">
                  {pilar.titulo}
                </p>
              </div>
              <p className="text-xs text-slate-500 pl-3.5">{pilar.subtitulo}</p>
            </div>
          ))}
        </section>

        {/* Seção inferior com vídeo demonstrativo do Processo Atlas */}
        <section className="bg-white/95 backdrop-blur-xs rounded-2xl border border-slate-200/90 p-5 sm:p-7 shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7">
              <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-800 aspect-video shadow-sm">
                <video
                  controls
                  preload="metadata"
                  playsInline
                  className="w-full h-full object-cover"
                >
                  <source src="/videos/processo-atlas.mp4" type="video/mp4" />
                  Seu navegador não suporta reprodução de vídeo HTML5.
                </video>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#0F3D4C]/10 text-[#0F3D4C] text-[10px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C2593F]" />
                Apresentação do Fluxo • Processo Atlas
              </div>

              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F3D4C] leading-snug">
                Veja na prática como funciona o ciclo{" "}
                <span className="text-[#C2593F]">Procure-to-Pay</span>.
              </h2>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Acompanhe como áreas solicitantes, aprovação por alçada,
                emissão de Purchase Order (PO), conferência de NF-e (3-Way
                Matching) e cálculo de TCO se conectam em uma única esteira.
              </p>

              <ul className="space-y-2 text-xs text-slate-700 pt-1">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C2593F]" />
                  <span>Cotação (RFQ), Requisição (REQ) e alçadas por valor</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C2593F]" />
                  <span>Emissão de PO com rastreabilidade e geração de PDF</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C2593F]" />
                  <span>Conferência de NF-e, retenções e previsão de caixa</span>
                </li>
              </ul>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  href="/acesso?perfil=colaborador"
                  className="px-4 py-2.5 rounded-xl bg-[#0F3D4C] hover:bg-[#092832] text-white text-xs font-bold transition-colors"
                >
                  Explorar plataforma →
                </Link>
                <Link
                  href="/empresas"
                  className="px-4 py-2.5 rounded-xl border border-slate-300 hover:border-[#0F3D4C] text-slate-800 text-xs font-semibold transition-colors"
                >
                  Ver planos para empresas
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Rodapé alinhado à identidade */}
      <footer className="relative z-10 bg-white/95 backdrop-blur-xs border-t border-slate-200/90 py-4 px-4 sm:px-6 text-xs text-slate-500">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <span>
            © 2026{" "}
            <strong className="text-[#0F3D4C]">
              Atlas Supply &amp; Comércio
            </strong>{" "}
            - Portal de Gestão de Fornecedores
          </span>
          <div className="flex items-center gap-4 font-semibold">
            <Link href="/empresas" className="hover:text-[#0F3D4C]">
              Atlas para Empresas
            </Link>
            <Link href="/acesso" className="hover:text-[#0F3D4C]">
              Central de Suporte &amp; Acesso
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}