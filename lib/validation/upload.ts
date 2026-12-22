import { ApiError } from "@/lib/api/errors";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const allowedMime = new Set(["image/png", "image/jpeg", "image/webp"]);

export async function validateImageUpload(value: unknown): Promise<File> {
  if (!(value instanceof File))
    throw new ApiError(
      "IMAGE_REQUIRED",
      "Attach a PNG, JPEG, or WebP image.",
      400,
    );
  if (
    !allowedMime.has(value.type) ||
    value.size < 16 ||
    value.size > MAX_IMAGE_BYTES
  )
    throw new ApiError(
      "INVALID_IMAGE",
      "Upload a PNG, JPEG, or WebP image smaller than 8 MB.",
      400,
    );
  const bytes = Buffer.from(await value.slice(0, 12).arrayBuffer());
  const valid =
    value.type === "image/png"
      ? bytes
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : value.type === "image/jpeg"
        ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
        : bytes.toString("ascii", 0, 4) === "RIFF" &&
          bytes.toString("ascii", 8, 12) === "WEBP";
  if (!valid)
    throw new ApiError(
      "INVALID_IMAGE",
      "The file contents do not match the selected image type.",
      400,
    );
  return value;
}
