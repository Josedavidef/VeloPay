const nodemailer = require('nodemailer');
require('dotenv').config();

// Create Transporter
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

// Verify connection
transporter.verify(function (error, success) {
    if (error) {
        console.log('[Email Service] Error connecting to SMTP:', error);
    } else {
        console.log('[Email Service] SMTP Server is ready to take our messages');
    }
});

// Generic Send Function
async function sendEmail(to, subject, htmlContent) {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.log('[Email Service] Credentials missing. Skipping email to:', to);
        return;
    }

    const mailOptions = {
        from: `"VeloPay" <${process.env.SMTP_USER}>`,
        to: to,
        subject: subject,
        html: htmlContent
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('[Email Service] Message sent: %s', info.messageId);
        return info;
    } catch (error) {
        console.error('[Email Service] Error sending email:', error);
        throw error;
    }
}

// Templates
const templates = {
    transaction: (userName, type, amount, balance, details) => `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px;">
            <h2 style="color: #6d28d9;">VeloPay Notification</h2>
            <p>Hola <strong>${userName}</strong>,</p>
            <p>Se ha realizado una nueva transacción en tu cuenta:</p>
            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                <tr style="background: #f8f8f8;">
                    <td style="padding: 10px; border: 1px solid #ddd;"><strong>Tipo:</strong></td>
                    <td style="padding: 10px; border: 1px solid #ddd;">${type}</td>
                </tr>
                <tr>
                    <td style="padding: 10px; border: 1px solid #ddd;"><strong>Monto:</strong></td>
                    <td style="padding: 10px; border: 1px solid #ddd; color: ${type.includes('Ingreso') || type.includes('Depósito') ? 'green' : 'red'}; font-weight: bold;">
                        $${amount.toFixed(2)} USD
                    </td>
                </tr>
                <tr style="background: #f8f8f8;">
                    <td style="padding: 10px; border: 1px solid #ddd;"><strong>Detalle:</strong></td>
                    <td style="padding: 10px; border: 1px solid #ddd;">${details || 'N/A'}</td>
                </tr>
                <tr>
                    <td style="padding: 10px; border: 1px solid #ddd;"><strong>Nuevo Balance:</strong></td>
                    <td style="padding: 10px; border: 1px solid #ddd;">$${balance.toFixed(2)} USD</td>
                </tr>
            </table>
            <p style="font-size: 12px; color: #888;">Si no reconoces esta actividad, contacta a soporte inmediatamente.</p>
        </div>
    `,
    support: (userName, ticketId) => `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #6d28d9;">Soporte Recibido</h2>
            <p>Hola ${userName},</p>
            <p>Hemos recibido tu solicitud de soporte con ID: <strong>#${ticketId}</strong>.</p>
            <p>Nuestro equipo revisará tu caso y te responderemos a la brevedad.</p>
        </div>
    `
};

module.exports = { sendEmail, templates };
