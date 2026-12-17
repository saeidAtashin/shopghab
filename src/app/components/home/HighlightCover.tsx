import type { HighlightShape } from "@/lib/highlights/schema";
import { cn } from "@/lib/utils";

const CLIP: Record<Exclude<HighlightShape, "squircle">, string> = {
  circle: "circle(50%)",
  oval: "ellipse(50% 50%)",
  triangle: "polygon(50% 6%, 94% 94%, 6% 94%)",
  diamond: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
  hexagon: "polygon(25% 6%, 75% 6%, 100% 50%, 75% 94%, 25% 94%, 0% 50%)",
};

const FRAME = {
  row: { square: "size-[4.5rem]", oval: "h-[3.35rem] w-[5.35rem]" },
  avatar: { square: "size-8", oval: "h-6 w-10" },
  admin: { square: "size-20", oval: "h-16 w-[6.5rem]" },
} as const;

const SQUIRCLE = {
  row: { outer: "rounded-[1.15rem]", inner: "rounded-[0.95rem]" },
  avatar: { outer: "rounded-[0.55rem]", inner: "rounded-[0.4rem]" },
  admin: { outer: "rounded-[1.35rem]", inner: "rounded-[1.1rem]" },
} as const;

type Size = keyof typeof FRAME;

export default function HighlightCover({
  src,
  shape,
  size = "row",
}: {
  src: string;
  shape: HighlightShape;
  size?: Size;
}) {
  const clip = shape === "squircle" ? undefined : CLIP[shape];
  const radius = shape === "squircle" ? SQUIRCLE[size] : null;

  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center shadow-[0_18px_30px_-18px_rgba(98,40,215,0.95)]",
        shape === "oval" ? FRAME[size].oval : FRAME[size].square,
        radius?.outer,
      )}
      style={clip ? { clipPath: clip } : undefined}
    >
      <span className="absolute inset-0 bg-[conic-gradient(from_180deg,#f9ce34,#ee2a7b,#6228d7,#f9ce34)]" />
      <span
        className={cn(
          "absolute overflow-hidden bg-[#080D18]",
          size === "avatar" ? "inset-[1.5px]" : "inset-[3px]",
          radius?.inner,
        )}
        style={clip ? { clipPath: clip } : undefined}
      >
        <img src={src} alt="" className="size-full object-cover" />
      </span>
    </span>
  );
}
