/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import { Check, CircleHelp, CreditCard, X } from 'lucide-react'

const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID

const loadCheckoutScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true)
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })

const paymentsLabel = ({ busy, hasKey, paymentId, plan }) => {
  if (paymentId) return 'Payment recorded'
  if (!hasKey) return 'Payment coming soon'
  if (busy) return 'Opening checkout...'
  return <>Pay {plan.price} with Razorpay</>
}

export default function CheckoutModal({ plan, user, onClose }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [paymentId, setPaymentId] = useState('')
  const hasKey = Boolean(RAZORPAY_KEY_ID)

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const startPayment = async () => {
    if (!hasKey) return
    setError('')
    setBusy(true)
    const loaded = await loadCheckoutScript()
    setBusy(false)

    if (!loaded) {
      setError('Could not load the Razorpay checkout script. Check your connection and try again.')
      return
    }

    const checkout = new window.Razorpay({
      key: RAZORPAY_KEY_ID,
      amount: plan.amount,
      currency: 'INR',
      name: 'BgTool',
      description: `${plan.name} plan`,
      prefill: { email: user?.email || '' },
      theme: { color: '#a020f0' },
      handler: (response) => setPaymentId(response.razorpay_payment_id),
    })

    checkout.open()
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={`Upgrade to the ${plan.name} plan`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <div className="eyebrow">Upgrade</div>
            <h2>{plan.name} plan</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>

        <p className="modal-lede">You are signed in as <strong>{user?.email}</strong>.</p>

        <div className="plan-summary">
          <strong>{plan.price} <small>{plan.cadence}</small></strong>
          <span>{plan.description}</span>
        </div>

        <ul className="checkout-perks">
          {plan.perks.map((perk) => (
            <li key={perk}><Check size={14} /> {perk}</li>
          ))}
        </ul>

        {paymentId ? (
          <div className="modal-note is-ok">
            <Check size={15} /> Payment {paymentId} received. Server-side verification still needs to be connected before the plan is activated.
          </div>
        ) : !hasKey ? (
          <div className="modal-note">
            <CreditCard size={15} /> Razorpay is not connected yet. Add VITE_RAZORPAY_KEY_ID to your environment to enable live checkout.
          </div>
        ) : null}

        {error && <div className="modal-note is-error"><CircleHelp size={15} /> {error}</div>}

        <button className="button button-gradient modal-submit" onClick={startPayment} disabled={!hasKey || busy || Boolean(paymentId)}>
          {paymentsLabel({ busy, hasKey, paymentId, plan })}
        </button>

        <div className="modal-secure"><CreditCard size={13} /> Card details are handled by Razorpay, not BgTool.</div>
      </div>
    </div>
  )
}
