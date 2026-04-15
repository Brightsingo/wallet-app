// Email notification function
async function sendEmailNotification(to, subject, html) {
    if (process.env.EMAIL_ENABLED !== 'true') {
        console.log('📧 [DEMO MODE] Would send email to:', to);
        console.log('   Subject:', subject);
        return true;
    }
    
    // Real email sending code here...
}
