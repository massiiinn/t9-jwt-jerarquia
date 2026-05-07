const nodemailer = require('nodemailer');

/**
 * Crea el transporter de nodemailer
 */
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.ethereal.email',
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    },
    tls: { rejectUnauthorized: false }
  });
};

/**
 * Envia un email de recuperació de contrasenya
 */
const sendPasswordResetEmail = async (email, resetToken) => {
  const resetUrl = `http://localhost:${process.env.PORT || 3000}/api/auth/reset-password/${resetToken}`;

  const mailOptions = {
    from: process.env.EMAIL_FROM || 'noreply@taskmanager.com',
    to: email,
    subject: 'Recuperació de contrasenya - Task Manager T9',
    html: `
      <h2>Recuperació de contrasenya</h2>
      <p>Has sol·licitat recuperar la teva contrasenya.</p>
      <p>Fes clic al següent enllaç per restablir-la (vàlid 1 hora):</p>
      <a href="${resetUrl}" style="
        background-color: #4CAF50;
        color: white;
        padding: 10px 20px;
        text-decoration: none;
        border-radius: 5px;
        display: inline-block;
        margin: 10px 0;
      ">Restablir contrasenya</a>
      <p>O copia aquest URL: <code>${resetUrl}</code></p>
      <p>Si no has sol·licitat el canvi, ignora aquest email.</p>
      <hr>
      <small>Token: ${resetToken}</small>
    `
  };

  try {
    const transporter = createTransporter();
    const info = await transporter.sendMail(mailOptions);
    console.log('📧 Email enviat:', info.messageId);
    return { success: true, messageId: info.messageId, token: resetToken };
  } catch (error) {
    console.error('❌ Error enviant email:', error.message);
    // No llancem error per no bloquejar el flux - retornem el token igualment
    return { success: false, token: resetToken, error: error.message };
  }
};

module.exports = { sendPasswordResetEmail };
