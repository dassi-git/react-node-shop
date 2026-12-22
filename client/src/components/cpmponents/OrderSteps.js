import "./OrderSteps.css"

const STEPS = ["סל הקניות", "פרטי האירוע", "הצעת מחיר", "תשלום"]

// Where the customer is in the order: basket, event details, quote, payment.
// `current` is the 0-based index of the step on screen.
const OrderSteps = ({ current }) => (
    <ol className="order-steps" aria-label="שלבי ההזמנה">
        {STEPS.map((label, index) => {
            const state = index < current ? "done" : index === current ? "current" : "next"
            return (
                <li key={label} className={`order-step is-${state}`} aria-current={state === "current" ? "step" : undefined}>
                    <span className="order-step-dot" aria-hidden="true">
                        {state === "done" ? <i className="pi pi-check" /> : index + 1}
                    </span>
                    <span className="order-step-label">{label}</span>
                </li>
            )
        })}
    </ol>
)

export default OrderSteps
