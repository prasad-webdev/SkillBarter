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

export async function sendEmail({ to, subject, html, text }: EmailPayload): Promise<boolean> {
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS

  if (!user || !pass) {
    console.log(`📧 [Email Preview - configure SMTP_USER & SMTP_PASS in .env for live delivery]\nTo: ${to}\nSubject: ${subject}\n${text}`)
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

    console.log(`📧 Email sent to ${to}: ${subject}`)
    return true
  } catch (err) {
    console.error(`⚠️ Email send failed to ${to}:`, err)
    return false
  }
}
