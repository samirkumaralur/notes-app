import { Resend } from "resend";
import dotenv from "dotenv";
dotenv.config();

const apiKey = process.env.RESEND_API_KEY;
const fromAddress = process.env.EMAIL_FROM || "onboarding@resend.dev";
const appName = process.env.APP_NAME || "My Notes";

const resend = apiKey ? new Resend(apiKey) : null;

export async function sendPasswordResetEmail({ to, resetUrl }) {
  const subject = `${appName} — reset your password`;
  const html = passwordResetTemplate({ appName, resetUrl });
  const text = `Reset your ${appName} password: ${resetUrl}\n\nThis link expires in 1 hour. If you didn't request this, you can safely ignore this email.`;

  if (!resend) {
    console.warn(
      "[email] RESEND_API_KEY not set — logging reset link instead of sending."
    );
    console.log(`[email] To: ${to}\n[email] Reset link: ${resetUrl}`);
    return { ok: true, dev: true };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: fromAddress,
      to,
      subject,
      html,
      text,
    });
    if (error) {
      console.error("[email] Resend error:", error);
      return { ok: false, error };
    }
    return { ok: true, id: data?.id };
  } catch (e) {
    console.error("[email] send failed:", e);
    return { ok: false, error: e.message };
  }
}

function passwordResetTemplate({ appName, resetUrl }) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f5f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.06);">
            <tr>
              <td style="padding:32px 32px 8px;">
                <h1 style="margin:0;font-size:22px;color:#0f172a;font-weight:700;">${escapeHtml(appName)}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 24px;color:#334155;font-size:15px;line-height:1.55;">
                <p style="margin:0 0 16px;">We received a request to reset your password.</p>
                <p style="margin:0 0 24px;">Click the button below to choose a new one. This link is valid for <strong>1 hour</strong>.</p>
                <p style="margin:0 0 28px;text-align:center;">
                  <a href="${resetUrl}" style="display:inline-block;background:#1976d2;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:15px;">Reset password</a>
                </p>
                <p style="margin:0 0 8px;color:#64748b;font-size:13px;">Or copy this link into your browser:</p>
                <p style="margin:0 0 24px;color:#1976d2;font-size:13px;word-break:break-all;">${escapeHtml(resetUrl)}</p>
                <p style="margin:0;color:#64748b;font-size:13px;">If you didn't request this, you can safely ignore this email — your password won't change.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px 32px;color:#94a3b8;font-size:12px;border-top:1px solid #e2e8f0;">
                Sent by ${escapeHtml(appName)}.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
