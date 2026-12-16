import { ImageResponse } from "next/og";

import { markSvg } from "@/components/brand/mark";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** iOS rounds home-screen icons itself, so this one is a full-bleed square. */
export default function AppleIcon() {
  const src = `data:image/svg+xml,${encodeURIComponent(markSvg({ rounded: false }))}`;
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img>
    <img src={src} width={size.width} height={size.height} alt="" />,
    size,
  );
}
