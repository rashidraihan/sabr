/**
 * The Sabr swoosh check, drawn from public/icons/logo-mark.png in the tile's text colour: white on
 * every page in light mode (the Streaks page's own text colour is dark), the page's dark tone in dark mode.
 */
const MARK = 'url("/icons/logo-mark.png")';

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}>
      <span className="grid size-7 place-items-center rounded-lg bg-primary text-white dark:text-primary-foreground">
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
