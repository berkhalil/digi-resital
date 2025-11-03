import nodemailer from "nodemailer"

const host = process.env.SMTP_HOST ?? "smtp.gmail.com"
const port = Number(process.env.SMTP_PORT ?? 587)
const user = process.env.SMTP_USER
const pass = process.env.SMTP_PASS
const secure = process.env.SMTP_SECURE === 'true'
const appUrl =
  process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? 'http://localhost:3000'
const logoUrl = `${appUrl.replace(/\/$/, '')}/resital-pozitif-gayrimenkul-logo.png`

if (!user || !pass) {
  console.warn('SMTP credentials are missing. Email notifications are disabled.')
}

export const transporter = nodemailer.createTransport({
  host,
  port,
  secure,
  auth: user && pass ? { user, pass } : undefined,
})

export type SignatureEmailPayload = {
  to: string
  customerName?: string | null
  documentTitle: string
  signatureLink: string
}

export type SignedDocumentEmailPayload = {
  to: string
  customerName?: string | null
  documentTitle: string
  signedAt?: string | null
  downloadUrl?: string | null
  attachment?: {
    filename: string
    content: Buffer
  }
}

export async function sendSignatureEmail({
  to,
  customerName,
  documentTitle,
  signatureLink,
}: SignatureEmailPayload) {
  if (!user || !pass) {
    return
  }

  const subject = `Resital Pozitif Gayrimenkul: Dijital imza davetiniz (${documentTitle})`
  const greeting = customerName ? `Merhaba ${customerName},` : 'Merhaba,'

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6;">
      <div style="text-align: center; margin-bottom: 16px;">
        <img src="${logoUrl}" alt="Resital Pozitif Gayrimenkul" style="max-width: 200px;" />
      </div>
      <p>${greeting}</p>
      <p>Resital Pozitif Gayrimenkul tarafından size bir sözleşme gönderildi. İmzalamak için aşağıdaki bağlantıyı kullanabilirsiniz:</p>
      <p><a href="${signatureLink}" style="display: inline-block; padding: 10px 16px; background: #6d28d9; color: #fff; text-decoration: none; border-radius: 8px;">Sözleşmeyi İmzala</a></p>
      <p>Bağlantı 24 saat boyunca geçerlidir. Yardıma ihtiyacınız olursa bizimle iletişime geçebilirsiniz.</p>
      <p>İyi günler dileriz,<br/>Resital Pozitif Gayrimenkul</p>
    </div>
  `

  await transporter.sendMail({
    from: `"Resital Pozitif Gayrimenkul" <${user}>`,
    to,
    subject,
    html,
  })
}

export async function sendSignedDocumentEmail({
  to,
  customerName,
  documentTitle,
  signedAt,
  downloadUrl,
  attachment,
}: SignedDocumentEmailPayload) {
  if (!user || !pass) {
    return
  }

  const subject = `Resital Pozitif Gayrimenkul: Imzali sozlesmeniz hazir (${documentTitle})`
  const greeting = customerName ? `Merhaba ${customerName},` : 'Merhaba,'
  const signedAtText = signedAt
    ? new Date(signedAt).toLocaleString('tr-TR')
    : new Date().toLocaleString('tr-TR')

  const downloadHtml = downloadUrl
    ? `
      <p>Imzali PDF kopyasini asagidaki baglanti uzerinden 24 saat icinde indirebilirsiniz:</p>
      <p><a href="${downloadUrl}" style="display: inline-block; padding: 10px 16px; background: #6d28d9; color: #fff; text-decoration: none; border-radius: 8px;">Imzali sozlesmeyi indir</a></p>
    `
    : ''

  const attachmentNote = attachment
    ? '<p>Bu e-postaya imzali PDF dosyasinin bir kopyasi eklenmistir.</p>'
    : downloadUrl
      ? '<p>Imzali dosyaya erismek icin baglantiya tiklayabilirsiniz.</p>'
      : '<p>Imzali dosyayi iletisim yetkilinizden talep edebilirsiniz.</p>'

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6;">
      <div style="text-align: center; margin-bottom: 16px;">
        <img src="${logoUrl}" alt="Resital Pozitif Gayrimenkul" style="max-width: 200px;" />
      </div>
      <p>${greeting}</p>
      <p>${signedAtText} tarihinde imza isleminiz basariyla tamamlandi.</p>
      ${attachmentNote}
      ${downloadHtml}
      <p>Herhangi bir sorunuz olursa bizimle iletisim kurabilirsiniz.</p>
      <p>Saygilarimizla,<br/>Resital Pozitif Gayrimenkul</p>
    </div>
  `

  await transporter.sendMail({
    from: `"Resital Pozitif Gayrimenkul" <${user}>`,
    to,
    subject,
    html,
    attachments: attachment
      ? [
          {
            filename: attachment.filename,
            content: attachment.content,
            contentType: 'application/pdf',
          },
        ]
      : undefined,
  })
}
