
from io import BytesIO

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfgen import canvas


def generate_certificate_pdf(
    student_name: str,
    event_name: str,
    certificate_number: str,
    event_date: str,
    issued_date: str
) -> BytesIO:

    # Create an in-memory PDF
    buffer = BytesIO()

    page_width, page_height = landscape(A4)

    pdf = canvas.Canvas(
        buffer,
        pagesize=landscape(A4)
    )

    # Background
    pdf.setFillColor(colors.HexColor("#F8FAFC"))
    pdf.rect(0, 0, page_width, page_height, fill=1, stroke=0)

    # Outer border
    pdf.setStrokeColor(colors.HexColor("#1E40AF"))
    pdf.setLineWidth(5)
    pdf.rect(25, 25, page_width - 50, page_height - 50)

    # Inner border
    pdf.setStrokeColor(colors.HexColor("#D4AF37"))
    pdf.setLineWidth(1.5)
    pdf.rect(35, 35, page_width - 70, page_height - 70)

    # CAMPORA branding
    pdf.setFillColor(colors.HexColor("#1E40AF"))
    pdf.setFont("Helvetica-Bold", 25)
    pdf.drawCentredString(
        page_width / 2,
        page_height - 85,
        "CAMPORA"
    )

    pdf.setFillColor(colors.HexColor("#64748B"))
    pdf.setFont("Helvetica", 11)
    pdf.drawCentredString(
        page_width / 2,
        page_height - 105,
        "WHERE CAMPUS LIFE COMES TOGETHER."
    )

    # Certificate heading
    pdf.setFillColor(colors.HexColor("#B8860B"))
    pdf.setFont("Helvetica-Bold", 30)
    pdf.drawCentredString(
        page_width / 2,
        page_height - 165,
        "CERTIFICATE OF PARTICIPATION"
    )

    # Main text
    pdf.setFillColor(colors.HexColor("#334155"))
    pdf.setFont("Helvetica", 14)
    pdf.drawCentredString(
        page_width / 2,
        page_height - 215,
        "This certificate is proudly presented to"
    )

    # Student name
    pdf.setFillColor(colors.HexColor("#1E40AF"))
    pdf.setFont("Helvetica-Bold", 27)
    pdf.drawCentredString(
        page_width / 2,
        page_height - 265,
        student_name
    )

    # Event details
    pdf.setFillColor(colors.HexColor("#334155"))
    pdf.setFont("Helvetica", 14)
    pdf.drawCentredString(
        page_width / 2,
        page_height - 310,
        "for successfully participating in"
    )

    pdf.setFillColor(colors.HexColor("#0F172A"))
    pdf.setFont("Helvetica-Bold", 19)
    pdf.drawCentredString(
        page_width / 2,
        page_height - 345,
        event_name
    )

    # Dates
    pdf.setFillColor(colors.HexColor("#475569"))
    pdf.setFont("Helvetica", 11)
    pdf.drawCentredString(
        page_width / 2,
        105,
        f"Event Date: {event_date}     |     Issued On: {issued_date}"
    )

    # Certificate number
    pdf.setFont("Helvetica", 9)
    pdf.drawString(
        55,
        55,
        f"Certificate ID: {certificate_number}"
    )

    pdf.drawRightString(
        page_width - 55,
        55,
        "Verified by CAMPORA"
    )

    pdf.save()

    buffer.seek(0)

    return buffer
