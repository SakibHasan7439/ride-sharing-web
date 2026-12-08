import { avatarInitial, avatarToneForName } from "@/lib/avatarColor";
import { cn } from "@/lib/utils";

const sizes = {
  sm: "size-8 text-xs",
  md: "size-9 text-sm",
  lg: "size-14 text-lg",
  xl: "size-20 text-2xl",
};

/** Deterministic initial avatar (no photo storage exists in this app). */
export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: keyof typeof sizes;
  className?: string;
}) {
  const tone = avatarToneForName(name);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full border font-semibold",
        sizes[size],
        className,
      )}
      style={{
        background: tone.background,
        color: tone.foreground,
        borderColor: tone.border,
      }}
    >
      {avatarInitial(name)}
    </span>
  );
}
