import { useRef, useState } from "react";
import { linkify } from "@/lib/linkify";

/** Notes that show pasted links as tappable links; tap the text to edit. */
export function NotesField({
  value,
  onChange,
  onSave,
}: {
  value: string;
  onChange: (v: string) => void;
  onSave: (v?: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const box = "mt-4 w-full rounded-lg bg-muted/50 p-3 text-sm";

  if (editing || !value.trim())
    return (
      <textarea
        ref={ref}
        autoFocus={editing}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setEditing(true)}
        onBlur={() => {
          setEditing(false);
          onSave();
        }}
        placeholder="Add notes…"
        rows={3}
        className={`${box} resize-y outline-none placeholder:text-muted-foreground focus:bg-muted`}
      />
    );

  return (
    <div
      role="textbox"
      tabIndex={0}
      aria-label="Notes"
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("a")) setEditing(true);
      }}
      onKeyDown={(e) => e.key === "Enter" && setEditing(true)}
      className={`${box} min-h-[4.75rem] cursor-text whitespace-pre-wrap break-words`}
    >
      {linkify(value).map((p, i) =>
        p.href ? (
          <a
            key={i}
            href={p.href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline underline-offset-2"
          >
            {p.text}
          </a>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </div>
  );
}
