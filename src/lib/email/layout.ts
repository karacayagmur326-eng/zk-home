import "server-only"

import type { EmailBrandSettings } from "./brand-settings"

export function escapeEmailHtml(value: unknown) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;")
}

export type EmailInfoRow = {
  label: string
  value: string
  highlight?: boolean
}

export type BrandedEmailOptions = {
  brand: EmailBrandSettings
  category: string
  title: string
  preheader?: string
  greeting?: string
  intro?: string
  rows?: EmailInfoRow[]
  extraHtml?: string
  cta?: {
    label: string
    href: string
  }
  note?: string
  showSignoff?: boolean
  isAdmin?: boolean
}

export function renderEmailInfoTable(rows: EmailInfoRow[]) {
  const validRows = rows.filter((row) => row.value !== "")
  if (!validRows.length) return ""

  const renderedRows = validRows
    .map((row, idx) => {
      const border = idx === validRows.length - 1 ? "none" : "1px solid #EFE7E1"
      return `
        <tr>
          <td style="padding:12px 16px;border-bottom:${border};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:13px;font-weight:600;color:#7A6A65;width:40%;vertical-align:top;">
            ${escapeEmailHtml(row.label)}
          </td>
          <td style="padding:12px 16px;border-bottom:${border};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:14px;font-weight:${row.highlight ? "700" : "500"};color:${row.highlight ? "#2C2220" : "#3E3230"};text-align:right;vertical-align:top;word-break:break-word;">
            ${escapeEmailHtml(row.value)}
          </td>
        </tr>
      `
    })
    .join("")

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0;background-color:#FAF7F5;border:1px solid #ECE2DC;border-radius:12px;border-collapse:separate;">
      ${renderedRows}
    </table>
  `
}

export function renderEmailMessageBox(
  label: string,
  content: string,
  accentColor?: string,
  muted = false
) {
  const bg = muted ? "#FAF7F5" : "#FFFFFF"
  const border = muted ? "1px solid #ECE2DC" : "1px solid #E8DDD6"
  const leftBorder = accentColor ? `border-left:4px solid ${escapeEmailHtml(accentColor)};` : ""
  const textColor = muted ? "#6E5F5B" : "#2C2220"

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:16px 0;background-color:${bg};border:${border};${leftBorder}border-radius:10px;border-collapse:separate;">
      <tr>
        <td style="padding:16px 20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${accentColor ? escapeEmailHtml(accentColor) : "#8C7B75"};margin:0 0 8px 0;">
            ${escapeEmailHtml(label)}
          </div>
          <div style="font-size:14px;line-height:1.7;color:${textColor};white-space:pre-wrap;word-break:break-word;">${escapeEmailHtml(content)}</div>
        </td>
      </tr>
    </table>
  `
}

