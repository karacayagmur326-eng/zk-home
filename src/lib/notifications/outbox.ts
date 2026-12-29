import "server-only"

import { query } from "@lib/admin/db"
import { sendSmtpEmail } from "@lib/email/smtp"
import {
  EmailBrandSettings,
  getEmailBrandSettings,
} from "@lib/email/brand-settings"
import {
  escapeEmailHtml,
  renderBrandedEmail,
  renderEmailMessageBox,
} from "@lib/email/layout"
import { formatOrderCode } from "@lib/util/order-code"

type OutboxRow = {
  id: string
  type: string
  recipient: string
  subject: string
  payload: Record<string, unknown>
  attempts: number
  created_at?: string | Date
}

type OutboxProcessResult = {
  processed: number
  sent: number
  configured: boolean
}

const EMAIL_PROVIDER_NOT_CONFIGURED = "E-posta sağlayıcısı yapılandırılmamış."
const ADMIN_COPY_TYPES = new Set([
  "order_created",
  "order_cancelled",
  "order_status_updated",
  "order_shipped",
  "order_local_delivery",
  "order_delivered",
  "invoice_issued",
])

function emailHtml(row: OutboxRow, brand: EmailBrandSettings) {
  const baseUrl = brand.websiteUrl.replace(/\/$/, "")
  const safeBrand = escapeEmailHtml(brand.brandName)
  const orderDate = (row.payload.order_created_at as string | Date | undefined) || row.created_at
  const orderCode = formatOrderCode(row.payload.order_code || row.payload.order_id, orderDate)

  if (row.type === "email_verification") {
    const verificationUrl = String(row.payload.verification_url || "")
    const validLink = /^https?:\/\//i.test(verificationUrl)
    return renderBrandedEmail({
      brand,
      category: "Üyelik Doğrulama",
      title: "E-Posta Adresinizi Doğrulayın",
      preheader: `${brand.brandName} üyeliğinizi etkinleştirmek için e-posta adresinizi doğrulayın.`,
      greeting: "Değerli Müşterimiz,",
      intro: `${safeBrand} ailesine hoş geldiniz. Hesabınızı güvenle etkinleştirmek ve siparişlerinizi kolayca takip edebilmek için aşağıdaki butona tıklayarak e-posta adresinizi doğrulayabilirsiniz.`,
      cta: validLink ? { label: "E-Posta Adresimi Doğrula", href: verificationUrl } : undefined,
      note: "Bu doğrulama bağlantısı güvenlik nedeniyle 24 saat boyunca geçerlidir. Eğer bu kaydı siz oluşturmadıysanız bu e-postayı güvenle yok sayabilirsiniz.",
    })
  }

  if (row.type === "password_reset") {
    const resetUrl = String(row.payload.reset_url || "")
    const validLink = /^https?:\/\//i.test(resetUrl)
    return renderBrandedEmail({
      brand,
      category: "Hesap Güvenliği",
      title: "Şifre Yenileme Talebiniz",
      preheader: `${brand.brandName} hesabınız için şifre sıfırlama bağlantınız hazır.`,
      greeting: "Değerli Müşterimiz,",
      intro: `${safeBrand} hesabınız için bir şifre yenileme talebi aldık. Yeni şifrenizi belirlemek için aşağıdaki bağlantıyı kullanabilirsiniz.`,
      cta: validLink ? { label: "Şifremi Yenile", href: resetUrl } : undefined,
      note: "Bu bağlantı güvenlik amacıyla 30 dakika geçerlidir. Talebi siz oluşturmadıysanız herhangi bir işlem yapmanıza gerek yoktur; mevcut şifreniz güvenle korunmaya devam eder.",
    })
  }

  if (row.type === "account_welcome") {
    const firstName = String(row.payload.first_name || "").trim()
    return renderBrandedEmail({
      brand,
      category: "Hoş Geldiniz",
      title: firstName ? `Aramıza Hoş Geldiniz, ${firstName}` : "Aramıza Hoş Geldiniz",
      preheader: `${brand.brandName} hesabınız başarıyla doğrulandı.`,
      greeting: firstName ? `Merhaba ${firstName},` : "Değerli Müşterimiz,",
      intro: `${safeBrand} hesabınız başarıyla doğrulandı. Ev dekorasyonu, sofra ve ev tekstili koleksiyonlarımızı keşfedebilir; hesabınız üzerinden siparişlerinizi, favorilerinizi ve teslimat adreslerinizi kolayca yönetebilirsiniz.`,
      cta: { label: "Koleksiyonları Keşfet", href: baseUrl },
    })
  }

  if (row.type === "password_changed") {
    return renderBrandedEmail({
      brand,
      category: "Hesap Güvenliği",
      title: "Hesap Şifreniz Güncellendi",
      preheader: `${brand.brandName} hesabınızın şifresi başarıyla değiştirildi.`,
      greeting: "Değerli Müşterimiz,",
      intro: `${safeBrand} hesabınızın şifresi başarıyla güncellendi. Hesabınıza yeni şifrenizle güvenle giriş yapabilirsiniz.`,
      cta: { label: "Hesabıma Git", href: `${baseUrl}/hesabim` },
      note: "Bu değişikliği siz gerçekleştirmediyseniz lütfen vakit kaybetmeden Müşteri Deneyimi Ekibimizle iletişime geçin.",
    })
  }

  if (row.type === "order_created") {
    const paid = row.payload.payment_status === "paid"
    const total = new Intl.NumberFormat("tr-TR", {
      style: "currency",
      currency: "TRY",
    }).format(Number(row.payload.total || 0) / 100)

    return renderBrandedEmail({
      brand,
      category: "Sipariş Onayı",
      title: "Siparişiniz Başarıyla Alındı",
      preheader: `${orderCode} numaralı siparişiniz alındı. Hazırlık sürecini e-posta ile paylaşacağız.`,
      greeting: "Değerli Müşterimiz,",
      intro: `${safeBrand}’u tercih ettiğiniz için teşekkür ederiz. <strong>${escapeEmailHtml(orderCode)}</strong> numaralı siparişiniz başarıyla oluşturulmuştur. ${paid ? "Ödemeniz onaylanmış olup siparişiniz ekibimiz tarafından özenle hazırlanacaktır." : "Siparişinizin hazırlık ve teslimat sürecindeki tüm gelişmeleri sizinle e-posta üzerinden paylaşacağız."}`,
      rows: [
        { label: "Sipariş Numarası", value: orderCode, highlight: true, mono: true },
        { label: "Sipariş Tutarı", value: total, highlight: true },
        {
          label: "Ödeme Durumu",
          value: paid ? "Ödeme Onaylandı" : "İşleme Alındı",
        },
        { label: "Sipariş Durumu", value: "Hazırlanıyor" },
      ],
      cta: { label: "Siparişimi Görüntüle", href: `${baseUrl}/hesabim/siparislerim` },
      note: "Siparişinizle ilgili her türlü soru ve talebiniz için bu e-postayı yanıtlayabilir veya hesabınızdaki Mesajlarım bölümünden bize ulaşabilirsiniz.",
    })
  }

  if (row.type === "order_local_delivery") {
    const deliveryWindow = String(row.payload.delivery_window || "")
    return renderBrandedEmail({
      brand,
      category: "Özel Teslimat Planı",
      title: `${brand.brandName} Teslimatınız Planlandı`,
      preheader: `${orderCode} numaralı siparişiniz ${brand.brandName} teslimat ekibi tarafından ulaştırılacaktır.`,
      greeting: "Değerli Müşterimiz,",
      intro: `<strong>${escapeEmailHtml(orderCode)}</strong> numaralı siparişiniz özenle hazırlanmış olup, <strong>${escapeEmailHtml(deliveryWindow)}</strong> ${safeBrand} teslimat ekibi tarafından teslimat adresinize bizzat ulaştırılacaktır.`,
      rows: [
        { label: "Sipariş Numarası", value: orderCode, highlight: true, mono: true },
        { label: "Teslimat Yöntemi", value: `${brand.brandName} Özel Teslimat Ekibi` },
        ...(deliveryWindow ? [{ label: "Planlanan Teslimat", value: deliveryWindow, highlight: true }] : []),
      ],
      cta: { label: "Siparişimi Görüntüle", href: `${baseUrl}/hesabim/siparislerim` },
      note: `Teslimatınız ${safeBrand} ekibi tarafından bizzat gerçekleştirileceği için ayrıca bir kargo takip numarası bulunmamaktadır. Belirtilen zaman aralığında adresinizde bulunmanızı rica eder, adres değişikliği veya özel talepleriniz için bu e-postayı yanıtlamanızı bekleriz.`,
    })
  }

  if (row.type === "order_shipped") {
    const carrier = String(row.payload.carrier || "").trim()
    const trackingNumber = String(row.payload.tracking_number || "").trim()
    const trackingUrl = String(row.payload.tracking_url || "").trim()
    const hasTrackingUrl = /^https?:\/\//i.test(trackingUrl)

    return renderBrandedEmail({
      brand,
      category: "Kargo Bildirimi",
      title: "Siparişiniz Kargoya Verildi",
      preheader: `${orderCode} numaralı siparişiniz ${carrier || "kargo firması"} ile yola çıktı.`,
      greeting: "Değerli Müşterimiz,",
      intro: `<strong>${escapeEmailHtml(orderCode)}</strong> numaralı siparişiniz özenle paketlenerek ${carrier ? `<strong>${escapeEmailHtml(carrier)}</strong> firmasına` : "kargo firmasına"} teslim edilmiştir. Paketiniz en kısa sürede teslimat adresinize ulaştırılacaktır.`,
      rows: [
        { label: "Sipariş Numarası", value: orderCode, highlight: true, mono: true },
        { label: "Kargo Firması", value: carrier || "—", highlight: Boolean(carrier) },
        {
          label: "Kargo Takip Numarası",
          value: trackingNumber || "—",
          highlight: Boolean(trackingNumber),
          mono: Boolean(trackingNumber),
        },
        { label: "Teslimat Durumu", value: "Kargoya Verildi / Yolda" },
      ],
      cta: hasTrackingUrl
        ? { label: "Kargonuzu Takip Edin", href: trackingUrl }
        : { label: "Siparişimi Takip Et", href: `${baseUrl}/siparis-takibi` },
      note: "Kargo takip hareketlerinin kargo firması sistemine yansıması teslimat sonrasında birkaç saat sürebilir. Paketiniz teslim edilirken dış ambalajda görünür bir hasar varsa kargo görevlisi ile tutanak düzenlemenizi rica ederiz.",
    })
  }

  if (row.type === "order_delivered") {
    return renderBrandedEmail({
      brand,
      category: "Teslimat Tamamlandı",
      title: "Siparişiniz Teslim Edildi",
      preheader: `${orderCode} numaralı siparişinizin teslimatı tamamlandı.`,
      greeting: "Değerli Müşterimiz,",
      intro: `<strong>${escapeEmailHtml(orderCode)}</strong> numaralı siparişinizin teslimatı başarıyla tamamlanmıştır. ${safeBrand}’u tercih ettiğiniz için teşekkür eder, ürünlerimizi güzel günlerde kullanmanızı dileriz.`,
      rows: [
        { label: "Sipariş Numarası", value: orderCode, highlight: true, mono: true },
        { label: "Teslimat Durumu", value: "Teslim Edildi", highlight: true },
      ],
      cta: { label: "Sipariş Detayını Görüntüle", href: `${baseUrl}/hesabim/siparislerim` },
      note: "Siparişinizle ilgili her türlü geri bildiriminiz veya destek talebiniz için bu e-postayı yanıtlayabilirsiniz.",
    })
  }

  if (row.type === "invoice_issued") {
    const invoiceNumber = String(row.payload.invoice_number || "").trim()
    const invoiceUrl = String(row.payload.invoice_url || "").trim()
    const hasInvoiceUrl = /^https?:\/\//i.test(invoiceUrl)

    return renderBrandedEmail({
      brand,
      category: "E-Fatura Bilgilendirmesi",
      title: "Siparişinize Ait E-Faturanız Hazır",
      preheader: `${orderCode} numaralı siparişinizin e-faturası oluşturuldu.`,
      greeting: "Değerli Müşterimiz,",
      intro: `<strong>${escapeEmailHtml(orderCode)}</strong> numaralı siparişinize ait e-fatura düzenlenmiştir. Aşağıdaki bağlantı üzerinden faturanızı görüntüleyebilir veya indirebilirsiniz.`,
      rows: [
        { label: "Sipariş Numarası", value: orderCode, highlight: true, mono: true },
        ...(invoiceNumber ? [{ label: "Fatura Numarası", value: invoiceNumber, highlight: true, mono: true }] : []),
        { label: "Belge Türü", value: "E-Fatura / E-Arşiv" },
      ],
      cta: hasInvoiceUrl
        ? { label: "Faturanızı Görüntüleyin", href: invoiceUrl }
        : { label: "Siparişlerime Git", href: `${baseUrl}/hesabim/siparislerim` },
    })
  }

  if (row.type === "order_details" || row.type === "new_order_admin") {
    const isAdminResend = row.type === "new_order_admin"
    return renderBrandedEmail({
      brand,
      category: isAdminResend ? "Sipariş Bildirimi" : "Sipariş Detayları",
      title: isAdminResend ? "Sipariş Bildirimi" : "Sipariş Detaylarınız",
      preheader: `${orderCode} numaralı siparişinizle ilgili detaylar.`,
      greeting: "Değerli Müşterimiz,",
      intro: `<strong>${escapeEmailHtml(orderCode)}</strong> numaralı siparişinizin tüm detaylarına ve güncel durumuna aşağıdaki bağlantı üzerinden ulaşabilirsiniz.`,
      rows: [{ label: "Sipariş Numarası", value: orderCode, highlight: true, mono: true }],
      cta: { label: "Siparişimi Görüntüle", href: `${baseUrl}/hesabim/siparislerim` },
    })
  }

  if (row.type === "product_question_received" || row.type === "product_question_answered") {
    const answered = row.type === "product_question_answered"
    const customerName = String(row.payload.name || "").trim()
    const productTitle = String(row.payload.product_title || "")
    const productHandle = String(row.payload.product_handle || "")
    const productUrl = productHandle
      ? `${baseUrl}/urunler/${encodeURIComponent(productHandle)}`
      : ""

    return renderBrandedEmail({
      brand,
      category: answered ? "Ürün Sorusu Yanıtı" : "Ürün Sorunuz Alındı",
      title: answered ? "Ürün Sorunuz Yanıtlandı" : "Ürün Sorunuzu Aldık",
      preheader: answered
        ? `${productTitle} hakkındaki sorunuz ekibimiz tarafından yanıtlandı.`
        : `${productTitle} hakkındaki sorunuz ekibimize ulaştı.`,
      greeting: customerName ? `Merhaba ${customerName},` : "Değerli Müşterimiz,",
      intro: answered
        ? `<strong>${escapeEmailHtml(productTitle)}</strong> hakkındaki sorunuz uzman ekibimiz tarafından yanıtlandı.`
        : `<strong>${escapeEmailHtml(productTitle)}</strong> hakkındaki sorunuz ekibimize ulaştı. En kısa sürede inceleyerek sizi bilgilendireceğiz.`,
      extraHtml:
        renderEmailMessageBox("Sorunuz", String(row.payload.message || ""), undefined, true) +
        (answered
          ? renderEmailMessageBox(
              `${brand.brandName} Yanıtı`,
              String(row.payload.answer || ""),
              brand.primaryColor
            )
          : ""),
      cta: productUrl ? { label: "Ürünü İncele", href: productUrl } : undefined,
    })
  }

  if (row.type === "contact_message_admin") {
    const orderNo = row.payload.order_no ? formatOrderCode(row.payload.order_no, orderDate) : ""
    return renderBrandedEmail({
      brand,
      category: "Yönetim Bildirimi",
      title: "Yeni İletişim Talebi",
      preheader: `${String(row.payload.name || "")} tarafından yeni bir iletişim talebi oluşturuldu.`,
      intro: "Mağaza iletişim kanalı üzerinden yeni bir müşteri talebi alındı.",
      rows: [
        { label: "Gönderen", value: String(row.payload.name || "Belirtilmedi"), highlight: true },
        { label: "E-posta", value: String(row.payload.email || "—") },
        { label: "Telefon", value: String(row.payload.phone || "Belirtilmedi") },
        { label: "Konu", value: String(row.payload.contact_subject || "Genel İletişim") },
        ...(orderNo ? [{ label: "Sipariş Numarası", value: orderNo, highlight: true, mono: true }] : []),
      ],
      extraHtml: renderEmailMessageBox(
        "Müşteri Mesajı",
        String(row.payload.message || ""),
        brand.primaryColor
      ),
      cta: { label: "Admin Panelinde Yanıtla", href: `${baseUrl}/admin/iletisim` },
      showSignoff: false,
      isAdmin: true,
    })
  }

  if (row.type === "customer_registered_admin") {
    return renderBrandedEmail({
      brand,
      category: "Yönetim Bildirimi",
      title: "Yeni Müşteri Kaydı",
      preheader: `${String(row.payload.email || "")} mağazanıza üye oldu.`,
      intro: "Mağazanızda yeni bir müşteri hesabı oluşturuldu.",
      rows: [
        { label: "Müşteri", value: String(row.payload.name || "Belirtilmedi"), highlight: true },
        { label: "E-posta", value: String(row.payload.email || "—") },
        { label: "Telefon", value: String(row.payload.phone || "Belirtilmedi") },
      ],
      cta: { label: "Kullanıcıları Görüntüle", href: `${baseUrl}/admin/kullanicilar` },
      showSignoff: false,
      isAdmin: true,
    })
  }

  if (row.type === "return_requested_admin") {
    return renderBrandedEmail({
      brand,
      category: "Yönetim Bildirimi",
      title: "Yeni İade Talebi",
      preheader: `${orderCode} numaralı sipariş için yeni iade talebi açıldı.`,
      intro: "Bir müşteri tarafından yeni iade talebi oluşturuldu.",
      rows: [
        { label: "Sipariş Numarası", value: orderCode || "—", highlight: true, mono: true },
        { label: "Müşteri E-postası", value: String(row.payload.email || "—") },
        { label: "İade Nedeni", value: String(row.payload.reason || "—") },
      ],
      extraHtml: row.payload.note
        ? renderEmailMessageBox("Müşteri Notu", String(row.payload.note), brand.primaryColor)
        : undefined,
      cta: { label: "İade Taleplerini İncele", href: `${baseUrl}/admin/iadeler` },
      showSignoff: false,
      isAdmin: true,
    })
  }

  if (row.type === "contact_message_received") {
    const customerName = String(row.payload.name || "").trim()
    const contactSubject = String(row.payload.contact_subject || "Genel İletişim")
    const orderNo = row.payload.order_no ? formatOrderCode(row.payload.order_no, orderDate) : ""
    return renderBrandedEmail({
      brand,
      category: "İletişim Talebiniz",
      title: row.payload.product_question_id ? "Sorunuzu Aldık" : "Mesajınızı Aldık",
      preheader: `“${contactSubject}” konulu talebiniz ekibimize ulaştı.`,
      greeting: customerName ? `Merhaba ${customerName},` : "Değerli Müşterimiz,",
      intro: `Bizimle iletişime geçtiğiniz için teşekkür ederiz. <strong>“${escapeEmailHtml(contactSubject)}”</strong> konulu talebiniz ekibimize ulaştı. En kısa sürede inceleyerek size dönüş yapacağız.`,
      rows: [
        { label: "Konu", value: contactSubject, highlight: true },
        ...(orderNo ? [{ label: "Sipariş Numarası", value: orderNo, highlight: true, mono: true }] : []),
      ],
      extraHtml: renderEmailMessageBox(
        "İlettiğiniz Mesaj",
        String(row.payload.message || ""),
        brand.primaryColor
      ),
    })
  }

  if (row.type === "contact_reply_customer" || row.type === "contact_reply_admin") {
    const initiatedByAdmin = Boolean(row.payload.initiated_by_admin)
    const customerName = String(row.payload.name || "").trim()
    const contactSubject = String(row.payload.contact_subject || "İletişim Talebi")
    const orderNo = row.payload.order_no ? formatOrderCode(row.payload.order_no, orderDate) : ""
    const messageId = row.payload.message_id ? String(row.payload.message_id) : ""
    const threadUrl = messageId
      ? `${baseUrl}/hesabim/mesajlarim?${row.payload.product_question_id ? "tab=questions&" : ""}talep=${encodeURIComponent(messageId)}`
      : ""

    return renderBrandedEmail({
      brand,
      category: "Müşteri Destek Ekibi",
      title: initiatedByAdmin ? `${brand.brandName}’dan Yeni Mesajınız Var` : "Talebiniz Yanıtlandı",
      preheader: `${brand.brandName} Müşteri Deneyimi Ekibi size bir yanıt gönderdi.`,
      greeting: customerName ? `Merhaba ${customerName},` : "Değerli Müşterimiz,",
      intro: initiatedByAdmin
        ? "Ekibimizin sizin için ilettiği mesajı aşağıda bulabilirsiniz."
        : "Bizimle iletişime geçtiğiniz için teşekkür ederiz. Ekibimizin yanıtını aşağıda bulabilirsiniz.",
      rows: [
        { label: "Konu", value: contactSubject, highlight: true },
        ...(orderNo ? [{ label: "Sipariş Numarası", value: orderNo, highlight: true, mono: true }] : []),
      ],
      extraHtml:
        renderEmailMessageBox(
          `${brand.brandName} Yanıtı`,
          String(row.payload.reply || ""),
          brand.primaryColor
        ) +
        (initiatedByAdmin || !row.payload.message
          ? ""
          : renderEmailMessageBox(
              "Gönderdiğiniz Mesaj",
              String(row.payload.message),
              undefined,
              true
            )),
      cta: threadUrl ? { label: "Yazışmayı Görüntüle ve Yanıtla", href: threadUrl } : undefined,
      note: "Başka bir konuda desteğe ihtiyaç duyarsanız bu e-postayı yanıtlayarak bize dilediğiniz zaman ulaşabilirsiniz.",
    })
  }

  if (row.type === "order_cancelled" || row.type === "order_status_updated") {
    const cancelled = row.type === "order_cancelled"
    const states: Record<string, string> = {
      awaiting_payment: "Ödeme bekleniyor",
      processing: "Sipariş hazırlanıyor",
      completed: "Sipariş tamamlandı",
      cancelled: "Sipariş iptal edildi",
      not_fulfilled: "Hazırlık bekleniyor",
      preparing: "Hazırlanıyor",
      delivery_scheduled: "Teslimat planlandı",
      shipped: "Kargoya verildi / Yolda",
      delivered: "Teslim edildi",
    }
    const payments: Record<string, string> = {
      paid: "Ödeme alındı",
      partially_refunded: "Kısmi iade onaylandı",
      refunded: "İade onaylandı",
      refund_pending: "İade işlemi sürüyor",
    }
    const paymentKey = String(row.payload.payment_status || "")
    const paymentText = payments[paymentKey] || ""
    const carrier = String(row.payload.carrier || "").trim()
    const trackingNumber = String(row.payload.tracking_number || "").trim()
    const trackingUrl = String(row.payload.tracking_url || "").trim()
    const hasTrackingUrl = /^https?:\/\//i.test(trackingUrl) && !cancelled
    const showShippingInfo = !cancelled && (Boolean(carrier) || Boolean(trackingNumber) || row.payload.fulfillment_status === "shipped")
    const refundNote = ["refunded", "partially_refunded"].includes(paymentKey)
      ? "İade tutarının kartınıza yansıma süresi bankanızın işlem politikalarına göre değişiklik gösterebilir."
      : undefined

    return renderBrandedEmail({
      brand,
      category: cancelled ? "Sipariş İptali" : "Sipariş Güncellemesi",
      title: cancelled ? "Siparişiniz İptal Edildi" : "Sipariş Durumunuz Güncellendi",
      preheader: `${orderCode} numaralı siparişinizle ilgili güncel bilgilendirme.`,
      greeting: "Değerli Müşterimiz,",
      intro: cancelled
        ? `<strong>${escapeEmailHtml(orderCode)}</strong> numaralı siparişiniz iptal edilmiştir. Varsa ödeme iadenizin güncel durumunu hesabınız üzerinden takip edebilirsiniz.`
        : `<strong>${escapeEmailHtml(orderCode)}</strong> numaralı siparişinizle ilgili yeni bir güncelleme bulunmaktadır.`,
      rows: [
        { label: "Sipariş Numarası", value: orderCode, highlight: true, mono: true },
        ...(!cancelled
          ? [
              {
                label: "Sipariş Durumu",
                value: states[String(row.payload.status)] || "Güncellendi",
                highlight: true,
              },
              {
                label: "Teslimat Durumu",
                value: states[String(row.payload.fulfillment_status)] || "Güncellendi",
              },
            ]
          : [{ label: "Sipariş Durumu", value: "İptal Edildi", highlight: true }]),
        ...(paymentText ? [{ label: "Ödeme Durumu", value: paymentText }] : []),
        ...(showShippingInfo
          ? [
              { label: "Kargo Firması", value: carrier || "—", highlight: Boolean(carrier) },
              {
                label: "Kargo Takip Numarası",
                value: trackingNumber || "—",
                highlight: Boolean(trackingNumber),
                mono: Boolean(trackingNumber),
              },
            ]
          : []),
      ],
      cta: hasTrackingUrl
        ? { label: "Teslimatı Takip Et", href: trackingUrl }
        : { label: "Siparişimi Görüntüle", href: `${baseUrl}/hesabim/siparislerim` },
      note: refundNote,
    })
  }

  return renderBrandedEmail({
    brand,
    category: "Bilgilendirme",
    title: row.subject || `${brand.brandName} Bilgilendirmesi`,
    greeting: "Değerli Müşterimiz,",
    intro: "Hesabınızdaki güncel bilgileri aşağıdaki bağlantı üzerinden görüntüleyebilirsiniz.",
    cta: { label: "Hesabıma Git", href: `${baseUrl}/hesabim` },
  })
}

