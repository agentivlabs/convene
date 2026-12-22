export function ReadOnlySourcePreview(props: { name: string; text: string; wordWrap?: boolean }) {
  return (
    <pre className="overflow-auto p-3 font-mono text-xs whitespace-pre-wrap text-foreground">
      {props.text}
    </pre>
  );
}

export function AttachmentFilePreview(_props: Record<string, unknown>) {
  return null;
}
