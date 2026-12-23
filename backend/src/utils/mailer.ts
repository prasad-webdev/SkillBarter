import nodemailer from 'nodemailer'

interface EmailPayload {
  to: string
  subject: string
  html: string
  text: string
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

async function sendViaBrevo({ to, subject, html, text }: EmailPayload): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY
  if (!apiKey) return false

  const senderEmail = process.env.EMAIL_FROM || process.env.SMTP_USER || 'no-reply@skillbarter.app'
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)

  try {
    const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'SkillBarter', email: senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
      signal: controller.signal,
    })
    if (!resp.ok) {
      const errBody = await resp.text().catch(() => '')
      console.error(`⚠️ Brevo API error (${resp.status}) sending to ${to}:`, errBody)
      return false
    }
    console.log(`📧 Email sent via Brevo HTTPS API to ${to}: ${subject}`)
    return true
  } catch (err) {
    console.error(`⚠️ Brevo send failed to ${to}:`, err)
    return false
  } finally {
    clearTimeout(timer)
  }
}

async function sendViaWebhook({ to, subject, html, text }: EmailPayload): Promise<boolean> {
  const webhookUrl = process.env.EMAIL_WEBHOOK_URL
  if (!webhookUrl) return false

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10000)

  try {
    const resp = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: process.env.EMAIL_WEBHOOK_SECRET || '',
        to,
        subject,
        text,
        html,
      }),
      redirect: 'follow',
      signal: controller.signal,
    })
    const bodyText = await resp.text().catch(() => '')
    if (!resp.ok) {
      console.error(`⚠️ Email webhook error (${resp.status}) sending to ${to}:`, bodyText)
      return false
    }
    try {
      const parsed = JSON.parse(bodyText)
      if (parsed.ok === false) {
        console.error(`⚠️ Email webhook rejected send to ${to}:`, parsed.error || bodyText)
        return false
      }
    } catch {
      // Non-JSON 200 OK response is fine
    }
    console.log(`📧 Email sent via HTTPS webhook to ${to}: ${subject}`)
    return true
  } catch (err) {
    console.error(`⚠️ Email webhook failed to ${to}:`, err)
    return false
  } finally {
    clearTimeout(timer)
  }
}

export async function sendEmail({ to, subject, html, text }: EmailPayload): Promise<boolean> {
  // 1. HTTPS transports (work on Render Free tier where outbound SMTP 465/587 is blocked)
  if (process.env.BREVO_API_KEY) {
    return sendViaBrevo({ to, subject, html, text })
  }
  if (process.env.EMAIL_WEBHOOK_URL) {
    return sendViaWebhook({ to, subject, html, text })
  }

  // 2. Direct Gmail SMTP (works locally and on non-restricted servers)
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS

  if (!user || !pass) {
    console.log(
      `📧 [Email Preview - configure BREVO_API_KEY, EMAIL_WEBHOOK_URL, or SMTP_USER/SMTP_PASS]\nTo: ${to}\nSubject: ${subject}\n${text}`
    )
    return false
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
      connectionTimeout: 4000,
      greetingTimeout: 4000,
      socketTimeout: 5000,
    })

    let timer: NodeJS.Timeout | undefined
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('SMTP timeout after 6000ms')), 6000)
    })

    try {
      await Promise.race([
        transporter.sendMail({
          from: `"SkillBarter" <${user}>`,
          to,
          subject,
          text,
          html,
        }),
        timeoutPromise,
      ])
    } finally {
      if (timer) clearTimeout(timer)
    }

    console.log(`📧 Email sent via SMTP to ${to}: ${subject}`)
    return true
  } catch (err) {
    console.error(`⚠️ Email send failed to ${to}:`, err)
    return false
  }
}
