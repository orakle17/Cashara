import Image from "next/image";

/**
 * One of the illustrations in public/illustrations. The edges fade softly so small
 * differences between the picture's background and the band or card behind it never
 * show as a box.
 */
export function Illustration({
  name,
  alt,
  width = 156,
  height = 208,
  priority = false,
}: {
  name: "tips-climb" | "build-jar" | "offers-gift" | "disputes-check" | "guides-book";
  alt: string;
  width?: number;
  height?: number;
  priority?: boolean;
}) {
  return (
    <Image
      src={`/illustrations/${name}.webp`}
      alt={alt}
      width={width}
      height={height}
      priority={priority}
      style={{
        maskImage: "radial-gradient(ellipse closest-side, #000 78%, transparent 100%)",
        WebkitMaskImage: "radial-gradient(ellipse closest-side, #000 78%, transparent 100%)",
      }}
    />
  );
}
