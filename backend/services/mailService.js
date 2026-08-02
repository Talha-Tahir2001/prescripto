import nodemailer from "nodemailer";

const getTransporter = () => {
  const { MAIL_HOST, MAIL_PORT, MAIL_USER, MAIL_PASSWORD } = process.env;
  console.log({
    host: process.env.MAIL_HOST,
    port: process.env.MAIL_PORT,
    user: process.env.MAIL_USER,
    from: process.env.MAIL_FROM,
});
  if (!MAIL_HOST || !MAIL_PORT || !MAIL_USER || !MAIL_PASSWORD) {
    throw new Error(
      "Email service is not configured. Set MAIL_HOST, MAIL_PORT, MAIL_USER, and MAIL_PASSWORD.",
    );
  }

  return nodemailer.createTransport({
    host: MAIL_HOST,
    port: Number(MAIL_PORT),
    secure: process.env.MAIL_SECURE
      ? process.env.MAIL_SECURE === "true"
      : String(MAIL_PORT) === "465",
    auth: { user: MAIL_USER, pass: MAIL_PASSWORD },
    tls: {
      // rejectUnauthorized: process.env.MAIL_TLS_REJECT_UNAUTHORIZED !== "false",
      rejectUnauthorized: false, // Disable certificate validation for local development and testing
    },
    // Let Node handle DNS resolving via the host OS by removing the custom lookup
  });
};



export const sendDoctorWelcomeEmail = async ({ name, email, password }) => {
  const transporter = getTransporter();
  const loginUrl =
    process.env.ADMIN_APP_URL || process.env.APP_URL || "http://localhost:5174";
    await transporter.verify();
    console.log("SMTP connected successfully");
  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.MAIL_USER,
    to: email,
    subject: "Your Prescripto doctor account is ready",
    text: `Hello ${name},\n\nAn administrator created your Prescripto doctor account.\n\nEmail: ${email}\nTemporary password: ${password}\nLogin: ${loginUrl}\n\nPlease keep these credentials private.`,
    html: `<p>Hello ${name},</p><p>An administrator created your Prescripto doctor account.</p><p><strong>Email:</strong> ${email}<br /><strong>Temporary password:</strong> ${password}</p><p><a href="${loginUrl}">Open Prescripto</a></p><p>Please keep these credentials private.</p>`,
  });
};