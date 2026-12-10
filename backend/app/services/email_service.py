"""SMTP email helper using Python stdlib smtplib."""
from email.message import EmailMessage
import logging
import smtplib
from app.config import settings

logger = logging.getLogger("uvicorn.error")


def send_password_reset_email(to_email: str, reset_link: str) -> None:
    """Sends a password reset email via SMTP, or prints the link in non-production if unconfigured."""
    if not settings.SMTP_HOST or not settings.SMTP_FROM:
        if settings.ENV != "production":
            print(f"[Wellvian Dev Reset Link] {to_email}: {reset_link}")
        else:
            logger.warning("SMTP not configured; reset email not sent")
        return

    msg = EmailMessage()
    msg["Subject"] = "Reset your Wellvian password"
    msg["From"] = settings.SMTP_FROM
    msg["To"] = to_email
    msg.set_content(
        "Hello,\n\n"
        "You requested a password reset for your Wellvian account.\n"
        f"Click the link below to set a new password (valid for 30 minutes):\n\n{reset_link}\n\n"
        "If you did not request this, you can safely ignore this email.\n"
    )

    try:
        if settings.SMTP_PORT == 465:
            with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
                if settings.SMTP_USER and settings.SMTP_PASSWORD:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)
        else:
            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
                server.ehlo()
                if settings.SMTP_PORT == 587:
                    server.starttls()
                    server.ehlo()
                if settings.SMTP_USER and settings.SMTP_PASSWORD:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)
    except Exception as exc:
        logger.error("Password reset email failed: %s", exc)
