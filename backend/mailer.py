import os
import html
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime, timedelta

# Credentials come from backend/.env (see .env.example). Never commit real values.
SMTP_SERVER = os.getenv("SMTP_SERVER", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SENDER_EMAIL = os.getenv("SMTP_SENDER", "no-reply@choosedae.com")
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")


def smtp_configured():
    return bool(SMTP_USER and SMTP_PASSWORD)


def _send(msg):
    """Send via SMTP, or print to the console in dev when SMTP is not configured."""
    if not smtp_configured():
        print(f"[mailer:dev] SMTP not configured; would send '{msg['Subject']}' to {msg['To']}")
        return
    with smtplib.SMTP(SMTP_SERVER, SMTP_PORT, timeout=15) as server:
        server.starttls()
        server.login(SMTP_USER, SMTP_PASSWORD)
        server.send_message(msg)

def send_otp_email(recipient_email, otp):
    if not smtp_configured():
        print(f"[mailer:dev] Password reset code for {recipient_email}: {otp}")
        return True
    try:
        # Create message
        msg = MIMEMultipart('alternative')
        msg['Subject'] = "Choosedae - Password Reset OTP"
        msg['From'] = f"Choosedae <{SENDER_EMAIL}>"
        msg['To'] = recipient_email
        
        # Calculate expiry time (5 minutes from now)
        expiry_time = (datetime.now() + timedelta(minutes=5)).strftime("%I:%M %p")
        
        # Create HTML content
        html_content = f'''
        <div style="font-family: 'Inter', system-ui, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; background: linear-gradient(135deg, rgba(160, 216, 239, 0.05) 0%, rgba(247, 199, 219, 0.05) 100%);">
            <div style="background-color: #ffffff; border-radius: 24px; padding: 40px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);">
                <h1 style="margin: 0 0 16px 0; color: #1a1a1a; font-size: 28px; font-weight: 700; text-align: center; background: linear-gradient(135deg, #A0D8EF 0%, #F7C7DB 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
                    Verify Your Identity
                </h1>
                
                <p style="margin: 0 0 32px 0; color: #4b5563; font-size: 16px; line-height: 24px; text-align: center;">
                    To complete your password reset request, please use the following verification code:
                </p>

                <div style="background: linear-gradient(135deg, #ffffff 0%, #f9fafb 100%); border: 2px solid rgba(160, 216, 239, 0.2); border-radius: 16px; padding: 32px; margin: 32px 0; text-align: center; position: relative;">
                    <div style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: linear-gradient(135deg, rgba(160, 216, 239, 0.1) 0%, rgba(247, 199, 219, 0.1) 100%); border-radius: 14px; z-index: 1;"></div>
                    <p style="margin: 0; font-size: 36px; font-weight: 700; color: #1a1a1a; letter-spacing: 0.5em; position: relative; z-index: 2;">{otp}</p>
                </div>

                <p style="margin: 0 0 24px 0; color: #4b5563; font-size: 15px; line-height: 22px; text-align: center;">
                    This code will expire in <strong style="color: #F7C7DB;">5 minutes</strong> at <strong style="color: #A0D8EF;">{expiry_time}</strong>
                </p>

                <div style="margin: 32px 0; padding: 20px; background-color: #fdf2f2; border-radius: 12px; border: 1px solid rgba(247, 199, 219, 0.3);">
                    <p style="margin: 0; color: #4b5563; font-size: 14px; line-height: 22px;">
                        <strong style="display: block; color: #1a1a1a; margin-bottom: 8px;">🔒 Security Notice:</strong>
                        For your security, never share this verification code with anyone. Choosedae representatives will never ask you for this code. If you didn't request this code, please ignore this email and ensure your account security.
                    </p>
                </div>

                <div style="text-align: center; margin-top: 40px; padding-top: 32px; border-top: 1px solid #e5e7eb;">
                    <p style="margin: 0 0 8px 0; color: #1a1a1a; font-size: 16px; font-weight: 600;">
                        Choose Your Sundae, Your Way
                    </p>
                    <p style="margin: 0; color: #6b7280; font-size: 14px;">
                        Thanks for being part of the Choosedae family!
                    </p>
                </div>
            </div>

            <div style="margin-top: 24px; text-align: center; color: #6b7280; font-size: 12px;">
                <p style="margin: 0;">
                    © 2025 Choosedae. All rights reserved.<br />
                    This is an automated message, please do not reply.
                </p>
            </div>
        </div>
        '''
        
        # Attach HTML content
        msg.attach(MIMEText(html_content, 'html'))
        
        _send(msg)
        
        print(f"OTP email sent successfully to {recipient_email}")
        return True
    except Exception as e:
        print(f"Error sending email: {str(e)}")
        raise Exception(f"Failed to send email: {str(e)}")

def send_custom_email(recipient_email, subject, message):
    try:
        # Create message
        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From'] = f"Choosedae <{SENDER_EMAIL}>"
        msg['To'] = recipient_email
        
        # Create HTML content
        html_content = f'''
        <div style="font-family: 'Inter', system-ui, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; background: linear-gradient(135deg, rgba(160, 216, 239, 0.05) 0%, rgba(247, 199, 219, 0.05) 100%);">
            <div style="background-color: #ffffff; border-radius: 24px; padding: 40px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);">
                <div style="text-align: center; margin-bottom: 32px;">
                    <h1 style="margin: 0; color: #1a1a1a; font-size: 24px; font-weight: 700;">
                        {html.escape(subject)}
                    </h1>
                </div>
                
                <div style="color: #4b5563; font-size: 16px; line-height: 24px;">
                    {html.escape(message).replace(chr(10), '<br>')}
                </div>

                <div style="text-align: center; margin-top: 40px; padding-top: 32px; border-top: 1px solid #e5e7eb;">
                    <p style="margin: 0 0 8px 0; color: #1a1a1a; font-size: 16px; font-weight: 600;">
                        Choose Your Sundae, Your Way
                    </p>
                    <p style="margin: 0; color: #6b7280; font-size: 14px;">
                        Thanks for being part of the Choosedae family!
                    </p>
                </div>
            </div>

            <div style="margin-top: 24px; text-align: center; color: #6b7280; font-size: 12px;">
                <p style="margin: 0;">
                    © 2025 Choosedae. All rights reserved.<br />
                    This is an automated message, please do not reply.
                </p>
            </div>
        </div>
        '''
        
        # Attach HTML content
        msg.attach(MIMEText(html_content, 'html'))
        
        _send(msg)
        
        print(f"Custom email sent successfully to {recipient_email}")
        return True
    except Exception as e:
        print(f"Error sending email: {str(e)}")
        raise Exception(f"Failed to send email: {str(e)}")