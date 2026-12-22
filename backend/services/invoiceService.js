import PDFDocument from 'pdfkit'

const formatKolkataDateTime = (dateValue) => {
  if (!dateValue) return 'N/A'
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return 'N/A'
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(date)
}

const formatInr = (amount) => {
  const num = Number(amount || 0)
  return `INR ${num.toFixed(2)}`
}

export const generateOrderInvoicePdf = (order, payment) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 48 })
      const chunks = []

      doc.on('data', (chunk) => chunks.push(chunk))
      doc.on('end', () => resolve(Buffer.concat(chunks)))
      doc.on('error', reject)

      const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right
      const left = doc.page.margins.left

      const billNumber = order.billNumber || `BILL-${order.orderNumber}`
      const tokenDisplay = order.tokenNumber
        ? `#${String(order.tokenNumber).padStart(3, '0')}`
        : 'N/A'

      // Header
      doc
        .fillColor('#D32F2F')
        .font('Helvetica-Bold')
        .fontSize(20)
        .text('Canteen Management System', left, 48)

      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(10)
        .text('College Canteen — Order Receipt', left, 72)

      doc
        .fillColor('#1F2937')
        .font('Helvetica-Bold')
        .fontSize(14)
        .text('ORDER BILL', left, 48, { align: 'right', width: pageWidth })

      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor('#475569')
        .text(`Bill No: ${billNumber}`, left, 68, {
          align: 'right',
          width: pageWidth
        })
        .text(`Order No: ${order.orderNumber}`, left, 82, {
          align: 'right',
          width: pageWidth
        })
        .text(`Pickup Token: ${tokenDisplay}`, left, 96, {
          align: 'right',
          width: pageWidth
        })

      // Divider
      doc
        .moveTo(left, 120)
        .lineTo(left + pageWidth, 120)
        .strokeColor('#E5E7EB')
        .lineWidth(1)
        .stroke()

      // Student & Order Details
      const infoTop = 134
      doc
        .fillColor('#1F2937')
        .font('Helvetica-Bold')
        .fontSize(10)
        .text('Student Information', left, infoTop)

      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor('#475569')
        .text(`Name: ${order.studentId?.name || 'Student'}`, left, infoTop + 16)
        .text(`Email: ${order.studentId?.email || 'N/A'}`, left, infoTop + 31)

      const rightColX = left + pageWidth / 2 + 10
      doc
        .fillColor('#1F2937')
        .font('Helvetica-Bold')
        .fontSize(10)
        .text('Order & Payment Details', rightColX, infoTop)

      const providerLabel =
        payment?.provider === 'mock'
          ? 'Mock Payment (Dev Mode)'
          : payment?.provider === 'razorpay'
          ? payment?.environment === 'test'
            ? 'Razorpay (Test Mode)'
            : 'Razorpay'
          : payment?.provider || 'N/A'

      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor('#475569')
        .text(
          `Placed: ${formatKolkataDateTime(order.placedAt || order.createdAt)}`,
          rightColX,
          infoTop + 16
        )
        .text(
          `Completed: ${formatKolkataDateTime(order.completedAt)}`,
          rightColX,
          infoTop + 31
        )
        .text(`Method: ${providerLabel}`, rightColX, infoTop + 46)
        .text(
          `Payment Ref: ${payment?.providerPaymentId || 'N/A'}`,
          rightColX,
          infoTop + 61
        )
        .text(
          `Payment Status: ${(payment?.status || 'successful').toUpperCase()}`,
          rightColX,
          infoTop + 76
        )

      // Table Header
      let y = 235
      const drawTableHeader = (topY) => {
        doc
          .rect(left, topY, pageWidth, 24)
          .fill('#F8FAFC')

        doc
          .fillColor('#1F2937')
          .font('Helvetica-Bold')
          .fontSize(9.5)
          .text('#', left + 8, topY + 7, { width: 25 })
          .text('Item Name', left + 35, topY + 7, { width: 220 })
          .text('Qty', left + 265, topY + 7, { width: 45, align: 'right' })
          .text('Unit Price', left + 320, topY + 7, { width: 85, align: 'right' })
          .text('Amount', left + 415, topY + 7, { width: 80, align: 'right' })

        doc
          .moveTo(left, topY + 24)
          .lineTo(left + pageWidth, topY + 24)
          .strokeColor('#E5E7EB')
          .stroke()
      }

      drawTableHeader(y)
      y += 30

      // Table Rows
      order.items.forEach((item, index) => {
        const rowHeight = 22
        if (y + rowHeight > doc.page.height - 130) {
          doc.addPage()
          y = 48
          drawTableHeader(y)
          y += 30
        }

        doc
          .fillColor('#1F2937')
          .font('Helvetica')
          .fontSize(9.5)
          .text(String(index + 1), left + 8, y, { width: 25 })
          .text(item.name, left + 35, y, { width: 220, ellipsis: true })
          .text(String(item.quantity), left + 265, y, {
            width: 45,
            align: 'right'
          })
          .text(formatInr(item.unitPrice), left + 320, y, {
            width: 85,
            align: 'right'
          })
          .text(formatInr(item.itemTotal), left + 415, y, {
            width: 80,
            align: 'right'
          })

        y += rowHeight
        doc
          .moveTo(left, y - 4)
          .lineTo(left + pageWidth, y - 4)
          .strokeColor('#F1F5F9')
          .stroke()
      })

      // Totals
      if (y + 120 > doc.page.height - 48) {
        doc.addPage()
        y = 48
      }

      y += 12
      const summaryX = left + pageWidth - 210
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#475569')
        .text('Subtotal:', summaryX, y, { width: 100 })
        .text(formatInr(order.subtotal), summaryX + 105, y, {
          width: 105,
          align: 'right'
        })

      y += 18
      doc
        .font('Helvetica-Bold')
        .fontSize(11)
        .fillColor('#1F2937')
        .text('Final Amount:', summaryX, y, { width: 100 })
        .text(formatInr(order.totalAmount), summaryX + 105, y, {
          width: 105,
          align: 'right'
        })

      y += 18
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#16A34A')
        .text('Amount Paid:', summaryX, y, { width: 100 })
        .text(
          formatInr(payment?.amount ?? order.totalAmount),
          summaryX + 105,
          y,
          { width: 105, align: 'right' }
        )

      // Footer
      const footerY = Math.max(y + 45, doc.page.height - 105)
      doc
        .moveTo(left, footerY)
        .lineTo(left + pageWidth, footerY)
        .strokeColor('#E5E7EB')
        .stroke()

      doc
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .fillColor('#1F2937')
        .text('Thank you for ordering from the College Canteen!', left, footerY + 12, {
          align: 'center',
          width: pageWidth
        })

      doc
        .font('Helvetica')
        .fontSize(8.5)
        .fillColor('#64748B')
        .text(
          'This is a computer-generated bill and does not require a physical signature.',
          left,
          footerY + 27,
          { align: 'center', width: pageWidth }
        )

      if (payment?.provider === 'mock') {
        doc
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .fillColor('#D32F2F')
          .text(
            'Development Mode — Mock Payment — Not a real financial receipt.',
            left,
            footerY + 42,
            { align: 'center', width: pageWidth }
          )
      } else if (
        payment?.provider === 'razorpay' &&
        payment?.environment !== 'live'
      ) {
        doc
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .fillColor('#D32F2F')
          .text(
            'Razorpay Test Mode — Not a real financial receipt.',
            left,
            footerY + 42,
            { align: 'center', width: pageWidth }
          )
      }

      doc.end()
    } catch (error) {
      reject(error)
    }
  })
}