export async function processNotificationOutbox(
  limit = 10,
  notificationIds?: string[],
): Promise<OutboxProcessResult> {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.TRANSACTIONAL_EMAIL_FROM
  const replyTo = process.env.TRANSACTIONAL_EMAIL_REPLY_TO
  const brand = await getEmailBrandSettings()
  const ids = notificationIds?.filter(Boolean) || []
  const scopedQuery = ids.length > 0
  const params: unknown[] = [Math.min(Math.max(limit, 1), 25)]
  if (scopedQuery) params.push(ids)

  const rows = await query<OutboxRow>(
    `SELECT id,type,recipient,subject,payload,attempts,created_at
     FROM notification_outbox
     WHERE status IN ('pending','failed') AND attempts < 5
       ${scopedQuery ? "AND id = ANY($2::text[])" : ""}
     ORDER BY created_at
     LIMIT $1`,
    params,
  )
  let sent = 0
  let configured = Boolean(apiKey && from)

  for (const row of rows) {
    const claimed = await query<{ id: string }>(
      `UPDATE notification_outbox
       SET status='processing',attempts=attempts+1,updated_at=NOW()
       WHERE id=$1 AND status IN ('pending','failed') AND attempts < 5
       RETURNING id`,
      [row.id]
    )
    if (!claimed[0]) continue
    try {
      const brandedSubject = row.subject.replace(/^(?:ZK HOME|ZK Home|Mağaza)(?=\s|$)/i, brand.brandName)
      const adminCopy =
        ADMIN_COPY_TYPES.has(row.type)
          ? brand.adminEmails.filter((email) => email !== row.recipient.toLowerCase())
          : []
      if (apiKey && from && !row.type.startsWith("contact_")) {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "Idempotency-Key": row.id,
            "User-Agent": "zkhome-store/1.0",
          },
          body: JSON.stringify({
            from,
            to: [row.recipient],
            subject: brandedSubject,
            html: emailHtml(row, brand),
            ...(adminCopy.length ? { bcc: adminCopy } : {}),
            ...(String(row.payload.reply_to || brand.replyTo || replyTo)
              ? { reply_to: String(row.payload.reply_to || brand.replyTo || replyTo) }
              : {}),
          }),
        })
        if (!response.ok) {
          throw new Error(`E-posta sağlayıcısı HTTP ${response.status}`)
        }
      } else {
        const result = await sendSmtpEmail({
          to: row.recipient,
          subject: brandedSubject,
          html: emailHtml(row, brand),
          messageId: `<${row.id}@zk-home.com>`,
          replyTo: String(row.payload.reply_to || brand.replyTo || replyTo || ""),
          bcc: adminCopy.length ? adminCopy : undefined,
        })
        if (!result.configured) {
          throw new Error(EMAIL_PROVIDER_NOT_CONFIGURED)
        }
        if (!result.receipt?.accepted.some(address => address.toLowerCase() === row.recipient.toLowerCase())) {
          throw new Error("Alıcı adresi SMTP sunucusu tarafından kabul edilmedi.")
        }
        await query(`UPDATE notification_outbox SET payload=payload || $2::jsonb WHERE id=$1`,
          [row.id, JSON.stringify({ delivery_receipt: result.receipt })])
        configured = true
      }
      await query(
        `UPDATE notification_outbox
         SET status='sent',sent_at=NOW(),last_error=NULL,updated_at=NOW()
         WHERE id=$1`,
        [row.id]
      )
      sent += 1
    } catch (error) {
      const message = error instanceof Error ? error.message : "Bilinmeyen hata"
      const providerMissing = message === EMAIL_PROVIDER_NOT_CONFIGURED
      await query(
        `UPDATE notification_outbox
         SET status=$2,
             attempts=CASE WHEN $2='pending' THEN GREATEST(attempts-1,0) ELSE attempts END,
             last_error=$3,
             updated_at=NOW()
         WHERE id=$1`,
        [row.id, providerMissing ? "pending" : "failed", message]
      )
    }
  }
  return {
    processed: rows.length,
    sent,
    configured,
  }
}
