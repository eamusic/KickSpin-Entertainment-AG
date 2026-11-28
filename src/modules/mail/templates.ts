function esc(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Plantilla basada en plantilla-email.html del manual de marca
export function renderEmail(opts: {
  title: string;
  paragraphs: string[];
  ctaText: string;
  ctaUrl: string;
}) {
  const body = opts.paragraphs
    .map((p) => `<p style="margin:0 0 20px 0; font-size:15px; line-height:1.6; color:#cbd5e1;">${esc(p)}</p>`)
    .join("");

  const html = `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>${esc(opts.title)}</title></head>
<body style="margin:0; padding:0; background-color:#020617; font-family: Arial, Helvetica, sans-serif; color:#ffffff;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#020617; padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px; background-color:#0f172a; border:1px solid #1e293b; border-radius:16px; overflow:hidden;">
        <tr>
          <td align="center" style="padding:30px; background-color:#020617; border-bottom:2px solid #10b981;">
            <span style="font-size:28px; font-weight:900; letter-spacing:-1px; color:#ffffff;">KICK<span style="color:#f59e0b;">SPIN</span></span><br>
            <span style="font-size:11px; font-weight:bold; letter-spacing:5px; color:#10b981;">ENTERTAINMENT</span>
          </td>
        </tr>
        <tr>
          <td style="padding:35px 30px;">
            <h2 style="margin:0 0 15px 0; font-size:22px; color:#ffffff;">${esc(opts.title)}</h2>
            ${body}
            <div align="center">
              <a href="${esc(opts.ctaUrl)}" style="display:inline-block; padding:14px 32px; background-color:#10b981; color:#020617; font-weight:bold; text-decoration:none; border-radius:8px; font-size:15px;">${esc(opts.ctaText)}</a>
            </div>
            <p style="margin:25px 0 0 0; font-size:12px; color:#94a3b8;">Si el botón no funciona, copia este enlace en tu navegador:<br>${esc(opts.ctaUrl)}</p>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:20px; background-color:#020617; border-top:1px solid #1e293b; font-size:12px; color:#94a3b8;">
            <p style="margin:0 0 8px 0; font-style:italic;">“The Ultimate Spin, The Sharpest Odds.”</p>
            <p style="margin:0;">+18 | Juega con responsabilidad | KickSpin Entertainment</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = `${opts.title}\n\n${opts.paragraphs.join("\n\n")}\n\n${opts.ctaText}: ${opts.ctaUrl}\n\n+18 | Juega con responsabilidad | KickSpin Entertainment`;
  return { html, text };
}
