import { Cabecalho } from "@/components/ft/Marca";
import { botaoPrimario } from "@/components/ft/estilos";
import { FileQuestion } from "lucide-react";
import { useEffect } from "react";
import { useLocation } from "wouter";

// Hosting answers this path with HTTP 404 while still serving the app.
const NOT_FOUND_PATH = "/404";

// Render for unknown routes and for items the server confirmed missing (e.g. `/page/:id`).
// The redirect is irreversible: never render while loading, on other errors, or before auth resolves.
export default function NotFound() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);

    // Full-page navigation: a client-side route change sends no request, so no 404 status.
    if (window.location.pathname.replace(/\/$/, "") !== NOT_FOUND_PATH) {
      window.location.replace(NOT_FOUND_PATH);
    }

    return () => robots.remove();
  }, []);

  return (
    <div className="min-h-screen">
      <Cabecalho />
      <main className="container flex min-h-[70vh] items-center justify-center py-12">
        <section className="ficha w-full max-w-md p-6 text-center">
          <div className="mb-4 flex justify-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary">
              <FileQuestion className="h-7 w-7 text-secondary-foreground" />
            </span>
          </div>

          <p className="text-[12px] font-medium text-muted-foreground">Erro 404</p>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight">Página não encontrada</h1>

          <p className="mt-4 text-[13.5px] leading-relaxed text-muted-foreground">
            O endereço que você tentou abrir não existe ou foi alterado.
            <br />
            Volte ao formulário para registrar sua FT ou diária.
          </p>

          <button
            type="button"
            onClick={() => setLocation("/")}
            className={botaoPrimario + " mt-6 w-full"}
          >
            Ir para o formulário
          </button>
        </section>
      </main>
    </div>
  );
}
