// lib/email.ts
// Nodemailer helper — candidate ku result mail anupa use pandrom
// SMTP env vars: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM

import nodemailer from "nodemailer";

let transporter: nodemailer.Transporter | null = null;

// Transporter ah lazy-init pannrom (first call la mattum create aagum)
function getTransporter() {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    // env missing na clear error throw pannrom, silent fail venaam
    throw new Error(
      "SMTP env vars missing. Check SMTP_HOST, SMTP_USER, SMTP_PASS in .env"
    );
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // 465 na SSL, illana STARTTLS (587)
    auth: { user, pass },
  });

  return transporter;
}

export interface FeedbackSummary {
  overallScore: number;
  strengths: string[];
  improvements: string[];
}

interface SendResultEmailParams {
  to: string;
  candidateName: string;
  role: string;
  verdict: "selected" | "rejected";
  feedback: FeedbackSummary;
}

// Verdict base panni subject + HTML body build pandrom
function buildEmailContent({
  candidateName,
  role,
  verdict,
  feedback,
}: SendResultEmailParams) {
  const strengthsHtml = feedback.strengths
    .map((s) => `<li style="margin-bottom:6px;">${escapeHtml(s)}</li>`)
    .join("");
  const improvementsHtml = feedback.improvements
    .map((s) => `<li style="margin-bottom:6px;">${escapeHtml(s)}</li>`)
    .join("");

  if (verdict === "selected") {
    return {
      subject: `Congratulations ${candidateName} — You've Cleared Your ${role} Mock Interview!`,
      html: `
        <div style="font-family: Arial, sans-serif; background:#0b111e; color:#e5e7eb; padding:24px; border-radius:12px;">
          <h2 style="color:#10b981; margin-top:0;">Congratulations, ${escapeHtml(
            candidateName
          )}! 🎉</h2>
          <p>You have been marked as <strong style="color:#10b981;">SELECTED</strong> in your
          <strong>${escapeHtml(role)}</strong> mock interview conducted via MockMate Robot.</p>
          <p><strong>Overall Score:</strong> ${feedback.overallScore}/10</p>
          <h3 style="color:#10b981;">Strengths</h3>
          <ul>${strengthsHtml}</ul>
          <h3 style="color:#10b981;">Next Steps</h3>
          <p>Keep practicing with MockMate to stay sharp for your real interview. All the best!</p>
          <p style="color:#94a3b8; font-size:12px; margin-top:24px;">— Team MockMate</p>
        </div>
      `,
    };
  }

  return {
    subject: `Your ${role} Mock Interview Results — MockMate`,
    html: `
      <div style="font-family: Arial, sans-serif; background:#0b111e; color:#e5e7eb; padding:24px; border-radius:12px;">
        <h2 style="color:#f87171; margin-top:0;">Interview Result — ${escapeHtml(
          candidateName
        )}</h2>
        <p>Thank you for completing your <strong>${escapeHtml(
          role
        )}</strong> mock interview with MockMate Robot. This time, you were
        <strong style="color:#f87171;">not selected</strong>, but here's some constructive
        feedback to help you improve.</p>
        <p><strong>Overall Score:</strong> ${feedback.overallScore}/10</p>
        <h3 style="color:#10b981;">Strengths</h3>
        <ul>${strengthsHtml}</ul>
        <h3 style="color:#f87171;">Areas for Improvement</h3>
        <ul>${improvementsHtml}</ul>
        <p>Don't lose heart — practice makes perfect. Try another mock session on MockMate anytime!</p>
        <p style="color:#94a3b8; font-size:12px; margin-top:24px;">— Team MockMate</p>
      </div>
    `,
  };
}

function escapeHtml(str: string) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// Main export — session analyze aana odane call pannuvom
export async function sendResultEmail(params: SendResultEmailParams) {
  const { subject, html } = buildEmailContent(params);

  const info = await getTransporter().sendMail({
    from: process.env.SMTP_FROM,
    to: params.to,
    subject,
    html,
  });

  return { messageId: info.messageId };
}
