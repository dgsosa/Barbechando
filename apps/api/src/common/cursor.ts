export function encodeCursor(id: string): string {
  return Buffer.from(JSON.stringify({ id }), "utf8").toString("base64url");
}

export function decodeCursor(cursor: string): string | null {
  try {
    const decoded = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as { id?: unknown };
    if (typeof decoded.id === "string" && /^[1-9][0-9]*$/.test(decoded.id)) return decoded.id;
    if (typeof decoded.id === "number" && Number.isSafeInteger(decoded.id) && decoded.id > 0) return String(decoded.id);
    return null;
  } catch {
    return null;
  }
}
