/** The Sabr swoosh check, drawn from public/icons/logo-mark.png in the current text colour. */
const MARK = 'url("/icons/logo-mark.png")';

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}>
      <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground">
        <span
          aria-hidden="true"
          data-testid="logo-mark"
          className="block size-[18px] bg-current"
          style={{
            WebkitMaskImage: MARK,
            maskImage: MARK,
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskPosition: "center",
            WebkitMaskSize: "contain",
            maskSize: "contain",
          }}
        />
      </span>
      Sabr.
    </span>
  );
}
