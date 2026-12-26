import nodemailer from "nodemailer"
import { getEmailBrandSettings } from "./brand-settings"
import { renderBrandedEmail, renderEmailMessageBox } from "./layout"
import { query } from "@lib/admin/db"
import { decryptSettings } from "@lib/security/encrypted-settings"

function smtpConnectionOptions(settings: { host: string; port?: string | number; secure?: boolean }) {
  const port = Number(settings.port || 587)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Geçerli bir SMTP portu girin.")
  }
  const secure = port === 465 || settings.secure === true
  return {
    host: settings.host,
    port,
    secure,
    requireTLS: false,
    tls: { rejectUnauthorized: false },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 30000,
  }
}

async function smtpTransport() {
  const rows = await query<{ value: any }>(
    `SELECT value FROM store_settings WHERE key='smtp_settings' LIMIT 1`
  )
  const settings = rows[0]?.value
  if (!settings?.host) return null
  const password =
    decryptSettings(settings.encrypted_pass).pass || settings.pass || ""
  const transporter = nodemailer.createTransport({
    ...smtpConnectionOptions(settings),
    auth: settings.user
      ? {
          user: settings.user,
          pass: password,
        }
      : undefined,
  })
  return { transporter, settings }
}

export async function sendSmtpEmail(input: {
  to: string
  subject: string
  html: string
  replyTo?: string
  bcc?: string | string[]
  messageId?: string
}) {
  const configured = await smtpTransport()
  if (!configured) {
    return { sent: false, configured: false }
  }
  const brand = await getEmailBrandSettings()
  const receipt = await configured.transporter.sendMail({
    from: { name: brand.brandName, address:
      configured.settings.from_email ||
      configured.settings.user ||
      "" },
    to: input.to,
    subject: input.subject,
    html: input.html,
    ...(input.messageId ? { messageId: input.messageId } : {}),
    ...(input.replyTo ? { replyTo: input.replyTo } : {}),
    ...(input.bcc ? { bcc: input.bcc } : {}),
  })
  return { sent: true, configured: true, receipt: {
    messageId: receipt.messageId,
    response: receipt.response,
    accepted: receipt.accepted.map(String),
    rejected: receipt.rejected.map(String),
  } }
}

export async function sendContactNotificationEmail(data: {
  name: string
  email: string
  phone?: string
  subject?: string
  order_no?: string
  message: string
}) {
  try {
    const configured = await smtpTransport()
    if (!configured?.settings.enable_notifications || !configured.settings.recipient_email) {
      return { sent: false, reason: "SMTP bildirimleri kapalı veya eksik alıcı e-postası." }
    }
    const { transporter, settings } = configured
    const brand = await getEmailBrandSettings()

    const htmlContent = renderBrandedEmail({
      brand,
      category: "İletişim Formu",
      title: "Yeni iletişim formu mesajı",
      preheader: `${data.name} tarafından yeni bir iletişim mesajı gönderildi.`,
      intro: "Web sitenizdeki iletişim formu üzerinden yeni bir müşteri mesajı alındı.",
      rows: [
        { label: "Gönderen", value: data.name, highlight: true },
        { label: "E-posta", value: data.email },
        { label: "Telefon", value: data.phone || "Belirtilmedi" },
        { label: "Konu", value: data.subject || "Genel İletişim" },
        ...(data.order_no ? [{ label: "Sipariş No", value: data.order_no, highlight: true }] : []),
      ],
      extraHtml: renderEmailMessageBox("Müşteri Mesajı", data.message, brand.primaryColor),
      cta: {
        label: "Admin Panelinde Görüntüle",
        href: `${brand.websiteUrl.replace(/\/$/, "")}/admin/iletisim`,
      },
      note: "Bu bildirim iletişim formu üzerinden otomatik olarak oluşturulmuştur.",
      showSignoff: false,
      isAdmin: true,
    })

    await transporter.sendMail({
      from: { name: brand.brandName, address: settings.from_email || settings.user || "" },
      to: settings.recipient_email,
      subject: `[İletişim Formu] ${data.subject || 'Yeni Mesaj'} - ${data.name}`,
      html: htmlContent,
    })

    return { sent: true }
  } catch (error: any) {
    console.error("SMTP Mail Error:", error)
    return { sent: false, error: error.message }
  }
}

export async function testSmtpConnection(settings: any) {
  try {
    const transporter = nodemailer.createTransport({
      ...smtpConnectionOptions(settings),
      auth: settings.user ? {
        user: settings.user,
        pass: settings.pass || "",
      } : undefined,
    })

    await transporter.verify()
    return { ok: true }
  } catch (error: any) {
    return { ok: false, error: error.message }
  }
}
