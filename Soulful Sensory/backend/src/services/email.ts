import nodemailer from 'nodemailer';

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (transporter) return transporter;
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  transporter = nodemailer.createTransport({
    host,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
  return transporter;
}

export async function sendCodeEmail(
  to: string,
  codes: string[],
  subject = 'Your Soulful Sensory Lab Access Code(s)'
): Promise<boolean> {
  const trans = getTransporter();
  if (!trans) {
    console.log('[Email] SMTP not configured. Would send:', { to, codes });
    return false;
  }

  const html = `
    <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
      <h2 style="color: #2d7a6e;">Soulful Sensory Lab</h2>
      <p>Your access code(s):</p>
      <ul style="list-style: none; padding: 0;">
        ${codes.map((c) => `<li style="font-size: 18px; font-weight: bold; margin: 8px 0;">${c}</li>`).join('')}
      </ul>
      <p>Use these codes at <a href="${process.env.FRONTEND_URL}">${process.env.FRONTEND_URL}</a> to take your sensory profile questionnaire.</p>
      <p style="color: #666; font-size: 12px;">Soulful Sensory Lab - Sensory Profiling Platform</p>
    </div>
  `;

  try {
    await trans.sendMail({
      from: process.env.SMTP_FROM || 'noreply@soulfulsensory.com',
      to,
      subject,
      html,
    });
    return true;
  } catch (err) {
    console.error('[Email] Send failed:', err);
    return false;
  }
}
