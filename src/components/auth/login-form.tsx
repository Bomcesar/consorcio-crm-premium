"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Gem, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { loginSchema, type LoginFormData } from "@/lib/validations/auth";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { isDemoEnabled } from "@/lib/validations/auth";

export function LoginForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(data: LoginFormData) {
    setError(null);

    try {
      // Modo demo: usar rota de autenticação local (sem Supabase)
      if (isDemoEnabled) {
        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });

        if (!response.ok) {
          const result = (await response.json()) as { error?: string };
          setError(result.error ?? "Erro ao fazer login.");
          return;
        }

        localStorage.setItem("user_perfil", "Indicador");
        localStorage.setItem("user_permissoes", "");
        router.push("/");
        return;
      }

      if (isSupabaseConfigured()) {
        const supabase = createClient();
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
          email: data.email,
          password: data.password,
        });

        if (authError) {
          console.error("LOGIN_SUPABASE_ERROR", authError);
          setError(authError.message || "E-mail ou senha inválidos. Tente novamente.");
          return;
        }

        if (!authData.user?.id) {
          setError("Não foi possível obter o usuário autenticado.");
          return;
        }

        void supabase
          .from("profiles")
          .select("perfil")
          .eq("id", authData.user.id)
          .single()
          .then(({ data: profile }) => {
            if (profile?.perfil) {
              localStorage.setItem("user_perfil", profile.perfil);
            }
          });

        router.push("/");
      } else {
        const response = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });

        if (!response.ok) {
          const result = (await response.json()) as { error?: string };
          setError(result.error ?? "Erro ao fazer login.");
          return;
        }

        localStorage.setItem("user_perfil", "Indicador");
        localStorage.setItem("user_permissoes", "");
      }

      router.push("/");
    } catch {
      setError("Erro inesperado. Tente novamente.");
    }
  }

  return (
    <Card className="w-full max-w-md border-border/50 bg-card/80 shadow-2xl backdrop-blur-xl">
      <CardHeader className="space-y-4 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/20 ring-1 ring-primary/30">
          <Gem className="h-7 w-7 text-primary" />
        </div>
        <div className="space-y-1">
          <CardTitle className="text-2xl font-bold tracking-tight">Sistema Operacional do Consultor</CardTitle>
          <CardDescription>Acesse sua conta para continuar</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              placeholder="seu@email.com"
              autoComplete="email"
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                autoComplete="current-password"
                className="pr-10"
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password.message}</p>
            )}
          </div>

          {error && (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Entrando...
              </>
            ) : (
              "Entrar"
            )}
          </Button>
        </form>
        <p className="text-center text-xs text-muted-foreground">
          <button
            type="button"
            onClick={() => router.push("/forgot-password")}
            className="underline underline-offset-4 hover:text-foreground"
          >
            Esqueci minha senha
          </button>
        </p>
      </CardContent>
    </Card>
  );
}
