import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Backpack,
  BookOpen,
  Coins,
  Compass,
  Crown,
  KeyRound,
  LogOut,
  Users,
} from "lucide-react";
import type { ComponentType, ReactElement } from "react";

import { CampaignCrest } from "@/components/coin-display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";

interface NavDestination {
  title: string;
  to: "/panel" | "/personajes" | "/inventario" | "/economia" | "/diario" | "/campana";
  icon: ComponentType<{ className?: string }>;
}

const NAV_ITEMS: ReadonlyArray<NavDestination> = [
  { title: "Panel principal", to: "/panel", icon: Compass },
  { title: "Personajes", to: "/personajes", icon: Users },
  { title: "Inventario", to: "/inventario", icon: Backpack },
  { title: "Economía", to: "/economia", icon: Coins },
  { title: "Diario de campaña", to: "/diario", icon: BookOpen },
  { title: "Acceso y campaña", to: "/campana", icon: KeyRound },
];

interface AppSidebarProps {
  campaignName: string;
  userEmail: string;
  isAdmin: boolean;
}

export function AppSidebar({ campaignName, userEmail, isAdmin }: AppSidebarProps): ReactElement {
  const { state, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed";
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const currentPath = useRouterState({
    select: (router) => router.location.pathname,
  });

  async function handleSignOut(): Promise<void> {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border px-3 py-4">
        <div className="flex items-center gap-2.5">
          <CampaignCrest className="h-8 w-8 shrink-0 text-primary" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold text-foreground">
                {campaignName}
              </p>
              <p className="text-xs text-muted-foreground">Crónica privada</p>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="py-3">
        <SidebarGroup>
          <SidebarGroupLabel className="font-display text-[11px] uppercase tracking-widest text-muted-foreground">
            Grimorio
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => {
                const active = currentPath === item.to;
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                      <Link
                        to={item.to}
                        onClick={() => {
                          setOpenMobile(false);
                        }}
                        className="flex items-center gap-2.5"
                      >
                        <Icon className="h-4 w-4 shrink-0 text-primary" />
                        {!collapsed && <span>{item.title}</span>}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3">
        {!collapsed && (
          <div className="mb-2 space-y-1.5 rounded-md border border-border/70 bg-card/60 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <Badge variant={isAdmin ? "gold" : "secondary"} className="gap-1">
                {isAdmin && <Crown className="h-3 w-3" />}
                {isAdmin ? "Dungeon Master" : "Jugador"}
              </Badge>
            </div>
            <p className="truncate text-xs text-muted-foreground" title={userEmail}>
              {userEmail}
            </p>
          </div>
        )}
        <Button
          variant="ghost"
          size={collapsed ? "icon" : "sm"}
          onClick={() => {
            void handleSignOut();
          }}
          className="w-full justify-start text-muted-foreground hover:text-foreground"
          title="Cerrar sesión"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Cerrar sesión</span>}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}