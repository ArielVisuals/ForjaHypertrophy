import type { ReactNode } from "react";

function parseBold(text: string): ReactNode[] {
  return text.split(/\*\*(.*?)\*\*/g).map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="text-white font-black">
        {part}
      </strong>
    ) : (
      part
    )
  );
}

/** Renderizador ligero en Tailwind para el diagnóstico Markdown de El Arquitecto. */
export function ArchitectMarkdown({ text }: { text: string }) {
  const lines = text.split("\n");
  const nodes: ReactNode[] = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      nodes.push(<div key={i} className="h-2" />);
      continue;
    }

    if (trimmed.startsWith("## ")) {
      nodes.push(
        <p
          key={i}
          className={`text-[11px] font-black text-blue-300 uppercase tracking-[0.22em] mb-2 ${
            i === 0 ? "mt-0" : "mt-4"
          }`}
        >
          {trimmed.slice(3)}
        </p>
      );
    } else if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
      nodes.push(
        <div key={i} className="flex gap-2 mb-1">
          <span className="text-blue-400 shrink-0 text-xs" aria-hidden="true">›</span>
          <p className="text-xs font-medium text-white/80 leading-relaxed m-0">
            {parseBold(trimmed.slice(2))}
          </p>
        </div>
      );
    } else {
      nodes.push(
        <p key={i} className="text-xs font-medium text-white/75 leading-relaxed mb-1.5">
          {parseBold(trimmed)}
        </p>
      );
    }
  }

  return <>{nodes}</>;
}
