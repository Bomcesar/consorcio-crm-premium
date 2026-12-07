import { describe, expect, it } from "vitest";
import { ALL_NAV_ITEMS, PERFIS_VISIBILIDADE, getNavItemsForRole } from "./navigation";
import { ROUTE_PERMISSIONS } from "@/lib/route-permissions";

function hrefs(items: ReturnType<typeof getNavItemsForRole>): string[] {
  return items.map((item) => item.href);
}

function titles(items: ReturnType<typeof getNavItemsForRole>): string[] {
  return items.map((item) => item.title);
}

describe("getNavItemsForRole", () => {
  it("mantém Configurações para Administrador mesmo sem registro de visibilidade", () => {
    const items = getNavItemsForRole("Administrador", new Set(["Dashboard", "Leads"]));
    expect(hrefs(items)).toContain("/configuracoes");
  });

  it("não exibe Configurações a Gestor quando o módulo não está visível", () => {
    const items = getNavItemsForRole("Gestor", new Set(["Leads"]));
    expect(hrefs(items)).not.toContain("/configuracoes");
  });

  it("exibe Configurações a Gestor quando o módulo está visível (apenas Meu Perfil)", () => {
    const items = getNavItemsForRole("Gestor", new Set(["Leads", "Configurações"]));
    expect(hrefs(items)).toContain("/configuracoes");
  });

  it("exibe Configurações a Consultor quando o módulo está visível (apenas Meu Perfil)", () => {
    const items = getNavItemsForRole("Consultor", new Set(["Leads", "Configurações"]));
    expect(hrefs(items)).toContain("/configuracoes");
  });

  it("não exibe Configurações a Consultor quando o módulo não está visível", () => {
    const items = getNavItemsForRole("Consultor", new Set(["Leads"]));
    expect(hrefs(items)).not.toContain("/configuracoes");
  });

  it("respeita a visibilidade configurada para Consultor", () => {
    const items = getNavItemsForRole("Consultor", new Set(["Dashboard", "Leads"]));
    expect(hrefs(items)).toContain("/leads");
    expect(hrefs(items)).not.toContain("/contatos");
  });

  it("entrega todos os módulos ao Administrador, independente da visibilidade", () => {
    const items = getNavItemsForRole("Administrador", new Set(["Dashboard"]));
    expect(hrefs(items)).toEqual(ALL_NAV_ITEMS.map((item) => item.href));
  });
});

describe("catálogo de visibilidade", () => {
  it("representa os dez cargos oficiais", () => {
    expect([...PERFIS_VISIBILIDADE]).toEqual([
      "Administrador",
      "Gestor Pleno",
      "Gestor",
      "Consultor Pleno",
      "Consultor",
      "Consultor em prévia",
      "Líder em treinamento",
      "Indicador",
      "Trainee",
      "Secretaria",
    ]);
  });

  it("não duplica títulos de módulos", () => {
    const titulos = ALL_NAV_ITEMS.map((item) => item.title.trim());
    expect(new Set(titulos).size).toBe(titulos.length);
  });

  it("aponta Clientes para a rota existente /clientes", () => {
    const clientes = ALL_NAV_ITEMS.find((item) => item.title === "Clientes");
    expect(clientes?.href).toBe("/clientes");
  });

  it("cataloga Cobranças e Comissões com permissão de visualização", () => {
    const cobrancas = ALL_NAV_ITEMS.find((item) => item.href === "/cobranca");
    const comissoes = ALL_NAV_ITEMS.find((item) => item.href === "/comissoes");

    expect(cobrancas?.requiredPermission).toBe("cobranca.ver");
    expect(comissoes?.requiredPermissions).toEqual([
      "comissoes.ver_proprias",
      "comissoes.ver_todas",
    ]);
  });

  it("cataloga Agenda com a permissão canônica agenda.ver", () => {
    const agenda = ALL_NAV_ITEMS.find((item) => item.href === "/agenda");
    expect(agenda?.requiredPermission).toBe("agenda.ver");
  });

  it("mantém navegação e middleware com as mesmas permissões de rota", () => {
    for (const [href, permissions] of Object.entries(ROUTE_PERMISSIONS)) {
      const item = ALL_NAV_ITEMS.find((navItem) => navItem.href === href);
      expect(item, href).toBeDefined();

      if (permissions.length === 1) {
        expect(item?.requiredPermission, href).toBe(permissions[0]);
        expect(item?.requiredPermissions, href).toBeUndefined();
      } else {
        expect(item?.requiredPermissions, href).toEqual(permissions);
        expect(item?.requiredPermission, href).toBeUndefined();
      }
    }
  });

  it("não cria módulos sem página implementada", () => {
    const rotas = ALL_NAV_ITEMS.map((item) => item.href);

    expect(rotas).not.toContain("/playbooks");
    expect(rotas).not.toContain("/reunioes");
    expect(rotas).not.toContain("/simulacoes");
    expect(rotas).not.toContain("/tarefas");
  });
});