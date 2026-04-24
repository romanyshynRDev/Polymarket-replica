/**
 * Comments section — presentational stub. Gamma API does not expose an
 * event-level comments endpoint in the public surface we use, so for now
 * this renders the empty-state shell that matches Polymarket's layout
 * (heading + empty composer card). We keep the semantic hook anchors
 * (`#comments`) so in-page links continue to work once real data lands.
 */
export function CommentsSection() {
  return (
    <section id="comments" className="mt-8" aria-label="Comments">
      <div id="commentsInner" className="flex items-center justify-between border-b border-border pb-2">
        <h2
          className="text-[15px] text-text-primary"
          style={{ fontWeight: 600 }}
        >
          Comments
        </h2>
        <span className="text-[13px] text-text-tertiary">0 comments</span>
      </div>

      <div className="mt-4 rounded-lg border border-border bg-neutral-0 p-4 dark:bg-neutral-50">
        <div className="flex items-start gap-3">
          <div className="h-8 w-8 shrink-0 rounded-full bg-neutral-50" aria-hidden />
          <div className="min-w-0 flex-1">
            <input
              type="text"
              placeholder="Add a comment..."
              disabled
              className="h-9 w-full rounded-md bg-transparent px-2 text-[14px] text-text-primary placeholder:text-text-tertiary focus:outline-none"
            />
          </div>
          <button
            type="button"
            disabled
            className="inline-flex h-9 items-center justify-center rounded-sm bg-button-primary-bg px-4 text-[13px] font-semibold text-button-primary-text opacity-50"
          >
            Post
          </button>
        </div>
      </div>

      <div className="mt-6 text-center text-[13px] text-text-tertiary">
        Be the first to leave a comment.
      </div>
    </section>
  );
}