export function renderEmailButton(label: string, href: string, primaryColor: string) {
  if (!/^https?:\/\//i.test(href)) return ""
  const safeColor = /^#[0-9a-f]{3,6}$/i.test(primaryColor) ? primaryColor : "#B47474"
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 18px 0;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td align="center" bgcolor="${safeColor}" style="border-radius:8px;">
                <a href="${escapeEmailHtml(href)}" target="_blank" style="display:inline-block;padding:13px 30px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:14px;font-weight:700;letter-spacing:0.02em;color:#FFFFFF;text-decoration:none;border-radius:8px;">
                  ${escapeEmailHtml(label)}
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `
}

export function renderBrandedEmail(options: BrandedEmailOptions): string {
  const {
    brand,
    category,
    title,
    preheader,
    greeting,
    intro,
    rows,
    extraHtml,
    cta,
    note,
    showSignoff = true,
    isAdmin = false,
  } = options

  const accent = /^#[0-9a-f]{3,6}$/i.test(brand.primaryColor) ? brand.primaryColor : "#C98484"
  const buttonColor = accent.toLowerCase() === "#c98484" ? "#A95E5E" : accent
  const baseUrl = brand.websiteUrl.replace(/\/$/, "")
  const safeBrand = escapeEmailHtml(brand.brandName || "ZK Home")
  const safeCompany = escapeEmailHtml(brand.companyName || brand.brandName || "ZK Home")
  const safeEmail = escapeEmailHtml(brand.contactEmail || "info@zk-home.com")
  const year = new Date().getFullYear()

  const preheaderHtml = preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#F6F2EE;opacity:0;">${escapeEmailHtml(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>`
    : ""

  const infoTableHtml = rows?.length ? renderEmailInfoTable(rows) : ""
  const ctaHtml = cta ? renderEmailButton(cta.label, cta.href, buttonColor) : ""

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeEmailHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F6F2EE;-webkit-font-smoothing:antialiased;">
  ${preheaderHtml}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F6F2EE;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="640" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;width:100%;background-color:#FFFFFF;border:1px solid #EAE0D8;border-radius:16px;overflow:hidden;border-collapse:separate;">
          <!-- Top Rose Accent Bar -->
          <tr>
            <td style="height:5px;background-color:${accent};font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Brand Header -->
          <tr>
            <td align="center" style="padding:28px 32px 22px 32px;background-color:#FFFFFF;border-bottom:1px solid #F0E7E1;">
              <a href="${escapeEmailHtml(baseUrl)}" target="_blank" style="display:inline-block;text-decoration:none;">
                <img src="${escapeEmailHtml(brand.logoUrl)}" alt="${safeBrand}" height="42" style="display:block;height:42px;width:auto;max-width:220px;margin:0 auto;border:0;outline:none;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:600;letter-spacing:2px;color:#A95E5E;" />
              </a>
              <div style="margin-top:8px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:10px;font-weight:600;letter-spacing:0.22em;text-transform:uppercase;color:#9B867E;">
                EV DEKORASYONU &middot; SOFRA &middot; EV TEKSTİLİ
              </div>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:34px 36px 28px 36px;background-color:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
              <!-- Category Pill -->
              <div style="margin:0 0 12px 0;">
                <span style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#FBF2F2;border:1px solid #F0D9D9;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#A95E5E;">
                  ${escapeEmailHtml(category)}
                </span>
              </div>

              <!-- Title -->
              <h1 style="margin:0 0 18px 0;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:600;line-height:1.3;color:#2C2220;letter-spacing:-0.01em;">
                ${escapeEmailHtml(title)}
              </h1>

              ${greeting ? `<p style="margin:0 0 12px 0;font-size:15px;line-height:1.65;color:#2C2220;font-weight:600;">${escapeEmailHtml(greeting)}</p>` : ""}

              ${intro ? `<p style="margin:0 0 14px 0;font-size:14.5px;line-height:1.72;color:#554844;">${intro}</p>` : ""}

              ${infoTableHtml}

              ${extraHtml || ""}

              ${ctaHtml}

              ${note ? `<p style="margin:14px 0 0 0;font-size:13px;line-height:1.65;color:#7F706B;">${note}</p>` : ""}

              ${showSignoff ? `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;border-top:1px solid #F0E7E1;">
                <tr>
                  <td style="padding-top:18px;font-size:14px;line-height:1.65;color:#554844;">
                    Saygılarımızla,<br />
                    <strong style="color:#2C2220;">${safeBrand} Müşteri Deneyimi Ekibi</strong>
                  </td>
                </tr>
              </table>
              ` : ""}
            </td>
          </tr>

          ${!isAdmin ? `
          <!-- Support Strip -->
          <tr>
            <td style="padding:16px 36px;background-color:#FAF7F5;border-top:1px solid #F0E7E1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:12.5px;line-height:1.6;color:#7A6A65;text-align:center;">
              Sorularınız mı var? Bu e-postayı doğrudan yanıtlayabilir veya
              <a href="mailto:${safeEmail}" style="color:#A95E5E;font-weight:600;text-decoration:underline;">${safeEmail}</a>
              adresinden bize ulaşabilirsiniz.
            </td>
          </tr>
          ` : ""}

          <!-- Corporate Footer -->
          <tr>
            <td align="center" style="padding:24px 32px;background-color:#332927;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:12px;line-height:1.7;color:#E7DDD8;">
              <div style="font-family:Georgia,'Times New Roman',serif;font-size:15px;font-weight:600;letter-spacing:0.14em;color:#FFFFFF;text-transform:uppercase;">
                ${safeBrand}
              </div>
              <div style="margin-top:4px;font-size:12px;color:#D6C7C0;">
                Evinize İyi Gelen Dokunuşlar
              </div>
              <div style="margin-top:14px;font-size:12px;">
                <a href="${escapeEmailHtml(baseUrl)}" target="_blank" style="color:#E7B8B8;text-decoration:none;font-weight:600;">Mağaza</a>
                <span style="color:#7A6A65;padding:0 8px;">&middot;</span>
                <a href="${escapeEmailHtml(`${baseUrl}/siparis-takibi`)}" target="_blank" style="color:#E7B8B8;text-decoration:none;font-weight:600;">Sipariş Takibi</a>
                <span style="color:#7A6A65;padding:0 8px;">&middot;</span>
                <a href="${escapeEmailHtml(`${baseUrl}/iletisim`)}" target="_blank" style="color:#E7B8B8;text-decoration:none;font-weight:600;">İletişim</a>
              </div>
              <div style="margin-top:14px;font-size:11px;color:#B5A49D;">
                &copy; ${year} ${safeCompany}. Tüm hakları saklıdır.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}
