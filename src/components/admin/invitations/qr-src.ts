/** Admin-only QR image URL; the token busts the browser cache after regeneration. */
export const qrSrc = (id: string, token: string, extra = "") =>
  `/admin/zaproszenia/${id}/qr?v=${token}${extra}`;
