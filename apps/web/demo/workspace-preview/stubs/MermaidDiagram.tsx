export function MermaidDiagram({
  source,
}: {
  source: string;
  onExpand: (imageUrl: string) => void;
}) {
  return (
    <pre className="overflow-auto rounded-md border border-border bg-muted/40 p-3 font-mono text-xs whitespace-pre-wrap text-foreground">
      {source}
    </pre>
  );
}
