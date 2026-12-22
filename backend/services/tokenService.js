import Counter from '../models/Counter.js'

export const getKolkataDateString = (date = new Date()) => {
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date)

  return formatted.replace(/-/g, '')
}

export const generateOrderNumber = async (session = null) => {
  const dateStr = getKolkataDateString()
  const key = `order-number:${dateStr}`

  const options = {
    upsert: true,
    returnDocument: 'after'
  }
  if (session) {
    options.session = session
  }

  const counter = await Counter.findOneAndUpdate(
    { key },
    { $inc: { seq: 1 } },
    options
  )

  return `CAN-${dateStr}-${String(counter.seq).padStart(4, '0')}`
}

export const allocateDailyToken = async (session = null) => {
  const tokenDate = getKolkataDateString()
  const key = `order-token:${tokenDate}`

  const options = {
    upsert: true,
    returnDocument: 'after'
  }
  if (session) {
    options.session = session
  }

  const counter = await Counter.findOneAndUpdate(
    { key },
    { $inc: { seq: 1 } },
    options
  )

  return {
    tokenNumber: counter.seq,
    tokenDate
  }
}
