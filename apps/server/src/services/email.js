import nodemailer from 'nodemailer';
import { env } from '../lib/env.js';

let transporter;

function getTransporter() {
  if (transporter) return transporter;

  if (!env.smtp.host) {
    // No SMTP configured: stream messages to stdout so local development and
    // first-run demos work without credentials.
    transporter = nodemailer.createTransport({ jsonTransport: true });
  } else {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    });
  }
  return transporter;
}

/**
 * Sends mail without ever rejecting: a mail outage must not roll back the
 * assignment or registration that triggered it. Failures are logged instead.
 */
export async function sendMail({ to, subject, html, text }) {
  try {
    const info = await getTransporter().sendMail({
      from: env.smtp.from,
      to,
      subject,
      text: text || stripHtml(html),
      html,
    });

    if (!env.smtp.host) {
      console.log(`\n[email:dev] To: ${to}\n[email:dev] Subject: ${subject}\n${stripHtml(html)}\n`);
    }
    return { ok: true, id: info.messageId };
  } catch (err) {
    console.error(`Failed to send email to ${to}:`, err.message);
    return { ok: false, error: err.message };
  }
}

function stripHtml(html = '') {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const layout = (title, body) => `
  <div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:#f1f5f9;padding:24px">
    <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.1)">
      <div style="background:#1d4ed8;color:#fff;padding:20px 24px">
        <h1 style="margin:0;font-size:18px">Urban Council Kinniya</h1>
        <p style="margin:4px 0 0;font-size:13px;opacity:.85">${title}</p>
      </div>
      <div style="padding:24px;color:#0f172a;font-size:14px;line-height:1.6">${body}</div>
      <div style="padding:16px 24px;background:#f8fafc;color:#64748b;font-size:12px">
        This is an automated message from the UC Kinniya Complaint Management System.
      </div>
    </div>
  </div>`;

const row = (label, value) =>
  `<tr><td style="padding:6px 12px 6px 0;color:#64748b">${label}</td><td style="padding:6px 0;font-weight:600">${value}</td></tr>`;

export function workerAssignmentEmail(complaint, worker, department) {
  const body = `
    <p>Hello ${worker.name},</p>
    <p>You have been assigned a new complaint by the <strong>${department.name}</strong> department.</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0">
      ${row('Complaint ID', complaint.reference)}
      ${row('Title', complaint.title)}
      ${row('Location', complaint.location)}
      ${row('Priority', complaint.priority)}
      ${row('Department', department.name)}
      ${row('Assigned Date', new Date().toLocaleString('en-GB'))}
    </table>
    <p style="color:#64748b;margin-bottom:4px">Description</p>
    <p style="background:#f8fafc;padding:12px;border-radius:8px;margin-top:0">${complaint.description}</p>
    <p style="margin-top:24px">
      <a href="${env.clientUrl}/login" style="background:#1d4ed8;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;display:inline-block">
        Open the portal
      </a>
    </p>`;
  return { subject: `New assignment ${complaint.reference} — ${complaint.priority} priority`, html: layout('New work assignment', body) };
}

export function passwordResetEmail(user, token) {
  const link = `${env.clientUrl}/reset-password?token=${token}`;
  const body = `
    <p>Hello ${user.name},</p>
    <p>We received a request to reset your password. This link is valid for one hour.</p>
    <p style="margin:24px 0">
      <a href="${link}" style="background:#1d4ed8;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;display:inline-block">
        Reset password
      </a>
    </p>
    <p style="color:#64748b">If you did not request this, you can safely ignore this email.</p>`;
  return { subject: 'Reset your UC Kinniya password', html: layout('Password reset', body) };
}

export function complaintStatusEmail(complaint, status) {
  const body = `
    <p>Hello ${complaint.citizen.name},</p>
    <p>Your complaint <strong>${complaint.reference}</strong> is now <strong>${status}</strong>.</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0">
      ${row('Title', complaint.title)}
      ${row('Status', status)}
      ${row('Updated', new Date().toLocaleString('en-GB'))}
    </table>
    <p><a href="${env.clientUrl}/complaints/${complaint.id}">Track your complaint</a></p>`;
  return { subject: `Complaint ${complaint.reference} — ${status}`, html: layout('Complaint update', body) };
}
