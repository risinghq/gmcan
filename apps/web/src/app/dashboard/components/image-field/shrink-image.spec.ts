import { describe, expect, it } from "vitest";

import { type ImageCodec, KEEP_BYTES, MAX_EDGE, shrinkImage } from "./shrink-image";

function fakeCodec(width: number, height: number, encodedBytes: number) {
  const calls: Array<{ width: number; height: number; type: string }> = [];
  const codec: ImageCodec = {
    decode: async () => ({ width, height, source: {} as CanvasImageSource }),
    encode: async (_image, w, h, type) => {
      calls.push({ width: w, height: h, type });
      return new Blob([new Uint8Array(encodedBytes)], { type });
    },
  };
  return { codec, calls };
}

function fileOf(name: string, type: string, bytes: number): File {
  return new File([new Uint8Array(bytes)], name, { type });
}

describe("shrinkImage", () => {
  it("scales a large photo to the longest edge and re-encodes it as webp", async () => {
    const { codec, calls } = fakeCodec(4000, 3000, 200_000);
    const shrunk = await shrinkImage(fileOf("lab.jpg", "image/jpeg", 3_000_000), "webp", codec);

    expect(calls).toEqual([{ width: MAX_EDGE, height: 1200, type: "image/webp" }]);
    expect(shrunk.name).toBe("lab.webp");
    expect(shrunk.type).toBe("image/webp");
    expect(shrunk.size).toBe(200_000);
  });

  it("keeps a small image that already fits", async () => {
    const { codec, calls } = fakeCodec(640, 480, 10);
    const file = fileOf("face.jpg", "image/jpeg", KEEP_BYTES);

    expect(await shrinkImage(file, "webp", codec)).toBe(file);
    expect(calls).toEqual([]);
  });

  it("re-encodes a heavy image that fits, unless that makes it larger", async () => {
    const lighter = fakeCodec(1200, 600, 70_000);
    const heavy = fileOf("facilities.png", "image/png", 1_000_000);
    expect((await shrinkImage(heavy, "webp", lighter.codec)).size).toBe(70_000);

    const heavier = fakeCodec(1200, 600, 2_000_000);
    expect(await shrinkImage(heavy, "webp", heavier.codec)).toBe(heavy);
  });

  it("keeps a logo in png and leaves an svg untouched", async () => {
    const { codec, calls } = fakeCodec(3200, 800, 50_000);
    const logo = await shrinkImage(fileOf("logo.png", "image/png", 900_000), "png", codec);
    expect(logo.name).toBe("logo.png");
    expect(calls[0]).toEqual({ width: MAX_EDGE, height: 400, type: "image/png" });

    const svg = fileOf("logo.svg", "image/svg+xml", 900_000);
    expect(await shrinkImage(svg, "png", codec)).toBe(svg);
  });

  it("keeps an image the browser cannot decode", async () => {
    const codec: ImageCodec = {
      decode: () => Promise.reject(new Error("unsupported")),
      encode: () => Promise.reject(new Error("not reached")),
    };
    const heic = fileOf("photo.heic", "image/heic", 2_000_000);
    expect(await shrinkImage(heic, "webp", codec)).toBe(heic);
  });
});
