export type PerfilUsuario =
  | "administrador"
  | "comprador"
  | "gestor"
  | "requisitante"
  | "fornecedor";

export type PermissaoSistema =
  | "gerenciar_empresas_filiais"
  | "gerenciar_usuarios_alcadas"
  | "homologar_fornecedores"
  | "ver_dados_bancarios"
  | "criar_requisicao"
  | "aprovar_requisicao"
  | "conduzir_rfq_tco"
  | "emitir_pedido_po"
  | "acessar_portal_fornecedor"
  | "ver_spend_analysis"
  | "ver_audit_logs";

const MATRIZ_PERMISSOES: Record<PerfilUsuario, PermissaoSistema[]> = {
  administrador: [
    "gerenciar_empresas_filiais",
    "gerenciar_usuarios_alcadas",
    "homologar_fornecedores",
    "ver_dados_bancarios",
    "criar_requisicao",
    "aprovar_requisicao",
    "conduzir_rfq_tco",
    "emitir_pedido_po",
    "ver_spend_analysis",
    "ver_audit_logs",
  ],
  comprador: [
    "homologar_fornecedores",
    "criar_requisicao",
    "conduzir_rfq_tco",
    "emitir_pedido_po",
    "ver_spend_analysis",
  ],
  gestor: [
    "criar_requisicao",
    "aprovar_requisicao",
    "ver_spend_analysis",
    "ver_audit_logs",
  ],
  requisitante: ["criar_requisicao"],
  fornecedor: ["acessar_portal_fornecedor"],
};

export function temPermissao(
  perfil: PerfilUsuario | null | undefined,
  permissao: PermissaoSistema
): boolean {
  if (!perfil) return false;
  return MATRIZ_PERMISSOES[perfil]?.includes(permissao) ?? false;
}

export function rotaInicialPorPerfil(perfil: PerfilUsuario): string {
  if (perfil === "fornecedor") {
    return "/operacoes?perfil=fornecedor";
  }
  return "/operacoes";
}