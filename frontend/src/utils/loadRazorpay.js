const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js'

let loaderPromise = null

export const loadRazorpayScript = () => {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true)
  }

  if (loaderPromise) {
    return loaderPromise
  }

  loaderPromise = new Promise((resolve) => {
    const existing = document.querySelector(
      `script[src="${RAZORPAY_SCRIPT_SRC}"]`
    )
    if (existing) {
      existing.addEventListener('load', () => resolve(true), { once: true })
      existing.addEventListener(
        'error',
        () => {
          loaderPromise = null
          resolve(false)
        },
        { once: true }
      )
      return
    }

    const script = document.createElement('script')
    script.src = RAZORPAY_SCRIPT_SRC
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => {
      loaderPromise = null
      resolve(false)
    }
    document.body.appendChild(script)
  })

  return loaderPromise
}
