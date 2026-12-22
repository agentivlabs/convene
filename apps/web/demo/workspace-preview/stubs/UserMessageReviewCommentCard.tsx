import type { ReviewCommentContext } from "../../../src/reviewCommentContext";

export default function UserMessageReviewCommentCard({
  comment,
}: {
  comment: ReviewCommentContext;
}) {
  return (
    <div className="space-y-1 rounded-lg border border-border/70 bg-background/70 p-3 text-xs">
      <div className="font-medium text-foreground">{comment.filePath}</div>
      {comment.text.length > 0 ? (
        <p className="m-0 whitespace-pre-wrap text-muted-foreground">{comment.text}</p>
      ) : null}
    </div>
  );
}
