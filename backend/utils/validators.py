import os
from django.core.exceptions import ValidationError
from PIL import Image

def validate_image_file(file):
    # 1. Check file size (1MB max)
    max_size_mb = 1
    if file.size > max_size_mb * 1024 * 1024:
        raise ValidationError(f"Image file too large ( > {max_size_mb}mb ).")

    # 2. Strict extension check
    ext = os.path.splitext(file.name)[1].lower()
    valid_extensions = ['.jpg', '.jpeg', '.png']
    if ext not in valid_extensions:
        raise ValidationError("Unsupported file extension. Only .jpg, .jpeg, and .png are allowed.")

    # 3. Double extension check (prevent image.php.jpg)
    parts = file.name.split('.')
    if len(parts) > 2:
        raise ValidationError("File has multiple extensions, which is not allowed for security.")

    # 4. Deep inspection using PIL
    try:
        file.seek(0)
        img = Image.open(file)
        img.verify()
        
        img_format = img.format.lower()
        if img_format == 'jpeg' and ext not in ['.jpg', '.jpeg']:
            raise ValidationError("File content is a JPEG but extension does not match.")
        elif img_format == 'png' and ext != '.png':
            raise ValidationError("File content is a PNG but extension does not match.")
        elif img_format not in ['jpeg', 'png']:
            raise ValidationError("Unsupported internal image format. Only JPEG and PNG are allowed.")
    except Exception as e:
        raise ValidationError("Invalid image file. The file is corrupted or not a real image.")
    finally:
        file.seek(0)
