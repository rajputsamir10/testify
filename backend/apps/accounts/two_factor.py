import pyotp
import qrcode
import io
import base64

def generate_totp_secret():
    """Generates a random base32 secret for TOTP."""
    return pyotp.random_base32()

def get_totp_uri(user_email, secret, issuer_name="Testify"):
    """Generates the provisioning URI for the QR code."""
    return pyotp.totp.TOTP(secret).provisioning_uri(
        name=user_email,
        issuer_name=issuer_name
    )

def verify_totp_token(secret, token):
    """Verifies a 6-digit TOTP token."""
    totp = pyotp.TOTP(secret)
    return totp.verify(token)

def generate_qr_code_base64(uri):
    """Generates a base64 encoded QR code image from a URI."""
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(uri)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    buffered = io.BytesIO()
    img.save(buffered, format="PNG")
    return base64.b64encode(buffered.getvalue()).decode()
