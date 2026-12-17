"use client";

import React, { useState } from "react";
import Link from "next/link";

export default function ContatoPage() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [assunto, setAssunto] = useState("Suporte ao Acesso / Login");
  const [mensagem, setMensagem] = useState("");
  const [status, setStatus] = useState<{
    tipo: "sucesso" | "erro";
    texto: string;
  } | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim() || !email.trim() || !mensagem.trim()) {
      setStatus({
        tipo: "erro",
        texto: "Preencha nome, e-mail e mensagem antes de enviar.",
      });
      return;
    }

    setStatus({
      tipo: "sucesso",
      texto:
        "Mensagem registrada para o time Atlas Supply & Comércio. Retornaremos pelo e-mail informado.",
    });
    setMensagem("");
  }

  return (
    <main className="min-h-screen bg-[#F4F7F9] text-slate-900 py-12 px-4 sm:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#C2593F]">
              Central de Suporte
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F3D4C] mt-1">
              Suporte &amp; Contato — Atlas Supply &amp; Comércio
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Link
              href="/acesso"
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-[#0F3D4C] hover:bg-slate-50"
            >
              ← Voltar ao Acesso
            </Link>
            <Link
              href="/"
              className="px-3.5 py-2 rounded-lg bg-[#0F3D4C] text-white hover:bg-[#0B2E3A]"
            >
              Início
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
            <p className="text-[11px] font-bold uppercase text-slate-400">
              Mesa de Atendimento
            </p>
            <p className="text-sm font-bold text-[#0F3D4C]">(11) 4000-8920</p>
            <p className="text-xs text-slate-500">Seg. a Sex., das 8h às 18h</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
            <p className="text-[11px] font-bold uppercase text-slate-400">
              Suporte &amp; Sourcing
            </p>
            <p className="text-sm font-bold text-[#0F3D4C]">
              suporte@atlassupply.com.br
            </p>
            <p className="text-xs text-slate-500">
              Dúvidas de acesso, POs e homologação
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1">
            <p className="text-[11px] font-bold uppercase text-slate-400">
              Demonstração
            </p>
            <p className="text-sm font-bold text-[#C2593F]">Modo Convidado</p>
            <p className="text-xs text-slate-500">
              Acesso livre em{" "}
              <Link href="/acesso?perfil=convidado" className="underline">
                /acesso
              </Link>
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xs"
        >
          <h2 className="text-lg font-bold text-[#0F3D4C]">
            Enviar mensagem direta
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Seu nome *
              </label>
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Nome completo"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                E-mail *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@empresa.com.br"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Assunto
            </label>
            <select
              value={assunto}
              onChange={(e) => setAssunto(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option>Suporte ao Acesso / Login</option>
              <option>Homologação de Fornecedor</option>
              <option>Dúvida sobre PO, NF-e ou Financeiro</option>
              <option>Implantação Multi-Empresa</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Mensagem *
            </label>
            <textarea
              rows={4}
              value={mensagem}
              onChange={(e) => setMensagem(e.target.value)}
              placeholder="Descreva como podemos ajudar..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          {status && (
            <div
              role="alert"
              className={`rounded-xl border p-3 text-xs font-medium ${
                status.tipo === "erro"
                  ? "bg-red-50 border-red-200 text-red-800"
                  : "bg-[#0F3D4C]/8 border-[#0F3D4C]/25 text-[#0F3D4C]"
              }`}
            >
              {status.texto}
            </div>
          )}

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#0F3D4C] hover:bg-[#0B2E3A] text-white text-xs font-bold cursor-pointer"
          >
            Enviar mensagem
          </button>
        </form>
      </div>
    </main>
  );
}
