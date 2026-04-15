const nodemailer = require('nodemailer');

// Configure email transporter
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'your-email@gmail.com',
        pass: 'your-password'
    }
});

// Send email after deposit
async function sendEmailNotification(userEmail, amount, type) {
    const mailOptions = {
        from: 'your-email@gmail.com',
        to: userEmail,
        subject: `Transaction Alert: ${type}`,
        html: `
            <h2>Transaction Completed</h2>
            <p>Type: ${type}</p>
            <p>Amount: $${amount}</p>
            <p>Date: ${new Date().toLocaleString()}</p>
        `
    };
    
    await transporter.sendMail(mailOptions);
}

// Call this after successful deposit/withdrawal
// await sendEmailNotification(user.email, amount, 'deposit');
